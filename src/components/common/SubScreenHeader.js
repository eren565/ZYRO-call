import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { safeBack } from '../../utils/navigation';

/**
 * Shared theme-aware top bar with back navigation for secondary ZYRO screens.
 */
const SubScreenHeader = React.memo(function SubScreenHeader({ title, subtitle }) {
  const { theme } = useAppPreferences();

  return (
    <View
      style={{
        backgroundColor: theme.background,
        borderBottomColor: theme.divider,
      }}
      className="flex-row items-center gap-3 border-b px-4 py-3"
    >
      <Pressable
        onPress={() => safeBack()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={({ pressed }) => ({
          backgroundColor: pressed ? theme.pressed : theme.surface,
        })}
        className="h-11 w-11 items-center justify-center rounded-full"
      >
        <ArrowLeft size={21} color={theme.textPrimary} />
      </Pressable>

      <View className="flex-1">
        <Text
          numberOfLines={1}
          style={{ color: theme.textPrimary }}
          className="text-lg font-bold"
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={1}
            style={{ color: theme.textSecondary }}
            className="text-xs font-medium"
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

export default SubScreenHeader;
