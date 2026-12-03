import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Check, Eye, Film, Image as ImageIcon, Trash2, X } from 'lucide-react-native';
import ProfileHeroVideo from './ProfileHeroVideo';
import { DefaultHeroScenicBackdrop } from './ProfileIcons';
import { persistCallBackgroundMediaAsync } from '../../utils/callBackgroundSystem';

/**
 * Shared media selection modal triggered by Contact Profile's upper-right Image+Camera icon
 * or Settings/Customize Call's Global Background control.
 * Supports Choose Image, Choose Video, live Preview, Apply Background, and Remove Background.
 */
export default function ProfileBackgroundMediaModal({
  visible,
  mode = 'individual', // 'individual' | 'global'
  contactName,
  storageIdentifier = 'contact',
  currentBackground,
  effectiveBackground = null,
  onApply,
  onRemove,
  onClose,
}) {
  const isGlobal = mode === 'global';
  const [draftMedia, setDraftMedia] = useState(
    currentBackground || effectiveBackground || null
  );
  const [previewExpanded, setPreviewExpanded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      setDraftMedia(currentBackground || effectiveBackground || null);
      setPreviewExpanded(false);
    }
    wasVisibleRef.current = visible;
  }, [visible, currentBackground, effectiveBackground]);

  const pickFromGallery = async (mediaKind) => {
    if (picking) return;
    setPicking(true);
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Media Permission Needed',
          'Allow photo and video library access to choose a custom contact background.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: mediaKind === 'video' ? ['videos'] : ['images'],
        allowsEditing: mediaKind === 'image',
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const asset = result.assets[0];
      const detectedType =
        mediaKind === 'video' || asset.type === 'video' ? 'video' : 'image';

      setDraftMedia({
        uri: asset.uri,
        type: detectedType,
        updatedAt: Date.now(),
      });
    } catch {
      Alert.alert(
        'Unable to Open Gallery',
        'Could not open Android gallery media picker. Please try again.'
      );
    } finally {
      setPicking(false);
    }
  };

  const handleApply = async () => {
    if (!draftMedia || saving) return;
    setSaving(true);
    try {
      const persistedMedia = await persistCallBackgroundMediaAsync(
        draftMedia,
        isGlobal ? 'global' : 'contact',
        isGlobal ? 'global' : storageIdentifier
      );
      await onApply?.(persistedMedia || draftMedia);
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (saving) return;
    setSaving(true);
    try {
      setDraftMedia(null);
      await onRemove?.();
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  const baselineBackground = currentBackground || effectiveBackground || null;
  const hasDraftSelection =
    Boolean(draftMedia?.uri) &&
    ((draftMedia?.uri || '') !== (currentBackground?.uri || '') ||
      (draftMedia?.type || '') !== (currentBackground?.type || ''));
  const hasDifferentFromBaseline =
    (draftMedia?.uri || '') !== (baselineBackground?.uri || '') ||
    (draftMedia?.type || '') !== (baselineBackground?.type || '');
  const canApply = Boolean(draftMedia) && (hasDifferentFromBaseline || hasDraftSelection);

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(4, 8, 15, 0.8)',
          justifyContent: 'flex-end',
        }}
      >
        <Pressable
          onPress={onClose}
          style={{ flex: 1 }}
          accessibilityRole="button"
          accessibilityLabel="Close background selector"
        />

        <View
          style={{
            backgroundColor: '#0E1621',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderTopWidth: 1,
            borderColor: '#223246',
            paddingHorizontal: 18,
            paddingTop: 16,
            paddingBottom: 24,
          }}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3.5">
            <View className="flex-1 pr-3">
              <Text className="text-base font-bold text-white">
                {isGlobal ? 'Global Call & Profile Background' : 'Contact Background'}
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-slate-400">
                {isGlobal
                  ? 'Default media for calls & profiles without overrides'
                  : currentBackground
                    ? `Individual override for ${contactName || 'this contact'}`
                    : effectiveBackground?.source === 'global'
                      ? `Using Global Background · Pick media to override`
                      : `Customize backdrop for ${contactName || 'this contact'}`}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#172333',
                borderWidth: 1,
                borderColor: '#25384E',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} color="#CBD5E1" />
            </Pressable>
          </View>

          {/* Live Preview Surface */}
          <View
            style={{
              height: previewExpanded ? 240 : 152,
              borderRadius: 20,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: '#273A51',
              backgroundColor: '#091018',
            }}
          >
            {draftMedia?.uri ? (
              draftMedia.type === 'video' ? (
                <ProfileHeroVideo
                  key={draftMedia.uri}
                  uri={draftMedia.uri}
                  isFocused={visible}
                  onMediaError={() => {
                    Alert.alert(
                      'Video Unavailable',
                      'This video file could not be loaded.'
                    );
                    setDraftMedia(null);
                  }}
                />
              ) : (
                <Image
                  source={{ uri: draftMedia.uri }}
                  contentFit="cover"
                  style={{ width: '100%', height: '100%' }}
                />
              )
            ) : (
              <DefaultHeroScenicBackdrop />
            )}

            <View
              style={{
                position: 'absolute',
                left: 12,
                bottom: 10,
                backgroundColor: 'rgba(10, 17, 26, 0.78)',
                borderWidth: 1,
                borderColor: '#2A3F57',
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <Text className="text-[11px] font-semibold text-cyan-300">
                {draftMedia
                  ? draftMedia.type === 'video'
                    ? 'Looping Muted Video'
                    : 'Static Image'
                  : 'Default Backdrop'}
              </Text>
            </View>
          </View>

          {/* Choose Image / Choose Video / Preview Row */}
          <View className="mt-4 flex-row gap-2.5">
            <Pressable
              onPress={() => pickFromGallery('image')}
              disabled={picking}
              style={{
                flex: 1,
                backgroundColor: '#131E2D',
                borderWidth: 1,
                borderColor: '#263950',
                borderRadius: 16,
                paddingVertical: 12,
                alignItems: 'center',
                gap: 6,
              }}
              className="active:opacity-80"
            >
              <ImageIcon size={20} color="#38BDF8" />
              <Text className="text-xs font-semibold text-white">
                Choose Image
              </Text>
            </Pressable>

            <Pressable
              onPress={() => pickFromGallery('video')}
              disabled={picking}
              style={{
                flex: 1,
                backgroundColor: '#131E2D',
                borderWidth: 1,
                borderColor: '#263950',
                borderRadius: 16,
                paddingVertical: 12,
                alignItems: 'center',
                gap: 6,
              }}
              className="active:opacity-80"
            >
              <Film size={20} color="#38BDF8" />
              <Text className="text-xs font-semibold text-white">
                Choose Video
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPreviewExpanded((prev) => !prev)}
              style={{
                flex: 1,
                backgroundColor: previewExpanded ? '#122B3F' : '#131E2D',
                borderWidth: 1,
                borderColor: previewExpanded ? '#38BDF8' : '#263950',
                borderRadius: 16,
                paddingVertical: 12,
                alignItems: 'center',
                gap: 6,
              }}
              className="active:opacity-80"
            >
              <Eye size={20} color={previewExpanded ? '#22D3EE' : '#38BDF8'} />
              <Text className="text-xs font-semibold text-white">
                {previewExpanded ? 'Compact' : 'Preview'}
              </Text>
            </Pressable>
          </View>

          {/* Apply & Remove Actions */}
          <View className="mt-3.5 flex-row gap-2.5">
            {currentBackground ? (
              <Pressable
                onPress={handleRemove}
                disabled={saving}
                style={{
                  flex: 1,
                  backgroundColor: 'rgba(239, 68, 68, 0.14)',
                  borderWidth: 1,
                  borderColor: 'rgba(239, 68, 68, 0.45)',
                  borderRadius: 16,
                  height: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingHorizontal: 8,
                }}
                className="active:opacity-80"
              >
                <Trash2 size={16} color="#EF4444" />
                <Text numberOfLines={1} className="text-xs font-bold text-red-400">
                  {isGlobal ? 'Remove Global' : 'Remove Individual'}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={handleApply}
              disabled={!canApply || saving}
              style={{
                flex: 1.25,
                backgroundColor: canApply ? '#16A34A' : '#1A2738',
                borderWidth: 1,
                borderColor: canApply ? '#22C55E' : '#26384E',
                borderRadius: 16,
                height: 48,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
              }}
              className="active:opacity-85"
            >
              {saving || picking ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Check size={17} color="#FFFFFF" strokeWidth={2.5} />
              )}
              <Text className="text-xs font-bold text-white">
                Apply Background
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
