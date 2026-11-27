// background/service-worker.js
import { 
  getBlockedSites, 
  setBlockedSites, 
  DEFAULT_BLOCKED_SITES, 
  getBypassDuration,
  getSiteBoundary,
  isScheduleActive,
  getFocusMode,
  setFocusMode,
  clearFocusMode,
  PRESET_CATEGORIES
} from '../utils/storage.js';

let pendingRuleSync = Promise.resolve();
let pendingSiteBlock = Promise.resolve();

chrome.runtime.onInstalled.addListener(async () => {
  const sites = await getBlockedSites();
  if (sites.length === 0) {
    await setBlockedSites(DEFAULT_BLOCKED_SITES);
  }
  
  await syncRules();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'checkSchedule') {
    await syncRules();
  } else if (alarm.name === 'focusTimer') {
    await stopFocusSession();
  } else if (alarm.name.startsWith('bypass_')) {
    const domain = alarm.name.replace('bypass_', '');
    await removeBypassRule(domain);
  }
});

chrome.storage.onChanged.addListener(async (changes) => {
  if (changes.blockedSites || changes.focusMode) {
    await syncRules();
  }
});

// Message listener for block events and bypasses
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  try {
    if (message.type === 'BLOCK_EVENT') {
      logBlockEvent(message.domain).catch(console.error);
    } else if (message.type === 'BLOCK_CURRENT_SITE') {
      const request = pendingSiteBlock.then(() => blockCurrentSite(message.tabId, message.domain));
      pendingSiteBlock = request.catch(() => {});
      request
        .then(sendResponse)
        .catch((err) => {
          console.error('[Sanctuary] Current site block error:', err);
          sendResponse({ status: 'error' });
        });
      return true;
    } else if (message.type === 'BYPASS_SITE') {
      handleBypass(message.domain)
        .then(() => sendResponse({ status: 'success' }))
        .catch((err) => {
          console.error('[Sanctuary] Bypass error:', err);
          sendResponse({ status: 'error', message: err.message });
        });
      return true; // Keep channel open for async response
    } else if (message.type === 'START_FOCUS_MODE') {
      startFocusSession(message.duration)
        .then(() => sendResponse({ status: 'success' }))
        .catch((err) => sendResponse({ status: 'error', message: err.message }));
      return true;
    } else if (message.type === 'STOP_FOCUS_MODE') {
      stopFocusSession()
        .then(() => sendResponse({ status: 'success' }))
        .catch((err) => sendResponse({ status: 'error', message: err.message }));
      return true;
    }
  } catch (err) {
    console.error('[Sanctuary] Message handling error:', err);
  }
});

async function blockCurrentSite(tabId, domain) {
  const tab = await chrome.tabs.get(tabId);
  const observedDomain = getSiteBoundary(tab.url);
  if (!tab.active || !observedDomain || observedDomain !== domain ||
      (tab.pendingUrl && getSiteBoundary(tab.pendingUrl) !== domain)) {
    return { status: 'tab-changed' };
  }

  const sites = await getBlockedSites();
  const focusMode = await getFocusMode();
  const now = new Date();
  const hasAllowException = !focusMode && sites.some(site =>
    site.ruleType === 'allow' && isBoundaryActive(site, now) &&
    new RegExp(createBoundaryRegexFilter(site.domain), 'i').test(tab.url)
  );
  if (hasAllowException) return { status: 'allow-exception' };

  const existing = sites.find(site => site.domain === domain && site.ruleType !== 'allow');
  if (!existing) {
    sites.push({ id: crypto.randomUUID(), domain, enabled: true, schedule: null });
    await setBlockedSites(sites);
  } else if (!existing.enabled || existing.schedule) {
    existing.enabled = true;
    existing.schedule = null;
    await setBlockedSites(sites);
  }
  await syncRules();

  // The block is saved even if the tab is closed or moves while rules are updated.
  const currentTab = await chrome.tabs.get(tabId).catch(() => null);
  if (currentTab?.active && currentTab.url === tab.url &&
      (!currentTab.pendingUrl || currentTab.pendingUrl === tab.url)) {
    await chrome.tabs.update(tabId, { url: getBlockedPageUrl(domain, tab.url) });
  }
  return { status: 'success' };
}

function getBlockedPageUrl(domain, originalUrl) {
  return chrome.runtime.getURL(`blocked/blocked.html?site=${encodeURIComponent(domain)}&url=${originalUrl}`);
}

async function logBlockEvent(domain) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const key = `stats_${dateStr}`; // daily bucket
  const result = await chrome.storage.local.get(key);
  const day = result[key] || {};
  day[domain] = (day[domain] || 0) + 1;
  await chrome.storage.local.set({ [key]: day });
}

async function handleBypass(domain) {
  // Use a deterministic but high-range ID based on domain hash or just track it
  const { bypassRules = {} } = await chrome.storage.local.get('bypassRules');
  
  // If already bypassed, clear the old one first to reset the timer
  if (bypassRules[domain]) {
    await removeBypassRule(domain);
  }

  const ruleId = 1000 + Math.floor(Math.random() * 9000); 
  
  const bypassRule = {
    id: ruleId,
    priority: 10, 
    action: { type: 'allow' },
    condition: {
      regexFilter: createBoundaryRegexFilter(domain),
      resourceTypes: ['main_frame']
    }
  };

  await chrome.declarativeNetRequest.updateDynamicRules({
    addRules: [bypassRule]
  });

  // Schedule removal after configured minutes
  const duration = await getBypassDuration();
  const alarmName = `bypass_${domain}`;
  await chrome.alarms.create(alarmName, { delayInMinutes: duration });
  
  bypassRules[domain] = ruleId;
  await chrome.storage.local.set({ bypassRules });
}

