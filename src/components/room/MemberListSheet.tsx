import React from 'react';
import { View, Text, StyleSheet, Modal, FlatList, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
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
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <GlassCard style={styles.sheet} highlight>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Party Members 👥</Text>
              <Text style={styles.subtitle}>{members.length} singers connected</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={members}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.memberRow}>
                <View style={styles.memberInfo}>
                  <AvatarBadge
                    name={item.nickname}
                    color={item.avatarColor}
                    role={item.role}
                    size={42}
                  />
                  <View style={styles.nameContainer}>
                    <Text style={styles.nickname}>{item.nickname}</Text>
                    <View style={styles.roleContainer}>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: item.isConnected ? colors.success : colors.textSubtle },
                        ]}
                      />
                      <Text style={styles.roleText}>
                        {item.role === 'host' ? 'Party Host 👑' : 'Guest Singer'}
                      </Text>
                    </View>
                  </View>
                </View>

                {isCurrentUserHost && item.role !== 'host' && onTransferHostClick && (
                  <TouchableOpacity
                    onPress={() => onTransferHostClick(item)}
                    style={styles.transferBtn}
                  >
                    <Text style={styles.transferText}>Make Host</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          />

          <NeonButton title="Close" variant="ghost" onPress={onClose} style={styles.bottomBtn} />
        </GlassCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 10, 0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    maxHeight: '75%',
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 8,
  },
  closeText: {
    color: colors.textMuted,
    fontSize: 18,
    fontWeight: '600',
  },
  list: {
    paddingBottom: 16,
  },
  memberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameContainer: {
    marginLeft: 14,
  },
  nickname: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  roleText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  transferBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  transferText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  bottomBtn: {
    marginTop: 12,
  },
});
