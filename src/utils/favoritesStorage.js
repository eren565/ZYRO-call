import AsyncStorage from '@react-native-async-storage/async-storage';
import { Contact } from 'expo-contacts';

export const FAVORITES_STORAGE_KEY = 'zyro_favorite_contacts_v1';

const DEFAULT_STATE = {
  ids: [],
  unstarredIds: [],
  numbers: {},
};

const listeners = new Set();
let cachedState = null;
let inFlightLoadPromise = null;

function normalizeFavoritePhoneKey(rawNumber) {
  if (!rawNumber || typeof rawNumber !== 'string') return '';
  const digits = rawNumber.replace(/\D/g, '');
  if (!digits) return '';
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function notifyListeners(nextState) {
  for (const listener of listeners) {
    try {
      listener(nextState);
    } catch {
      // Ignore individual listener errors.
    }
  }
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ids: [], unstarredIds: [], numbers: {} };
  }
  const ids = Array.isArray(raw.ids)
    ? Array.from(new Set(raw.ids.filter((id) => typeof id === 'string' && id)))
    : [];
  const unstarredIds = Array.isArray(raw.unstarredIds)
    ? Array.from(
        new Set(raw.unstarredIds.filter((id) => typeof id === 'string' && id))
      )
    : [];
  const numbers = {};
  if (raw.numbers && typeof raw.numbers === 'object') {
    for (const [k, entry] of Object.entries(raw.numbers)) {
      const cleanKey = normalizeFavoritePhoneKey(entry?.number || k);
      if (cleanKey && entry?.number) {
        numbers[cleanKey] = {
          key: cleanKey,
          number: String(entry.number),
          name: String(entry.name || entry.number),
        };
      }
    }
  }
  return { ids, unstarredIds, numbers };
}

/**
 * Returns the synchronously cached favorite state if already hydrated.
 */
export function getCachedFavoriteState() {
  return cachedState || DEFAULT_STATE;
}

/**
 * Reads persisted favorite contact IDs from memory cache or local AsyncStorage.
 */
export async function loadFavoriteState() {
  if (cachedState) {
    return cachedState;
  }
  if (inFlightLoadPromise) {
    return inFlightLoadPromise;
  }

  inFlightLoadPromise = AsyncStorage.getItem(FAVORITES_STORAGE_KEY)
    .then((raw) => {
      cachedState = raw ? normalizeState(JSON.parse(raw)) : { ...DEFAULT_STATE };
      return cachedState;
    })
    .catch(() => {
      cachedState = { ...DEFAULT_STATE };
      return cachedState;
    })
    .finally(() => {
      inFlightLoadPromise = null;
    });

  return inFlightLoadPromise;
}

/**
 * Persists favorite contact IDs and notifies active ZYRO screens.
 */
export async function saveFavoriteState(nextState) {
  const clean = normalizeState(nextState);
  cachedState = clean;
  await AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(clean));
  notifyListeners(clean);
  return clean;
}

/**
 * Toggles a contact's favorite status in local storage and best-effort on Android Contacts.
 */
export async function toggleFavoriteContact(contactId) {
  if (!contactId || typeof contactId !== 'string') {
    return { isFavorite: false, state: await loadFavoriteState() };
  }

  const current = await loadFavoriteState();
  const currentlyInIds = current.ids.includes(contactId);

  let nextIsFavorite = !currentlyInIds;

  // If not explicitly in local `ids`, check if it was starred natively and unstarred locally.
  if (!currentlyInIds && !current.unstarredIds.includes(contactId)) {
    try {
      const nativeFav = await new Contact(contactId).getIsFavourite();
      if (nativeFav) {
        nextIsFavorite = false;
      }
    } catch {
      // Ignore if native contact flag check is unavailable.
    }
  }

  const nextIds = nextIsFavorite
    ? Array.from(new Set([...current.ids, contactId]))
    : current.ids.filter((id) => id !== contactId);

  const nextUnstarred = nextIsFavorite
    ? current.unstarredIds.filter((id) => id !== contactId)
    : Array.from(new Set([...current.unstarredIds, contactId]));

  const saved = await saveFavoriteState({
    ids: nextIds,
    unstarredIds: nextUnstarred,
    numbers: current.numbers,
  });

  // Sync with Android's native starred contact flag best-effort when writable.
  try {
    await new Contact(contactId).setIsFavourite(nextIsFavorite);
  } catch {
    // Local AsyncStorage persistence remains the reliable source of truth.
  }

  return { isFavorite: nextIsFavorite, state: saved };
}

