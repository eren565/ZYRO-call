import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Ban,
  Bell,
  Check,
  Copy,
  Edit3,
  Phone,
  Star,
  StickyNote,
  X,
} from 'lucide-react-native';
import { CONTACT_RINGTONES } from '../../utils/contactProfileStorage';
import { SimCardIcon } from './ProfileIcons';

export function SimSelectorModal({
  visible,
  sims,
  selectedSimId,
  simSupportReason,
  onSelectSim,
  onRequestSimPermission,
  onClose,
}) {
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
          backgroundColor: 'rgba(4, 8, 15, 0.78)',
          justifyContent: 'center',
          paddingHorizontal: 22,
        }}
      >
        <Pressable
          onPress={onClose}
          style={{ position: 'absolute', inset: 0 }}
        />

        <View
          style={{
            backgroundColor: '#0E1621',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#233346',
            padding: 18,
          }}
        >
          <View className="flex-row items-center justify-between pb-3">
            <Text className="text-base font-bold text-white">
              Select Calling SIM
            </Text>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-[#172333]"
            >
              <X size={16} color="#CBD5E1" />
            </Pressable>
          </View>

          {sims.length === 0 ? (
            <View className="py-3">
              <Text className="text-xs leading-5 text-slate-300">
                {simSupportReason === 'permission-denied'
                  ? 'Phone permission is required to read your Android SIM cards.'
                  : 'Default system SIM (SIM 1 Primary) will be used for calls.'}
              </Text>
              {simSupportReason === 'permission-denied' ? (
                <Pressable
                  onPress={onRequestSimPermission}
                  className="mt-3 items-center rounded-xl bg-cyan-500/20 py-2.5"
                >
                  <Text className="text-xs font-bold text-cyan-300">
                    Allow SIM Access
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
            <View className="gap-2.5">
              {sims.map((sim, idx) => {
                const isSelected =
                  selectedSimId !== null
                    ? sim.subscriptionId === selectedSimId
                    : idx === 0;
                return (
                  <Pressable
                    key={sim.subscriptionId}
                    onPress={() => {
                      onSelectSim(sim);
                      onClose();
                    }}
                    style={{
                      backgroundColor: isSelected ? '#122739' : '#131E2D',
                      borderWidth: 1,
                      borderColor: isSelected ? '#22D3EE' : '#24354A',
                      borderRadius: 16,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                    }}
                    className="flex-row items-center justify-between active:opacity-85"
                  >
                    <View className="flex-1 flex-row items-center gap-3 pr-2">
                      <SimCardIcon
                        size={18}
                        color={isSelected ? '#22D3EE' : '#94A3B8'}
                      />
                      <View className="flex-1">
                        <Text className="text-sm font-bold text-white">
                          SIM {sim.slotNumber}
                          {idx === 0 ? ' (Primary)' : ''}
                          {sim.isEmbedded ? ' · eSIM' : ''}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="mt-0.5 text-xs text-slate-400"
                        >
                          {sim.displayName}
                          {sim.number ? ` · ${sim.number}` : ''}
                        </Text>
                      </View>
                    </View>
                    {isSelected ? <Check size={17} color="#22D3EE" /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

export function ProfileOverflowMenuModal({
  visible,
  isFav,
  isBlocked,
  onCopyPrimary,
  onEdit,
  onToggleFav,
  onOpenBackgroundPicker,
  onToggleBlock,
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const items = [
    {
      key: 'copy',
      label: 'Copy Phone Number',
      icon: Copy,
      color: '#38BDF8',
      onPress: onCopyPrimary,
    },
    {
      key: 'edit',
      label: 'Edit Contact',
      icon: Edit3,
      color: '#E2E8F0',
      onPress: onEdit,
    },
    {
      key: 'fav',
      label: isFav ? 'Remove from Favourites' : 'Add to Favourites',
      icon: Star,
      color: '#F59E0B',
      onPress: onToggleFav,
    },
    {
      key: 'bg',
      label: 'Change Profile Background',
      icon: Check,
      color: '#22D3EE',
      onPress: onOpenBackgroundPicker,
    },
    {
      key: 'block',
      label: isBlocked ? 'Unblock Contact' : 'Block Contact',
      icon: Ban,
      color: '#EF4444',
      onPress: onToggleBlock,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1">
        <Pressable
          onPress={onClose}
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(4,8,15,0.45)' }}
        />

        <View
          style={{
            position: 'absolute',
            top: insets.top + 48,
            right: 16,
            width: 232,
            backgroundColor: '#101A26',
            borderRadius: 18,
            borderWidth: 1,
            borderColor: '#26384E',
            paddingVertical: 6,
            elevation: 16,
          }}
        >
          {items.map((item) => {
            const IconComp = item.icon;
            return (
              <Pressable
                key={item.key}
                onPress={() => {
                  onClose();
                  item.onPress?.();
                }}
                className="flex-row items-center gap-3 px-4 py-3 active:bg-[#182638]"
              >
                <IconComp size={17} color={item.color} />
                <Text className="text-sm font-medium text-white">
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Modal>
  );
}

export function ProfileNotesModal({
  visible,
  contactName,
  nativeNote,
  savedNote,
  onSaveNote,
  onClose,
}) {
  const [draft, setDraft] = useState(savedNote || '');

  useEffect(() => {
    if (visible) {
      setDraft(savedNote || '');
    }
  }, [visible, savedNote]);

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
          justifyContent: 'center',
          paddingHorizontal: 20,
        }}
      >
        <Pressable onPress={onClose} style={{ position: 'absolute', inset: 0 }} />

        <View
          style={{
            backgroundColor: '#0E1621',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#24354B',
            padding: 18,
          }}
        >
          <View className="flex-row items-center justify-between pb-3">
            <View className="flex-row items-center gap-2">
              <StickyNote size={18} color="#38BDF8" />
              <Text className="text-base font-bold text-white">
                Notes · {contactName}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-[#172333]"
            >
              <X size={16} color="#CBD5E1" />
            </Pressable>
          </View>

          {nativeNote ? (
            <View className="mb-3 rounded-xl border border-[#24354B] bg-[#131E2D] p-3">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                Saved Android Contact Note
              </Text>
              <Text className="mt-1 text-xs leading-5 text-slate-200">
                {nativeNote}
              </Text>
            </View>
          ) : null}

          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a personal ZYRO note for this contact..."
            placeholderTextColor="#64748B"
            multiline
            textAlignVertical="top"
            style={{
              minHeight: 110,
              backgroundColor: '#131E2D',
              borderWidth: 1,
              borderColor: '#263950',
              borderRadius: 16,
              padding: 12,
              color: '#FFFFFF',
              fontSize: 14,
            }}
          />

          <View className="mt-4 flex-row gap-2.5">
            <Pressable
              onPress={onClose}
              className="flex-1 items-center rounded-2xl border border-[#25374D] bg-[#142030] py-3"
            >
              <Text className="text-xs font-bold text-slate-300">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onSaveNote(draft.trim());
                onClose();
              }}
              className="flex-1 items-center rounded-2xl bg-[#16A34A] py-3"
            >
              <Text className="text-xs font-bold text-white">Save Note</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ProfileRingtoneModal({
  visible,
  selectedRingtoneId,
  onSelectRingtone,
  onClose,
}) {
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
        <Pressable onPress={onClose} style={{ flex: 1 }} />
        <View
          style={{
            backgroundColor: '#0E1621',
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            borderTopWidth: 1,
            borderColor: '#233346',
            paddingHorizontal: 18,
            paddingTop: 16,
            paddingBottom: 24,
          }}
        >
          <View className="flex-row items-center justify-between pb-3">
            <View className="flex-row items-center gap-2">
              <Bell size={18} color="#38BDF8" />
              <Text className="text-base font-bold text-white">
                Contact Ringtone
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-[#172333]"
            >
              <X size={16} color="#CBD5E1" />
            </Pressable>
          </View>

          <View className="gap-2">
            {CONTACT_RINGTONES.map((tone) => {
              const selected = tone.id === selectedRingtoneId;
              return (
                <Pressable
                  key={tone.id}
                  onPress={() => {
                    onSelectRingtone(tone);
                    onClose();
                  }}
                  style={{
                    backgroundColor: selected ? '#122739' : '#131E2D',
                    borderWidth: 1,
                    borderColor: selected ? '#22D3EE' : '#24354A',
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                  }}
                  className="flex-row items-center justify-between active:opacity-85"
                >
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-semibold text-white">
                      {tone.label}
                    </Text>
                    <Text className="mt-0.5 text-xs text-slate-400">
                      {tone.description}
                    </Text>
                  </View>
                  {selected ? <Check size={17} color="#22D3EE" /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ProfileRecentCallsModal({
  visible,
  contactName,
  calls,
  onCallBack,
  onClose,
}) {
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
          backgroundColor: 'rgba(4, 8, 15, 0.84)',
          justifyContent: 'flex-end',
        }}
      >
        <Pressable onPress={onClose} style={{ flex: 1 }} />
        <View
          style={{
            maxHeight: '76%',
            backgroundColor: '#0E1621',
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            borderTopWidth: 1,
            borderColor: '#233346',
            paddingHorizontal: 18,
            paddingTop: 16,
            paddingBottom: 24,
          }}
        >
          <View className="flex-row items-center justify-between pb-3">
            <View className="flex-1 pr-2">
              <Text className="text-base font-bold text-white">
                Call History
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-slate-400">
                {contactName} · {calls.length} {calls.length === 1 ? 'record' : 'records'}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-[#172333]"
            >
              <X size={16} color="#CBD5E1" />
            </Pressable>
          </View>

          <FlatList
            data={calls}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => {
              const isMissed = item.type === 'missed';
              const isOutgoing = item.type === 'outgoing';
              const isCancelled = item.type === 'cancelled';
              const label = isMissed
                ? 'Missed Call'
                : isOutgoing
                  ? 'Outgoing Call'
                  : isCancelled
                    ? 'Cancelled Call'
                    : 'Incoming Call';

              return (
                <View
                  style={{
                    backgroundColor: '#131E2D',
                    borderWidth: 1,
                    borderColor: '#233449',
                    borderRadius: 16,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                  }}
                  className="flex-row items-center justify-between"
                >
                  <View className="flex-1 flex-row items-center gap-3 pr-2">
                    {isOutgoing ? (
                      <ArrowUpRight size={17} color="#22C55E" />
                    ) : isMissed ? (
                      <ArrowUpRight size={17} color="#EF4444" />
                    ) : (
                      <ArrowDownLeft
                        size={17}
                        color={isCancelled ? '#F59E0B' : '#38BDF8'}
                      />
                    )}
                    <View className="flex-1">
                      <Text className="text-sm font-semibold text-white">
                        {label}
                      </Text>
                      <Text className="mt-0.5 text-xs text-slate-400">
                        {item.dateTimeLabel} · {item.simLabel}
                      </Text>
                    </View>
                  </View>

                  {item.durationLabel ? (
                    <Text className="text-xs font-medium text-slate-300">
                      {item.durationLabel}
                    </Text>
                  ) : (
                    <Pressable
                      onPress={() => {
                        onClose();
                        onCallBack?.(item.number);
                      }}
                      className="h-8 w-8 items-center justify-center rounded-full border border-[#244361] bg-[#13293F]"
                    >
                      <Phone size={14} color="#38BDF8" />
                    </Pressable>
                  )}
                </View>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
