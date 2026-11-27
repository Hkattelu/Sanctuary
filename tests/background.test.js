import { describe, it, expect, vi, beforeEach } from 'vitest';

// We need to mock the storage module because service-worker imports it
vi.mock('../utils/storage.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getBlockedSites: vi.fn().mockResolvedValue([]),
  setBlockedSites: vi.fn(),
  getFocusMode: vi.fn().mockResolvedValue(null),
  setFocusMode: vi.fn(),
  clearFocusMode: vi.fn(),
  PRESET_CATEGORIES: {
    social: ['x.com'],
    entertainment: ['youtube.com']
  }
}));

// Mock chrome API
global.chrome = {
  runtime: {
    onInstalled: { addListener: vi.fn() },
    onMessage: { addListener: vi.fn() },
    onStartup: { addListener: vi.fn() },
    getURL: vi.fn((path) => `chrome-extension://id/${path}`)
  },
  alarms: {
    create: vi.fn(),
    onAlarm: { addListener: vi.fn() },
    clear: vi.fn()
  },
  storage: {
    onChanged: { addListener: vi.fn() },
    local: { get: vi.fn(), set: vi.fn() },
    sync: { get: vi.fn(), set: vi.fn() }
  },
  tabs: {
    get: vi.fn(),
    update: vi.fn()
  },
  declarativeNetRequest: {
    updateDynamicRules: vi.fn(),
    getDynamicRules: vi.fn().mockResolvedValue([])
  }
};

describe('Background Service Worker - Focus Mode', () => {
  let syncRules;
  let startFocusSession;
  let stopFocusSession;
  
  beforeEach(async () => {
    vi.clearAllMocks();
    // Re-import to ensure fresh mocks
    const mod = await import('../background/service-worker.js');
    syncRules = mod.syncRules;
    startFocusSession = mod.startFocusSession;
    stopFocusSession = mod.stopFocusSession;
  });

  it('should start a focus session', async () => {
    const { setFocusMode } = await import('../utils/storage.js');
    await startFocusSession(30);
    
    expect(setFocusMode).toHaveBeenCalled();
    expect(chrome.alarms.create).toHaveBeenCalledWith('focusTimer', expect.objectContaining({ delayInMinutes: 30 }));
    expect(chrome.declarativeNetRequest.updateDynamicRules).toHaveBeenCalled();
  });

  it('should stop a focus session', async () => {
    const { clearFocusMode } = await import('../utils/storage.js');
    await stopFocusSession();
    
    expect(clearFocusMode).toHaveBeenCalled();
    expect(chrome.alarms.clear).toHaveBeenCalledWith('focusTimer');
    expect(chrome.declarativeNetRequest.updateDynamicRules).toHaveBeenCalled();
  });

  it('should include nuclear categories in rules during focus mode', async () => {
    const { getFocusMode, PRESET_CATEGORIES } = await import('../utils/storage.js');
    getFocusMode.mockResolvedValue({ startTime: Date.now(), duration: 30 });
    
    await syncRules();
    
    const call = chrome.declarativeNetRequest.updateDynamicRules.mock.calls[0][0];
    const nuclearDomains = Object.values(PRESET_CATEGORIES).flat();
    
    nuclearDomains.forEach(domain => {
      const escapedDomain = domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regexFilter = `^https?://(?:[^/]*\\.)?${escapedDomain}(?:[/?#].*)?$`;
      const rule = call.addRules.find(r => r.condition.regexFilter === regexFilter);
      expect(rule).toBeDefined();
    });
  });
});

describe('Block the current site', () => {
  const tabUrl = 'https://www.example.com/articles/a%20b?q=one&source=two#section';
  const request = { type: 'BLOCK_CURRENT_SITE', tabId: 7, domain: 'example.com' };
  let storage;
  let sites;
  let onMessage;

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    storage = await import('../utils/storage.js');
    sites = [];
    storage.getFocusMode.mockResolvedValue(null);
    storage.getBlockedSites.mockImplementation(async () => structuredClone(sites));
    storage.setBlockedSites.mockImplementation(async (updated) => {
      sites = structuredClone(updated);
    });
    chrome.tabs.get.mockResolvedValue({ id: 7, active: true, url: tabUrl });
    const { syncRules } = await import('../background/service-worker.js');
    await syncRules();
    onMessage = chrome.runtime.onMessage.addListener.mock.calls[0][0];
    chrome.declarativeNetRequest.updateDynamicRules.mockClear();
  });

  function sendBlockRequest() {
    return new Promise(resolve => {
      expect(onMessage(request, {}, resolve)).toBe(true);
    });
  }

  it('installs a persistent host rule before switching the current tab to the pause page', async () => {
    expect(await sendBlockRequest()).toEqual({ status: 'success' });

    expect(sites).toEqual([{ id: expect.any(String), domain: 'example.com', enabled: true, schedule: null }]);
    const [{ addRules: [rule] }] = chrome.declarativeNetRequest.updateDynamicRules.mock.lastCall;
    const matches = new RegExp(rule.condition.regexFilter);
    expect(matches.test('https://www.example.com/another-page')).toBe(true);
    expect(matches.test('https://other-example.com/')).toBe(false);
    expect(chrome.declarativeNetRequest.updateDynamicRules).toHaveBeenCalledBefore(chrome.tabs.update);
    expect(chrome.tabs.update).toHaveBeenCalledWith(7, {
      url: `chrome-extension://id/blocked/blocked.html?site=example.com&url=${tabUrl}`
    });
  });

  it('enables an existing scheduled boundary without adding a duplicate on retry', async () => {
    sites = [{
      id: 'keep-this-id',
      domain: 'example.com',
      enabled: false,
      schedule: { days: [1], startMinutes: 540, endMinutes: 1020 }
    }];

    await Promise.all([sendBlockRequest(), sendBlockRequest()]);

    expect(sites).toEqual([{ id: 'keep-this-id', domain: 'example.com', enabled: true, schedule: null }]);
    expect(storage.setBlockedSites).toHaveBeenCalledTimes(1);
  });

  it('respects an active path-level allow exception', async () => {
    sites = [{ id: 'exception', domain: 'example.com/articles', enabled: true, ruleType: 'allow' }];

    expect(await sendBlockRequest()).toEqual({ status: 'allow-exception' });
    expect(storage.setBlockedSites).not.toHaveBeenCalled();
    expect(chrome.tabs.update).not.toHaveBeenCalled();
  });

  it('does not act on a different site if the tab has changed', async () => {
    chrome.tabs.get.mockResolvedValue({ id: 7, active: true, url: 'https://another.example/' });

    expect(await sendBlockRequest()).toEqual({ status: 'tab-changed' });
    expect(storage.setBlockedSites).not.toHaveBeenCalled();
    expect(chrome.tabs.update).not.toHaveBeenCalled();
  });
});
