import {
  Contact,
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-contacts';
import {
  applyAvatarAssignmentsToContacts,
  subscribeAvatarLibrary,
} from './avatarLibraryStorage';

const CONTACTS_CACHE_TTL_MS = 60000;
const DEFAULT_EMPTY_SNAPSHOT = {
  status: 'undetermined',
  canAskAgain: true,
  contacts: [],
  hydrated: false,
};

let cachedRawResult = null;
let cachedEnrichedResult = null;
let cachedAt = 0;
let inFlightFetchPromise = null;
const contactsListeners = new Set();

function notifyContactsListeners(snapshot) {
  for (const listener of contactsListeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignore individual subscriber errors.
    }
  }
}

/**
 * Subscribes to in-memory contacts cache updates (e.g., permission changes or avatar re-assignments).
 */
export function subscribeContactsCache(listener) {
  contactsListeners.add(listener);
  return () => {
    contactsListeners.delete(listener);
  };
}

/**
 * Returns the latest in-memory contacts snapshot synchronously so screens render without flicker.
 */
export function getCachedDeviceContactsSnapshot() {
  return cachedEnrichedResult || DEFAULT_EMPTY_SNAPSHOT;
}

/**
 * Invalidates cached contacts so the next fetch reads fresh data from Android Contacts.
 */
export function invalidateContactsCache() {
  cachedRawResult = null;
  cachedEnrichedResult = null;
  cachedAt = 0;
}

// Re-apply avatars to cached contacts cleanly whenever Avatar Library state changes.
subscribeAvatarLibrary(async () => {
  if (!cachedRawResult || cachedRawResult.status !== 'granted') return;
  try {
    const withAvatars = await applyAvatarAssignmentsToContacts(
      cachedRawResult.contacts
    );
    cachedEnrichedResult = {
      status: cachedRawResult.status,
      canAskAgain: cachedRawResult.canAskAgain,
      contacts: withAvatars,
      hydrated: true,
    };
    cachedAt = Date.now();
    notifyContactsListeners(cachedEnrichedResult);
  } catch {
    // Non-fatal: next fetch will refresh cleanly.
  }
});

/**
 * Normalizes a phone number into raw digits and a country-code / trunk-prefix
 * trimmed form (e.g. +91 98765 43210 -> digits: "919876543210", localDigits: "9876543210").
 * Never treats a bare country calling code like "+91" alone as a complete subscriber number.
 */
export function normalizePhone(raw) {
  if (!raw || typeof raw !== 'string') {
    return { digits: '', localDigits: '', isCountryCodeOnly: false, isCompleteNumber: false };
  }
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) {
    return { digits: '', localDigits: '', isCountryCodeOnly: false, isCompleteNumber: false };
  }
  // Treat bare international calling codes like "+91" as incomplete prefixes, not full phone numbers.
  if (trimmed.startsWith('+') && digits.length <= 3) {
    return { digits, localDigits: '', isCountryCodeOnly: true, isCompleteNumber: false };
  }
  if (digits.length > 10) {
    return {
      digits,
      localDigits: digits.slice(-10),
      isCountryCodeOnly: false,
      isCompleteNumber: true,
    };
  }
  if (trimmed.startsWith('+') && digits.startsWith('91') && digits.length > 2) {
    const localDigits = digits.slice(2);
    return {
      digits,
      localDigits,
      isCountryCodeOnly: false,
      isCompleteNumber: localDigits.length >= 4,
    };
  }
  if (digits.length > 1 && digits.startsWith('0')) {
    const localDigits = digits.replace(/^0+/, '') || digits;
    return {
      digits,
      localDigits,
      isCountryCodeOnly: false,
      isCompleteNumber: localDigits.length >= 4,
    };
  }
  return {
    digits,
    localDigits: digits,
    isCountryCodeOnly: false,
    isCompleteNumber: digits.length >= 4,
  };
}

/**
 * Returns true only when input represents an actual subscriber phone number rather than empty text
 * or a standalone country calling code such as "+91".
 */
export function isCompletePhoneNumber(raw) {
  const res = normalizePhone(raw);
  return Boolean(res.isCompleteNumber && !res.isCountryCodeOnly);
}

/**
 * Checks permission and loads device contacts using Expo SDK 58's Contact.getAllDetails API,
 * using an in-memory TTL cache and in-flight deduplication to keep tab switches instant.
 */
