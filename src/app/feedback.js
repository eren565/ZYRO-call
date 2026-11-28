import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { Star } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';

const CATEGORIES = ['General', 'Bug Report', 'UI / Design', 'Feature Request'];

/**
 * Feedback form screen with category, optional rating, message input, and honest submit handling.
 */
export default function FeedbackScreen() {
  const { theme } = useAppPreferences();
  const [category, setCategory] = useState('General');
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (!message.trim()) {
      Alert.alert(
        'Message Required',
        'Please enter your feedback before continuing.'
      );
      return;
    }

    const endpoint = Constants.expoConfig?.extra?.feedbackUrl;
    if (!endpoint) {
      Alert.alert(
        'Backend Not Configured',
        'No feedback submission server or destination is configured yet in this build, so your message was not sent remotely.'
      );
      return;
    }

    Alert.alert(
      'Feedback Ready',
      `Configured endpoint detected (${endpoint}). Wire your network request handler to submit.`
    );
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ backgroundColor: theme.background }}
      className="flex-1"
    >
      <SubScreenHeader
        title="Give Us Feedback!"
        subtitle="Help shape ZYRO"
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-sm font-bold"
          >
            Feedback Category
          </Text>
          <View className="mt-3 flex-row flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={{
                    borderColor: selected ? theme.accent : theme.divider,
                    backgroundColor: selected
                      ? 'rgba(34, 197, 94, 0.14)'
                      : theme.background,
                  }}
                  className="rounded-full border px-3.5 py-2"
                >
                  <Text
                    style={{
                      color: selected ? theme.accent : theme.textPrimary,
                    }}
                    className="text-xs font-semibold"
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-sm font-bold"
          >
            Optional Rating
          </Text>
          <View className="mt-3 flex-row items-center gap-2">
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= rating;
              return (
                <Pressable
                  key={value}
                  onPress={() => setRating(value === rating ? 0 : value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Rate ${value} out of 5`}
                  className="h-10 w-10 items-center justify-center rounded-full"
                >
                  <Star
                    size={24}
                    color={filled ? theme.accent : theme.textSecondary}
                    fill={filled ? theme.accent : 'transparent'}
                  />
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
          }}
          className="rounded-2xl border p-4"
        >
          <Text
            style={{ color: theme.textPrimary }}
            className="text-sm font-bold"
          >
            Message
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Describe your feedback, suggestion, or issue..."
            placeholderTextColor={theme.textSecondary}
            multiline
            textAlignVertical="top"
            style={{
              backgroundColor: theme.background,
              borderColor: theme.divider,
              color: theme.textPrimary,
              minHeight: 120,
            }}
            className="mt-2.5 rounded-xl border p-3 text-sm"
          />
        </View>

        <Pressable
          onPress={handleSubmit}
          style={{ backgroundColor: theme.accent }}
          className="min-h-[50px] items-center justify-center rounded-2xl px-5 py-3.5"
        >
          <Text className="text-[15px] font-bold text-white">
            Submit Feedback
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
