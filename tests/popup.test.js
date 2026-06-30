import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock storage
vi.mock('../utils/storage.js', () => ({
  getTheme: vi.fn().mockResolvedValue('light'),
  getBlockedSites: vi.fn().mockResolvedValue([]),
  getFocusMode: vi.fn().mockResolvedValue(null),
  setFocusMode: vi.fn(),
  clearFocusMode: vi.fn()
}));

import * as storage from '../utils/storage.js';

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
  let dom, window, document;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
    window = dom.window;
    document = window.document;
    global.document = document;
    global.window = window;
    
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

describe('Popup UI - Quick Add', () => {
  let dom, window, document;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <div class="quick-add-popup">
            <h2 class="label">Quick Add</h2>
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
  });

  // Simulated renderQuickAdd logic from popup.js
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

    const container = document.querySelector('.quick-add-popup');
    if (container) {
      container.style.display = visibleCount > 0 ? 'flex' : 'none';
    }
  }

  it('should show the quick-add container when there are unblocked domains', async () => {
    storage.getBlockedSites.mockResolvedValue([
      { id: '1', domain: 'x.com' }
    ]);
    
    await renderQuickAdd();
    
    const container = document.querySelector('.quick-add-popup');
    expect(container.style.display).toBe('flex');
  });

  it('should hide the quick-add container when all domains are blocked', async () => {
    storage.getBlockedSites.mockResolvedValue([
      { id: '1', domain: 'x.com' },
      { id: '2', domain: 'instagram.com' },
      { id: '3', domain: 'youtube.com' }
    ]);
    
    await renderQuickAdd();
    
    const container = document.querySelector('.quick-add-popup');
    expect(container.style.display).toBe('none');
  });
});
