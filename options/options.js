// options/options.js
import { 
  getBlockedSites, 
  setBlockedSites, 
  getDefaultSchedule, 
  setDefaultSchedule, 
  getBypassDuration, 
  setBypassDuration, 
  timeStringToMinutes, 
  minutesToTimeString,
  isScheduleActive,
  getTheme,
  setTheme,
  applyPreset,
  getBreathingDuration,
  setBreathingDuration
} from '../utils/storage.js';

const themeSelect = document.getElementById('themeSelect');

async function applyTheme(theme) {
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
}

if (themeSelect) {
  themeSelect.addEventListener('change', async (e) => {
    const theme = e.target.value;
    await applyTheme(theme);
    await setTheme(theme);
    showToast(`Theme set to ${theme}.`, 'success');
  });
}

const addSiteForm = document.getElementById('addSiteForm');
const newSiteDomain = document.getElementById('newSiteDomain');
const newSiteRuleType = document.getElementById('newSiteRuleType');
const sitesContainer = document.getElementById('sitesContainer');
const siteTemplate = document.getElementById('siteTemplate');
const totalBlocksEl = document.getElementById('totalBlocks');
const timeSavedEl = document.getElementById('timeSaved');
const topSiteEl = document.getElementById('topSite');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');
const defaultScheduleEditor = document.getElementById('defaultScheduleEditor');

const notificationRoot = document.getElementById('notificationRoot');

function showToast(message, type = 'info') {
  if (!notificationRoot) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  notificationRoot.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

async function renderCairn(totalBlocks) {
  const cairnContainer = document.getElementById('cairnContainer');
  if (!cairnContainer) return;
  
  cairnContainer.innerHTML = '';
  // Number of stones: 1 stone per 5 blocks, max 12 stones
  const stoneCount = Math.min(Math.floor(totalBlocks / 5) + 1, 12);
  
  for (let i = 0; i < stoneCount; i++) {
    const stone = document.createElement('div');
    stone.className = 'stone';
    
    // Scale and shape logic: wide foundation, progressively smaller top stones
    const progress = i / Math.max(stoneCount - 1, 1);
    const width = Math.max(44, 130 - (progress * 62) + (Math.random() * 10 - 5));
    const height = Math.max(18, 36 - (progress * 12) + (Math.random() * 6 - 3));
    const depth = Math.max(6, Math.round(height * 0.42));
    
    stone.style.width = `${width}px`;
    stone.style.height = `${height}px`;
    stone.style.setProperty('--stone-depth', `${depth}px`);
    
    // Random rotation for organic stack
    const rotation = (Math.random() * 5 - 2.5).toFixed(1); // -2.5deg to 2.5deg
    stone.style.setProperty('--stone-tilt', `${rotation}deg`);
    
    // Asymmetric offset
    const offset = (Math.random() * 10 - 5).toFixed(1);
    stone.style.setProperty('--stone-offset', `${offset}px`);
    
    stone.style.animationDelay = `${i * 0.15}s`;
    stone.style.zIndex = stoneCount - i;
    
    cairnContainer.appendChild(stone);
  }
}

async function renderStats() {
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return `stats_${d.toISOString().slice(0, 10)}`;
  });

  const stats = await chrome.storage.local.get(last7Days);
  let totalBlocks = 0;
  const siteCounts = {};

  Object.values(stats).forEach(day => {
    Object.entries(day).forEach(([domain, count]) => {
      totalBlocks += count;
      siteCounts[domain] = (siteCounts[domain] || 0) + count;
    });
  });

  const topSite = Object.entries(siteCounts).sort((a, b) => b[1] - a[1])[0];
  
  if (totalBlocksEl) totalBlocksEl.textContent = totalBlocks;
  // Assume each block saves ~5 minutes of focus depth
  if (timeSavedEl) timeSavedEl.textContent = `${totalBlocks * 5}m`;
  if (topSiteEl) topSiteEl.textContent = topSite ? topSite[0].split('.')[0] : '-';

  renderCairn(totalBlocks);
}

