import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getTheme, setTheme, getBlockedSites, setBlockedSites, getDefaultSchedule, setDefaultSchedule, getBypassDuration, setBypassDuration, timeStringToMinutes, minutesToTimeString } from '../utils/storage.js';

// Mock chrome API
global.chrome = {
  storage: {
    sync: {
      get: vi.fn(),
      set: vi.fn(),
    },
  },
};

describe('Storage Utils - Theme', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return default theme (system) if no theme is stored', async () => {
    chrome.storage.sync.get.mockResolvedValue({});
    const theme = await getTheme();
    expect(theme).toBe('system');
    expect(chrome.storage.sync.get).toHaveBeenCalledWith('theme');
  });

  it('should return the stored theme', async () => {
    chrome.storage.sync.get.mockResolvedValue({ theme: 'dark' });
    const theme = await getTheme();
    expect(theme).toBe('dark');
  });

  it('should store the theme', async () => {
    await setTheme('light');
    expect(chrome.storage.sync.set).toHaveBeenCalledWith({ theme: 'light' });
  });
});

describe('Storage Utils - Blocked Sites', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return empty array if no blocked sites are stored', async () => {
    chrome.storage.sync.get.mockResolvedValue({});
    const sites = await getBlockedSites();
    expect(sites).toEqual([]);
  });

  it('should return stored blocked sites', async () => {
    const mockSites = [{ id: 'test', domain: 'test.com' }];
    chrome.storage.sync.get.mockResolvedValue({ blockedSites: mockSites });
    const sites = await getBlockedSites();
    expect(sites).toEqual(mockSites);
  });

  it('should set blocked sites', async () => {
    const mockSites = [{ id: 'test', domain: 'test.com' }];
    await setBlockedSites(mockSites);
    expect(chrome.storage.sync.set).toHaveBeenCalledWith({ blockedSites: mockSites });
  });

  it('should return true if site is blocked', async () => {
    const mockSites = [{ id: 'test', domain: 'test.com' }];
    chrome.storage.sync.get.mockResolvedValue({ blockedSites: mockSites });
    const { isSiteBlocked } = await import('../utils/storage.js');
    expect(await isSiteBlocked('test.com')).toBe(true);
  });

  it('should return false if site is not blocked', async () => {
    const mockSites = [{ id: 'test', domain: 'test.com' }];
    chrome.storage.sync.get.mockResolvedValue({ blockedSites: mockSites });
    const { isSiteBlocked } = await import('../utils/storage.js');
    expect(await isSiteBlocked('other.com')).toBe(false);
  });

  it('should apply preset and return count of added sites', async () => {
    chrome.storage.sync.get.mockResolvedValue({ blockedSites: [] });
    const { applyPreset } = await import('../utils/storage.js');
    const count = await applyPreset('social');
    expect(count).toBeGreaterThan(0);
    expect(chrome.storage.sync.set).toHaveBeenCalled();
  });

  it('should not add duplicates when applying preset', async () => {
    const { PRESET_CATEGORIES } = await import('../utils/storage.js');
    const existingDomain = PRESET_CATEGORIES.social[0];
    chrome.storage.sync.get.mockResolvedValue({ 
      blockedSites: [{ id: '1', domain: existingDomain }] 
    });
    const { applyPreset } = await import('../utils/storage.js');
    const count = await applyPreset('social');
    expect(count).toBe(PRESET_CATEGORIES.social.length - 1);
  });
});

describe('Storage Utils - Schedule & Bypass', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return default schedule if not stored', async () => {
    chrome.storage.sync.get.mockResolvedValue({});
    const schedule = await getDefaultSchedule();
    expect(schedule.startMinutes).toBe(540);
  });

  it('should set default schedule', async () => {
    const mockSchedule = { days: [1], startMinutes: 0, endMinutes: 60 };
    await setDefaultSchedule(mockSchedule);
    expect(chrome.storage.sync.set).toHaveBeenCalledWith({ defaultSchedule: mockSchedule });
  });

  it('should return default bypass duration if not stored', async () => {
    chrome.storage.sync.get.mockResolvedValue({});
    const duration = await getBypassDuration();
    expect(duration).toBe(15);
  });

  it('should set bypass duration', async () => {
    await setBypassDuration(30);
    expect(chrome.storage.sync.set).toHaveBeenCalledWith({ bypassDuration: 30 });
  });
});

describe('Storage Utils - Time Conversions', () => {
  it('should convert time string to minutes', () => {
    expect(timeStringToMinutes('09:00')).toBe(540);
    expect(timeStringToMinutes('17:30')).toBe(1050);
    expect(timeStringToMinutes('')).toBe(0);
  });

  it('should convert minutes to time string', () => {
    expect(minutesToTimeString(540)).toBe('09:00');
    expect(minutesToTimeString(1050)).toBe('17:30');
  });
});

