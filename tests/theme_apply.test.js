import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';

vi.mock('../utils/storage.js', () => ({
  getTheme: vi.fn(),
}));

import * as storage from '../utils/storage.js';

describe('Theme Application Logic', () => {
  let dom, document;

  beforeEach(() => {
    dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>');
    document = dom.window.document;
    global.document = document;
    global.window = dom.window;
  });

  async function applyThemeLogic() {
    const theme = await storage.getTheme();
    if (theme === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }

  it('should remove data-theme for system', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    storage.getTheme.mockResolvedValue('system');
    await applyThemeLogic();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('should set data-theme for explicit themes', async () => {
    storage.getTheme.mockResolvedValue('dark');
    await applyThemeLogic();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    storage.getTheme.mockResolvedValue('light');
    await applyThemeLogic();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
