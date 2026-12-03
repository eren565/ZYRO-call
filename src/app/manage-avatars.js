import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Check, Eye, SlidersHorizontal, UserCheck, X } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  CHRONICLES_PACK_ID,
  assignManualAvatarsToContacts,
  getAvatarCollectionById,
  getCachedAvatarLibraryState,
  loadAvatarLibraryState,
  saveCollectionSelectedIds,
} from '../utils/avatarLibraryStorage';
import { fetchDeviceContacts } from '../utils/contactsHelper';
import { safeBack } from '../utils/navigation';

const AvatarGridCell = React.memo(
  function AvatarGridCell({
    item,
    isSelected,
    selectionMode,
    isDark,
    hasTransparentPngs,
    onToggle,
    onPreview,
  }) {
    return (
      <Pressable
        onPress={() => onToggle(item.id)}
        onLongPress={() => onPreview(item)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected }}
        accessibilityLabel={`${item.name}, ${item.subtitle}`}
        className={`m-1.5 flex-1 items-center rounded-2xl border p-3 active:scale-95 ${
          isSelected
            ? isDark
              ? 'border-green-500/70 bg-[#1F2522] active:bg-[#262E2A]'
              : 'border-green-500 bg-green-50/80 active:bg-green-100/80'
            : isDark
              ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
              : 'border-slate-200 bg-slate-50 active:bg-slate-100'
        }`}
      >
        <View className="w-full flex-row items-center justify-between">
          {item.code ? (
            <View
              className={`rounded-full px-1.5 py-0.5 ${
                item.isCountryCodeBadge
                  ? 'bg-cyan-500/15'
                  : isDark
                    ? 'bg-[#292B33]'
                    : 'bg-slate-200/80'
              }`}
            >
              <Text
                className={`text-[10px] font-bold ${
                  item.isCountryCodeBadge
                    ? 'text-cyan-400'
                    : isDark
                      ? 'text-[#D1D5DB]'
                      : 'text-slate-700'
                }`}
              >
                {item.code}
              </Text>
            </View>
          ) : (
            <View />
          )}

          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={(e) => {
                e?.stopPropagation?.();
                onPreview(item);
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Preview ${item.name}`}
              className="h-5 w-5 items-center justify-center rounded-full"
            >
              <Eye size={13} color={isDark ? '#9CA3AF' : '#64748B'} />
            </Pressable>

            <View
              className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                isSelected
                  ? 'border-green-500 bg-green-500'
                  : selectionMode
                    ? 'border-green-500/60 bg-transparent'
                    : isDark
                      ? 'border-[#4B5563] bg-transparent'
                      : 'border-slate-300 bg-white'
              }`}
            >
              {isSelected ? (
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              ) : null}
            </View>
          </View>
        </View>

        <View
          style={{
            marginTop: 6,
            width: 66,
            height: 66,
            borderRadius: 33,
            borderWidth: 2,
            borderColor: isSelected
              ? '#22C55E'
              : isDark
                ? '#3E4250'
                : '#E2E8F0',
            backgroundColor: isDark ? '#252834' : '#F1F5F9',
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
            padding: hasTransparentPngs ? 4 : 0,
          }}
        >
          <Image
            source={item.source}
            recyclingKey={item.id}
            cachePolicy="memory-disk"
            contentFit={hasTransparentPngs ? 'contain' : 'cover'}
            transition={90}
            style={{ width: '100%', height: '100%' }}
          />
        </View>

        <Text
          numberOfLines={2}
          className={`mt-2.5 text-center text-xs font-bold leading-4 ${
            isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
          }`}
        >
          {item.name}
        </Text>
      </Pressable>
    );
  },
  (prev, next) =>
    prev.item.id === next.item.id &&
    prev.isSelected === next.isSelected &&
    prev.selectionMode === next.selectionMode &&
    prev.isDark === next.isDark &&
    prev.hasTransparentPngs === next.hasTransparentPngs
);

/**
 * Responsive grid collection screen & Manage Avatars view for a single isolated collection
 * with Select All, Deselect All, Manual Apply, Cancel, and Save Changes.
 */
