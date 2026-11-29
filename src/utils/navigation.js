import { router } from 'expo-router';

const DEFAULT_LOCK_MS = 320;
let lastNavAt = 0;
let lastNavSignature = '';

function serializeTarget(target) {
  if (typeof target === 'string') return target;
  if (!target || typeof target !== 'object') return '';
  const pathname = target.pathname || '';
  const params = target.params ? JSON.stringify(target.params) : '';
  return `${pathname}?${params}`;
}

function canTriggerNavigation(signature, lockMs = DEFAULT_LOCK_MS) {
  const now = Date.now();
  const sameTargetLock = signature === 'back' ? lockMs : lockMs * 2;
  if (signature === lastNavSignature && now - lastNavAt < sameTargetLock) {
    return false;
  }
  if (now - lastNavAt < lockMs) {
    return false;
  }
  lastNavAt = now;
  lastNavSignature = signature;
  return true;
}

/**
 * Pushes a route safely while preventing accidental rapid double-pushes.
 */
export function safePush(target, lockMs = DEFAULT_LOCK_MS) {
  const signature = `push:${serializeTarget(target)}`;
  if (!canTriggerNavigation(signature, lockMs)) return false;
  router.push(target);
  return true;
}

/**
 * Navigates to an existing tab/route safely without duplicate triggers.
 */
export function safeNavigate(target, lockMs = DEFAULT_LOCK_MS) {
  const signature = `nav:${serializeTarget(target)}`;
  if (!canTriggerNavigation(signature, lockMs)) return false;
  router.navigate(target);
  return true;
}

/**
 * Replaces the current route safely without duplicate triggers.
 */
export function safeReplace(target) {
  lastNavAt = Date.now();
  lastNavSignature = `replace:${serializeTarget(target)}`;
  router.replace(target);
  return true;
}

/**
 * Pops the current screen safely, falling back to /(tabs) if the stack is empty.
 */
export function safeBack(fallbackHref = '/(tabs)', lockMs = 260) {
  if (!canTriggerNavigation('back', lockMs)) return false;
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackHref);
  }
  return true;
}
