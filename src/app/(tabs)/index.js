import React, { useMemo, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AppHeader from '../../components/header/AppHeader';
import CallLogRow from '../../components/calls/CallLogRow';
import { FAB_METRICS, FILTER_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';

const SAMPLE_CALLS = [
  {
    id: '1',
    name: 'Aarav Sharma',
    number: '+91 98765 43210',
    type: 'incoming',
    dateGroup: 'Today',
    time: '10:42 AM',
    duration: '4m 18s',
    sim: 1,
    isHd: true,
  },
  {
    id: '2',
    name: 'Priya Nair',
    number: '+91 98111 22334',
    type: 'missed',
    dateGroup: 'Today',
    time: '9:15 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '3',
    name: 'Kabir Mehta',
    number: '+91 98220 44556',
    type: 'outgoing',
    dateGroup: 'Today',
    time: '8:05 AM',
    duration: '1m 42s',
    sim: 2,
    isHd: true,
  },
  {
    id: '4',
    name: 'Rohan Verma',
    number: '+91 97654 11223',
    type: 'outgoing',
    dateGroup: 'Yesterday',
    time: '7:30 PM',
    duration: '12m 05s',
    sim: 1,
    isHd: true,
  },
  {
    id: '5',
    name: 'Meera Kapoor',
    number: '+91 99887 66554',
    type: 'incoming',
    dateGroup: 'Yesterday',
    time: '3:18 PM',
    duration: '2m 50s',
    sim: 2,
    isHd: false,
  },
  {
    id: '6',
    name: 'Ananya Joshi',
    number: '+91 98450 77889',
    type: 'missed',
    dateGroup: 'Yesterday',
    time: '11:12 AM',
    duration: '',
    sim: 1,
    isHd: false,
  },
  {
    id: '7',
    name: 'Vikram Patel',
    number: '+91 98980 12345',
    type: 'incoming',
    dateGroup: '26 Nov 2026',
    time: '6:40 PM',
    duration: '6m 12s',
    sim: 1,
    isHd: true,
  },
  {
    id: '8',
    name: 'Sneha Kulkarni',
    number: '+91 97300 99881',
    type: 'outgoing',
    dateGroup: '26 Nov 2026',
    time: '1:25 PM',
    duration: '3m 04s',
    sim: 2,
    isHd: false,
  },
];

/**
 * Default ZYRO home tab showing date-grouped compact recent call history.
 */
export default function RecentCallsScreen() {
  const { theme } = useAppPreferences();
  const [filter, setFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const sections = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const groups = new Map();

    for (const call of SAMPLE_CALLS) {
      if (filter === 'missed' && call.type !== 'missed') continue;
      if (
        normalizedQuery &&
        !call.name.toLowerCase().includes(normalizedQuery) &&
        !call.number.toLowerCase().includes(normalizedQuery)
      ) {
        continue;
      }

      if (!groups.has(call.dateGroup)) {
        groups.set(call.dateGroup, []);
      }
      groups.get(call.dateGroup).push(call);
    }

    return Array.from(groups.entries()).map(([title, data]) => ({
      title,
      data,
    }));
  }, [filter, searchQuery]);

  const handleOpenDialer = (call) => {
    router.push({
      pathname: '/dialer',
      params: { number: call.number },
    });
  };

  const scrollBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 24;

  return (
    <SafeAreaView
      edges={['top']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <View className="flex-row items-center gap-2 px-4 pb-1.5 pt-2.5">
        <Pressable
          onPress={() => setFilter('all')}
          style={{
            height: FILTER_METRICS.height,
            paddingHorizontal: FILTER_METRICS.paddingHorizontal,
            backgroundColor:
              filter === 'all' ? theme.accent : theme.surfaceSecondary,
          }}
          className="items-center justify-center rounded-full"
        >
          <Text
            style={{
              fontSize: FILTER_METRICS.fontSize,
              color: filter === 'all' ? '#FFFFFF' : theme.textSecondary,
            }}
            className="font-semibold"
          >
            All
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFilter('missed')}
          style={{
            height: FILTER_METRICS.height,
            paddingHorizontal: FILTER_METRICS.paddingHorizontal,
            backgroundColor:
              filter === 'missed' ? theme.accent : theme.surfaceSecondary,
          }}
          className="items-center justify-center rounded-full"
        >
          <Text
            style={{
              fontSize: FILTER_METRICS.fontSize,
              color: filter === 'missed' ? '#FFFFFF' : theme.textSecondary,
            }}
            className="font-semibold"
          >
            Missed
          </Text>
        </Pressable>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 10,
          paddingBottom: scrollBottomSpace,
        }}
        ItemSeparatorComponent={() => <View className="h-2" />}
        renderSectionHeader={({ section: { title } }) => (
          <View className="px-2.5 pb-1 pt-2.5">
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[12.5px] font-semibold"
            >
              {title}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <CallLogRow
            call={item}
            onPressCall={handleOpenDialer}
            onPressRow={handleOpenDialer}
          />
        )}
        ListEmptyComponent={() => (
          <View className="items-center py-12">
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[14px]"
            >
              No matching calls found.
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