export default function ManageAvatarsScreen() {
  const params = useLocalSearchParams();
  const { width: screenWidth } = useWindowDimensions();
  const { theme } = useAppPreferences();
  const isDark = theme.isDark;

  const numColumns = screenWidth >= 680 ? 4 : screenWidth >= 360 ? 3 : 2;

  const collectionId =
    typeof params.collectionId === 'string' && params.collectionId.length > 0
      ? params.collectionId
      : CHRONICLES_PACK_ID;

  const collection = useMemo(
    () => getAvatarCollectionById(collectionId),
    [collectionId]
  );

  const initialColIds = useMemo(
    () =>
      getCachedAvatarLibraryState()?.collections?.[collection.id]
        ?.selectedAvatarIds || [],
    [collection.id]
  );

  const [selectedIds, setSelectedIds] = useState(initialColIds);
  const [savedSnapshotIds, setSavedSnapshotIds] = useState(initialColIds);
  const [selectionMode, setSelectionMode] = useState(false);
  const [showManageMenu, setShowManageMenu] = useState(false);
  const [saving, setSaving] = useState(false);

  // Manual contact picker & avatar preview modal states
  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const [deviceContacts, setDeviceContacts] = useState([]);
  const [pickedContactIds, setPickedContactIds] = useState([]);
  const [previewAvatar, setPreviewAvatar] = useState(null);
  const [overrideAvatarIds, setOverrideAvatarIds] = useState(null);

  useEffect(() => {
    let active = true;
    loadAvatarLibraryState()
      .then((state) => {
        if (!active) return;
        const colIds =
          state.collections?.[collection.id]?.selectedAvatarIds || [];
        setSelectedIds(colIds);
        setSavedSnapshotIds(colIds);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [collection.id]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const totalCount = collection.avatars.length;

  const showToastOrAlert = (message) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert('Avatar Library', message);
    }
  };

  const handleToggleOne = useCallback((avatarId) => {
    setSelectedIds((prev) =>
      prev.includes(avatarId)
        ? prev.filter((id) => id !== avatarId)
        : [...prev, avatarId]
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(collection.avatars.map((item) => item.id));
  }, [collection.avatars]);

  const handleDeselectAll = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleCancelChanges = useCallback(() => {
    setSelectedIds(savedSnapshotIds);
    setSelectionMode(false);
    setShowManageMenu(false);
    safeBack();
  }, [savedSnapshotIds]);

  const handleCancelSelectionBar = useCallback(() => {
    setSelectedIds(savedSnapshotIds);
    setSelectionMode(false);
    setShowManageMenu(false);
  }, [savedSnapshotIds]);

  const handleOpenManualApply = async (explicitAvatarIds = null) => {
    const targetPool =
      Array.isArray(explicitAvatarIds) && explicitAvatarIds.length > 0
        ? explicitAvatarIds
        : selectedIds;

    if (targetPool.length === 0) {
      Alert.alert(
        'Select Avatars First',
        'Choose at least one avatar in this collection to apply manually.'
      );
      return;
    }

    try {
      const result = await fetchDeviceContacts(true);
      if (result.status !== 'granted') {
        Alert.alert(
          'Contacts Permission Needed',
          'Allow contacts access to choose contacts for manual avatar assignment.'
        );
        return;
      }
      setOverrideAvatarIds(
        Array.isArray(explicitAvatarIds) && explicitAvatarIds.length > 0
          ? explicitAvatarIds
          : null
      );
      setDeviceContacts(result.contacts);
      setPickedContactIds([]);
      setShowManageMenu(false);
      setPreviewAvatar(null);
      setContactPickerOpen(true);
    } catch {
      Alert.alert('Unable to Load Contacts', 'Please try again.');
    }
  };

  const handleToggleContactPick = (contact) => {
    if (contact.imageUri) return;
    setPickedContactIds((prev) =>
      prev.includes(contact.id)
        ? prev.filter((id) => id !== contact.id)
        : [...prev, contact.id]
    );
  };

  const handleConfirmManualApply = async () => {
    if (pickedContactIds.length === 0) return;

    const avatarsToApply =
      Array.isArray(overrideAvatarIds) && overrideAvatarIds.length > 0
        ? overrideAvatarIds
        : selectedIds;

    const realPhotoSet = new Set(
      deviceContacts.filter((c) => Boolean(c.imageUri)).map((c) => c.id)
    );
    await assignManualAvatarsToContacts(
      pickedContactIds,
      avatarsToApply,
      realPhotoSet
    );
    setContactPickerOpen(false);
    setPickedContactIds([]);
    setOverrideAvatarIds(null);
    showToastOrAlert(
      `Manually applied to ${pickedContactIds.length} ${
        pickedContactIds.length === 1 ? 'contact' : 'contacts'
      }`
    );
  };

  const handleSaveChanges = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await saveCollectionSelectedIds(collection.id, selectedIds);
      showToastOrAlert(
        `Saved ${selectedIds.length} / ${totalCount} in ${collection.name}`
      );
      safeBack();
    } catch {
      Alert.alert('Save Failed', 'Unable to save avatar selection.');
    } finally {
      setSaving(false);
    }
  };

  const renderGridItem = useCallback(
    ({ item }) => (
      <AvatarGridCell
        item={item}
        isSelected={selectedSet.has(item.id)}
        selectionMode={selectionMode}
        isDark={isDark}
        hasTransparentPngs={Boolean(collection.hasTransparentPngs)}
        onToggle={handleToggleOne}
        onPreview={setPreviewAvatar}
      />
    ),
    [selectedSet, selectionMode, isDark, collection.hasTransparentPngs, handleToggleOne]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      className={`flex-1 ${isDark ? 'bg-[#17181D]' : 'bg-white'}`}
    >
      <SubScreenHeader title="Manage Avatars" />

      {/* Collection Header + Immediate Selected Counter + Management Toolbar */}
      <View className="px-4 pt-3">
        <Text
          numberOfLines={1}
          className={`text-lg font-bold ${
            isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
          }`}
        >
          {collection.name}
        </Text>

        <View className="mt-0.5 flex-row items-center justify-between gap-2">
          <Text
            numberOfLines={1}
            className={`flex-1 text-xs ${
              isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
            }`}
          >
            Tap avatars to select or deselect
          </Text>
          <Text
            className={`text-xs font-bold ${
              isDark ? 'text-green-400' : 'text-green-700'
            }`}
          >
            Selected: {selectedIds.length} / {totalCount} Avatars
          </Text>
        </View>

        {/* Toolbar: Select | Select All | Deselect All | Manage */}
        <View className="mt-3 flex-row flex-wrap items-center gap-2">
          <Pressable
            onPress={() => setSelectionMode((prev) => !prev)}
            className={`rounded-full border px-3 py-1.5 ${
              selectionMode
                ? 'border-green-500 bg-green-500/15'
                : isDark
                  ? 'border-[#343640] bg-[#1F2128]'
                  : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                selectionMode
                  ? 'text-green-600'
                  : isDark
                    ? 'text-[#F9FAFB]'
                    : 'text-slate-700'
              }`}
            >
              {selectionMode ? 'Selecting' : 'Select'}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleSelectAll}
            className={`rounded-full border px-3 py-1.5 ${
              isDark
                ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
                : 'border-slate-200 bg-slate-50 active:bg-slate-100'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                isDark ? 'text-[#F9FAFB]' : 'text-slate-700'
              }`}
            >
              Select All
            </Text>
          </Pressable>

          <Pressable
            onPress={handleDeselectAll}
            className={`rounded-full border px-3 py-1.5 ${
              isDark
                ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
                : 'border-slate-200 bg-slate-50 active:bg-slate-100'
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                isDark ? 'text-[#F9FAFB]' : 'text-slate-700'
              }`}
            >
              Deselect All
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowManageMenu((prev) => !prev)}
            className={`ml-auto flex-row items-center gap-1.5 rounded-full px-3.5 py-1.5 ${
              showManageMenu
                ? 'bg-green-600'
                : 'bg-green-500 active:bg-green-600'
            }`}
          >
            <SlidersHorizontal size={13} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">Manage</Text>
          </Pressable>
        </View>

        {/* Manage Actions Drawer */}
        {showManageMenu ? (
          <View
            className={`mt-2.5 flex-row flex-wrap items-center gap-2 rounded-2xl border p-2.5 ${
              isDark
                ? 'border-[#343640] bg-[#1F2128]'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Pressable
              onPress={handleSelectAll}
              className="rounded-xl bg-green-500/15 px-3 py-1.5 active:bg-green-500/25"
            >
              <Text className="text-xs font-semibold text-green-600">
                Select All
              </Text>
            </Pressable>

            <Pressable
              onPress={handleDeselectAll}
              className={`rounded-xl px-3 py-1.5 ${
                isDark
                  ? 'bg-[#292B33] active:bg-[#343640]'
                  : 'bg-slate-200/80 active:bg-slate-300/80'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isDark ? 'text-[#D1D5DB]' : 'text-slate-700'
                }`}
              >
                Deselect All
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleOpenManualApply()}
              className="flex-row items-center gap-1 rounded-xl bg-green-500 px-3 py-1.5 active:bg-green-600"
            >
              <UserCheck size={13} color="#FFFFFF" />
              <Text className="text-xs font-bold text-white">
                Apply Selected
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCancelSelectionBar}
              className="ml-auto rounded-xl px-2.5 py-1.5"
            >
              <Text className="text-xs font-semibold text-red-500">
                Cancel Selection
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Responsive Avatar Grid */}
      {totalCount === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text
            className={`text-center text-sm ${
              isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
            }`}
          >
            No supported PNG or WebP images found in this collection folder.
          </Text>
        </View>
      ) : (
        <FlatList
          key={`grid-${numColumns}`}
          data={collection.avatars}
          numColumns={numColumns}
          keyExtractor={keyExtractor}
          renderItem={renderGridItem}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={9}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          className="mt-2.5 flex-1 px-2.5"
          contentContainerStyle={{ paddingBottom: 16 }}
        />
      )}

      {/* Bottom Cancel & Save Changes Actions */}
      <View
        className={`flex-row items-center gap-3 border-t px-4 py-3 ${
          isDark
            ? 'border-[#2D303B] bg-[#17181D]'
            : 'border-slate-200 bg-white'
        }`}
      >
        <Pressable
          onPress={handleCancelChanges}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          className={`flex-1 items-center justify-center rounded-2xl border py-3.5 ${
            isDark
              ? 'border-[#343640] bg-[#1F2128] active:bg-[#292B33]'
              : 'border-slate-200 bg-slate-100 active:bg-slate-200'
          }`}
        >
          <Text
            className={`text-sm font-bold ${
              isDark ? 'text-[#D1D5DB]' : 'text-slate-700'
            }`}
          >
            Cancel
          </Text>
        </Pressable>

        <Pressable
          onPress={handleSaveChanges}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Save Changes"
          className="flex-[1.5] items-center justify-center rounded-2xl bg-green-500 py-3.5 active:bg-green-600"
        >
          <Text className="text-sm font-bold text-white">
            {saving ? 'Saving...' : 'Save Changes'}
          </Text>
        </Pressable>
      </View>

      {/* Manual Contact Assignment Picker Modal (Protects real Android photos) */}
      <Modal
        visible={contactPickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setContactPickerOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View
            className={`max-h-[75%] rounded-t-3xl px-4 pb-5 pt-4 ${
              isDark ? 'bg-[#17181D]' : 'bg-white'
            }`}
          >
            <View className="flex-row items-center justify-between pb-3">
              <View className="flex-1 pr-3">
                <Text
                  className={`text-base font-bold ${
                    isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                  }`}
                >
                  Apply Selected Manually
                </Text>
                <Text
                  className={`mt-0.5 text-xs ${
                    isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                  }`}
                >
                  Contacts with existing photos stay protected.
                </Text>
              </View>
              <Pressable
                onPress={() => setContactPickerOpen(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
              >
                <X size={18} color="#475569" />
              </Pressable>
            </View>

            <FlatList
              data={deviceContacts}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View className="h-2" />}
              renderItem={({ item }) => {
                const hasRealPhoto = Boolean(item.imageUri);
                const isPicked = pickedContactIds.includes(item.id);
                return (
                  <Pressable
                    onPress={() => handleToggleContactPick(item)}
                    disabled={hasRealPhoto}
                    className={`flex-row items-center justify-between rounded-2xl border px-3 py-2.5 ${
                      hasRealPhoto
                        ? isDark
                          ? 'border-[#2D303B] bg-[#1A1C23] opacity-55'
                          : 'border-slate-100 bg-slate-50 opacity-60'
                        : isPicked
                          ? 'border-green-500 bg-green-500/10'
                          : isDark
                            ? 'border-[#343640] bg-[#1F2128]'
                            : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <View className="flex-1 pr-2">
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-semibold ${
                          isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                        }`}
                      >
                        {item.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className={`text-xs ${
                          isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                        }`}
                      >
                        {hasRealPhoto
                          ? 'Real profile photo protected'
                          : item.phones?.[0]?.number || ''}
                      </Text>
                    </View>

                    {!hasRealPhoto ? (
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-lg border-2 ${
                          isPicked
                            ? 'border-green-500 bg-green-500'
                            : 'border-slate-300'
                        }`}
                      >
                        {isPicked ? (
                          <Check size={14} color="#FFFFFF" strokeWidth={3} />
                        ) : null}
                      </View>
                    ) : null}
                  </Pressable>
                );
              }}
            />

            <Pressable
              onPress={handleConfirmManualApply}
              disabled={pickedContactIds.length === 0}
              className={`mt-3 items-center justify-center rounded-2xl py-3.5 ${
                pickedContactIds.length > 0
                  ? 'bg-green-500 active:bg-green-600'
                  : 'bg-slate-300 opacity-60'
              }`}
            >
              <Text className="text-sm font-bold text-white">
                {pickedContactIds.length > 0
                  ? `Apply to ${pickedContactIds.length} ${
                      pickedContactIds.length === 1 ? 'Contact' : 'Contacts'
                    }`
                  : 'Select Contacts Above'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {/* Preview & Quick Selection Modal */}
      <Modal
        visible={Boolean(previewAvatar)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewAvatar(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/75 px-6">
          <Pressable
            onPress={() => setPreviewAvatar(null)}
            style={{ position: 'absolute', inset: 0 }}
          />
          {previewAvatar ? (
            <View
              className={`w-full max-w-[340px] items-center rounded-3xl border p-5 ${
                isDark
                  ? 'border-[#343640] bg-[#17181D]'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <View className="w-full flex-row items-center justify-between">
                {previewAvatar.code ? (
                  <View
                    className={`rounded-full px-3 py-1 ${
                      previewAvatar.isCountryCodeBadge
                        ? 'bg-cyan-500/15'
                        : 'bg-green-500/15'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        previewAvatar.isCountryCodeBadge
                          ? 'text-cyan-400'
                          : 'text-green-500'
                      }`}
                    >
                      {previewAvatar.code}
                    </Text>
                  </View>
                ) : (
                  <View />
                )}

                <Pressable
                  onPress={() => setPreviewAvatar(null)}
                  className={`h-8 w-8 items-center justify-center rounded-full ${
                    isDark ? 'bg-[#252834]' : 'bg-slate-100'
                  }`}
                >
                  <X size={16} color={isDark ? '#CBD5E1' : '#475569'} />
                </Pressable>
              </View>

              <View
                style={{
                  marginTop: 12,
                  width: 176,
                  height: 176,
                  borderRadius: 88,
                  borderWidth: 2.5,
                  borderColor: selectedSet.has(previewAvatar.id)
                    ? '#22C55E'
                    : isDark
                      ? '#3E4250'
                      : '#E2E8F0',
                  backgroundColor: isDark ? '#222532' : '#F1F5F9',
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: collection.hasTransparentPngs ? 10 : 0,
                }}
              >
                <Image
                  source={previewAvatar.source}
                  cachePolicy="memory-disk"
                  contentFit={collection.hasTransparentPngs ? 'contain' : 'cover'}
                  style={{ width: '100%', height: '100%' }}
                />
              </View>

              <Text
                className={`mt-4 text-center text-lg font-bold ${
                  isDark ? 'text-[#F9FAFB]' : 'text-slate-900'
                }`}
              >
                {previewAvatar.name}
              </Text>
              <Text
                className={`mt-1 text-center text-xs ${
                  isDark ? 'text-[#9CA3AF]' : 'text-slate-500'
                }`}
              >
                {previewAvatar.subtitle}
              </Text>

              <View className="mt-5 w-full flex-row gap-2.5">
                <Pressable
                  onPress={() => handleToggleOne(previewAvatar.id)}
                  className={`flex-1 items-center justify-center rounded-2xl border py-3 ${
                    selectedSet.has(previewAvatar.id)
                      ? 'border-green-500 bg-green-500/15'
                      : isDark
                        ? 'border-[#343640] bg-[#1F2128]'
                        : 'border-slate-200 bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      selectedSet.has(previewAvatar.id)
                        ? 'text-green-500'
                        : isDark
                          ? 'text-[#F9FAFB]'
                          : 'text-slate-800'
                    }`}
                  >
                    {selectedSet.has(previewAvatar.id) ? 'Selected' : 'Select Avatar'}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleOpenManualApply([previewAvatar.id])}
                  className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl bg-green-500 py-3 active:bg-green-600"
                >
                  <UserCheck size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Assign Contact
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
