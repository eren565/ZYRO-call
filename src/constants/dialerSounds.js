/**
 * Catalog of ZYRO custom keypad sound effects mapped to bundled WAV files
 * in assets/sounds/.
 */
export const DEFAULT_DIALER_SOUND_ID = 'soft-glass-tap';

export const DIALER_SOUND_STYLES = [
  {
    id: 'soft-glass-tap',
    label: 'Soft Glass Tap',
    description: 'Smooth bass-warmed glass tap with echo',
    fileName: 'tadaoto-uisfx-tap-741980.wav',
    source: require('../../assets/sounds/enhanced/tadaoto-uisfx-tap-741980.wav'),
  },
  {
    id: 'deep-pulse',
    label: 'Deep Pulse',
    description: 'Deep sub-bass pulse tap with echo',
    fileName: 'tadaoto-uisfx-tap-439429.wav',
    source: require('../../assets/sounds/enhanced/tadaoto-uisfx-tap-439429.wav'),
  },
  {
    id: 'crystal-bell',
    label: 'Crystal Bell',
    description: 'Harmonic bell tap with warm echo',
    fileName: 'tadaoto-uisfx-tap-972199.wav',
    source: require('../../assets/sounds/enhanced/tadaoto-uisfx-tap-972199.wav'),
  },
  {
    id: 'neon-tick',
    label: 'Neon Tick',
    description: 'Crisp punchy digital tick with echo',
    fileName: 'tadaoto-uisfx-tap-570574.wav',
    source: require('../../assets/sounds/enhanced/tadaoto-uisfx-tap-570574.wav'),
  },
];

/**
 * Resolves a stored dialer sound ID to a valid sound catalog entry.
 */
export function getDialerSoundById(soundId) {
  return (
    DIALER_SOUND_STYLES.find((style) => style.id === soundId) ||
    DIALER_SOUND_STYLES[0]
  );
}
