import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getAllRecentCallLogsAsync,
  getCallLogsForNumbersAsync,
  isNativeCallLogAvailable,
} from '../../modules/zyro-sim-manager';
import { normalizePhone } from './contactsHelper';

const DEMO_CONTACTS_STORAGE_KEY = 'zyro_demo_contacts_v1';
const CALLS_CACHE_TTL_MS = 30000;

let cachedProductionCalls = null;
let cachedProductionAt = 0;
let inFlightProductionPromise = null;

/**
 * Returns cached recent calls synchronously so tabs and profiles render without empty-state flicker.
 */
export function getCachedRecentCallsSnapshot({ demoMode = false } = {}) {
  if (demoMode || !isNativeCallLogAvailable()) {
    return {
      hydrated: true,
      mode: 'demo',
      permissionGranted: true,
      calls: DEMO_RECENT_CALLS,
    };
  }
  if (cachedProductionCalls) {
    return {
      ...cachedProductionCalls,
      hydrated: true,
    };
  }
  return {
    hydrated: false,
    mode: 'production',
    permissionGranted: true,
    calls: [],
  };
}

/**
 * Clears the cached call history so the next load fetches fresh records from Android CallLog.
 */
export function invalidateRecentCallsCache() {
  cachedProductionCalls = null;
  cachedProductionAt = 0;
}

/**
 * Demo/sample recent calls including both saved demo contacts and unsaved/unknown numbers.
 */
export const DEMO_RECENT_CALLS = [
  {
    id: '1',
    name: 'Aarav Sharma',
    number: '+91 98765 43210',
    type: 'incoming',
    dateGroup: 'Today',
    time: '10:42 AM',
    duration: '4m 18s',
    sim: 1,
    isHd: true,
  },
  {
    id: '2',
    name: 'Priya Nair',
    number: '+91 98111 22334',
    type: 'missed',
    dateGroup: 'Today',
    time: '9:15 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '3',
    name: 'Kabir Mehta',
    number: '+91 98220 44556',
    type: 'outgoing',
    dateGroup: 'Today',
    time: '8:05 AM',
    duration: '1m 42s',
    sim: 2,
    isHd: true,
  },
  {
    id: '4',
    name: 'Rohan Verma',
    number: '+91 97654 11223',
    type: 'outgoing',
    dateGroup: 'Yesterday',
    time: '7:30 PM',
    duration: '12m 05s',
    sim: 1,
    isHd: true,
  },
  {
    id: '5',
    name: 'Meera Kapoor',
    number: '+91 99887 66554',
    type: 'incoming',
    dateGroup: 'Yesterday',
    time: '3:18 PM',
    duration: '2m 50s',
    sim: 2,
    isHd: false,
  },
  {
    id: '6',
    name: '+91 90210 55443',
    number: '+91 90210 55443',
    type: 'missed',
    dateGroup: 'Yesterday',
    time: '11:12 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '7',
    name: 'Vikram Patel',
    number: '+91 98980 12345',
    type: 'incoming',
    dateGroup: '26 Nov 2026',
    time: '6:40 PM',
    duration: '6m 12s',
    sim: 1,
    isHd: true,
  },
  {
    id: '8',
    name: 'Sneha Kulkarni',
    number: '+91 97300 99881',
    type: 'outgoing',
    dateGroup: '26 Nov 2026',
    time: '1:25 PM',
    duration: '3m 04s',
    sim: 2,
    isHd: false,
  },
];

/**
 * Saved demo contacts directory (Priya Nair & +91 90210 55443 are intentionally left unsaved
 * so Demo mode tests both View Contact and Add Contact cleanly).
 */
