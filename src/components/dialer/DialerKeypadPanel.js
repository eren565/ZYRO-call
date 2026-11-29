import React, { useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Delete, Phone } from 'lucide-react-native';

const KEYPAD_ROWS = [
  [
    { digit: '1', letters: '' },
    { digit: '2', letters: 'ABC' },
    { digit: '3', letters: 'DEF' },
  ],
  [
    { digit: '4', letters: 'GHI' },
    { digit: '5', letters: 'JKL' },
    { digit: '6', letters: 'MNO' },
  ],
  [
    { digit: '7', letters: 'PQRS' },
    { digit: '8', letters: 'TUV' },
    { digit: '9', letters: 'WXYZ' },
  ],
  [
    { digit: '*', letters: '' },
    { digit: '0', letters: '+' },
    { digit: '#', letters: '' },
  ],
];

/**
 * Memoized Dialer panel preserving the original light/theme ZYRO screenshot styling
 * with responsive full-width equal-column keypad buttons and zero-lag number entry.
 */
const DialerKeypadPanel = React.memo(function DialerKeypadPanel({
  phoneNumber,
  sims,
  isDark,
  accentColor = '#22C55E',
  isCompactHeight,
  onDigitPress,
  onDigitPressIn,
  onBackspace,
  onDeletePressIn,
  onClear,
  onCall,
}) {
  const numberScrollRef = useRef(null);
  const activeSims = Array.isArray(sims) ? sims.slice(0, 2) : [];
  const hasTwoSims = activeSims.length >= 2;
  const hasSingleSim = activeSims.length === 1;

  return (
    <View
      className={`border-t px-4 pt-2.5 ${
        isDark
          ? 'border-[#343640] bg-[#17181D]'
          : 'border-slate-200 bg-white'
      } ${isCompactHeight ? 'pb-3' : 'pb-4'}`}
    >
      {/* Responsive Number Display + Aligned Right Delete */}
      <View
        className={`w-full flex-row items-center ${
          isCompactHeight ? 'mb-2.5 min-h-[44px]' : 'mb-3 min-h-[48px]'
        }`}
      >
        <View className="w-10" />

        <ScrollView
          ref={numberScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() =>
            numberScrollRef.current?.scrollToEnd({ animated: false })
          }
          className="flex-1"
        >
          <View className="min-w-full flex-row items-center justify-center px-1">
            {phoneNumber.length > 0 ? (
              <Text
                className={`text-[28px] font-semibold tracking-wider ${
                  isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                }`}
              >
                {phoneNumber}
              </Text>
            ) : (
              <Text
                className={`text-[18px] font-medium opacity-50 ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Enter number
              </Text>
            )}
          </View>
        </ScrollView>

        <Pressable
          onPressIn={() => onDeletePressIn?.()}
          onPress={onBackspace}
          onLongPress={onClear}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Delete last digit"
          className={`h-10 w-10 items-center justify-center rounded-full ${
            isDark ? 'active:bg-[#292B33]' : 'active:bg-slate-100'
          }`}
        >
          <Delete size={22} color={isDark ? '#9CA3AF' : '#475569'} />
        </Pressable>
      </View>

      {/* Responsive Equal-Width 3-Column Rounded-Square Keypad */}
      <View className={`w-full px-1 ${isCompactHeight ? 'gap-2' : 'gap-2.5'}`}>
        {KEYPAD_ROWS.map((row, rowIdx) => (
          <View key={rowIdx} className="w-full flex-row items-center gap-3">
            {row.map((keyItem) => (
              <Pressable
                key={keyItem.digit}
                onPressIn={() => onDigitPressIn?.(keyItem.digit)}
                onPress={() => onDigitPress(keyItem.digit)}
                onLongPress={
                  keyItem.digit === '0' ? () => onDigitPress('+') : undefined
                }
                accessibilityRole="button"
                accessibilityLabel={`Key ${keyItem.digit}`}
                className={`flex-1 items-center justify-center rounded-2xl active:scale-95 ${
                  isCompactHeight ? 'h-[58px]' : 'h-[64px]'
                } ${
                  isDark
                    ? 'bg-[#292B33] active:bg-[#3A3D49]'
                    : 'bg-slate-100 active:bg-slate-200'
                }`}
              >
                <Text
                  className={`text-[24px] font-semibold leading-7 ${
                    isDark ? 'text-[#F9FAFB]' : 'text-gray-900'
                  }`}
                >
                  {keyItem.digit}
                </Text>
                {keyItem.letters ? (
                  <Text
                    className={`text-[10px] font-semibold tracking-widest ${
                      isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                    }`}
                  >
                    {keyItem.letters}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ))}
      </View>

      {/* Bottom Green Call Button / Dual SIM Options */}
      <View className={`items-center ${isCompactHeight ? 'mt-3' : 'mt-4'}`}>
        {hasTwoSims ? (
          <View className="w-full flex-row items-start justify-center gap-6 px-2">
            {activeSims.map((sim) => (
              <View key={sim.subscriptionId} className="flex-1 items-center">
                <Pressable
                  onPress={() => onCall(sim)}
                  accessibilityRole="button"
                  accessibilityLabel={`Call with SIM ${sim.slotNumber} ${sim.displayName}`}
                  style={{ backgroundColor: accentColor }}
                  className="h-14 w-14 items-center justify-center rounded-full shadow-md active:scale-95 active:opacity-90"
                >
                  <Phone size={24} color="#FFFFFF" />
                </Pressable>
                <Text
                  numberOfLines={1}
                  className={`mt-1 text-xs font-bold ${
                    isDark ? 'text-[#F9FAFB]' : 'text-[#111827]'
                  }`}
                >
                  SIM {sim.slotNumber}
                  {sim.isEmbedded ? ' (eSIM)' : ''}
                </Text>
                <Text
                  numberOfLines={1}
                  className={`text-center text-[11px] ${
                    isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                  }`}
                >
                  {sim.number || sim.displayName}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <View className="items-center">
            <Pressable
              onPress={() => onCall(hasSingleSim ? activeSims[0] : null)}
              accessibilityRole="button"
              accessibilityLabel={
                hasSingleSim
                  ? `Call with SIM ${activeSims[0].slotNumber}`
                  : 'Place Call'
              }
              style={{ backgroundColor: accentColor }}
              className="h-14 w-14 items-center justify-center rounded-full shadow-md active:scale-95 active:opacity-90"
            >
              <Phone size={24} color="#FFFFFF" />
            </Pressable>

            {hasSingleSim ? (
              <Text
                numberOfLines={1}
                className={`mt-1 text-xs font-medium ${
                  isDark ? 'text-[#9CA3AF]' : 'text-[#64748B]'
                }`}
              >
                SIM {activeSims[0].slotNumber} ·{' '}
                {activeSims[0].number || activeSims[0].displayName}
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
});

export default DialerKeypadPanel;
