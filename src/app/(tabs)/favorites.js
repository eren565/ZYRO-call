import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Phone, Star } from 'lucide-react-native';
import AppHeader from '../../components/header/AppHeader';

const FAVORITE_CONTACTS = [
  { id: '1', name: 'Aarav Sharma', tag: 'Work', number: '+91 98765 43210' },
  { id: '2', name: 'Priya Nair', tag: 'Family', number: '+91 98111 22334' },
  { id: '3', name: 'Rohan Verma', tag: 'Team', number: '+91 97654 11223' },
  { id: '4', name: 'Meera Kapoor', tag: 'Friend', number: '+91 99887 66554' },
];

/**
 * Favorites tab for one-tap speed dialing.
 */
export default function FavoritesScreen() {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <AppHeader title="Favorites" subtitle="Speed dial contacts" />

      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pt-4 pb-28 gap-3"
      >
        {FAVORITE_CONTACTS.map((fav) => (
          <Pressable
            key={fav.id}
            onPress={() =>
              router.push({
                pathname: '/dialer',
                params: { number: fav.number },
              })
            }
            className="flex-row items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 active:bg-slate-100"
          >
            <View className="flex-row items-center gap-3.5">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <Star size={20} color="#16A34A" />
              </View>
              <View>
                <Text className="text-base font-bold text-slate-900">
                  {fav.name}
                </Text>
                <Text className="mt-0.5 text-xs text-slate-500">
                  {fav.tag} · {fav.number}
                </Text>
              </View>
            </View>

            <View className="h-10 w-10 items-center justify-center rounded-full bg-green-500">
              <Phone size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