async function removeBypassRule(domain) {
  const { bypassRules = {} } = await chrome.storage.local.get('bypassRules');
  const ruleId = bypassRules[domain];
  
  if (ruleId) {
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [ruleId]
    });
    delete bypassRules[domain];
    await chrome.storage.local.set({ bypassRules });
  }
}

export async function startFocusSession(duration) {
  const startTime = Date.now();
  await setFocusMode(startTime, duration);
  await chrome.alarms.create('focusTimer', { delayInMinutes: duration });
  await syncRules();
}

export async function stopFocusSession() {
  await clearFocusMode();
  await chrome.alarms.clear('focusTimer');
  await syncRules();
}

export function syncRules() {
  const sync = pendingRuleSync.then(updateRules);
  pendingRuleSync = sync.catch(() => {});
  return sync;
}

async function updateRules() {
  const blockedSites = await getBlockedSites();
  const focusMode = await getFocusMode();
  const now = new Date();
  
  let sitesToBlock = [];

  if (focusMode) {
    // Nuclear Option: All user boundaries + all preset categories
    const nuclearDomains = new Set([
      ...blockedSites.map(s => s.domain),
      ...Object.values(PRESET_CATEGORIES).flat()
    ]);
    sitesToBlock = Array.from(nuclearDomains).map(domain => ({ domain }));
  } else {
    sitesToBlock = blockedSites.filter(site => isBoundaryActive(site, now));
  }

  const rules = sitesToBlock.map((site, index) => {
    const id = index + 1;
    const isAllowException = site.ruleType === 'allow';
    const redirectUrl = getBlockedPageUrl(site.domain, '\\0');
    
    return {
      id,
      priority: isAllowException ? 2 : 1,
      action: isAllowException ? { type: 'allow' } : {
        type: 'redirect',
        redirect: { regexSubstitution: redirectUrl },
      },
      condition: {
        regexFilter: createBoundaryRegexFilter(site.domain),
        resourceTypes: ['main_frame']
      }
    };
  });

  const existingRules = await chrome.declarativeNetRequest.getDynamicRules();
  // Only remove rules in our standard range (1-999)
  const removeRuleIds = existingRules
    .map(rule => rule.id)
    .filter(id => id < 1000);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds,
    addRules: rules
  });

  await scheduleNextSync();
}

function isBoundaryActive(site, now) {
  return site.enabled && isScheduleActive(site.schedule, now.getDay(), now.getHours() * 60 + now.getMinutes());
}

/**
 * Converts a boundary such as facebook.com/messages into a main-frame matcher.
 * A path boundary also includes its nested routes and query/hash variants.
 *
 * @param {string} boundary A hostname, optionally followed by a path.
 * @return {string} A declarativeNetRequest regular expression.
 */
export function createBoundaryRegexFilter(boundary) {
  const pathStart = boundary.indexOf('/');
  const hostname = pathStart === -1 ? boundary : boundary.slice(0, pathStart);
  const path = pathStart === -1 ? '' : boundary.slice(pathStart);
  const escapedHostname = hostname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedPath = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pathSuffix = path ? `${escapedPath}(?:[/?#].*)?` : '(?:[/?#].*)?';

  return `^https?://(?:[^/]*\\.)?${escapedHostname}${pathSuffix}$`;
}

async function scheduleNextSync() {
  const blockedSites = await getBlockedSites();
  const focusMode = await getFocusMode();
  
  // If focusMode is active, it runs for a fixed duration.
  // The alarm 'focusTimer' is already scheduled to end the focus session.
  if (focusMode) return;

  const now = new Date();
  let nextTransition = null;

  blockedSites.forEach(site => {
    if (!site.enabled || !site.schedule) return;
    
    const candidates = getCandidateDates(site.schedule, now);
    candidates.forEach(date => {
      if (!nextTransition || date < nextTransition) {
        nextTransition = date;
      }
    });
  });

  // Calculate delay in minutes
  let delayInMinutes = 60; // default safety fallback: check in 1 hour
  
  if (nextTransition) {
    const diffMs = nextTransition.getTime() - now.getTime();
    const diffMins = Math.max(1, Math.ceil(diffMs / (60 * 1000)));
    // Cap at 60 minutes for safety/timezone drift guard
    delayInMinutes = Math.min(diffMins, 60);
  }

  // Reschedule the 'checkSchedule' alarm
  await chrome.alarms.clear('checkSchedule');
  await chrome.alarms.create('checkSchedule', {
    delayInMinutes: delayInMinutes
  });
}

function getCandidateDates(schedule, now) {
  const candidates = [];

  for (let offset = 0; offset <= 7; offset++) {
    const baseDate = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    
    // Candidate 1: startMinutes
    const dateStart = new Date(baseDate);
    dateStart.setHours(Math.floor(schedule.startMinutes / 60), schedule.startMinutes % 60, 0, 0);
    if (dateStart > now) {
      candidates.push(dateStart);
    }
    
    // Candidate 2: endMinutes
    const dateEnd = new Date(baseDate);
    dateEnd.setHours(Math.floor(schedule.endMinutes / 60), schedule.endMinutes % 60, 0, 0);
    if (dateEnd > now) {
      candidates.push(dateEnd);
    }
  }
  return candidates;
}

// Run syncRules on startup
chrome.runtime.onStartup.addListener(async () => {
  await syncRules();
});

// Run immediately on service worker evaluation
syncRules().catch(console.error);
