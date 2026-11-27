// utils/storage.js
export const DEFAULT_BLOCKED_SITES = [
  { 
    id: 'reddit', 
    domain: 'reddit.com', 
    enabled: true,
    schedule: {
      days: [1, 2, 3, 4, 5], // Mon-Fri
      startMinutes: 540,      // 9:00 AM
      endMinutes: 1020        // 5:00 PM
    }
  },
  { 
    id: 'linkedin', 
    domain: 'linkedin.com', 
    enabled: true,
    schedule: {
      days: [1, 2, 3, 4, 5], // Mon-Fri
      startMinutes: 540,      // 9:00 AM
      endMinutes: 1020        // 5:00 PM
    }
  }
];

export async function getBlockedSites() {
  const result = await chrome.storage.sync.get('blockedSites');
  return result.blockedSites || [];
}

export async function setBlockedSites(sites) {
  await chrome.storage.sync.set({ blockedSites: sites });
}

export function getSiteBoundary(url) {
  try {
    const page = new URL(url);
    if (!['http:', 'https:'].includes(page.protocol)) return null;
    return page.host.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export async function isSiteBlocked(domain) {
  const sites = await getBlockedSites();
  return sites.some(site => site.domain === domain);
}

export const PRESET_CATEGORIES = {
  social: ['facebook.com', 'x.com', 'instagram.com', 'tiktok.com', 'linkedin.com'],
  entertainment: ['youtube.com', 'netflix.com', 'twitch.tv', 'disneyplus.com'],
  news: ['reddit.com', 'cnn.com', 'bbc.com', 'nytimes.com', 'theguardian.com'],
  porn: ['pornhub.com', 'xvideos.com', 'xnxx.com', 'redtube.com'] // Basic illustrative set
};

export async function applyPreset(categoryId) {
  const domains = PRESET_CATEGORIES[categoryId];
  if (!domains) return;

  const sites = await getBlockedSites();
  const defaultSchedule = await getDefaultSchedule();
  let addedCount = 0;

  domains.forEach(domain => {
    if (!sites.some(s => s.domain === domain)) {
      sites.push({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        domain: domain,
        enabled: true,
        schedule: defaultSchedule
      });
      addedCount++;
    }
  });

  if (addedCount > 0) {
    await setBlockedSites(sites);
  }
  return addedCount;
}

export const STANDARD_SCHEDULE = {
  days: [1, 2, 3, 4, 5], // Mon-Fri
  startMinutes: 540,      // 9:00 AM
  endMinutes: 1020        // 5:00 PM
};

export const DEFAULT_BYPASS_DURATION = 15; // minutes

export async function getDefaultSchedule() {
  const result = await chrome.storage.sync.get('defaultSchedule');
  return result.defaultSchedule || STANDARD_SCHEDULE;
}

export async function setDefaultSchedule(schedule) {
  await chrome.storage.sync.set({ defaultSchedule: schedule });
}

export async function getBypassDuration() {
  const result = await chrome.storage.sync.get('bypassDuration');
  return result.bypassDuration || DEFAULT_BYPASS_DURATION;
}

export async function setBypassDuration(minutes) {
  await chrome.storage.sync.set({ bypassDuration: parseInt(minutes) });
}
export function isScheduleActive(schedule, currentDay, currentMinutes) {
  if (!schedule) return true;

  const { days = [], startMinutes, endMinutes } = schedule;
  if (!days.includes(currentDay) && !days.includes((currentDay + 6) % 7)) {
    return false;
  }

  // start === end intentionally means inactive window
  if (startMinutes === endMinutes) {
    return false;
  }

  // Same-day schedule (e.g. 9:00 -> 17:00)
  if (startMinutes < endMinutes) {
    return days.includes(currentDay) &&
      currentMinutes >= startMinutes &&
      currentMinutes < endMinutes;
  }

  // Overnight schedule (e.g. 20:00 -> 01:00)
  // Active either late on selected day OR early on following day.
  const previousDay = (currentDay + 6) % 7;
  const lateWindowMatch = days.includes(currentDay) && currentMinutes >= startMinutes;
  const earlyWindowMatch = days.includes(previousDay) && currentMinutes < endMinutes;

  return lateWindowMatch || earlyWindowMatch;
}

export function timeStringToMinutes(timeStr) {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + (minutes || 0);
}

export function minutesToTimeString(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60).toString().padStart(2, '0');
  const minutes = (totalMinutes % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

export async function getTheme() {
  const result = await chrome.storage.sync.get('theme');
  return result.theme || 'system';
}

export async function setTheme(theme) {
  await chrome.storage.sync.set({ theme });
}

export async function getFocusMode() {
  const result = await chrome.storage.local.get('focusMode');
  return result.focusMode || null;
}

export async function setFocusMode(startTime, duration) {
  await chrome.storage.local.set({ 
    focusMode: { startTime, duration } 
  });
}

export async function clearFocusMode() {
  await chrome.storage.local.remove('focusMode');
}

export const DEFAULT_BREATHING_DURATION = 15; // seconds

export async function getBreathingDuration() {
  const result = await chrome.storage.sync.get('breathingDuration');
  return typeof result.breathingDuration !== 'undefined' ? result.breathingDuration : DEFAULT_BREATHING_DURATION;
}

export async function setBreathingDuration(seconds) {
  await chrome.storage.sync.set({ breathingDuration: parseInt(seconds) });
}