async function renderSites() {
  const sites = await getBlockedSites();
  if (!sitesContainer) return;
  sitesContainer.innerHTML = '';
  
  const now = new Date();
  const currentDay = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  
  sites.forEach((site, index) => {
    const clone = siteTemplate.content.cloneNode(true);
    const domainSpan = clone.querySelector('.domain');
    const ruleTypeSpan = clone.querySelector('.rule-type');
    const statusInd = clone.querySelector('.status-indicator');
    const toggleBtn = clone.querySelector('.toggle-btn');
    const scheduleBtn = clone.querySelector('.edit-schedule-btn');
    const deleteBtn = clone.querySelector('.delete-btn');
    const editor = clone.querySelector('.schedule-editor');
    const saveScheduleBtn = clone.querySelector('.save-schedule-btn');
    
    domainSpan.textContent = site.domain;
    const isAllowException = site.ruleType === 'allow';
    ruleTypeSpan.textContent = isAllowException ? 'Allowed' : 'Blocked';
    ruleTypeSpan.classList.toggle('allow', isAllowException);
    
    // Status Logic
    statusInd.className = 'status-indicator';
    if (!site.enabled) {
      statusInd.title = 'Paused';
    } else if (isAllowException) {
      statusInd.title = 'Allowed exception';
      statusInd.classList.add('allowed');
    } else if (!site.schedule) {
      statusInd.title = 'Always Bound';
      statusInd.classList.add('active');
    } else {
      if (isScheduleActive(site.schedule, currentDay, currentMinutes)) {
        statusInd.title = 'Active Now';
        statusInd.classList.add('active');
      } else {
        statusInd.title = 'Scheduled (Inactive)';
      }
    }
    
    const labelSpan = toggleBtn.querySelector('.btn-label');
    const pauseIcon = toggleBtn.querySelector('.icon-pause');
    const playIcon = toggleBtn.querySelector('.icon-play');

    if (site.enabled) {
      labelSpan.textContent = 'Pause';
      pauseIcon.style.display = 'block';
      playIcon.style.display = 'none';
      toggleBtn.classList.remove('paused');
    } else {
      labelSpan.textContent = 'Resume';
      pauseIcon.style.display = 'none';
      playIcon.style.display = 'block';
      toggleBtn.classList.add('paused');
    }

    toggleBtn.onclick = async () => {
      site.enabled = !site.enabled;
      await saveSites(sites);
    };
    
    deleteBtn.onclick = async () => {
      const deletedDomain = site.domain;
      sites.splice(index, 1);
      await saveSites(sites);
      showToast(`${deletedDomain} removed from sanctuary.`, 'info');
    };
    
    scheduleBtn.onclick = () => {
      editor.classList.toggle('hidden');
      if (!editor.classList.contains('hidden')) {
        fillEditor(editor, site.schedule);
      }
    };
    
    saveScheduleBtn.onclick = async () => {
      const schedule = readEditor(editor);
      site.schedule = schedule;
      await saveSites(sites);
    };
    
    sitesContainer.appendChild(clone);
  });
}

