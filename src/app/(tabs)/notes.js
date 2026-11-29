import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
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

/**
 * Call Notes tab for capturing quick post-call reminders.
 */
export default function NotesScreen() {
  const { theme } = useAppPreferences();
  const [notes, setNotes] = useState(INITIAL_NOTES);
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredNotes = notes.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.contact.toLowerCase().includes(normalizedQuery) ||
      item.note.toLowerCase().includes(normalizedQuery)
    );
  });

  const addQuickNote = () => {
    const nextId = String(notes.length + 1);
    setNotes((prev) => [
      {
        id: nextId,
        contact: 'Quick Call Note',
        note: `Call follow-up note #${nextId}`,
        updatedAt: 'Just now',
      },
      ...prev,
    ]);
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

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{
          paddingTop: 10,
          paddingBottom: scrollBottomSpace,
          gap: CARD_METRICS.gap,
        }}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotes.length === 0 ? (
          <View className="items-center py-12">
            <Text
              style={{ color: theme.textSecondary }}
              className="text-[15px]"
            >
              No matching notes found.
            </Text>
          </View>
        ) : (
          filteredNotes.map((item) => (
            <View
              key={item.id}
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
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