export const DEFAULT_DEMO_CONTACTS = [
  { id: 'demo-c1', name: 'Aarav Sharma', number: '+91 98765 43210' },
  { id: 'demo-c3', name: 'Kabir Mehta', number: '+91 98220 44556' },
  { id: 'demo-c4', name: 'Rohan Verma', number: '+91 97654 11223' },
  { id: 'demo-c5', name: 'Meera Kapoor', number: '+91 99887 66554' },
  { id: 'demo-c7', name: 'Vikram Patel', number: '+91 98980 12345' },
  { id: 'demo-c8', name: 'Sneha Kulkarni', number: '+91 97300 99881' },
].map((item) => {
  const { digits, localDigits } = normalizePhone(item.number);
  return {
    id: item.id,
    name: item.name,
    imageUri: null,
    isFavourite: false,
    isDemoContact: true,
    phones: [
      {
        id: `${item.id}_p`,
        label: 'mobile',
        number: item.number,
        digits,
        localDigits,
      },
    ],
  };
});

export async function loadDemoContacts() {
  try {
    const raw = await AsyncStorage.getItem(DEMO_CONTACTS_STORAGE_KEY);
    if (!raw) return DEFAULT_DEMO_CONTACTS;
    const savedExtra = JSON.parse(raw);
    if (!Array.isArray(savedExtra)) return DEFAULT_DEMO_CONTACTS;
    return [...DEFAULT_DEMO_CONTACTS, ...savedExtra];
  } catch {
    return DEFAULT_DEMO_CONTACTS;
  }
}

