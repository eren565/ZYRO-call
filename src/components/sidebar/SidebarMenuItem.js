import React from 'react';
import { Pressable, Text, View } from 'react-native';

/**
 * Reusable sidebar menu row supporting Tailwind active and pressed states.
 */
const SidebarMenuItem = React.memo(function SidebarMenuItem({
  label,
  renderIcon,
  active = false,
  theme,
  onPress,
}) {
  const isDark = theme.isDark;

  const rowBgClass = isDark ? 'active:bg-[#292B33]' : 'active:bg-[#F1F5F9]';

  const labelColorClass = isDark
    ? 'font-medium text-[#F9FAFB]'
    : 'font-medium text-[#111827]';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      style={active ? { backgroundColor: theme.accentSoft } : undefined}
      className={`mx-2 min-h-[54px] flex-row items-center rounded-xl px-5 ${rowBgClass}`}
    >
      <View className="w-7 items-center justify-center">
        {renderIcon?.({
          size: 23,
          color: active ? theme.accent : theme.textSecondary,
        })}
      </View>

      <Text
        numberOfLines={1}
        style={active ? { color: theme.accent } : undefined}
        className={`ml-3.5 flex-1 text-[15.5px] ${
          active ? 'font-semibold' : labelColorClass
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
});

export default SidebarMenuItem;