export async function fetchDeviceContacts(
  requestIfNeeded = false,
  { forceRefresh = false } = {}
) {
  const now = Date.now();
  const hasFreshCache =
    !forceRefresh &&
    cachedEnrichedResult &&
    now - cachedAt < CONTACTS_CACHE_TTL_MS &&
    !(requestIfNeeded && cachedEnrichedResult.status !== 'granted');

  if (hasFreshCache) {
    return cachedEnrichedResult;
  }

  if (inFlightFetchPromise && !requestIfNeeded && !forceRefresh) {
    return inFlightFetchPromise;
  }

  const runFetch = async () => {
    const current = await getPermissionsAsync();
    let status = current.status;
    let canAskAgain = current.canAskAgain !== false;

    if (status !== 'granted' && requestIfNeeded) {
      const requested = await requestPermissionsAsync();
      status = requested.status;
      canAskAgain = requested.canAskAgain !== false;
    }

    if (status !== 'granted') {
      const deniedSnapshot = {
        status,
        canAskAgain,
        contacts: [],
        hydrated: true,
      };
      cachedRawResult = deniedSnapshot;
      cachedEnrichedResult = deniedSnapshot;
      cachedAt = Date.now();
      return deniedSnapshot;
    }

    const rawContacts = await Contact.getAllDetails(
      [
        'fullName',
        'givenName',
        'familyName',
        'phones',
        'thumbnail',
        'image',
        'isFavourite',
      ],
      { sortOrder: 'givenName' }
    );

    const normalizedContacts = [];
    const seenContactKeys = new Set();

    for (const item of rawContacts || []) {
      const rawPhones = Array.isArray(item.phones) ? item.phones : [];
      const seenNumbers = new Set();
      const phones = [];

      for (const phone of rawPhones) {
        const rawNum = (phone?.number || '').trim();
        if (!rawNum) continue;
        const { digits, localDigits, isCountryCodeOnly } = normalizePhone(rawNum);
        if (!digits || isCountryCodeOnly || !localDigits) continue;
        const dedupeKey = localDigits || digits;
        if (seenNumbers.has(dedupeKey)) continue;
        seenNumbers.add(dedupeKey);

        phones.push({
          id: phone.id || `${item.id}_${dedupeKey}`,
          label: phone.label || 'mobile',
          number: rawNum,
          digits,
          localDigits,
        });
      }

      if (phones.length === 0) continue;

      const fullName =
        (item.fullName || '').trim() ||
        [item.givenName, item.familyName].filter(Boolean).join(' ').trim() ||
        phones[0].number;

      const contactDedupeKey = `${fullName.toLowerCase()}__${phones[0].localDigits || phones[0].digits}`;
      if (seenContactKeys.has(contactDedupeKey)) continue;
      seenContactKeys.add(contactDedupeKey);

      normalizedContacts.push({
        id: item.id,
        name: fullName,
        imageUri: item.thumbnail || item.image || null,
        isFavourite: Boolean(item.isFavourite),
        phones,
      });
    }

    cachedRawResult = {
      status,
      canAskAgain,
      contacts: normalizedContacts,
      hydrated: true,
    };

    const withAvatars = await applyAvatarAssignmentsToContacts(normalizedContacts);
    const enrichedSnapshot = {
      status,
      canAskAgain,
      contacts: withAvatars,
      hydrated: true,
    };
    cachedEnrichedResult = enrichedSnapshot;
    cachedAt = Date.now();
    notifyContactsListeners(enrichedSnapshot);
    return enrichedSnapshot;
  };

  const promise = runFetch().finally(() => {
    if (inFlightFetchPromise === promise) {
      inFlightFetchPromise = null;
    }
  });
  inFlightFetchPromise = promise;
  return promise;
}

/**
 * Matches entered dialer digits against saved device contacts for live recognition
 * and horizontal search suggestions without duplicate results.
 */