export async function saveDemoContact({ name, number, label = 'mobile' }) {
  const cleanName = String(name || '').trim();
  const cleanNumber = String(number || '').trim();
  if (!cleanName || !cleanNumber) return null;

  const { digits, localDigits } = normalizePhone(cleanNumber);
  const entry = {
    id: `demo-user-${Date.now()}`,
    name: cleanName,
    imageUri: null,
    isFavourite: false,
    isDemoContact: true,
    phones: [
      {
        id: `demo-p-${Date.now()}`,
        label,
        number: cleanNumber,
        digits,
        localDigits,
      },
    ],
  };

  try {
    const raw = await AsyncStorage.getItem(DEMO_CONTACTS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(existing) ? [...existing, entry] : [entry];
    await AsyncStorage.setItem(DEMO_CONTACTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Non-fatal in-memory return still works
  }
  return entry;
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDateGroup(timestampMs) {
  const d = new Date(Number(timestampMs));
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterdayStart = todayStart - 86400000;
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

  if (targetStart >= todayStart) return 'Today';
  if (targetStart >= yesterdayStart) return 'Yesterday';
  const day = String(d.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[d.getMonth()] || '';
  return `${day} ${month} ${d.getFullYear()}`;
}

function formatShortTime(timestampMs) {
  const d = new Date(Number(timestampMs));
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${meridiem}`;
}

function formatHumanDuration(durationSeconds) {
  const sec = Number(durationSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  if (mins > 0) return `${mins}m ${String(rem).padStart(2, '0')}s`;
  return `${rem}s`;
}

export function formatCallTimestamp(timestampMs) {
  if (!timestampMs || Number.isNaN(Number(timestampMs))) return '';
  const date = new Date(Number(timestampMs));
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()] || '';
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  const hh = String(hours).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${minutes} ${meridiem}`;
}

export function formatCallDurationClock(durationSeconds) {
  const sec = Number(durationSeconds);
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function formatDemoDurationToClock(durationText) {
  if (!durationText || typeof durationText !== 'string') return '';
  const minMatch = durationText.match(/(\d+)\s*m/i);
  const secMatch = durationText.match(/(\d+)\s*s/i);
  if (!minMatch && !secMatch) return durationText;
  const mins = minMatch ? Number(minMatch[1]) : 0;
  const secs = secMatch ? Number(secMatch[1]) : 0;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Builds indexed O(1) contact maps supporting multiple numbers per contact and full/local normalization.
 */
export function buildContactMatchLookup(contacts = []) {
  const byId = new Map();
  const byExactDigits = new Map();
  const byLocalDigits = new Map();

  for (const contact of contacts || []) {
    if (!contact?.id) continue;
    byId.set(contact.id, contact);

    for (const phone of contact.phones || []) {
      const normalized = normalizePhone(phone?.number || '');
      if (normalized.isCountryCodeOnly) continue;
      const exact = phone?.digits || normalized.digits;
      const local = phone?.localDigits || normalized.localDigits;
      if (exact && !byExactDigits.has(exact)) {
        byExactDigits.set(exact, contact);
      }
      if (local && !byLocalDigits.has(local)) {
        byLocalDigits.set(local, contact);
      }
    }
  }

  return { byId, byExactDigits, byLocalDigits };
}

/**
 * Matches a call-log entry strictly against saved contacts in the lookup.
 * Never treats cached caller-ID display names or unknown numbers as saved contacts,
 * and returns null when contact verification permission is unavailable.
 */
export function matchCallToSavedContact(
  call,
  lookup,
  canVerifyContacts = true
) {
  if (!canVerifyContacts || !call || !lookup) return null;

  if (call.contactId && lookup.byId.has(call.contactId)) {
    return lookup.byId.get(call.contactId);
  }

  const { digits, localDigits, isCountryCodeOnly } = normalizePhone(
    call.number || ''
  );
  if ((!digits && !localDigits) || isCountryCodeOnly) return null;

  if (digits && lookup.byExactDigits.has(digits)) {
    return lookup.byExactDigits.get(digits);
  }
  if (localDigits && lookup.byLocalDigits.has(localDigits)) {
    return lookup.byLocalDigits.get(localDigits);
  }
  return null;
}

/**
 * Loads all Recent Calls for Production mode (Android CallLog) or Demo mode fallback,
 * using a short-lived in-memory cache and in-flight deduplication across tabs.
 */
export async function loadAllRecentCalls({
  demoMode = false,
  limit = 150,
  forceRefresh = false,
} = {}) {
  if (!demoMode && isNativeCallLogAvailable()) {
    const now = Date.now();
    if (
      !forceRefresh &&
      cachedProductionCalls &&
      now - cachedProductionAt < CALLS_CACHE_TTL_MS
    ) {
      return cachedProductionCalls;
    }

    if (!forceRefresh && inFlightProductionPromise) {
      return inFlightProductionPromise;
    }

    const fetchPromise = (async () => {
      const res = await getAllRecentCallLogsAsync(limit);
      let result;
      if (res.supported && res.permissionGranted) {
        result = {
          mode: 'production',
          permissionGranted: true,
          calls: res.calls.map((c) => {
            const num = (c.number || '').trim();
            const label = (c.cachedName || '').trim() || num || 'Unknown';
            return {
              id: String(c.id),
              name: label,
              number: num,
              type: c.type || 'incoming',
              dateGroup: formatDateGroup(c.timestamp),
              time: formatShortTime(c.timestamp),
              timestamp: c.timestamp,
              duration:
                c.type === 'missed'
                  ? ''
                  : formatHumanDuration(c.durationSeconds),
              durationSeconds: c.durationSeconds || 0,
              sim: c.sim || null,
              isHd: false,
            };
          }),
        };
      } else if (res.supported && !res.permissionGranted) {
        result = {
          mode: 'production',
          permissionGranted: false,
          calls: [],
        };
      } else {
        result = {
          mode: 'demo',
          permissionGranted: true,
          calls: DEMO_RECENT_CALLS,
        };
      }

      cachedProductionCalls = result;
      cachedProductionAt = Date.now();
      return result;
    })();

    inFlightProductionPromise = fetchPromise;
    try {
      return await fetchPromise;
    } finally {
      if (inFlightProductionPromise === fetchPromise) {
        inFlightProductionPromise = null;
      }
    }
  }

  return {
    mode: 'demo',
    permissionGranted: true,
    calls: DEMO_RECENT_CALLS,
  };
}

/**
 * Synchronously filters any already-cached Recent Calls for a specific contact so the
 * Contact Profile renders immediately on frame 1 without layout pop-in.
 */
export function getCachedContactRecentCallsSnapshot(
  contactId,
  phones = [],
  { demoMode = false } = {}
) {
  const snapshot = getCachedRecentCallsSnapshot({ demoMode });
  if (!snapshot.hydrated) {
    return null;
  }

  const targetKeys = new Set(
    (phones || [])
      .map((p) => {
        const { digits, localDigits } = normalizePhone(p?.number || '');
        return localDigits || digits;
      })
      .filter(Boolean)
  );

  const matched = (snapshot.calls || [])
    .filter((entry) => {
      if (contactId && entry.contactId && entry.contactId === contactId) {
        return true;
      }
      const { digits, localDigits } = normalizePhone(entry.number || '');
      const key = localDigits || digits;
      return key ? targetKeys.has(key) : false;
    })
    .slice(0, 20)
    .map((entry) => ({
      id: `${snapshot.mode === 'demo' ? 'demo' : 'native'}-${entry.id}`,
      type: entry.type || 'incoming',
      number: entry.number || '',
      dateTimeLabel:
        entry.timestamp && !Number.isNaN(Number(entry.timestamp))
          ? formatCallTimestamp(entry.timestamp)
          : `${entry.dateGroup || 'Recent'}, ${entry.time || ''}`.trim(),
      simLabel: entry.sim ? `SIM ${entry.sim}` : 'SIM 1',
      durationLabel:
        entry.type === 'missed'
          ? ''
          : typeof entry.durationSeconds === 'number' && entry.durationSeconds > 0
            ? formatCallDurationClock(entry.durationSeconds)
            : formatDemoDurationToClock(entry.duration),
    }));

  return {
    source: snapshot.permissionGranted
      ? snapshot.mode === 'demo'
        ? 'demo'
        : 'native'
      : 'permission-needed',
    permissionGranted: snapshot.permissionGranted,
    calls: matched,
  };
}

/**
 * Loads Recent Calls for a specific contact or phone number.
 */
export async function loadContactRecentCalls(
  contactId,
  phones = [],
  { demoMode = false } = {}
) {
  const rawNumbers = (phones || []).map((p) => p?.number).filter(Boolean);
  const targetKeys = new Set(
    rawNumbers
      .map((n) => {
        const { digits, localDigits } = normalizePhone(n);
        return localDigits || digits;
      })
      .filter(Boolean)
  );

  if (!demoMode && isNativeCallLogAvailable() && rawNumbers.length > 0) {
    const nativeRes = await getCallLogsForNumbersAsync(rawNumbers, 20);
    if (nativeRes.supported && nativeRes.permissionGranted) {
      return {
        source: 'native',
        permissionGranted: true,
        calls: nativeRes.calls.map((c) => ({
          id: String(c.id),
          type: c.type || 'incoming',
          number: c.number || rawNumbers[0] || '',
          dateTimeLabel: formatCallTimestamp(c.timestamp),
          simLabel: c.sim ? `SIM ${c.sim}` : 'SIM 1',
          durationLabel:
            c.type === 'missed'
              ? ''
              : formatCallDurationClock(c.durationSeconds),
        })),
      };
    }

    if (nativeRes.supported && !nativeRes.permissionGranted) {
      return {
        source: 'permission-needed',
        permissionGranted: false,
        calls: [],
      };
    }
  }

  const demoMatches = DEMO_RECENT_CALLS.filter((entry) => {
    if (contactId && entry.contactId && entry.contactId === contactId) {
      return true;
    }
    const { digits, localDigits } = normalizePhone(entry.number || '');
    const key = localDigits || digits;
    return key ? targetKeys.has(key) : false;
  }).map((entry) => ({
    id: `demo-${entry.id}`,
    type: entry.type || 'incoming',
    number: entry.number,
    dateTimeLabel: `${entry.dateGroup}, ${entry.time}`,
    simLabel: entry.sim ? `SIM ${entry.sim}` : 'SIM 1',
    durationLabel:
      entry.type === 'missed'
        ? ''
        : formatDemoDurationToClock(entry.duration),
  }));

  return {
    source: 'demo',
    permissionGranted: true,
    calls: demoMatches,
  };
}
