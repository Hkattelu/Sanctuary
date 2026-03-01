import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getFocusMode, setFocusMode, clearFocusMode } from '../utils/storage.js';

// Mock chrome API
global.chrome = {
  storage: {
    local: {
      get: vi.fn(),
      set: vi.fn(),
      remove: vi.fn(),
    },
  },
};

describe('Storage Utils - Focus Mode', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return null if no focus mode is active', async () => {
    chrome.storage.local.get.mockResolvedValue({});
    const focusMode = await getFocusMode();
    expect(focusMode).toBeNull();
    expect(chrome.storage.local.get).toHaveBeenCalledWith('focusMode');
  });

  it('should return active focus mode data', async () => {
    const mockFocusData = { startTime: Date.now(), duration: 30 };
    chrome.storage.local.get.mockResolvedValue({ focusMode: mockFocusData });
    const focusMode = await getFocusMode();
    expect(focusMode).toEqual(mockFocusData);
  });

  it('should set focus mode data', async () => {
    const mockFocusData = { startTime: Date.now(), duration: 60 };
    await setFocusMode(mockFocusData.startTime, mockFocusData.duration);
    expect(chrome.storage.local.set).toHaveBeenCalledWith({ 
      focusMode: expect.objectContaining({
        startTime: mockFocusData.startTime,
        duration: mockFocusData.duration
      })
    });
  });

  it('should clear focus mode data', async () => {
    await clearFocusMode();
    expect(chrome.storage.local.remove).toHaveBeenCalledWith('focusMode');
  });
});
