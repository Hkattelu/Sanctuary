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

describe('Options Logic - Quick Add', () => {
  let dom, document, window;

  beforeEach(async () => {
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <div class="quick-add-section">
            <span class="label">Quick Add:</span>
            <div class="preset-pills">
              <button class="pill" data-domain="x.com">Twitter/X</button>
              <button class="pill" data-domain="instagram.com">Instagram</button>
              <button class="pill" data-domain="youtube.com">YouTube</button>
            </div>
          </div>
        </body>
      </html>
    `);
    window = dom.window;
    document = window.document;
    global.document = document;
    global.window = window;
    
    vi.clearAllMocks();
  });

  // Simulated/copied renderQuickAdd logic from options.js
  async function renderQuickAdd() {
    const sites = await storage.getBlockedSites();
    const blockedDomains = new Set(sites.map(s => s.domain));
    
    let visibleCount = 0;
    document.querySelectorAll('.pill').forEach(btn => {
      const domain = btn.dataset.domain;
      if (blockedDomains.has(domain)) {
        btn.style.display = 'none';
      } else {
        btn.style.display = 'inline-flex';
        visibleCount++;
      }
    });

    const section = document.querySelector('.quick-add-section');
    if (section) {
      section.style.display = visibleCount > 0 ? 'flex' : 'none';
    }
  }

  it('should show the quick-add section when there are unblocked preset domains', async () => {
    storage.getBlockedSites.mockResolvedValue([
      { id: '1', domain: 'x.com' }
    ]);
    
    await renderQuickAdd();
    
    const section = document.querySelector('.quick-add-section');
    const xPill = document.querySelector('.pill[data-domain="x.com"]');
    const instaPill = document.querySelector('.pill[data-domain="instagram.com"]');
    
    expect(xPill.style.display).toBe('none');
    expect(instaPill.style.display).toBe('inline-flex');
    expect(section.style.display).toBe('flex');
  });

  it('should hide the quick-add section when all preset domains are blocked', async () => {
    storage.getBlockedSites.mockResolvedValue([
      { id: '1', domain: 'x.com' },
      { id: '2', domain: 'instagram.com' },
      { id: '3', domain: 'youtube.com' }
    ]);
    
    await renderQuickAdd();
    
    const section = document.querySelector('.quick-add-section');
    const xPill = document.querySelector('.pill[data-domain="x.com"]');
    const instaPill = document.querySelector('.pill[data-domain="instagram.com"]');
    const ytPill = document.querySelector('.pill[data-domain="youtube.com"]');
    
    expect(xPill.style.display).toBe('none');
    expect(instaPill.style.display).toBe('none');
    expect(ytPill.style.display).toBe('none');
    expect(section.style.display).toBe('none');
  });
});
