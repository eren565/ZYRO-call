import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  APP_PREFERENCES_STORAGE_KEY,
  getCachedGlobalCallBackground,
  normalizeGlobalCallBackground,
} from '../context/AppPreferencesContext';
import {
  buildContactMatchLookup,
  loadDemoContacts,
  matchCallToSavedContact,
} from './callHistoryHelper';
import {
  findContactProfileRecord,
  loadAllContactProfiles,
  updateContactProfilePrefs,
} from './contactProfileStorage';
import {
  fetchDeviceContacts,
  getCachedDeviceContactsSnapshot,
  normalizePhone,
} from './contactsHelper';
import {
  checkFileExistsAsync,
  deleteLocalFileAsync,
  persistMediaFileAsync,
} from '../../modules/zyro-sim-manager';

/**
 * Builds canonical lookup keys (contactId + normalized phone keys) so backgrounds stay linked
 * across contact edits, name updates, avatar changes, and incoming/outgoing call matching.
 */
export function buildContactBackgroundKeys({ contactId = '', number = '', phones = [] } = {}) {
  const keys = new Set();
  for (const raw of [number, ...(phones || []).map((p) => p?.number)]) {
    if (!raw) continue;
    const { digits, localDigits } = normalizePhone(raw);
    const key = localDigits || digits;
    if (key) keys.add(key);
  }
  return {
    contactId: typeof contactId === 'string' ? contactId.trim() : '',
    numberKeys: Array.from(keys),
  };
}

/**
 * Shared single source of truth for effective background resolution:
 * Priority 1: Individual Contact Background
 * Priority 2: Global ZYRO Settings Background
 * Priority 3: Default ZYRO Scenic Background
 */
export function resolveEffectiveCallBackground({
  contactId = '',
  number = '',
  phones = [],
  profileRecord = null,
  profileStore = null,
  globalBackground = null,
} = {}) {
  const matchedProfile =
    profileRecord ||
    findContactProfileRecord({ contactId, number, phones }, profileStore).record;

  if (
    matchedProfile?.background &&
    typeof matchedProfile.background.uri === 'string' &&
    matchedProfile.background.uri.trim() &&
    (matchedProfile.background.type === 'image' ||
      matchedProfile.background.type === 'video')
  ) {
    return {
      source: 'individual',
      uri: matchedProfile.background.uri,
      type: matchedProfile.background.type,
      updatedAt: matchedProfile.background.updatedAt || Date.now(),
      isDefault: false,
      individualBackground: matchedProfile.background,
      globalBackground: normalizeGlobalCallBackground(globalBackground),
    };
  }

  const normalizedGlobal = normalizeGlobalCallBackground(
    globalBackground ?? getCachedGlobalCallBackground()
  );
  if (normalizedGlobal) {
    return {
      source: 'global',
      uri: normalizedGlobal.uri,
      type: normalizedGlobal.type,
      updatedAt: normalizedGlobal.updatedAt,
      isDefault: false,
      individualBackground: null,
      globalBackground: normalizedGlobal,
    };
  }

  return {
    source: 'default',
    uri: null,
    type: 'default',
    updatedAt: 0,
    isDefault: true,
    individualBackground: null,
    globalBackground: null,
  };
}