/**
 * Explicitly sets favorite status for a contact (e.g. removing from Favorites).
 */
export async function setContactFavoriteStatus(contactId, isFavorite) {
  if (!contactId || typeof contactId !== 'string') {
    return loadFavoriteState();
  }

  if (contactId.startsWith('favnum:')) {
    const key = contactId.slice(7);
    return setPhoneFavoriteStatus(key, isFavorite, key);
  }

  const current = await loadFavoriteState();
  const nextIds = isFavorite
    ? Array.from(new Set([...current.ids, contactId]))
    : current.ids.filter((id) => id !== contactId);
  const nextUnstarred = isFavorite
    ? current.unstarredIds.filter((id) => id !== contactId)
    : Array.from(new Set([...current.unstarredIds, contactId]));

  const saved = await saveFavoriteState({
    ids: nextIds,
    unstarredIds: nextUnstarred,
    numbers: current.numbers,
  });

  try {
    await new Contact(contactId).setIsFavourite(Boolean(isFavorite));
  } catch {
    // Keep AsyncStorage synced regardless of native write restrictions.
  }

  return saved;
}

/**
 * Toggles favorite status for an unsaved phone number without requiring a native contactId.
 */
export async function setPhoneFavoriteStatus(number, isFavorite, displayName = '') {
  const key = normalizeFavoritePhoneKey(number);
  if (!key) return loadFavoriteState();

  const current = await loadFavoriteState();
  const nextNumbers = { ...(current.numbers || {}) };
  if (isFavorite) {
    nextNumbers[key] = {
      key,
      number: String(number),
      name: String(displayName || number),
    };
  } else {
    delete nextNumbers[key];
  }

  return saveFavoriteState({
    ids: current.ids,
    unstarredIds: current.unstarredIds,
    numbers: nextNumbers,
  });
}

/**
 * Checks whether an unsaved phone number is saved in ZYRO Favorites.
 */
export function isNumberFavorite(number, favoriteState) {
  const key = normalizeFavoritePhoneKey(number);
  if (!key) return false;
  const state = normalizeState(favoriteState);
  return Boolean(state.numbers?.[key]);
}

/**
 * Resolves which loaded device contacts (plus any starred unknown numbers) are currently favorites.
 */
export function resolveFavoriteContacts(contacts, favoriteState) {
  const state = normalizeState(favoriteState);
  const idSet = new Set(state.ids);
  const unstarredSet = new Set(state.unstarredIds);

  const savedFavorites = Array.isArray(contacts)
    ? contacts.filter((contact) => {
        if (!contact?.id) return false;
        if (idSet.has(contact.id)) return true;
        return Boolean(contact.isFavourite) && !unstarredSet.has(contact.id);
      })
    : [];

  const coveredKeys = new Set();
  for (const contact of savedFavorites) {
    for (const p of contact.phones || []) {
      const k = normalizeFavoritePhoneKey(p.number);
      if (k) coveredKeys.add(k);
    }
  }

  const numberFavorites = Object.values(state.numbers || {})
    .filter((entry) => !coveredKeys.has(entry.key))
    .map((entry) => ({
      id: `favnum:${entry.key}`,
      name: entry.name || entry.number,
      imageUri: null,
      assignedAvatarSource: null,
      isFavourite: true,
      isUnknownFavorite: true,
      phones: [
        {
          id: entry.key,
          label: 'mobile',
          number: entry.number,
          digits: entry.number.replace(/\D/g, ''),
          localDigits: entry.key,
        },
      ],
    }));

  return [...savedFavorites, ...numberFavorites];
}

/**
 * Checks whether a single contact ID/flag resolves as favorite.
 */
export function isContactFavorite(contactId, nativeIsFavourite, favoriteState) {
  const state = normalizeState(favoriteState);
  if (state.ids.includes(contactId)) return true;
  return (
    Boolean(nativeIsFavourite) && !state.unstarredIds.includes(contactId)
  );
}

/**
 * Subscribes to in-app favorite changes across tabs/screens.
 */
export function subscribeFavorites(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
