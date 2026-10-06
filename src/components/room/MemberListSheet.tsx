import React from 'react';
import { Modal, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Box flex={1} backgroundColor="black" style={styles.overlay}>
        <GlassCard highlight accentColor="primary" style={styles.sheet} padding="xl">
          <Box
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            marginBottom="l"
          >
            <Box>
              <Text variant="h2">Party Members 👥</Text>
              <Text variant="caption" color="textMuted" marginTop="xxs">
                {members.length} singers connected
              </Text>
            </Box>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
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

                {isCurrentUserHost && item.role !== 'host' && onTransferHostClick && (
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
                        Make Host
                      </Text>
                    </Box>
                  </TouchableOpacity>
                )}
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
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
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
