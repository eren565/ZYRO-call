import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

const NativeIconManager =
  Platform.OS === 'android'
    ? requireOptionalNativeModule('ZyroIconManager')
    : null;

/**
 * True only in an Android dev/production build containing ZyroIconManager.
 */
export function isNativeIconManagerAvailable() {
  return Boolean(NativeIconManager);
}

/**
 * Switches the actual Android launcher <activity-alias> icon via PackageManager.
 * Never claims success when running in Expo Go without native aliases.
 */
export async function setLauncherIconAsync(iconId) {
  if (Platform.OS !== 'android') {
    return {
      supported: false,
      applied: false,
      reason: 'non-android-platform',
    };
  }

  if (!NativeIconManager?.setLauncherIconAsync) {
    return {
      supported: false,
      applied: false,
      reason: 'expo-go-unsupported',
    };
  }

  try {
    return await NativeIconManager.setLauncherIconAsync(iconId);
  } catch {
    return {
      supported: false,
      applied: false,
      reason: 'native-switch-failed',
    };
  }
}

export async function getActiveLauncherIconAsync() {
  if (Platform.OS !== 'android' || !NativeIconManager?.getActiveLauncherIconAsync) {
    return { supported: false, activeIconId: null };
  }

  try {
    return await NativeIconManager.getActiveLauncherIconAsync();
  } catch {
    return { supported: false, activeIconId: null };
  }
}