async function renderAdvanced() {
  if (!defaultScheduleEditor) return;
  const schedule = await getDefaultSchedule();
  const bypassDuration = await getBypassDuration();
  const breathingDuration = await getBreathingDuration();

  // Handle Bypass Duration UI
  const bypassInput = document.getElementById('bypassDurationInput');
  const saveBypassBtn = document.getElementById('saveBypassDurationBtn');
  
  if (bypassInput) bypassInput.value = bypassDuration;
  if (saveBypassBtn) {
    saveBypassBtn.onclick = async () => {
      const val = parseInt(bypassInput.value);
      if (val > 0) {
        await setBypassDuration(val);
        showToast('Bypass rhythm updated.', 'success');
      }
    };
  }

  // Handle Breathing Duration UI
  const breathingInput = document.getElementById('breathingDurationInput');
  const breathingValueSpan = document.getElementById('breathingDurationValue');
  const saveBreathingBtn = document.getElementById('saveBreathingDurationBtn');

  if (breathingInput) {
    breathingInput.value = breathingDuration;
    if (breathingValueSpan) {
      breathingValueSpan.textContent = `${breathingDuration} seconds`;
    }
    breathingInput.oninput = (e) => {
      if (breathingValueSpan) {
        breathingValueSpan.textContent = `${e.target.value} seconds`;
      }
    };
  }

  if (saveBreathingBtn) {
    saveBreathingBtn.onclick = async () => {
      const val = parseInt(breathingInput.value);
      if (val >= 5 && val <= 60) {
        await setBreathingDuration(val);
        showToast('Breathing rhythm updated.', 'success');
      }
    };
  }

  defaultScheduleEditor.innerHTML = `
    <div class="editor-inner">
      <div class="days-grid">
        ${[0, 1, 2, 3, 4, 5, 6].map(d => `
          <label><input type="checkbox" value="${d}" ${schedule.days.includes(d) ? 'checked' : ''}> ${['S', 'M', 'T', 'W', 'T', 'F', 'S'][d]}</label>
        `).join('')}
      </div>
      <div class="time-range">
        <div class="time-input">
          <span class="label">From</span>
          <input type="time" class="start-time" value="${minutesToTimeString(schedule.startMinutes)}">
        </div>
        <div class="time-input">
          <span class="label">To</span>
          <input type="time" class="end-time" value="${minutesToTimeString(schedule.endMinutes)}">
        </div>
      </div>
      <button id="saveDefaultScheduleBtn" class="zen-btn primary">Save Default Schedule</button>
    </div>
  `;

  document.getElementById('saveDefaultScheduleBtn').onclick = async () => {
    const newSchedule = readEditor(defaultScheduleEditor);
    await setDefaultSchedule(newSchedule);
    
    // Apply to all existing sites as well
    const sites = await getBlockedSites();
    const updatedSites = sites.map(s => ({ ...s, schedule: newSchedule }));
    await saveSites(updatedSites);
    
    showToast('Default schedule updated and applied to all sites.', 'success');
  };
}

function fillEditor(editor, schedule = null) {
  const dayCheckboxes = editor.querySelectorAll('input[type="checkbox"]');
  const startTimeInput = editor.querySelector('.start-time');
  const endTimeInput = editor.querySelector('.end-time');
  
  if (schedule) {
    dayCheckboxes.forEach(cb => {
      cb.checked = schedule.days.includes(parseInt(cb.value));
    });
    startTimeInput.value = minutesToTimeString(schedule.startMinutes);
    endTimeInput.value = minutesToTimeString(schedule.endMinutes);
  }
}

function readEditor(editor) {
  const dayCheckboxes = editor.querySelectorAll('input[type="checkbox"]');
  const startTimeInput = editor.querySelector('.start-time');
  const endTimeInput = editor.querySelector('.end-time');
  
  const days = Array.from(dayCheckboxes)
    .filter(cb => cb.checked)
    .map(cb => parseInt(cb.value));
    
  const startMinutes = timeStringToMinutes(startTimeInput.value);
  const endMinutes = timeStringToMinutes(endTimeInput.value);
  
  return { days, startMinutes, endMinutes };
}

async function renderQuickAdd() {
  const sites = await getBlockedSites();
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

async function saveSites(sites) {
  await setBlockedSites(sites);
  await renderSites();
  await renderQuickAdd();
}

function normalizeBoundary(input) {
  const clean = input.trim().toLowerCase();
  if (!clean) return '';

  try {
    const url = new URL(/^[a-z]+:\/\//i.test(clean) ? clean : `https://${clean}`);
    if (!['http:', 'https:'].includes(url.protocol)) return '';

    const hostname = url.hostname.replace(/^www\./, '');
    const port = url.port ? `:${url.port}` : '';
    const path = url.pathname.replace(/\/+$/, '');
    return `${hostname}${port}${path}`;
  } catch (err) {
    return '';
  }
}

function isValidBoundary(boundary) {
  const domain = boundary.split('/')[0];
  const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,63}(:[0-9]{1,5})?$/i;
  const localRegex = /^localhost(:[0-9]{1,5})?$/i;
  const ipRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}(:[0-9]{1,5})?$/;
  return domainRegex.test(domain) || localRegex.test(domain) || ipRegex.test(domain);
}

