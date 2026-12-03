import { safePush } from './navigation';

/**
 * Opens ZYRO's unified Incoming/Outgoing/Active Call screen with shared
 * background resolution while preserving Production native Android dialing.
 */
export function launchZyroCall({
  number = '',
  contactId = '',
  name = '',
  imageUri = '',
  simSlot = 1,
  subscriptionId = null,
  demoMode = false,
  mode = 'outgoing',
  autoPlaceNative = !demoMode && mode === 'outgoing',
} = {}) {
  const clean = String(number || '').replace(/[^\d+*#]/g, '');
  if (!clean && mode === 'outgoing') return false;

  return safePush({
    pathname: '/call-screen',
    params: {
      mode,
      number: String(number || clean || ''),
      contactId: String(contactId || ''),
      name: String(name || ''),
      imageUri: String(imageUri || ''),
      simSlot: simSlot ? String(simSlot) : '1',
      subscriptionId:
        typeof subscriptionId === 'number' ? String(subscriptionId) : '',
      demoMode: demoMode ? 'true' : 'false',
      autoPlaceNative: autoPlaceNative ? 'true' : 'false',
    },
  });
}
