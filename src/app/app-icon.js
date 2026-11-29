import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  Text,
  ToastAndroid,
  View,
  useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Check, Info } from 'lucide-react-native';
import SubScreenHeader from '../components/common/SubScreenHeader';
import {
  APP_ICON_VARIANTS,
  getAppIconById,
  resolveIconShapeAsset,
} from '../constants/appIcons';
import { useAppPreferences } from '../context/AppPreferencesContext';
import {
  getActiveLauncherIconAsync,
  isNativeIconManagerAvailable,
  setLauncherIconAsync,
} from '../../modules/zyro-icon-manager';

const HORIZONTAL_PADDING = 16;
const GRID_GAP = 10;

const IconGridCard = React.memo(function IconGridCard({
  item,
  selected,
  cardWidth,
  isLastInRow,
  theme,
  onSelect,
}) {
  const shapeAsset = resolveIconShapeAsset(item, item.shape);
  const imgSize = Math.round(70 * (shapeAsset.visualScale || 1));

  return (
    <Pressable
      onPress={() => onSelect(item.id)}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={item.label}
      className="active:opacity-85"
      style={{
        width: cardWidth,
        marginRight: isLastInRow ? 0 : GRID_GAP,
      }}
    >
      <View
        style={{
          width: cardWidth,
          height: 122,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: selected ? theme.accent : theme.divider,
          backgroundColor: selected ? theme.accentSoft : theme.surface,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 6,
          paddingVertical: 10,
        }}
      >
        {selected ? (
          <View
            style={{
              position: 'absolute',
              top: 7,
              right: 7,
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: theme.accent,
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 2,
            }}
          >
            <Check size={12} color="#FFFFFF" strokeWidth={3} />
          </View>
        ) : null}

        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: shapeAsset.shape === 'circle' ? 36 : 18,
            backgroundColor: item.bgColor,
            borderWidth: 1,
            borderColor: selected ? theme.accent : item.ringColor,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <Image
            source={shapeAsset.source}
            recyclingKey={item.id}
            cachePolicy="memory-disk"
            contentFit="contain"
            style={{ width: imgSize, height: imgSize }}
          />
        </View>

        <Text
          numberOfLines={1}
          style={{
            color: theme.textPrimary,
            marginTop: 8,
            fontSize: 11.5,
            fontWeight: '700',
            textAlign: 'center',
            width: '100%',
          }}
        >
          {item.label}
        </Text>
      </View>
    </Pressable>
  );
});

/**
 * Dedicated App Icon selection screen featuring a responsive 3-column grid,
 * compact active preview, draft selection with explicit Save Changes persistence,
 * and native Android launcher <activity-alias> switching.
 */
