import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

const NativeSimManager =
  Platform.OS === 'android'
    ? requireOptionalNativeModule('ZyroSimManager')
    : null;

/**
 * Checks whether the native Android SIM subscription module is linked in this binary.
 * Returns false in Expo Go and true in Android development/production builds.
 */
export function isNativeSimModuleAvailable() {
  return Boolean(NativeSimManager);
}

/**
 * Reads active Android SIM subscriptions without faking data when running in Expo Go
 * or when permissions are denied.
 */
export async function getSimStateAsync() {
  if (Platform.OS !== 'android') {
    return {
      supported: false,
      permissionGranted: false,
      reason: 'non-android-platform',
      sims: [],
    };
  }

  if (!NativeSimManager) {
    return {
      supported: false,
      permissionGranted: false,
      reason: 'expo-go-unsupported',
      sims: [],
    };
  }

  try {
    const result = await NativeSimManager.getSimSubscriptionsAsync();
    return {
      supported: Boolean(result?.supported),
      permissionGranted: Boolean(result?.permissionGranted),
      reason: result?.reason || 'unknown',
      sims: Array.isArray(result?.sims) ? result.sims : [],
    };
  } catch {
    return {
      supported: false,
      permissionGranted: false,
      reason: 'native-query-failed',
      sims: [],
    };
  }
}

/**
 * Requests Android READ_PHONE_STATE, READ_PHONE_NUMBERS, and CALL_PHONE permissions.
 */
export async function requestSimPermissionsAsync() {
  if (!NativeSimManager) {
    return { granted: false, status: 'unavailable' };
  }

  try {
    return await NativeSimManager.requestSimPermissionsAsync();
  } catch {
    return { granted: false, status: 'denied' };
  }
}

/**
 * Initiates a call through a specific Android subscriptionId via TelecomManager.
 * Never reports initiated: true unless the native Android call API succeeded.
 */
export async function placeCallWithSimAsync(phoneNumber, subscriptionId) {
  if (!NativeSimManager) {
    return {
      initiated: false,
      fallbackRequired: true,
      reason: 'expo-go-unsupported',
    };
  }

  try {
    return await NativeSimManager.placeCallWithSimAsync(
      phoneNumber,
      subscriptionId
    );
  } catch {
    return {
      initiated: false,
      fallbackRequired: true,
      reason: 'native-call-failed',
    };
  }
}

/**
 * Checks whether native Android Call Log querying is supported in this binary.
 */
export function isNativeCallLogAvailable() {
  return Boolean(NativeSimManager?.getCallLogsForNumbersAsync);
}

/**
 * Requests Android READ_CALL_LOG permission when running in a native build.
 */
export async function requestCallLogPermissionAsync() {
  if (!NativeSimManager?.requestCallLogPermissionAsync) {
    return { granted: false, status: 'unavailable' };
  }
  try {
    return await NativeSimManager.requestCallLogPermissionAsync();
  } catch {
    return { granted: false, status: 'denied' };
  }
}

/**
 * Reads native Android CallLog records matching any of the contact's phone numbers.
 */
export async function getCallLogsForNumbersAsync(numbers = [], limit = 20) {
  if (
    Platform.OS !== 'android' ||
    !NativeSimManager?.getCallLogsForNumbersAsync
  ) {
    return {
      supported: false,
      permissionGranted: false,
      calls: [],
    };
  }

  try {
    const res = await NativeSimManager.getCallLogsForNumbersAsync(
      Array.isArray(numbers) ? numbers : [],
      limit
    );
    return {
      supported: Boolean(res?.supported),
      permissionGranted: Boolean(res?.permissionGranted),
      calls: Array.isArray(res?.calls) ? res.calls : [],
    };
  } catch {
    return {
      supported: false,
      permissionGranted: false,
      calls: [],
    };
  }
}