async function readGlobalBackgroundFromStorage() {
  const cached = getCachedGlobalCallBackground();
  if (cached) return cached;
  try {
    const raw = await AsyncStorage.getItem(APP_PREFERENCES_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeGlobalCallBackground(parsed?.globalCallBackground);
  } catch {
    return null;
  }
}

/**
 * Matches a caller number or contactId against Android/Demo contacts, reads persisted profiles
 * & global background, and returns resolved caller metadata + effective background.
 */
export async function resolveEffectiveCallBackgroundAsync({
  contactId = '',
  number = '',
  phones = [],
  demoMode = false,
  globalBackground = undefined,
} = {}) {
  const [profileStore, resolvedGlobal] = await Promise.all([
    loadAllContactProfiles(),
    globalBackground !== undefined
      ? Promise.resolve(normalizeGlobalCallBackground(globalBackground))
      : readGlobalBackgroundFromStorage(),
  ]);

  let matchedContact = null;
  const cachedSnap = getCachedDeviceContactsSnapshot();
  if (!demoMode && Array.isArray(cachedSnap?.contacts) && cachedSnap.contacts.length > 0) {
    const lookup = buildContactMatchLookup(cachedSnap.contacts);
    matchedContact = matchCallToSavedContact({ contactId, number }, lookup, true);
  } else if (demoMode) {
    const demoContacts = await loadDemoContacts();
    const lookup = buildContactMatchLookup(demoContacts);
    matchedContact = matchCallToSavedContact({ contactId, number }, lookup, true);
  } else if (!demoMode) {
    const contactsRes = await fetchDeviceContacts(false).catch(() => null);
    if (Array.isArray(contactsRes?.contacts) && contactsRes.contacts.length > 0) {
      const lookup = buildContactMatchLookup(contactsRes.contacts);
      matchedContact = matchCallToSavedContact({ contactId, number }, lookup, true);
    }
  }

  const effectiveId = matchedContact?.id || contactId || '';
  const effectivePhones =
    Array.isArray(matchedContact?.phones) && matchedContact.phones.length > 0
      ? matchedContact.phones
      : phones;

  const resolved = resolveEffectiveCallBackground({
    contactId: effectiveId,
    number: number || effectivePhones?.[0]?.number || '',
    phones: effectivePhones,
    profileStore,
    globalBackground: resolvedGlobal,
  });

  // Verify local file availability gracefully without crashing if gallery media was deleted.
  if (resolved.uri && resolved.uri.startsWith('file://')) {
    const check = await checkFileExistsAsync(resolved.uri);
    if (!check.exists) {
      if (resolved.source === 'individual') {
        const { storageKey } = findContactProfileRecord(
          { contactId: effectiveId, number, phones: effectivePhones },
          profileStore
        );
        if (storageKey) {
          await updateContactProfilePrefs(storageKey, { background: null }).catch(
            () => {}
          );
        }
        const fallback = resolveEffectiveCallBackground({
          contactId: effectiveId,
          number,
          phones: effectivePhones,
          profileRecord: { background: null },
          globalBackground: resolvedGlobal,
        });
        return { matchedContact, effectiveBackground: fallback };
      }

      return {
        matchedContact,
        effectiveBackground: {
          source: 'default',
          uri: null,
          type: 'default',
          updatedAt: 0,
          isDefault: true,
          individualBackground: null,
          globalBackground: null,
        },
      };
    }
  }

  return {
    matchedContact,
    effectiveBackground: resolved,
  };
}

/**
 * Copies user-selected background media into durable internal storage so restarts never lose it.
 */
export async function persistCallBackgroundMediaAsync(
  draftMedia,
  scope = 'contact',
  identifier = 'global'
) {
  if (!draftMedia?.uri) return null;
  const folder = scope === 'global' ? 'backgrounds_global' : 'backgrounds_contacts';
  const persisted = await persistMediaFileAsync(
    draftMedia.uri,
    folder,
    identifier || 'bg'
  );
  return {
    uri: persisted.uri || draftMedia.uri,
    type: draftMedia.type === 'video' ? 'video' : 'image',
    updatedAt: Number(draftMedia.updatedAt) || Date.now(),
  };
}

/**
 * Safely cleans up an old app-managed background file when replaced or removed.
 */
export async function cleanupReplacedBackgroundUriAsync(previousUri, nextUri = null) {
  if (!previousUri || previousUri === nextUri) return;
  if (!previousUri.includes('zyro_media/backgrounds_')) return;
  await deleteLocalFileAsync(previousUri);
}
