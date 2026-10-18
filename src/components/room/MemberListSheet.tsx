import React from 'react';
import { Modal, FlatList, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { AvatarBadge } from '../common/AvatarBadge';
import { RoomMember } from '../../types';
import { NeonButton } from '../common/NeonButton';

interface MemberListSheetProps {
  visible: boolean;
  members: RoomMember[];
  onClose: () => void;
  onTransferHostClick?: (member: RoomMember) => void;
  isCurrentUserHost?: boolean;
}

export const MemberListSheet: React.FC<MemberListSheetProps> = ({
  visible,
  members,
  onClose,
  onTransferHostClick,
  isCurrentUserHost = false,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Box flex={1} style={styles.overlay}>
        {/* Tap backdrop to close */}
        <Pressable style={styles.backdropPressable} onPress={onClose} />

        <GlassCard
          highlight
          accentColor="primary"
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surfaceElevated,
              paddingBottom: Math.max(insets.bottom + 16, 24),
            },
          ]}
          padding="xl"
        >
          {/* Header */}
          <Box
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            marginBottom="l"
          >
            <Box flex={1} marginRight="s">
              <Text variant="h2">Party Members 👥</Text>
              <Text variant="caption" color="textMuted" marginTop="xxs">
                {isCurrentUserHost
                  ? 'Tap "Make Host" to transfer room control'
                  : `${members.length} singers connected`}
              </Text>
            </Box>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Box
                width={32}
                height={32}
                borderRadius="full"
                backgroundColor="surfaceElevated"
                alignItems="center"
                justifyContent="center"
              >
                <Text color="textMuted" fontSize={14} fontWeight="800">
                  ✕
                </Text>
              </Box>
            </TouchableOpacity>
          </Box>

          <FlatList
            data={members}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <Box
                flexDirection="row"
                justifyContent="space-between"
                alignItems="center"
                paddingVertical="m"
                borderBottomWidth={1}
                borderBottomColor="surfaceBorder"
              >
                <Box flexDirection="row" alignItems="center">
                  <AvatarBadge
                    name={item.nickname}
                    color={item.avatarColor}
                    role={item.role}
                    size={44}
                  />
                  <Box marginLeft="m">
                    <Text variant="bodyBold">{item.nickname}</Text>
                    <Box flexDirection="row" alignItems="center" marginTop="xxs">
                      <Box
                        width={6}
                        height={6}
                        borderRadius="full"
                        backgroundColor={item.isConnected ? 'success' : 'textSubtle'}
                        marginRight="xs"
                      />
                      <Text variant="caption" color="textMuted">
                        {item.role === 'host' ? 'Party Host 👑' : 'Guest Singer'}
                      </Text>
                    </Box>
                  </Box>
                </Box>

                {item.role === 'host' ? (
                  <Box
                    backgroundColor="surfaceElevated"
                    borderWidth={1}
                    borderColor="accentGlow"
                    paddingHorizontal="m"
                    paddingVertical="xs"
                    borderRadius="m"
                  >
                    <Text variant="captionBold" color="secondary">
                      👑 Current Host
                    </Text>
                  </Box>
                ) : isCurrentUserHost && onTransferHostClick ? (
                  <TouchableOpacity
                    onPress={() => onTransferHostClick(item)}
                    activeOpacity={0.8}
                  >
                    <Box
                      backgroundColor="surfaceElevated"
                      borderWidth={1}
                      borderColor="primary"
                      paddingHorizontal="m"
                      paddingVertical="xs"
                      borderRadius="m"
                    >
                      <Text variant="captionBold" color="primaryLight">
                        👑 Make Host
                      </Text>
                    </Box>
                  </TouchableOpacity>
                ) : null}
              </Box>
            )}
          />

          <NeonButton title="Close" variant="ghost" onPress={onClose} style={styles.bottomBtn} />
        </GlassCard>
      </Box>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(5, 5, 10, 0.75)',
    justifyContent: 'flex-end',
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    maxHeight: '75%',
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    paddingBottom: 16,
  },
  bottomBtn: {
    marginTop: 12,
  },
});
