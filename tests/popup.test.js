import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';

const popupHTML = readFileSync(new URL('../popup/popup.html', import.meta.url), 'utf8');

describe('Popup current-site action', () => {
  let dom;
  let chrome;

  beforeEach(async () => {
    vi.resetModules();
    dom = new JSDOM(popupHTML);
    await new Promise(resolve => dom.window.addEventListener('load', resolve, { once: true }));
    chrome = {
      tabs: { query: vi.fn() },
      runtime: { sendMessage: vi.fn() },
      storage: {
        local: { get: vi.fn().mockResolvedValue({}) },
        sync: { get: vi.fn().mockResolvedValue({}) }
      }
    };
    vi.stubGlobal('document', dom.window.document);
    vi.stubGlobal('chrome', chrome);
  });

  afterEach(() => {
    dom.window.close();
    vi.unstubAllGlobals();
  });

  async function openPopup(url) {
    chrome.tabs.query.mockResolvedValue([{ id: 9, url }]);
    await import('../popup/popup.js');
    document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    await vi.waitFor(() => {
      expect(chrome.tabs.query).toHaveBeenCalledWith({ active: true, currentWindow: true });
      expect(chrome.storage.local.get).toHaveBeenCalledTimes(2);
    });
    return document.getElementById('blockCurrentSite');
  }

  it('shows the current site and sends a block request when clicked', async () => {
    chrome.runtime.sendMessage.mockResolvedValue({ status: 'success' });
    const button = await openPopup('https://www.example.com:8443/posts?a=1');

    expect(document.getElementById('currentSite').hidden).toBe(false);
    expect(document.getElementById('currentSiteDomain').textContent).toBe('example.com:8443 · All hours');
    expect(document.querySelector('.quick-add-popup')).toBeNull();
    button.click();

    expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
      type: 'BLOCK_CURRENT_SITE',
      tabId: 9,
      domain: 'example.com:8443'
    });
    await vi.waitFor(() => expect(document.getElementById('currentSiteStatus').textContent).toMatch(/blocked at all hours/));
    expect(button.disabled).toBe(true);
  });

  it('hides the action on Chrome pages', async () => {
    await openPopup('chrome://extensions/');

    expect(document.getElementById('currentSite').hidden).toBe(true);
    expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });

  it('shows a retryable error when the background request fails', async () => {
    chrome.runtime.sendMessage.mockRejectedValue(new Error('No response'));
    const button = await openPopup('https://example.com/');
    button.click();

    await vi.waitFor(() => expect(document.getElementById('currentSiteStatus').textContent).toMatch(/Try again/));
    expect(button.disabled).toBe(false);
  });
});
