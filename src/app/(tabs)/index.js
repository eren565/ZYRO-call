import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOutgoing,
} from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';

const SAMPLE_CALLS = [
  {
    id: '1',
    name: 'Aarav Sharma',
    number: '+91 98765 43210',
    type: 'incoming',
    time: '10:42 AM',
    duration: '4m 18s',
  },
  {
    id: '2',
    name: 'Priya Nair',
    number: '+91 98111 22334',
    type: 'missed',
    time: '9:15 AM',
    duration: 'Missed',
  },
  {
    id: '3',
    name: 'Rohan Verma',
    number: '+91 97654 11223',
    type: 'outgoing',
    time: 'Yesterday',
    duration: '12m 05s',
  },
  {
    id: '4',
    name: 'Meera Kapoor',
    number: '+91 99887 66554',
    type: 'incoming',
    time: 'Yesterday',
    duration: '2m 50s',
  },
];

function CallDirectionIcon({ type }) {
  if (type === 'missed') {
    return <PhoneMissed size={16} color="#EF4444" />;
  }
  if (type === 'outgoing') {
    return <PhoneOutgoing size={16} color="#16A34A" />;
  }
  return <PhoneIncoming size={16} color="#22C55E" />;
}

/**
 * Default ZYRO home tab showing recent calls.
 */
export default function RecentCallsScreen() {
  const [filter, setFilter] = useState('all');

  const filteredCalls =
    filter === 'missed'
      ? SAMPLE_CALLS.filter((call) => call.type === 'missed')
      : SAMPLE_CALLS;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <AppHeader title="ZYRO" subtitle="Recent Calls" />

      <View className="flex-row gap-2 px-5 pt-4 pb-2">
        <Pressable
          onPress={() => setFilter('all')}
          className={`rounded-full px-4 py-1.5 ${
            filter === 'all' ? 'bg-green-500' : 'bg-slate-100'
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              filter === 'all' ? 'text-white' : 'text-slate-600'
            }`}
          >
            All
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFilter('missed')}
          className={`rounded-full px-4 py-1.5 ${
            filter === 'missed' ? 'bg-green-500' : 'bg-slate-100'
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              filter === 'missed' ? 'text-white' : 'text-slate-600'
            }`}
          >
            Missed
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pt-2 pb-28 gap-3"
      >
        {filteredCalls.map((call) => (
          <View
            key={call.id}
            className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3.5"
          >
            <View className="flex-row items-center gap-3.5">
              <View className="h-11 w-11 items-center justify-center rounded-full bg-green-100">
                <Text className="text-base font-bold text-green-700">
                  {call.name.charAt(0)}
                </Text>
              </View>

              <View>
                <Text
                  className={`text-base font-semibold ${
                    call.type === 'missed' ? 'text-red-600' : 'text-slate-900'
                  }`}
                >
                  {call.name}
                </Text>
                <View className="mt-0.5 flex-row items-center gap-1.5">
                  <CallDirectionIcon type={call.type} />
                  <Text className="text-xs text-slate-500">
                    {call.time} · {call.duration}
                  </Text>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/dialer',
                  params: { number: call.number },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Call ${call.name}`}
              className="h-10 w-10 items-center justify-center rounded-full bg-green-50 active:bg-green-100"
            >
              <Phone size={18} color="#16A34A" />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
