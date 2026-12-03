import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Check, ChevronRight, Info, Shuffle } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  AVATAR_COLLECTIONS,
  getCachedAvatarLibraryState,
  loadAvatarLibraryState,
  setAutoAssignEnabled,
  setCollectionEnabled,
  setSimpleStyleEnabled,
  subscribeAvatarLibrary,
} from '../utils/avatarLibraryStorage';
import { safePush } from '../utils/navigation';

/**
 * Avatar Library listing independent collections (Chronicles of the Supernatural
 * and LITTLE WEIRD LEGENDS directly below it) plus automatic shuffle toggle.
 */
export default function AvatarLibraryScreen() {
  const { theme } = useAppPreferences();
  const isDark = theme.isDark;

  const [libraryState, setLibraryState] = useState(getCachedAvatarLibraryState);

  useEffect(() => {
    return subscribeAvatarLibrary(setLibraryState);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadAvatarLibraryState()
        .then((nextState) => {
          if (active) setLibraryState(nextState);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [])
  );

  const handleToggleCollection = async (collectionId, currentlyEnabled) => {
    const updated = await setCollectionEnabled(
      collectionId,
      !currentlyEnabled
    );
    setLibraryState(updated);
  };

  const handleToggleAutoAssign = async (val) => {
    const updated = await setAutoAssignEnabled(val);
    setLibraryState(updated);
  };

  const handleActivateSimpleStyle = async () => {
    const updated = await setSimpleStyleEnabled(true);
    setLibraryState(updated);
  };

  const openCollection = useCallback((collectionId) => {
    safePush({
      pathname: '/manage-avatars',
      params: { collectionId },
    });
  }, []);

  const simpleStyleActive = Boolean(libraryState?.simpleStyleEnabled);
  const autoAssignEnabled = Boolean(libraryState?.autoAssignEnabled);
  const manualCount = Object.keys(libraryState?.manualAssignments || {}).length;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      <SubScreenHeader
        title="Avatar Library"
        subtitle="Choose and manage your contact avatars."
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingVertical: 16, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Information Section */}
        <View
          className={`flex-row items-start gap-3 rounded-2xl border p-4 ${
            isDark
              ? 'border-[#2D313C] bg-[#1F2128]'
              : 'border-green-200/70 bg-green-50/70'
          }`}
        >
          <View className="mt-0.5">
            <Info size={18} color="#22C55E" />
          </View>
          <Text
            className={`flex-1 text-xs leading-5 ${
              isDark ? 'text-[#D1D5DB]' : 'text-slate-600'
            }`}
          >
            Give your contacts a fresh look with exclusive avatar collections.
            Contacts with real Android photos always keep their original photos.
          </Text>
        </View>

        {/* Automatic Avatar Shuffle Control */}
        <View
          className={`flex-row items-center justify-between rounded-2xl border p-4 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128]'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <View className="flex-1 flex-row items-center gap-3 pr-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-green-500/15">
              <Shuffle size={18} color="#22C55E" />
            </View>
            <View className="flex-1">
              <Text
                className={`text-sm font-bold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                }`}
              >
                Automatic Avatar Shuffle
              </Text>
              <Text
                className={`mt-0.5 text-[11px] leading-4 ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                Randomly assign enabled packs to contacts without photos
                {manualCount > 0 ? ` · ${manualCount} manual pinned` : ''}
              </Text>
            </View>
          </View>

          <Switch
            value={!simpleStyleActive && autoAssignEnabled}
            onValueChange={handleToggleAutoAssign}
            trackColor={{ false: '#CBD5E1', true: '#22C55E' }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Collection & Style Selection */}
        <View className="gap-3.5">
          <Text
            className={`text-xs font-bold uppercase tracking-wider ${
              isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
            }`}
          >
            Avatar Style & Packs
          </Text>

          {/* SIMPLE STYLE (No Manage button, no Select All, no avatar grid) */}
          <Pressable
            onPress={handleActivateSimpleStyle}
            accessibilityRole="radio"
            accessibilityState={{ selected: simpleStyleActive }}
            accessibilityLabel="Activate SIMPLE STYLE"
            className={`rounded-3xl border p-4 ${
              simpleStyleActive
                ? isDark
                  ? 'border-green-500/60 bg-[#1F2422] active:bg-[#242B28]'
                  : 'border-green-400 bg-green-50/40 active:bg-green-50'
                : isDark
                  ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
                  : 'border-slate-200 bg-slate-50 active:bg-slate-100'
            }`}
          >
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-1 flex-row items-center gap-3.5">
                <View
                  className={`h-16 w-16 items-center justify-center rounded-full border-2 bg-green-100 ${
                    simpleStyleActive
                      ? 'border-green-500'
                      : isDark
                        ? 'border-[#3E4250]'
                        : 'border-slate-200'
                  }`}
                >
                  <Text className="text-2xl font-bold text-green-700">A</Text>
                </View>

                <View className="flex-1">
                  <Text
                    className={`text-base font-bold ${
                      isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                    }`}
                  >
                    SIMPLE STYLE
                  </Text>

                  <View className="mt-1 flex-row items-center gap-2">
                    <View
                      className={`rounded-full px-2.5 py-0.5 ${
                        simpleStyleActive
                          ? 'bg-green-500/15'
                          : isDark
                            ? 'bg-[#292B33]'
                            : 'bg-slate-200/80'
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-semibold ${
                          simpleStyleActive
                            ? 'text-green-600'
                            : isDark
                              ? 'text-[#9CA3AF]'
                              : 'text-slate-600'
                        }`}
                      >
                        {simpleStyleActive ? 'Active' : 'Tap to activate'}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View
                className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
                  simpleStyleActive
                    ? 'border-green-500 bg-green-500'
                    : isDark
                      ? 'border-[#4B5563] bg-transparent'
                      : 'border-slate-300 bg-white'
                }`}
              >
                {simpleStyleActive ? (
                  <Check size={15} color="#FFFFFF" strokeWidth={3} />
                ) : null}
              </View>
            </View>

            <Text
              className={`mt-3 text-xs leading-5 ${
                isDark ? 'text-[#D1D5DB]' : 'text-slate-600'
              }`}
            >
              Clean circular initial-letter placeholders for contacts without
              profile photos.
            </Text>
          </Pressable>

          {AVATAR_COLLECTIONS.map((collection) => {
            const colState = libraryState?.collections?.[collection.id];
            const isEnabled = !simpleStyleActive && Boolean(colState?.enabled);
            const selectedCount =
              colState?.selectedAvatarIds?.length ?? collection.avatars.length;
            const totalCount = collection.avatars.length;

            return (
              <Pressable
                key={collection.id}
                onPress={() => openCollection(collection.id)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${collection.name}`}
                className={`rounded-3xl border p-4 ${
                  isEnabled
                    ? isDark
                      ? 'border-green-500/60 bg-[#1F2422] active:bg-[#242B28]'
                      : 'border-green-400 bg-green-50/40 active:bg-green-50'
                    : isDark
                      ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
                      : 'border-slate-200 bg-slate-50 active:bg-slate-100'
                }`}
              >
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 flex-row items-center gap-3.5">
                    {collection.previewSource ? (
                      <View
                        style={{
                          width: 64,
                          height: 64,
                          borderRadius: 32,
                          borderWidth: 2,
                          borderColor: isEnabled
                            ? '#22C55E'
                            : isDark
                              ? '#3E4250'
                              : '#E2E8F0',
                          backgroundColor: isDark ? '#252834' : '#F1F5F9',
                          overflow: 'hidden',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: collection.hasTransparentPngs ? 4 : 0,
                        }}
                      >
                        <Image
                          source={collection.previewSource}
                          recyclingKey={collection.id}
                          cachePolicy="memory-disk"
                          contentFit={collection.hasTransparentPngs ? 'contain' : 'cover'}
                          style={{ width: '100%', height: '100%' }}
                        />
                      </View>
                    ) : (
                      <View
                        className={`h-16 w-16 items-center justify-center rounded-full border-2 bg-green-500/15 ${
                          isEnabled ? 'border-green-500' : 'border-slate-200'
                        }`}
                      >
                        <Text className="text-lg font-bold text-green-600">
                          {collection.name.charAt(0)}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        className={`text-base font-bold ${
                          isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                        }`}
                      >
                        {collection.name}
                      </Text>

                      <View className="mt-1 flex-row items-center gap-2">
                        <View
                          className={`rounded-full px-2.5 py-0.5 ${
                            isEnabled
                              ? 'bg-green-500/15'
                              : isDark
                                ? 'bg-[#292B33]'
                                : 'bg-slate-200/80'
                          }`}
                        >
                          <Text
                            className={`text-[11px] font-semibold ${
                              isEnabled
                                ? 'text-green-600'
                                : isDark
                                  ? 'text-[#9CA3AF]'
                                  : 'text-slate-600'
                            }`}
                          >
                            {isEnabled ? 'Enabled' : 'Disabled'}
                          </Text>
                        </View>
                        <Text
                          className={`text-[11px] font-medium ${
                            isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                          }`}
                        >
                          Selected: {selectedCount} / {totalCount}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Collection Selection Circle */}
                  <Pressable
                    onPress={() =>
                      handleToggleCollection(collection.id, isEnabled)
                    }
                    hitSlop={10}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isEnabled }}
                    accessibilityLabel={`Enable ${collection.name}`}
                    className={`h-7 w-7 items-center justify-center rounded-full border-2 ${
                      isEnabled
                        ? 'border-green-500 bg-green-500'
                        : isDark
                          ? 'border-[#4B5563] bg-transparent'
                          : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isEnabled ? (
                      <Check size={15} color="#FFFFFF" strokeWidth={3} />
                    ) : null}
                  </Pressable>
                </View>

                <Text
                  className={`mt-3 text-xs leading-5 ${
                    isDark ? 'text-[#D1D5DB]' : 'text-slate-600'
                  }`}
                >
                  {collection.description}
                </Text>

                {/* Bottom-right Manage Avatars Button */}
                <View className="mt-4 flex-row items-center justify-end">
                  <Pressable
                    onPress={() => openCollection(collection.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Manage Avatars for ${collection.name}`}
                    className="flex-row items-center gap-1.5 rounded-full bg-green-500 px-4 py-2 active:bg-green-600"
                  >
                    <Text className="text-xs font-bold text-white">
                      Manage Avatars
                    </Text>
                    <ChevronRight size={15} color="#FFFFFF" />
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