async function addNewSite(rawBoundary, ruleType = 'block') {
  const boundary = normalizeBoundary(rawBoundary);
  if (!boundary) {
    showToast(`"${rawBoundary}" is not a valid site or path.`, 'error');
    return;
  }

  if (!isValidBoundary(boundary)) {
    showToast(`"${rawBoundary}" is not a valid site or path.`, 'error');
    return;
  }

  const sites = await getBlockedSites();
  if (sites.some(s => s.domain === boundary &&
      (s.ruleType || 'block') === ruleType)) {
    showToast(`${boundary} is already in your boundaries.`, 'error');
    return;
  }
  
  const defaultSchedule = await getDefaultSchedule();
  sites.push({
    id: Date.now().toString(),
    domain: boundary,
    ruleType,
    enabled: true,
    schedule: defaultSchedule
  });
  
  await saveSites(sites);
  showToast(`${boundary} ${ruleType === 'allow' ? 'allowed' : 'blocked'}.`, 'success');
}

if (addSiteForm) {
  addSiteForm.onsubmit = async (e) => {
    e.preventDefault();
    const domain = newSiteDomain.value.trim();
    if (domain) {
      await addNewSite(domain, newSiteRuleType.value);
      newSiteDomain.value = '';
    }
  };
}

// Preset Buttons
document.querySelectorAll('.pill').forEach(btn => {
  btn.onclick = () => addNewSite(btn.dataset.domain);
});

document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.onclick = async () => {
    const categoryId = btn.dataset.category;
    const addedCount = await applyPreset(categoryId);
    if (addedCount > 0) {
      await renderSites();
      await renderQuickAdd();
      showToast(`Added ${addedCount} sites from ${categoryId} preset.`, 'success');
    } else {
      showToast(`All sites from ${categoryId} are already blocked.`, 'info');
    }
  };
});

// Import/Export
if (exportBtn) {
  exportBtn.onclick = async () => {
    const settings = await chrome.storage.sync.get(['blockedSites', 'defaultSchedule']);
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sanctuary-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
}

if (importBtn) {
  importBtn.onclick = () => importFile.click();
}

if (importFile) {
  importFile.onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const settings = JSON.parse(e.target.result);
        if (confirm('This will replace your current boundaries. Proceed?')) {
          await chrome.storage.sync.set(settings);
          await init();
          showToast('Sanctuary imported.', 'success');
        }
      } catch (err) {
        showToast('Failed to parse sanctuary file.', 'error');
      }
    };
    reader.readAsText(file);
  };
}

async function init() {
  const theme = await getTheme();
  if (themeSelect) themeSelect.value = theme;
  await applyTheme(theme);
  
  await renderStats();
  await renderSites();
  await renderQuickAdd();
  await renderAdvanced();
}

// Reactive UI Updates: Instead of polling, listen for storage changes
chrome.storage.onChanged.addListener((changes, area) => {
  // Only refresh if relevant keys changed
  const relevantKeys = ['blockedSites', 'defaultSchedule', 'bypassDuration', 'breathingDuration', 'theme', 'focusMode'];
  const hasRelevantChange = Object.keys(changes).some(key => relevantKeys.includes(key));
  
  // Also check for daily stats updates (stats_YYYY-MM-DD)
  const hasStatsChange = Object.keys(changes).some(key => key.startsWith('stats_'));

  if (hasRelevantChange || hasStatsChange) {
    init();
  }
});

init();
