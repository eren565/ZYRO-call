import React, { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Delete, Phone } from 'lucide-react-native';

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
 * Full-screen Dialer keypad route opened from the floating dial-pad button.
 */
export default function DialerScreen() {
  const params = useLocalSearchParams();
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    if (typeof params.number === 'string' && params.number.length > 0) {
      setPhoneNumber(params.number);
    }
  }, [params.number]);

  const handleDigitPress = (digit) => {
    Haptics.selectionAsync().catch(() => {});
    setPhoneNumber((prev) => prev + digit);
  };

  const handleBackspace = () => {
    Haptics.selectionAsync().catch(() => {});
    setPhoneNumber((prev) => prev.slice(0, -1));
  };

  const handleCall = () => {
    if (!phoneNumber.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const sanitized = phoneNumber.replace(/[^\d+*#]/g, '');
    Linking.openURL(`tel:${sanitized}`).catch(() => {});
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-5 py-3">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Close Dialer"
          className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
        >
          <ArrowLeft size={20} color="#0F172A" />
        </Pressable>
        <Text className="text-base font-bold text-slate-900">ZYRO Dialer</Text>
        <View className="h-10 w-10" />
      </View>

      <View className="flex-1 justify-end px-6 pb-8">
        <View className="mb-8 min-h-[64px] items-center justify-center px-4">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className="text-4xl font-semibold tracking-wider text-slate-900"
          >
            {phoneNumber || 'Enter number'}
          </Text>
        </View>

        <View className="gap-3.5">
          {KEYPAD_ROWS.map((row, rowIdx) => (
            <View key={rowIdx} className="flex-row justify-around">
              {row.map((keyItem) => (
                <Pressable
                  key={keyItem.digit}
                  onPress={() => handleDigitPress(keyItem.digit)}
                  onLongPress={
                    keyItem.digit === '0'
                      ? () => handleDigitPress('+')
                      : undefined
                  }
                  className="h-20 w-20 items-center justify-center rounded-full bg-slate-100 active:bg-slate-200"
                >
                  <Text className="text-2xl font-semibold text-slate-900">
                    {keyItem.digit}
                  </Text>
                  {keyItem.letters ? (
                    <Text className="text-[10px] font-semibold tracking-widest text-slate-500">
                      {keyItem.letters}
                    </Text>
                  ) : null}
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        <View className="mt-6 flex-row items-center justify-around">
          <View className="h-16 w-16" />

          <Pressable
            onPress={handleCall}
            accessibilityRole="button"
            accessibilityLabel="Place Call"
            className="h-16 w-16 items-center justify-center rounded-full bg-green-500 shadow-md active:bg-green-600"
          >
            <Phone size={26} color="#FFFFFF" />
          </Pressable>

          <Pressable
            onPress={handleBackspace}
            onLongPress={() => setPhoneNumber('')}
            accessibilityRole="button"
            accessibilityLabel="Backspace"
            className="h-16 w-16 items-center justify-center rounded-full active:bg-slate-100"
          >
            <Delete size={24} color="#475569" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
