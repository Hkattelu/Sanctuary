// popup/popup.js
import { getTheme, getFocusMode, getSiteBoundary } from '../utils/storage.js';

let timerInterval;
let longPressTimeout;
let longPressStart;

async function setupCurrentSite() {
  const section = document.getElementById('currentSite');
  if (!section) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const domain = getSiteBoundary(tab?.url);
  if (!domain || !Number.isInteger(tab.id)) return;

  const button = document.getElementById('blockCurrentSite');
  const siteDomain = document.getElementById('currentSiteDomain');
  const status = document.getElementById('currentSiteStatus');
  siteDomain.textContent = `${domain} · All hours`;
  section.hidden = false;

  button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Blocking site…';
    try {
      const response = await chrome.runtime.sendMessage({ type: 'BLOCK_CURRENT_SITE', tabId: tab.id, domain });
      if (response?.status === 'success') {
        status.textContent = 'Site blocked at all hours. You can change it in Settings.';
        return;
      }
      if (response?.status === 'tab-changed') {
        status.textContent = 'The tab changed. Reopen Sanctuary to block the current site.';
        return;
      }
      if (response?.status === 'allow-exception') {
        status.textContent = 'An allow exception applies to this page. Change it in Settings to block the site.';
      } else {
        status.textContent = 'Couldn’t finish blocking the site. Try again.';
      }
    } catch {
      status.textContent = 'Couldn’t finish blocking the site. Try again.';
    }
    button.disabled = false;
  });
}

async function applyTheme() {
  const theme = await getTheme();
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

function updateTimerDisplay(remainingSeconds) {
  const display = document.getElementById('focusTimerDisplay');
  if (!display) return;
  
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  display.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
}

async function triggerStartSequence() {
  const flash = document.getElementById('flashOverlay');
  const sound = document.getElementById('focusSound');
  
  if (flash) {
    flash.classList.remove('flash-active');
    void flash.offsetWidth; // trigger reflow
    flash.classList.add('flash-active');
  }
  
  if (sound) {
    // Only try to play if we haven't failed before
    if (sound.dataset.failed !== 'true') {
      sound.src = '../assets/shutter.mp3';
      sound.currentTime = 0;
      sound.play().catch(() => {
        sound.dataset.failed = 'true';
      });
    }
  }
}

async function refreshFocusUI() {
  const focusMode = await getFocusMode();
  const presets = document.getElementById('focusDurationPresets');
  const header = document.getElementById('focusHeader');
  const activeState = document.getElementById('focusActiveState');
  const statusText = document.getElementById('statusText');
  const indicator = document.querySelector('.indicator');

  if (focusMode) {
    if (presets) presets.classList.add('hidden');
    if (header) header.classList.add('hidden');
    if (activeState) activeState.classList.remove('hidden');
    document.body.classList.add('focus-active-bg');
    statusText.textContent = "Deep Focus Active";
    if (indicator) indicator.style.color = "white";

    const elapsed = Math.floor((Date.now() - focusMode.startTime) / 1000);
    const remaining = Math.max(0, (focusMode.duration * 60) - elapsed);
    
    updateTimerDisplay(remaining);
    
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      const newElapsed = Math.floor((Date.now() - focusMode.startTime) / 1000);
      const newRemaining = Math.max(0, (focusMode.duration * 60) - newElapsed);
      updateTimerDisplay(newRemaining);
      if (newRemaining <= 0) {
        clearInterval(timerInterval);
        refreshFocusUI();
      }
    }, 1000);
  } else {
    if (presets) presets.classList.remove('hidden');
    if (header) header.classList.remove('hidden');
    if (activeState) activeState.classList.add('hidden');
    document.body.classList.remove('focus-active-bg');
    statusText.textContent = "Blocking Active";
    if (indicator) indicator.style.color = "";
    clearInterval(timerInterval);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await applyTheme();
  setupCurrentSite().catch(console.error);
  await refreshFocusUI();

  const dailySaved = document.getElementById('dailySaved');
  const openOptionsBtn = document.getElementById('openOptions');

  // Load stats
  const dateStr = new Date().toISOString().slice(0, 10);
  const key = `stats_${dateStr}`;
  const result = await chrome.storage.local.get(key);
  const dayStats = result[key] || {};
  const totalBlocks = Object.values(dayStats).reduce((a, b) => a + b, 0);
  if (dailySaved) dailySaved.textContent = totalBlocks * 2;

  if (openOptionsBtn) {
    openOptionsBtn.addEventListener('click', () => chrome.runtime.openOptionsPage());
  }

  // Focus Mode Presets
  document.querySelectorAll('.duration-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const duration = parseInt(btn.dataset.duration);
      await triggerStartSequence();
      // Slight delay to allow flash to start
      setTimeout(async () => {
        await chrome.runtime.sendMessage({ type: 'START_FOCUS_MODE', duration });
        await refreshFocusUI();
      }, 100);
    });
  });

  // Long Press Stop Logic
  const stopBtn = document.getElementById('stopFocusBtn');
  const progress = document.getElementById('exitProgress');

  if (stopBtn) {
    const startPress = (e) => {
      e.preventDefault();
      longPressStart = Date.now();
      progress.style.transition = "width 3s linear";
      progress.style.width = "100%";
      
      longPressTimeout = setTimeout(async () => {
        await chrome.runtime.sendMessage({ type: 'STOP_FOCUS_MODE' });
        await refreshFocusUI();
        resetPress();
      }, 3000);
    };

    const resetPress = () => {
      clearTimeout(longPressTimeout);
      progress.style.transition = "width 0.2s ease";
      progress.style.width = "0%";
    };

    stopBtn.addEventListener('mousedown', startPress);
    stopBtn.addEventListener('touchstart', startPress);
    stopBtn.addEventListener('mouseup', resetPress);
    stopBtn.addEventListener('mouseleave', resetPress);
    stopBtn.addEventListener('touchend', resetPress);
  }
});
