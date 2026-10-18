import React from 'react';
import { ViewStyle, StyleProp, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Box, useTheme, Theme } from '../../theme';
import { BoxProps } from '@shopify/restyle';

interface GlassCardProps extends BoxProps<Theme> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highlight?: boolean;
  accentColor?: keyof Theme['colors'];
  enableBlur?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  style,
  highlight = false,
  accentColor = 'primary',
  enableBlur = true,
  ...rest
}) => {
  const theme = useTheme();

  return (
    <Box
      backgroundColor="glass"
      borderRadius="xl"
      borderWidth={highlight ? 1.5 : 1}
      borderColor={highlight ? accentColor : 'surfaceBorder'}
      padding="l"
      position="relative"
      overflow="hidden"
      style={[
        highlight &&
          Platform.OS === 'ios' && {
            shadowColor: theme.colors[accentColor] as string,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 10,
          },
        style,
      ]}
      {...rest}
    >
      {/* Native Hardware-Accelerated Frosted Glass Layer */}
      {enableBlur && Platform.OS !== 'web' && (
        <BlurView
          intensity={Platform.OS === 'ios' ? 30 : 50}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Top Subtle Highlight Reflection Line */}
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        height={1}
        backgroundColor="glassHighlight"
      />
      {children}
    </Box>
  );
};
