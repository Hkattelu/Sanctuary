// popup/popup.js
import { getTheme, getBlockedSites, setBlockedSites, getDefaultSchedule } from '../utils/storage.js';

async function renderQuickAdd() {
  const sites = await getBlockedSites();
  const blockedDomains = new Set(sites.map(s => s.domain));
  
  document.querySelectorAll('.pill').forEach(btn => {
    const domain = btn.dataset.domain;
    if (blockedDomains.has(domain)) {
      btn.style.display = 'none';
    } else {
      btn.style.display = 'inline-flex';
    }
  });
}

async function addNewSite(domain) {
  const sites = await getBlockedSites();
  if (sites.some(s => s.domain === domain)) return;
  
  const defaultSchedule = await getDefaultSchedule();
  sites.push({
    id: Date.now().toString(),
    domain: domain,
    enabled: true,
    schedule: defaultSchedule
  });
  
  await setBlockedSites(sites);
  await renderQuickAdd();
}

async function applyTheme() {
  const theme = await getTheme();
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await applyTheme();

  const statusText = document.getElementById('statusText');
  const dailySaved = document.getElementById('dailySaved');
  const toggleAppBtn = document.getElementById('toggleApp');
  const openOptionsBtn = document.getElementById('openOptions');

  // Load stats
  const dateStr = new Date().toISOString().slice(0, 10);
  const key = `stats_${dateStr}`;
  const result = await chrome.storage.local.get(key);
  const dayStats = result[key] || {};
  
  const totalBlocks = Object.values(dayStats).reduce((a, b) => a + b, 0);
  // Assume each block saves ~2 minutes of mindless browsing
  const minutesSaved = totalBlocks * 2;
  
  if (dailySaved) {
    dailySaved.textContent = minutesSaved;
  }

  if (openOptionsBtn) {
    openOptionsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
  }

  if (toggleAppBtn) {
    const btnText = toggleAppBtn.querySelector('.btn-text');
    const btnDetail = toggleAppBtn.querySelector('.btn-detail');

    toggleAppBtn.addEventListener('click', () => {
      // Basic interaction for the prompt
      const originalText = btnText.textContent;
      const originalDetail = btnDetail.textContent;
      
      btnText.textContent = "Breathe...";
      btnDetail.textContent = "Entering stillness";
      
      setTimeout(() => {
        btnText.textContent = originalText;
        btnDetail.textContent = originalDetail;
      }, 2000);
    });
  }

  // Quick Add Initialize
  await renderQuickAdd();
  document.querySelectorAll('.pill').forEach(btn => {
    btn.addEventListener('click', () => addNewSite(btn.dataset.domain));
  });
});
