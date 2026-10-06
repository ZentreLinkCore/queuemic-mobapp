import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
  StyleSheet,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Box, Text, useTheme, Theme } from '../../theme';

interface NeonButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const NeonButton: React.FC<NeonButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
}) => {
  const theme = useTheme();

  const handlePress = () => {
    if (disabled || loading) return;
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    onPress();
  };

  const getBgColor = (): keyof Theme['colors'] => {
    switch (variant) {
      case 'secondary':
        return 'secondary';
      case 'accent':
        return 'accent';
      case 'danger':
        return 'danger';
      case 'ghost':
        return 'surfaceElevated';
      case 'glass':
        return 'glass';
      default:
        return 'primary';
    }
  };

  const getTextColor = (): keyof Theme['colors'] => {
    switch (variant) {
      case 'ghost':
        return 'text';
      case 'secondary':
        return 'textInverse';
      default:
        return 'white';
    }
  };

  const getBorderColor = (): keyof Theme['colors'] => {
    switch (variant) {
      case 'ghost':
        return 'surfaceBorderLight';
      case 'glass':
        return 'surfaceBorder';
      default:
        return 'transparent';
    }
  };

  const getShadowColor = (): string => {
    switch (variant) {
      case 'secondary':
        return theme.colors.secondary;
      case 'accent':
        return theme.colors.accent;
      case 'danger':
        return theme.colors.danger;
      case 'ghost':
      case 'glass':
        return '#000000';
      default:
        return theme.colors.primary;
    }
  };

  const getPaddingVertical = () => {
    switch (size) {
      case 'sm':
        return 's';
      case 'lg':
        return 'l';
      default:
        return 'm';
    }
  };

  const getPaddingHorizontal = () => {
    switch (size) {
      case 'sm':
        return 'm';
      case 'lg':
        return 'xl';
      default:
        return 'l';
    }
  };

  const getTextVariant = () => {
    switch (size) {
      case 'sm':
        return 'captionBold';
      case 'lg':
        return 'button';
      default:
        return 'bodyBold';
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        styles.touchable,
        (disabled || loading) && styles.disabled,
        variant !== 'ghost' && {
          shadowColor: getShadowColor(),
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: disabled ? 0 : 0.25,
          shadowRadius: 8,
          elevation: 4,
        },
        style,
      ]}
    >
      <Box
        backgroundColor={getBgColor()}
        borderRadius="l"
        borderWidth={variant === 'ghost' || variant === 'glass' ? 1 : 0}
        borderColor={getBorderColor()}
        flexDirection="row"
        alignItems="center"
        justifyContent="center"
        paddingVertical={getPaddingVertical()}
        paddingHorizontal={getPaddingHorizontal()}
      >
        {loading ? (
          <ActivityIndicator
            color={theme.colors[getTextColor()]}
            size="small"
          />
        ) : (
          <>
            {icon && <Box marginRight="s">{icon}</Box>}
            <Text
              variant={getTextVariant()}
              color={getTextColor()}
              letterSpacing={0.3}
            >
              {title}
            </Text>
          </>
        )}
      </Box>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  disabled: {
    opacity: 0.45,
  },
});
