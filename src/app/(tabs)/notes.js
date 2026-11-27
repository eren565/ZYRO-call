import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FileText, Plus } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';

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
  const [notes, setNotes] = useState(INITIAL_NOTES);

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

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <AppHeader title="Notes" subtitle="Call reminders & context" />

      <View className="px-5 pt-4 pb-2">
        <Pressable
          onPress={addQuickNote}
          className="flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-3 active:bg-green-600"
        >
          <Plus size={18} color="#FFFFFF" />
          <Text className="text-sm font-bold text-white">New Call Note</Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pt-2 pb-28 gap-3"
      >
        {notes.map((item) => (
          <View
            key={item.id}
            className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <FileText size={16} color="#16A34A" />
                <Text className="text-sm font-bold text-slate-900">
                  {item.contact}
                </Text>
              </View>
              <Text className="text-xs text-slate-400">{item.updatedAt}</Text>
            </View>
            <Text className="mt-2 text-sm leading-5 text-slate-600">
              {item.note}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
