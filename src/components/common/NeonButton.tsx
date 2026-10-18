import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
  StyleProp,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Box, Text, useTheme, Theme } from '../../theme';
import { triggerHaptic, HapticStyle } from '../../utils/haptics';

export interface NeonButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'danger' | 'ghost' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  noShadow?: boolean;
  withShadow?: boolean;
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
  noShadow = false,
  withShadow = false,
}) => {
  const theme = useTheme();

  const handlePress = () => {
    if (disabled || loading) return;
    triggerHaptic(HapticStyle.Light);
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
      case 'outline':
        return 'glass';
      default:
        return 'primary';
    }
  };

  const getTextColor = (): keyof Theme['colors'] => {
    switch (variant) {
      case 'ghost':
        return 'text';
      case 'outline':
      case 'secondary':
      default:
        return 'white';
    }
  };

  const getBorderColor = (): keyof Theme['colors'] => {
    switch (variant) {
      case 'ghost':
      case 'outline':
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
      case 'outline':
      case 'ghost':
      case 'glass':
        return '#000000';
      default:
        return '#8B5CF6';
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

  const isOutline = variant === 'outline';
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        styles.touchable,
        (disabled || loading) && styles.disabled,
        withShadow &&
          !noShadow &&
          variant !== 'ghost' && {
            shadowColor: getShadowColor(),
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: disabled ? 0 : isPrimary ? 0.35 : 0.2,
            shadowRadius: 8,
            elevation: isPrimary ? 5 : 3,
          },
        style,
      ]}
    >
      {isPrimary ? (
        <LinearGradient
          colors={['#8B5CF6', '#EC4899']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.gradientInner,
            {
              paddingVertical: size === 'sm' ? 8 : size === 'lg' ? 16 : 11,
              paddingHorizontal: size === 'sm' ? 14 : size === 'lg' ? 24 : 18,
            },
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <>
              {icon && <View style={styles.iconBox}>{icon}</View>}
              <Text
                variant={getTextVariant()}
                color="white"
                letterSpacing={0.3}
                style={size === 'lg' ? styles.lgText : undefined}
              >
                {title}
              </Text>
            </>
          )}
        </LinearGradient>
      ) : (
        <Box
          backgroundColor={getBgColor()}
          borderRadius="l"
          borderWidth={isOutline || variant === 'ghost' || variant === 'glass' ? 1 : 0}
          borderColor={getBorderColor()}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          paddingVertical={getPaddingVertical()}
          paddingHorizontal={getPaddingHorizontal()}
          style={
            isOutline
              ? {
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  borderColor: 'rgba(255, 255, 255, 0.15)',
                  paddingVertical: size === 'lg' ? 16 : 11,
                }
              : undefined
          }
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
                style={size === 'lg' ? styles.lgText : undefined}
              >
                {title}
              </Text>
            </>
          )}
        </Box>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  touchable: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  gradientInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  iconBox: {
    marginRight: 8,
  },
  lgText: {
    fontSize: 16.5,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.45,
  },
});
