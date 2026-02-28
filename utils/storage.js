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
