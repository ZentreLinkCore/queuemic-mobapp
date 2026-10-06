import React from 'react';
import { TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Box, Text, useTheme } from '../../theme';

interface HeaderBarProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  title,
  subtitle,
  onBack,
  rightAction,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const handleBackPress = () => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    onBack?.();
  };

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      paddingHorizontal="l"
      paddingBottom="m"
      borderBottomWidth={1}
      borderBottomColor="surfaceBorder"
      backgroundColor="mainBackground"
      style={{
        paddingTop: Math.max(insets.top + 6, 16),
        zIndex: 100,
        elevation: 10,
      }}
    >
      <Box flex={1} flexDirection="row" alignItems="center" marginRight="m">
        {onBack && (
          <TouchableOpacity
            onPress={handleBackPress}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backTouch}
          >
            <Box
              marginRight="m"
              width={38}
              height={38}
              borderRadius="l"
              backgroundColor="surfaceElevated"
              borderWidth={1}
              borderColor="surfaceBorderLight"
              justifyContent="center"
              alignItems="center"
              style={styles.btnShadow}
            >
              <ChevronLeft size={20} color={theme.colors.text} strokeWidth={2.5} />
            </Box>
          </TouchableOpacity>
        )}
        <Box flex={1} justifyContent="center">
          <Text variant="h3" numberOfLines={1} letterSpacing={-0.3}>
            {title}
          </Text>
          {subtitle && (
            <Text variant="caption" numberOfLines={1} marginTop="xxs">
              {subtitle}
            </Text>
          )}
        </Box>
      </Box>

      {rightAction && (
        <Box flexDirection="row" alignItems="center" gap="s" flexShrink={0}>
          {rightAction}
        </Box>
      )}
    </Box>
  );
};

const styles = StyleSheet.create({
  backTouch: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
});
