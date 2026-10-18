import React, { useState, useEffect } from 'react';
import { TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Tv, Copy, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { Box, Text, useTheme } from '../../theme';

export interface HeaderBarProps {
  title: string;
  subtitle?: string;
  roomCode?: string;
  showTvBadge?: boolean;
  tvBadgeColor?: 'cyan' | 'purple';
  onBack?: () => void;
  rightAction?: React.ReactNode;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  title,
  subtitle,
  roomCode,
  showTvBadge = false,
  tvBadgeColor = 'cyan',
  onBack,
  rightAction,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const handleBackPress = () => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    onBack?.();
  };

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await Clipboard.setStringAsync(roomCode);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setCopied(true);
    } catch (err) {
      console.warn('Failed to copy code:', err);
    }
  };

  const isPurple = tvBadgeColor === 'purple';
  const tvBg = isPurple ? theme.colors.primaryGlow : theme.colors.secondaryGlow;
  const tvBorder = isPurple ? 'rgba(139, 92, 246, 0.3)' : 'rgba(6, 182, 212, 0.3)';
  const tvColor = isPurple ? theme.colors.primaryLight : theme.colors.secondary;

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="space-between"
      paddingHorizontal="m"
      paddingBottom="s"
      borderBottomWidth={1}
      borderBottomColor="surfaceBorder"
      backgroundColor="mainBackground"
      style={{
        paddingTop: Math.max(insets.top + 6, 14),
        zIndex: 100,
      }}
    >
      <Box flex={1} flexDirection="row" alignItems="center" marginRight="s">
        {onBack && (
          <TouchableOpacity
            onPress={handleBackPress}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.backTouch}
          >
            <Box
              marginRight="s"
              width={34}
              height={34}
              borderRadius="m"
              backgroundColor="surfaceElevated"
              borderWidth={1}
              borderColor="surfaceBorderLight"
              justifyContent="center"
              alignItems="center"
            >
              <ChevronLeft size={18} color={theme.colors.text} strokeWidth={2.5} />
            </Box>
          </TouchableOpacity>
        )}

        {showTvBadge && (
          <Box
            marginRight="s"
            width={30}
            height={30}
            borderRadius="m"
            justifyContent="center"
            alignItems="center"
            style={{
              backgroundColor: tvBg,
              borderColor: tvBorder,
              borderWidth: 1,
            }}
          >
            <Tv size={15} color={tvColor} strokeWidth={2.2} />
          </Box>
        )}

        <Box flex={1} justifyContent="center">
          <Text variant="bodyBold" numberOfLines={1} letterSpacing={-0.3} color="white">
            {title}
          </Text>

          {roomCode ? (
            <Box flexDirection="row" alignItems="center" marginTop="xxs">
              <TouchableOpacity
                onPress={handleCopyCode}
                activeOpacity={0.7}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={styles.codeRow}
              >
                <Text variant="caption" color="textMuted">
                  {subtitle ? `${subtitle} ` : 'Code: '}
                </Text>
                <Text
                  variant="caption"
                  style={{
                    color: theme.colors.secondary,
                    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                    fontWeight: 'bold',
                    letterSpacing: 0.8,
                  }}
                >
                  {roomCode.toUpperCase()}
                </Text>

                <Box marginLeft="xs" flexDirection="row" alignItems="center">
                  {copied ? (
                    <Box flexDirection="row" alignItems="center" gap="xxs">
                      <Check size={11} color={theme.colors.success} strokeWidth={2.5} />
                      <Text
                        variant="caption"
                        style={{ color: theme.colors.success, fontSize: 10, fontWeight: '700' }}
                      >
                        Copied!
                      </Text>
                    </Box>
                  ) : (
                    <Copy size={11} color={theme.colors.textMuted} />
                  )}
                </Box>
              </TouchableOpacity>
            </Box>
          ) : subtitle ? (
            <Text variant="caption" numberOfLines={1} marginTop="xxs">
              {subtitle}
            </Text>
          ) : null}
        </Box>
      </Box>

      {rightAction && (
        <Box flexDirection="row" alignItems="center" gap="xs" flexShrink={0}>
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
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
});
