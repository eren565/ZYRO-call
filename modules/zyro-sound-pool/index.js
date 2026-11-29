import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

const NativeSoundPool =
  Platform.OS === 'android'
    ? requireOptionalNativeModule('ZyroSoundPool')
    : null;

export function isNativeSoundPoolAvailable() {
  return Boolean(NativeSoundPool);
}

export async function loadNativeSoundAsync(soundKey, uri) {
  if (!NativeSoundPool?.loadSoundAsync || !uri) {
    return false;
  }
  try {
    return await NativeSoundPool.loadSoundAsync(soundKey, uri);
  } catch {
    return false;
  }
}

export function playNativeSound(soundKey, volume = 1.0) {
  if (!NativeSoundPool?.playSound) {
    return false;
  }
  try {
    return Boolean(NativeSoundPool.playSound(soundKey, volume));
  } catch {
    return false;
  }
}

export function releaseNativeSoundPool() {
  if (!NativeSoundPool?.releaseAll) {
    return;
  }
  try {
    NativeSoundPool.releaseAll();
  } catch {
    // Ignore release failures
  }
}
