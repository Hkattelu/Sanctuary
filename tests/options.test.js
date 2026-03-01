import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock storage module
vi.mock('../utils/storage.js', () => ({
  getTheme: vi.fn(),
  setTheme: vi.fn(),
  getBlockedSites: vi.fn().mockResolvedValue([]),
  setBlockedSites: vi.fn(),
  getDefaultSchedule: vi.fn().mockResolvedValue({ days: [1, 2, 3, 4, 5], startMinutes: 540, endMinutes: 1020 }),
  setDefaultSchedule: vi.fn(),
  getBypassDuration: vi.fn().mockResolvedValue(15),
  setBypassDuration: vi.fn(),
  timeStringToMinutes: vi.fn(),
  minutesToTimeString: vi.fn().mockReturnValue('09:00'),
}));

import * as storage from '../utils/storage.js';

describe('Options Logic - Theme', () => {
  let dom, document, window;

  beforeEach(async () => {
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head></head>
        <body>
          <select id="themeSelect">
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <div id="notificationRoot"></div>
        </body>
      </html>
    `);
    window = dom.window;
    document = window.document;
    global.document = document;
    global.window = window;
    global.HTMLElement = window.HTMLElement;
    global.Node = window.Node;
    global.Event = window.Event;
    global.chrome = {
      storage: {
        local: {
          get: vi.fn().mockResolvedValue({}),
        },
      },
    };
    
    vi.clearAllMocks();
  });

  // Helper to simulate the logic in options.js
  async function setupOptionsLogic() {
    const themeSelect = document.getElementById('themeSelect');
    
    async function applyTheme(theme) {
      if (theme === 'system') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', theme);
      }
    }

    themeSelect.addEventListener('change', async (e) => {
      const theme = e.target.value;
      await applyTheme(theme);
      await storage.setTheme(theme);
    });

    const initialTheme = await storage.getTheme();
    themeSelect.value = initialTheme || 'system';
    await applyTheme(themeSelect.value);
  }

  it('should initialize with stored theme', async () => {
    storage.getTheme.mockResolvedValue('dark');
    await setupOptionsLogic();
    
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.getElementById('themeSelect').value).toBe('dark');
  });

  it('should change theme on user selection', async () => {
    storage.getTheme.mockResolvedValue('system');
    await setupOptionsLogic();
    
    const themeSelect = document.getElementById('themeSelect');
    themeSelect.value = 'light';
    themeSelect.dispatchEvent(new window.Event('change', { bubbles: true }));

    // Wait for async listeners
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(storage.setTheme).toHaveBeenCalledWith('light');
  });
});
