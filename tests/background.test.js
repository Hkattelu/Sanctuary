import { describe, it, expect, vi, beforeEach } from 'vitest';

// We need to mock the storage module because service-worker imports it
vi.mock('../utils/storage.js', () => ({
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
