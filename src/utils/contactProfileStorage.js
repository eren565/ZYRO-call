import AsyncStorage from '@react-native-async-storage/async-storage';
import { normalizePhone } from './contactsHelper';

export const CONTACT_PROFILE_STORAGE_KEY = 'zyro_contact_profiles_v1';

export const CONTACT_RINGTONES = [
  { id: 'default', label: 'Default Ringtone', description: 'Use system/ZYRO default tone' },
  { id: 'zyro-chime', label: 'ZYRO Horizon', description: 'Crisp cyan chime' },
  { id: 'soft-bell', label: 'Soft Glass Bell', description: 'Gentle acoustic ring' },
  { id: 'digital-pulse', label: 'Digital Pulse', description: 'Modern synth cadence' },
  { id: 'classic-ring', label: 'Classic Ring', description: 'Traditional telephone ring' },
  { id: 'silent', label: 'Silent', description: 'No ringtone for this contact' },
];

const DEFAULT_PROFILE_RECORD = {
  background: null, // { uri: string, type: 'image' | 'video', updatedAt: number }
  preferredSimSubscriptionId: null,
  blocked: false,
  note: '',
  ringtoneId: 'default',
  numberKeys: [],
};

let cachedStore = null;
let inFlightStorePromise = null;
const listeners = new Set();

function notifyListeners(store) {
  for (const listener of listeners) {
    try {
      listener(store);
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

export function buildContactProfileStorageKey(contactId, fallbackNumber = '') {
  if (contactId && typeof contactId === 'string' && contactId.trim()) {
    return `id:${contactId.trim()}`;
  }
  const { digits, localDigits } = normalizePhone(fallbackNumber || '');
  const key = localDigits || digits;
  return key ? `num:${key}` : '';
}

function normalizeRecord(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROFILE_RECORD };
  }
  const bg =
    raw.background &&
    typeof raw.background === 'object' &&
    typeof raw.background.uri === 'string' &&
    raw.background.uri.trim().length > 0 &&
    (raw.background.type === 'image' || raw.background.type === 'video')
      ? {
          uri: raw.background.uri,
          type: raw.background.type,
          updatedAt: Number(raw.background.updatedAt) || Date.now(),
        }
      : null;

  return {
    background: bg,
    preferredSimSubscriptionId:
      typeof raw.preferredSimSubscriptionId === 'number'
        ? raw.preferredSimSubscriptionId
        : null,
    blocked: Boolean(raw.blocked),
    note: typeof raw.note === 'string' ? raw.note : '',
    ringtoneId:
      typeof raw.ringtoneId === 'string' &&
      CONTACT_RINGTONES.some((r) => r.id === raw.ringtoneId)
        ? raw.ringtoneId
        : 'default',
    numberKeys: Array.isArray(raw.numberKeys)
      ? Array.from(
          new Set(
            raw.numberKeys.filter((k) => typeof k === 'string' && k.length > 0)
          )
        )
      : [],
  };
}

async function loadAllProfileRecords() {
  if (cachedStore) return cachedStore;
  if (inFlightStorePromise) return inFlightStorePromise;

  inFlightStorePromise = AsyncStorage.getItem(CONTACT_PROFILE_STORAGE_KEY)
    .then((raw) => {
      if (!raw) {
        cachedStore = {};
        return cachedStore;
      }
      const parsed = JSON.parse(raw);
      const clean = {};
      if (parsed && typeof parsed === 'object') {
        for (const [key, val] of Object.entries(parsed)) {
          clean[key] = normalizeRecord(val);
        }
      }
      cachedStore = clean;
      return cachedStore;
    })
    .catch(() => {
      cachedStore = {};
      return cachedStore;
    })
    .finally(() => {
      inFlightStorePromise = null;
    });

  return inFlightStorePromise;
}

export function getCachedAllContactProfiles() {
  return cachedStore || {};
}

export async function loadAllContactProfiles() {
  return loadAllProfileRecords();
}

/**
 * Matches a contact's profile preferences stably by contactId first, then by normalized phone number.
 */
export function findContactProfileRecord(
  { contactId = '', number = '', phones = [] } = {},
  store = cachedStore || {}
) {
  if (!store || typeof store !== 'object') {
    return { storageKey: buildContactProfileStorageKey(contactId, number), record: { ...DEFAULT_PROFILE_RECORD } };
  }

  if (contactId && typeof contactId === 'string' && contactId.trim()) {
    const idKey = `id:${contactId.trim()}`;
    if (store[idKey]) {
      return { storageKey: idKey, record: store[idKey] };
    }
  }

  const candidateKeys = new Set();
  for (const raw of [number, ...(phones || []).map((p) => p?.number)]) {
    if (!raw) continue;
    const { digits, localDigits } = normalizePhone(raw);
    const k = localDigits || digits;
    if (k) candidateKeys.add(k);
  }

  for (const key of candidateKeys) {
    const numKey = `num:${key}`;
    if (store[numKey]) {
      return { storageKey: numKey, record: store[numKey] };
    }
  }

  for (const [entryKey, record] of Object.entries(store)) {
    if (!record || !Array.isArray(record.numberKeys)) continue;
    if (record.numberKeys.some((nk) => candidateKeys.has(nk))) {
      return { storageKey: entryKey, record };
    }
  }

  return {
    storageKey: buildContactProfileStorageKey(contactId, number || phones?.[0]?.number || ''),
    record: { ...DEFAULT_PROFILE_RECORD },
  };
}

export function getCachedContactProfilePrefs(storageKey) {
  if (!storageKey || !cachedStore) return { ...DEFAULT_PROFILE_RECORD };
  return cachedStore[storageKey] || { ...DEFAULT_PROFILE_RECORD };
}

export async function loadContactProfilePrefs(storageKey) {
  if (!storageKey) return { ...DEFAULT_PROFILE_RECORD };
  const store = await loadAllProfileRecords();
  return store[storageKey] || { ...DEFAULT_PROFILE_RECORD };
}

export async function updateContactProfilePrefs(storageKey, partial) {
  if (!storageKey) return { ...DEFAULT_PROFILE_RECORD };
  const store = await loadAllProfileRecords();
  const prev = store[storageKey] || { ...DEFAULT_PROFILE_RECORD };
  const nextRecord = normalizeRecord({ ...prev, ...partial });
  const nextStore = { ...store, [storageKey]: nextRecord };
  cachedStore = nextStore;
  await AsyncStorage.setItem(
    CONTACT_PROFILE_STORAGE_KEY,
    JSON.stringify(nextStore)
  );
  notifyListeners(nextStore);
  return nextRecord;
}

export function subscribeContactProfilePrefs(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
