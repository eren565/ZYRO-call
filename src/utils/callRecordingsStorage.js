import AsyncStorage from '@react-native-async-storage/async-storage';
import { formatCallDurationClock, formatCallTimestamp } from './callHistoryHelper';
import { normalizePhone } from './contactsHelper';
import {
  checkFileExistsAsync,
  deleteLocalFileAsync,
  exportAudioToDownloadsAsync,
  getAudioDurationAsync,
  persistMediaFileAsync,
} from '../../modules/zyro-sim-manager';

export const CALL_RECORDINGS_STORAGE_KEY = 'zyro_call_recordings_v1';
export const DEMO_RECORDINGS_DELETED_KEY = 'zyro_demo_recordings_deleted_v1';

const DEMO_ASSET_1 = require('../../assets/demo_recordings/demo_call_1.wav');
const DEMO_ASSET_2 = require('../../assets/demo_recordings/demo_call_2.wav');
const DEMO_ASSET_3 = require('../../assets/demo_recordings/demo_call_3.wav');

const DEMO_RECORDINGS_SEED = [
  {
    id: 'demo-rec-vikram-1',
    contactId: 'demo-vikram',
    number: '+91 98980 12345',
    normalizedKey: '9898012345',
    callType: 'incoming',
    title: 'Incoming Call Recording',
    createdAt: new Date(2026, 10, 26, 18, 40, 0).getTime(),
    durationSeconds: 6,
    assetSource: DEMO_ASSET_1,
    mimeType: 'audio/wav',
    filename: 'Vikram_Patel_Incoming_26Nov2026.wav',
    simSlot: 1,
    isDemo: true,
  },
  {
    id: 'demo-rec-vikram-2',
    contactId: 'demo-vikram',
    number: '+91 98980 12345',
    normalizedKey: '9898012345',
    callType: 'outgoing',
    title: 'Outgoing Call Recording',
    createdAt: new Date(2026, 10, 25, 21, 15, 0).getTime(),
    durationSeconds: 5,
    assetSource: DEMO_ASSET_2,
    mimeType: 'audio/wav',
    filename: 'Vikram_Patel_Outgoing_25Nov2026.wav',
    simSlot: 1,
    isDemo: true,
  },
  {
    id: 'demo-rec-vikram-3',
    contactId: 'demo-vikram',
    number: '+91 98980 12345',
    normalizedKey: '9898012345',
    callType: 'incoming',
    title: 'Incoming Call Recording',
    createdAt: new Date(2026, 10, 24, 11, 22, 0).getTime(),
    durationSeconds: 4,
    assetSource: DEMO_ASSET_3,
    mimeType: 'audio/wav',
    filename: 'Vikram_Patel_Incoming_24Nov2026.wav',
    simSlot: 1,
    isDemo: true,
  },
  {
    id: 'demo-rec-priya-1',
    contactId: 'demo-priya',
    number: '+91 98111 22334',
    normalizedKey: '9811122334',
    callType: 'incoming',
    title: 'Incoming Call Recording',
    createdAt: new Date(2026, 10, 29, 9, 18, 0).getTime(),
    durationSeconds: 5,
    assetSource: DEMO_ASSET_2,
    mimeType: 'audio/wav',
    filename: 'Priya_Nair_Incoming_29Nov2026.wav',
    simSlot: 1,
    isDemo: true,
  },
  {
    id: 'demo-rec-aarav-1',
    contactId: 'demo-aarav',
    number: '+91 98765 43210',
    normalizedKey: '9876543210',
    callType: 'incoming',
    title: 'Incoming Call Recording',
    createdAt: new Date(2026, 10, 30, 10, 42, 0).getTime(),
    durationSeconds: 6,
    assetSource: DEMO_ASSET_1,
    mimeType: 'audio/wav',
    filename: 'Aarav_Sharma_Incoming_30Nov2026.wav',
    simSlot: 1,
    isDemo: true,
  },
];

let cachedProductionRecordings = null;
let inFlightLoadPromise = null;
const recordingsListeners = new Set();