export function matchContactsForQuery(contacts, numberQuery, nameFilter = '') {
  const trimmedName = (nameFilter || '').trim().toLowerCase();
  const {
    digits: qDigits,
    localDigits: qLocal,
    isCountryCodeOnly: qIsCountryCodeOnly,
  } = normalizePhone(numberQuery || '');

  if (!qDigits && !trimmedName) {
    return {
      exactMatch: null,
      suggestions: contacts || [],
    };
  }

  const exactMatches = [];
  const prefixMatches = [];
  const partialMatches = [];

  for (const contact of contacts || []) {
    const nameMatches = trimmedName
      ? contact.name.toLowerCase().includes(trimmedName)
      : false;

    if (!qDigits) {
      if (nameMatches) {
        partialMatches.push({
          ...contact,
          matchedNumber: contact.phones[0].number,
        });
      }
      continue;
    }

    let bestRank = 0; // 3 = exact, 2 = startsWith, 1 = contains
    let matchedPhone = null;
    const matchedPhones = [];

    for (const phone of contact.phones) {
      const isExact =
        !qIsCountryCodeOnly &&
        (phone.digits === qDigits ||
          (qLocal.length >= 7 && phone.localDigits === qLocal));

      if (isExact) {
        matchedPhones.push(phone);
        if (bestRank < 3) {
          bestRank = 3;
          matchedPhone = phone;
        }
        continue;
      }

      const isPrefix =
        phone.digits.startsWith(qDigits) ||
        (qLocal.length > 0 && phone.localDigits.startsWith(qLocal));
      if (isPrefix) {
        matchedPhones.push(phone);
        if (bestRank < 2) {
          bestRank = 2;
          matchedPhone = phone;
        }
        continue;
      }

      const isPartial =
        (qDigits.length >= 2 && phone.digits.includes(qDigits)) ||
        (qLocal.length >= 2 && phone.localDigits.includes(qLocal));
      if (isPartial) {
        matchedPhones.push(phone);
        if (bestRank < 1) {
          bestRank = 1;
          matchedPhone = phone;
        }
      }
    }

    if (!matchedPhone) continue;

    const entry = {
      ...contact,
      matchedNumber: matchedPhone.number,
      matchedPhones,
    };

    if (bestRank === 3) {
      exactMatches.push(entry);
    } else if (bestRank === 2) {
      prefixMatches.push(entry);
    } else {
      partialMatches.push(entry);
    }
  }

  const suggestions = [...exactMatches, ...prefixMatches, ...partialMatches];
  return {
    exactMatch: exactMatches.length > 0 ? exactMatches[0] : null,
    suggestions,
  };
}

const T9_CHAR_MAP = {
  a: '2', b: '2', c: '2',
  d: '3', e: '3', f: '3',
  g: '4', h: '4', i: '4',
  j: '5', k: '5', l: '5',
  m: '6', n: '6', o: '6',
  p: '7', q: '7', r: '7', s: '7',
  t: '8', u: '8', v: '8',
  w: '9', x: '9', y: '9', z: '9',
};

function toT9Digits(text) {
  if (!text || typeof text !== 'string') return '';
  let out = '';
  for (const ch of text.toLowerCase()) {
    if (T9_CHAR_MAP[ch]) {
      out += T9_CHAR_MAP[ch];
    } else if (ch >= '0' && ch <= '9') {
      out += ch;
    }
  }
  return out;
}

/**
 * Filters non-favorite contacts by phone number digits or saved contact name
 * (both text substring and T9 keypad digits), sorts alphabetically,
 * and marks alphabetical section headers (A-Z, #).
 */
export function buildSortedContactList(
  contacts,
  excludedIdSet = new Set(),
  searchQuery = ''
) {
  const trimmed = (searchQuery || '').trim();
  const lowerQuery = trimmed.toLowerCase();
  const { digits: qDigits, localDigits: qLocal } = normalizePhone(trimmed);

  const filtered = (contacts || []).filter((contact) => {
    if (!contact?.id) return false;
    if (excludedIdSet && excludedIdSet.has(contact.id)) return false;

    if (!trimmed) return true;

    if (contact.name.toLowerCase().includes(lowerQuery)) {
      return true;
    }

    if (qDigits) {
      const nameWords = contact.name.split(/\s+/).filter(Boolean);
      const fullT9 = toT9Digits(contact.name);
      if (
        fullT9.includes(qDigits) ||
        nameWords.some((word) => toT9Digits(word).startsWith(qDigits))
      ) {
        return true;
      }
    }

    return (contact.phones || []).some((phone) => {
      if (phone.number.toLowerCase().includes(lowerQuery)) return true;
      if (qDigits && phone.digits.includes(qDigits)) return true;
      if (qLocal && phone.localDigits.includes(qLocal)) return true;
      return false;
    });
  });

  const sorted = [...filtered].sort((a, b) =>
    (a.name || '').localeCompare(b.name || '', undefined, {
      sensitivity: 'base',
    })
  );

  let prevLetter = '';
  return sorted.map((contact) => {
    const firstChar = (contact.name || '').trim().charAt(0).toUpperCase();
    const sectionLetter = /^[A-Z]$/.test(firstChar) ? firstChar : '#';
    const isGroupStart = sectionLetter !== prevLetter;
    prevLetter = sectionLetter;

    return {
      ...contact,
      sectionLetter,
      isGroupStart,
    };
  });
}

