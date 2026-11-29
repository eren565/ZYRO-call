import AsyncStorage from '@react-native-async-storage/async-storage';
import { Contact } from 'expo-contacts';

export const FAVORITES_STORAGE_KEY = 'zyro_favorite_contacts_v1';

const DEFAULT_STATE = {
  ids: [],
  unstarredIds: [],
};

const listeners = new Set();
let cachedState = null;
let inFlightLoadPromise = null;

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
    return { ...DEFAULT_STATE };
  }
  const ids = Array.isArray(raw.ids)
    ? Array.from(new Set(raw.ids.filter((id) => typeof id === 'string' && id)))
    : [];
  const unstarredIds = Array.isArray(raw.unstarredIds)
    ? Array.from(
        new Set(raw.unstarredIds.filter((id) => typeof id === 'string' && id))
      )
    : [];
  return { ids, unstarredIds };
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
  });

  try {
    await new Contact(contactId).setIsFavourite(Boolean(isFavorite));
  } catch {
    // Keep AsyncStorage synced regardless of native write restrictions.
  }

  return saved;
}

/**
 * Resolves which loaded device contacts are currently marked as favorites.
 */
export function resolveFavoriteContacts(contacts, favoriteState) {
  const state = normalizeState(favoriteState);
  const idSet = new Set(state.ids);
  const unstarredSet = new Set(state.unstarredIds);

  if (!Array.isArray(contacts) || contacts.length === 0) {
    return [];
  }

  return contacts.filter((contact) => {
    if (!contact?.id) return false;
    if (idSet.has(contact.id)) return true;
    return Boolean(contact.isFavourite) && !unstarredSet.has(contact.id);
  });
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