function notifyRecordingsListeners() {
  for (const listener of recordingsListeners) {
    try {
      listener();
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

export function subscribeCallRecordings(listener) {
  recordingsListeners.add(listener);
  return () => {
    recordingsListeners.delete(listener);
  };
}

export function getDefaultRecordingLabel(callType) {
  if (callType === 'outgoing') return 'Outgoing Call Recording';
  if (callType === 'incoming') return 'Incoming Call Recording';
  return 'Call Recording';
}

export function buildRecordingPhoneKey(rawNumber = '') {
  const { digits, localDigits } = normalizePhone(rawNumber || '');
  return localDigits || digits || '';
}

function normalizeRecordingEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const hasUri = typeof raw.uri === 'string' && raw.uri.trim().length > 0;
  const hasAsset = typeof raw.assetSource === 'number';
  if (!hasUri && !hasAsset) return null;

  const callType =
    raw.callType === 'outgoing' || raw.callType === 'incoming'
      ? raw.callType
      : 'other';
  const createdAt = Number(raw.createdAt) || Date.now();
  const normalizedKey =
    (typeof raw.normalizedKey === 'string' && raw.normalizedKey) ||
    buildRecordingPhoneKey(raw.number || '');

  return {
    id: String(raw.id || `rec_${createdAt}`),
    contactId: typeof raw.contactId === 'string' ? raw.contactId.trim() : '',
    number: typeof raw.number === 'string' ? raw.number.trim() : '',
    normalizedKey,
    callType,
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : getDefaultRecordingLabel(callType),
    createdAt,
    dateTimeLabel: formatCallTimestamp(createdAt),
    durationSeconds: Math.max(0, Number(raw.durationSeconds) || 0),
    durationLabel: formatCallDurationClock(Math.max(1, Math.round(Number(raw.durationSeconds) || 0))),
    uri: hasUri ? raw.uri.trim() : '',
    assetSource: hasAsset ? raw.assetSource : null,
    mimeType: typeof raw.mimeType === 'string' && raw.mimeType ? raw.mimeType : 'audio/mp4',
    filename:
      typeof raw.filename === 'string' && raw.filename.trim()
        ? raw.filename.trim()
        : `ZYRO_Recording_${createdAt}.m4a`,
    sizeBytes: Number(raw.sizeBytes) || 0,
    simSlot: typeof raw.simSlot === 'number' ? raw.simSlot : 1,
    isDemo: Boolean(raw.isDemo),
  };
}

async function readProductionRecordingsStore() {
  if (cachedProductionRecordings) return cachedProductionRecordings;
  if (inFlightLoadPromise) return inFlightLoadPromise;

  inFlightLoadPromise = AsyncStorage.getItem(CALL_RECORDINGS_STORAGE_KEY)
    .then((raw) => {
      if (!raw) {
        cachedProductionRecordings = [];
        return cachedProductionRecordings;
      }
      const parsed = JSON.parse(raw);
      const normalized = Array.isArray(parsed)
        ? parsed
            .map(normalizeRecordingEntry)
            .filter((item) => item && !item.isDemo)
        : [];
      cachedProductionRecordings = normalized;
      return cachedProductionRecordings;
    })
    .catch(() => {
      cachedProductionRecordings = [];
      return cachedProductionRecordings;
    })
    .finally(() => {
      inFlightLoadPromise = null;
    });

  return inFlightLoadPromise;
}

async function writeProductionRecordingsStore(nextList) {
  cachedProductionRecordings = nextList;
  await AsyncStorage.setItem(CALL_RECORDINGS_STORAGE_KEY, JSON.stringify(nextList));
  notifyRecordingsListeners();
}

async function readDeletedDemoIds() {
  try {
    const raw = await AsyncStorage.getItem(DEMO_RECORDINGS_DELETED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function getCachedContactRecordingsSnapshot({
  contactId = '',
  phones = [],
  fallbackNumber = '',
  demoMode = false,
} = {}) {
  const sourceList = demoMode
    ? DEMO_RECORDINGS_SEED.map(normalizeRecordingEntry).filter(Boolean)
    : cachedProductionRecordings || [];

  return filterRecordingsForContact(sourceList, {
    contactId,
    phones,
    fallbackNumber,
    demoMode,
  });
}

/**
 * Pure filter that isolates recordings strictly to the specified contactId or normalized phone numbers.
 */
export function filterRecordingsForContact(
  allRecordings = [],
  { contactId = '', phones = [], fallbackNumber = '', demoMode = false } = {}
) {
  const cleanContactId = typeof contactId === 'string' ? contactId.trim() : '';
  const targetKeys = new Set();
  for (const candidate of [fallbackNumber, ...(phones || []).map((p) => p?.number)]) {
    const key = buildRecordingPhoneKey(candidate);
    if (key) targetKeys.add(key);
  }

  return (allRecordings || [])
    .filter((entry) => {
      if (!entry) return false;
      if (!demoMode && entry.isDemo) return false;
      if (cleanContactId && entry.contactId && entry.contactId === cleanContactId) {
        return true;
      }
      if (entry.normalizedKey && targetKeys.has(entry.normalizedKey)) {
        return true;
      }
      return false;
    })
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

/**
 * Loads recordings belonging exclusively to the specified contact.
 * In Production mode, validates local file availability and never injects demo recordings.
 */
export async function loadRecordingsForContact({
  contactId = '',
  phones = [],
  fallbackNumber = '',
  demoMode = false,
} = {}) {
  if (demoMode) {
    const deletedSet = await readDeletedDemoIds();
    const demoNormalized = DEMO_RECORDINGS_SEED.map(normalizeRecordingEntry).filter(
      (item) => item && !deletedSet.has(item.id)
    );
    const prodList = await readProductionRecordingsStore();
    return filterRecordingsForContact([...prodList, ...demoNormalized], {
      contactId,
      phones,
      fallbackNumber,
      demoMode: true,
    });
  }

  const stored = await readProductionRecordingsStore();
  const filtered = filterRecordingsForContact(stored, {
    contactId,
    phones,
    fallbackNumber,
    demoMode: false,
  });

  // Verify local files exist without deleting metadata prematurely on transient errors;
  // mark missingFile so UI handles unavailable files cleanly.
  const verified = await Promise.all(
    filtered.map(async (item) => {
      if (item.uri && item.uri.startsWith('file://')) {
        const res = await checkFileExistsAsync(item.uri);
        return res.exists ? { ...item, fileMissing: false } : { ...item, fileMissing: true };
      }
      return { ...item, fileMissing: false };
    })
  );

  return verified;
}

/**
 * Saves a real captured/imported call recording file into durable app storage and associates it with a contact.
 */
export async function saveRecordingEntry({
  sourceUri,
  contactId = '',
  number = '',
  contactName = '',
  callType = 'outgoing',
  durationSeconds = 0,
  simSlot = 1,
  title = '',
  createdAt = Date.now(),
  isDemo = false,
}) {
  if (!sourceUri) {
    throw new Error('Missing audio source URI.');
  }

  const normalizedKey = buildRecordingPhoneKey(number);
  const safePrefix = (normalizedKey || contactId || 'call').slice(0, 16);
  const persisted = await persistMediaFileAsync(
    sourceUri,
    'recordings',
    `zyro_${safePrefix}`
  );
  const finalUri = persisted.uri || sourceUri;

  let resolvedDuration = Math.max(0, Number(durationSeconds) || 0);
  if (resolvedDuration <= 0) {
    const meta = await getAudioDurationAsync(finalUri);
    if (meta.supported && meta.durationSeconds > 0) {
      resolvedDuration = Math.max(1, Math.round(meta.durationSeconds));
    }
  }

  const existing = await readProductionRecordingsStore();
  // Deduplicate exact URI or matching timestamp+number entries.
  const duplicate = existing.find(
    (item) =>
      item.uri === finalUri ||
      (Math.abs((item.createdAt || 0) - createdAt) < 1500 &&
        item.normalizedKey === normalizedKey &&
        item.callType === callType)
  );
  if (duplicate) {
    return duplicate;
  }

  const dateObj = new Date(createdAt);
  const stamp = `${dateObj.getFullYear()}${String(dateObj.getMonth() + 1).padStart(2, '0')}${String(dateObj.getDate()).padStart(2, '0')}_${String(dateObj.getHours()).padStart(2, '0')}${String(dateObj.getMinutes()).padStart(2, '0')}`;
  const cleanName = (contactName || number || 'Contact')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const ext = (persisted.filename?.split('.').pop() || 'm4a').toLowerCase();

  const entry = normalizeRecordingEntry({
    id: `rec_${createdAt}_${Math.random().toString(36).slice(2, 7)}`,
    contactId,
    number,
    normalizedKey,
    callType,
    title: title || getDefaultRecordingLabel(callType),
    createdAt,
    durationSeconds: resolvedDuration,
    uri: finalUri,
    mimeType: persisted.mimeType || 'audio/mp4',
    filename: `ZYRO_${cleanName || 'Call'}_${stamp}.${ext}`,
    sizeBytes: persisted.sizeBytes || 0,
    simSlot,
    isDemo: Boolean(isDemo),
  });

  await writeProductionRecordingsStore([entry, ...existing]);
  return entry;
}

/**
 * Updates a recording's display title while keeping other metadata and files intact.
 */
export async function renameRecordingEntry(recordingId, nextTitle) {
  const clean = String(nextTitle || '').trim();
  if (!recordingId || !clean) return false;

  const list = await readProductionRecordingsStore();
  const idx = list.findIndex((item) => item.id === recordingId);
  if (idx < 0) return false;

  const updated = [...list];
  updated[idx] = { ...updated[idx], title: clean };
  await writeProductionRecordingsStore(updated);
  return true;
}

/**
 * Deletes a recording entry and its underlying local audio file after user confirmation.
 */
export async function deleteRecordingEntry(recording) {
  if (!recording?.id) return false;

  if (recording.isDemo) {
    const deleted = await readDeletedDemoIds();
    deleted.add(recording.id);
    await AsyncStorage.setItem(
      DEMO_RECORDINGS_DELETED_KEY,
      JSON.stringify(Array.from(deleted))
    );
    notifyRecordingsListeners();
    return true;
  }

  const list = await readProductionRecordingsStore();
  const remaining = list.filter((item) => item.id !== recording.id);
  await writeProductionRecordingsStore(remaining);

  if (recording.uri && recording.uri.startsWith('file://')) {
    await deleteLocalFileAsync(recording.uri);
  }
  return true;
}

/**
 * Exports a real recording file to Android Downloads/ZYRO Call Recordings without creating duplicates.
 */
export async function exportRecordingEntry(recording) {
  if (!recording) {
    return { success: false, error: 'Recording unavailable.' };
  }
  if (recording.fileMissing) {
    return { success: false, error: 'Recording audio file no longer exists on device.' };
  }
  if (recording.uri) {
    return exportAudioToDownloadsAsync(
      recording.uri,
      recording.filename || recording.title || 'ZYRO_Recording',
      recording.mimeType
    );
  }
  return {
    success: false,
    alreadyExists: false,
    displayPath: '',
    reason: 'bundled-demo-asset',
    error: 'Built-in demo tone can be played in Demo mode; export works with real recorded audio files.',
  };
}