export const CONTACT_ALPHABET_INDEX = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  '#',
];

/**
 * Resolves the nearest available section letter starting at index in CONTACT_ALPHABET_INDEX.
 * Handles missing letters gracefully when dragging or jumping along the A-Z index.
 */
export function resolveNearestAvailableSectionLetter(targetIndex, availableLetters) {
  if (!availableLetters || availableLetters.size === 0) return null;
  const clamped = Math.max(
    0,
    Math.min(CONTACT_ALPHABET_INDEX.length - 1, Math.round(targetIndex))
  );
  const exact = CONTACT_ALPHABET_INDEX[clamped];
  if (availableLetters.has(exact)) return exact;

  for (let delta = 1; delta < CONTACT_ALPHABET_INDEX.length; delta++) {
    const down = clamped + delta;
    if (down < CONTACT_ALPHABET_INDEX.length) {
      const candidate = CONTACT_ALPHABET_INDEX[down];
      if (availableLetters.has(candidate)) return candidate;
    }
    const up = clamped - delta;
    if (up >= 0) {
      const candidate = CONTACT_ALPHABET_INDEX[up];
      if (availableLetters.has(candidate)) return candidate;
    }
  }
  return null;
}

/**
 * Returns the alphabetical section key ('A'..'Z' or '#') for a contact display name.
 */
export function getContactSectionLetter(name) {
  const firstChar = (name || '').trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(firstChar) ? firstChar : '#';
}

/**
 * Filters contacts by display name or phone digits, sorts A-Z with '#' last
 * (deterministically breaking ties on duplicate names), and builds non-empty SectionList sections.
 */
export function buildAlphabeticalContactSections(contacts, searchQuery = '') {
  const trimmed = (searchQuery || '').trim();
  const lowerQuery = trimmed.toLowerCase();
  const { digits: qDigits, localDigits: qLocal } = normalizePhone(trimmed);

  const buckets = new Map();
  for (const letter of CONTACT_ALPHABET_INDEX) {
    buckets.set(letter, []);
  }

  for (const contact of contacts || []) {
    if (!contact?.id) continue;

    if (trimmed) {
      const nameMatches = (contact.name || '').toLowerCase().includes(lowerQuery);
      const phoneMatches = (contact.phones || []).some((phone) => {
        if ((phone.number || '').toLowerCase().includes(lowerQuery)) return true;
        if (qDigits && (phone.digits || '').includes(qDigits)) return true;
        if (qLocal && (phone.localDigits || '').includes(qLocal)) return true;
        return false;
      });
      if (!nameMatches && !phoneMatches) continue;
    }

    const letter = getContactSectionLetter(contact.name);
    buckets.get(letter).push(contact);
  }

  const sections = [];
  const availableLetters = new Set();
  const sectionIndexByLetter = new Map();
  let totalContacts = 0;

  for (const letter of CONTACT_ALPHABET_INDEX) {
    const items = buckets.get(letter);
    if (!items || items.length === 0) continue;

    items.sort((a, b) => {
      const nameCmp = (a.name || '').localeCompare(b.name || '', undefined, {
        sensitivity: 'base',
      });
      if (nameCmp !== 0) return nameCmp;

      const numA = a.phones?.[0]?.number || '';
      const numB = b.phones?.[0]?.number || '';
      const numCmp = numA.localeCompare(numB);
      if (numCmp !== 0) return numCmp;

      return String(a.id).localeCompare(String(b.id));
    });

    sectionIndexByLetter.set(letter, sections.length);
    availableLetters.add(letter);
    sections.push({
      title: letter,
      data: items,
    });
    totalContacts += items.length;
  }

  return {
    sections,
    availableLetters,
    sectionIndexByLetter,
    totalContacts,
  };
}
