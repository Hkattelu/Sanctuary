import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock storage
vi.mock('../utils/storage.js', () => ({
  getTheme: vi.fn().mockResolvedValue('light'),
  getBlockedSites: vi.fn().mockResolvedValue([]),
  getFocusMode: vi.fn().mockResolvedValue(null),
  setFocusMode: vi.fn(),
  clearFocusMode: vi.fn()
}));

// Mock chrome
global.chrome = {
  runtime: {
    sendMessage: vi.fn().mockResolvedValue({ status: 'success' }),
    openOptionsPage: vi.fn()
  },
  storage: {
    local: { get: vi.fn().mockResolvedValue({}) },
    sync: { get: vi.fn().mockResolvedValue({}) }
  }
};

describe('Popup UI', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Setup basic DOM
    document.body.innerHTML = `
      <div id="statusText"></div>
      <div id="dailySaved"></div>
      <div id="focusDurationPresets">
        <button class="duration-btn" data-duration="15">15m</button>
        <button class="duration-btn" data-duration="30">30m</button>
        <button class="duration-btn" data-duration="60">60m</button>
      </div>
      <div id="focusActiveState" class="hidden">
        <span id="focusTimerDisplay"></span>
        <button id="stopFocusBtn">Breathe to Exit</button>
      </div>
    `;
    
    // We'll need to import popup.js logic. 
    // Since popup.js is an IIFE or top-level script, we might need to wrap it or trigger DOMContentLoaded.
  });

  it('should send START_FOCUS_MODE message when duration preset is clicked', async () => {
    // This is a placeholder for implementation
    // Actual test will depend on how we structure popup.js
  });
});
