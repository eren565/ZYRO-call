import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FileText, Plus } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';
import { CARD_METRICS, FAB_METRICS } from '../../constants/layout';
import { useAppPreferences } from '../../context/AppPreferencesContext';

const INITIAL_NOTES = [
  {
    id: '1',
    contact: 'Aarav Sharma',
    note: 'Follow up on Android release checklist tomorrow at 11 AM.',
    updatedAt: 'Today, 10:48 AM',
  },
  {
    id: '2',
    contact: 'Rohan Verma',
    note: 'Confirmed invoice details and delivery address.',
    updatedAt: 'Yesterday',
  },
];

const NoteSeparator = () => <View style={{ height: CARD_METRICS.gap }} />;

const NoteCard = React.memo(function NoteCard({ item, theme }) {
  return (
    <View
      style={{
        minHeight: CARD_METRICS.minHeight,
        paddingHorizontal: CARD_METRICS.paddingHorizontal,
        paddingVertical: 16,
        backgroundColor: theme.surface,
        borderColor: theme.divider,
      }}
      className="justify-center rounded-2xl border"
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2.5">
          <FileText size={20} color={theme.accent} />
          <Text
            numberOfLines={1}
            style={{ fontSize: 17, color: theme.textPrimary }}
            className="flex-1 font-semibold"
          >
            {item.contact}
          </Text>
        </View>
        <Text
          style={{ color: theme.textSecondary }}
          className="text-[13px]"
        >
          {item.updatedAt}
        </Text>
      </View>
      <Text
        style={{ color: theme.textSecondary }}
        className="mt-2.5 text-[15px] leading-6"
      >
        {item.note}
      </Text>
    </View>
  );
});

/**
 * Call Notes tab for capturing quick post-call reminders.
 */
export default function NotesScreen() {
  const { theme } = useAppPreferences();
  const [notes, setNotes] = useState(INITIAL_NOTES);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNotes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return notes;
    return notes.filter(
      (item) =>
        item.contact.toLowerCase().includes(normalizedQuery) ||
        item.note.toLowerCase().includes(normalizedQuery)
    );
  }, [notes, searchQuery]);

  const addQuickNote = useCallback(() => {
    setNotes((prev) => {
      const nextId = String(prev.length + 1);
      return [
        {
          id: nextId,
          contact: 'Quick Call Note',
          note: `Call follow-up note #${nextId}`,
          updatedAt: 'Just now',
        },
        ...prev,
      ];
    });
  }, []);

  const keyExtractor = useCallback((item) => item.id, []);

  const renderNoteItem = useCallback(
    ({ item }) => <NoteCard item={item} theme={theme} />,
    [theme]
  );

  const renderEmptyComponent = useCallback(
    () => (
      <View className="items-center py-12">
        <Text style={{ color: theme.textSecondary }} className="text-[15px]">
          No matching notes found.
        </Text>
      </View>
    ),
    [theme.textSecondary]
  );

  const scrollBottomSpace =
    FAB_METRICS.size + FAB_METRICS.marginBottomAboveTabs + 24;

  return (
    <SafeAreaView
      edges={['top']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <View className="px-4 pb-2 pt-4">
        <Pressable
          onPress={addQuickNote}
          style={{ backgroundColor: theme.accent }}
          className="min-h-[50px] flex-row items-center justify-center gap-2.5 rounded-2xl px-5 py-3 active:opacity-90"
        >
          <Plus size={21} color="#FFFFFF" />
          <Text className="text-[16px] font-bold text-white">
            New Call Note
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredNotes}
        keyExtractor={keyExtractor}
        renderItem={renderNoteItem}
        ItemSeparatorComponent={NoteSeparator}
        ListEmptyComponent={renderEmptyComponent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: scrollBottomSpace,
        }}
      />
    </SafeAreaView>
  );
}