export default function AppIconScreen() {
  const { preferences, theme, loaded, updatePreferences } = useAppPreferences();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const savedIconId = preferences.selectedAppIcon || 'classic';
  const [draftIconId, setDraftIconId] = useState(savedIconId);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [nativeSupported, setNativeSupported] = useState(
    isNativeIconManagerAvailable()
  );
  const hasDraftInteractionRef = useRef(false);

  useEffect(() => {
    if (!loaded) return;
    if (!hasDraftInteractionRef.current) {
      setDraftIconId(savedIconId);
    }
  }, [loaded, savedIconId]);

  useEffect(() => {
    let active = true;
    getActiveLauncherIconAsync()
      .then((res) => {
        if (active && res?.supported) {
          setNativeSupported(true);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const numColumns = width < 340 ? 2 : 3;
  const cardWidth = useMemo(() => {
    const usable = Math.max(width - HORIZONTAL_PADDING * 2, 240);
    return Math.floor((usable - GRID_GAP * (numColumns - 1)) / numColumns);
  }, [width, numColumns]);

  const activePreviewIcon = getAppIconById(draftIconId);
  const activePreviewShape = resolveIconShapeAsset(
    activePreviewIcon,
    activePreviewIcon.shape
  );
  const activePreviewImgSize = Math.round(
    66 * (activePreviewShape.visualScale || 1)
  );
  const hasUnsavedChanges = draftIconId !== savedIconId;

  const showToast = (msg) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(msg, ToastAndroid.SHORT);
    }
  };

  const handleSelectCard = useCallback((iconId) => {
    hasDraftInteractionRef.current = true;
    setDraftIconId(iconId);
    setStatusMessage('');
  }, []);

  const handleSaveChanges = async () => {
    if (!hasUnsavedChanges || saving) return;

    const targetVariant = getAppIconById(draftIconId);
    setSaving(true);

    try {
      updatePreferences({
        selectedAppIcon: targetVariant.id,
        selectedIconShape: targetVariant.shape,
      });
      const nativeResult = await setLauncherIconAsync(targetVariant.id);

      let msg = `${targetVariant.label} saved.`;
      if (nativeResult?.applied) {
        msg = `${targetVariant.label} saved and set as your Android launcher icon.`;
      } else if (
        nativeResult?.reason === 'expo-go-unsupported' ||
        nativeResult?.reason === 'aliases-not-compiled-rebuild-required'
      ) {
        msg = `${targetVariant.label} saved for in-app previews. Install the rebuilt ZYRO Android APK to switch your home-screen launcher icon.`;
      }

      hasDraftInteractionRef.current = false;
      setStatusMessage(msg);

      if (Platform.OS === 'android') {
        showToast(`${targetVariant.label} saved`);
      } else {
        Alert.alert('App Icon Saved', msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const renderGridItem = useCallback(
    ({ item, index }) => (
      <IconGridCard
        item={item}
        selected={draftIconId === item.id}
        cardWidth={cardWidth}
        isLastInRow={(index + 1) % numColumns === 0}
        theme={theme}
        onSelect={handleSelectCard}
      />
    ),
    [draftIconId, cardWidth, numColumns, theme, handleSelectCard]
  );

  const headerElement = useMemo(
    () => (
      <View style={{ marginBottom: 14 }}>
        {/* Compact Selected App Icon Preview */}
        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.divider,
            borderRadius: 20,
            borderWidth: 1,
            padding: 14,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 74,
              height: 74,
              borderRadius: activePreviewShape.shape === 'circle' ? 37 : 20,
              backgroundColor: activePreviewIcon.bgColor,
              borderWidth: 2,
              borderColor: theme.accent,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            <Image
              source={activePreviewShape.source}
              cachePolicy="memory-disk"
              contentFit="contain"
              style={{
                width: activePreviewImgSize,
                height: activePreviewImgSize,
              }}
            />
          </View>

          <Text
            style={{
              color: theme.textPrimary,
              marginTop: 8,
              fontSize: 16,
              fontWeight: '700',
            }}
          >
            {activePreviewIcon.label}
          </Text>

          <Text
            style={{
              color: theme.accent,
              marginTop: 2,
              fontSize: 12,
              fontWeight: '600',
            }}
          >
            {hasUnsavedChanges
              ? 'Selected ZYRO Icon (Unsaved)'
              : 'Selected ZYRO Icon'}
          </Text>

          <View
            style={{
              backgroundColor: theme.accentSoft,
              borderColor: theme.accentBorder,
              borderWidth: 1,
              borderRadius: 14,
              marginTop: 10,
              width: '100%',
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 8,
              paddingHorizontal: 12,
              paddingVertical: 9,
            }}
          >
            <View style={{ marginTop: 1 }}>
              <Info size={15} color={theme.accent} />
            </View>
            <Text
              style={{
                color: theme.textSecondary,
                flex: 1,
                fontSize: 11.5,
                lineHeight: 16,
              }}
            >
              {statusMessage ||
                (nativeSupported
                  ? 'Choose an icon below and tap Save Changes to update ZYRO previews and your Android home-screen icon.'
                  : 'Running in Expo Go: choosing an icon updates the preview, and Save Changes saves your in-app icon. Changing the Android home-screen icon uses the native ZYRO APK build.')}
            </Text>
          </View>
        </View>

        <Text
          style={{
            color: theme.textSecondary,
            marginTop: 16,
            paddingHorizontal: 2,
            fontSize: 12,
            fontWeight: '700',
            letterSpacing: 0.7,
            textTransform: 'uppercase',
          }}
        >
          All 7 ZYRO Icons
        </Text>
      </View>
    ),
    [
      theme.surface,
      theme.divider,
      theme.accent,
      theme.textPrimary,
      theme.accentSoft,
      theme.accentBorder,
      theme.textSecondary,
      activePreviewShape.shape,
      activePreviewShape.source,
      activePreviewIcon.bgColor,
      activePreviewIcon.label,
      activePreviewImgSize,
      hasUnsavedChanges,
      statusMessage,
      nativeSupported,
    ]
  );

  const keyExtractor = useCallback((item) => item.id, []);

  return (
    <SafeAreaView
      edges={['top']}
      style={{ backgroundColor: theme.background, flex: 1 }}
    >
      <SubScreenHeader
        title="App Icon"
        subtitle="Choose your favourite ZYRO app icon"
      />

      <FlatList
        key={`icon-grid-${numColumns}`}
        data={APP_ICON_VARIANTS}
        keyExtractor={keyExtractor}
        numColumns={numColumns}
        renderItem={renderGridItem}
        ListHeaderComponent={headerElement}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: HORIZONTAL_PADDING,
          paddingTop: 12,
          paddingBottom: 20,
        }}
        ItemSeparatorComponent={() => <View style={{ height: GRID_GAP }} />}
      />

      {/* Fixed Bottom Save Changes Action Bar */}
      <View
        style={{
          backgroundColor: theme.background,
          borderTopWidth: 1,
          borderTopColor: theme.divider,
          paddingHorizontal: HORIZONTAL_PADDING,
          paddingTop: 10,
          paddingBottom: Math.max(insets.bottom, 12),
        }}
      >
        <Pressable
          onPress={handleSaveChanges}
          disabled={!hasUnsavedChanges || saving}
          accessibilityRole="button"
          accessibilityLabel="Save Changes"
          accessibilityState={{ disabled: !hasUnsavedChanges || saving }}
          className="w-full active:opacity-85"
        >
          <View
            style={{
              backgroundColor: hasUnsavedChanges
                ? theme.accent
                : theme.surfaceSecondary,
              borderWidth: hasUnsavedChanges ? 0 : 1,
              borderColor: theme.divider,
              borderRadius: 16,
              height: 50,
              width: '100%',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : !hasUnsavedChanges ? (
              <Check size={17} color={theme.textSecondary} strokeWidth={2.5} />
            ) : null}

            <Text
              style={{
                color: hasUnsavedChanges ? '#FFFFFF' : theme.textSecondary,
                fontSize: 15,
                fontWeight: '700',
              }}
            >
              {saving
                ? 'Saving...'
                : hasUnsavedChanges
                  ? 'Save Changes'
                  : 'Saved'}
            </Text>
          </View>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
