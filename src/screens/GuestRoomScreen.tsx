import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { NowPlayingHero } from '../components/queue/NowPlayingHero';
import { QueueItemCard } from '../components/queue/QueueItemCard';
import { EmptyQueueState } from '../components/queue/EmptyQueueState';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useQueueStore } from '../store/useQueueStore';
import { useEchoRoom } from '../hooks/useEchoRoom';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestRoom'>;

export const GuestRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const { currentRoom, members, isMemberListVisible, setMemberListVisible, leaveRoom } =
    useRoomStore();
  const { currentPlaying, queue } = useQueueStore();

  useEchoRoom(roomCode);

  const handleLeave = () => {
    leaveRoom();
    navigation.replace('Home');
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title={currentRoom?.name || 'Karaoke Party'}
        subtitle={`Room Code: ${roomCode}`}
        rightAction={
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setMemberListVisible(true)}
              style={styles.membersBadge}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            >
              <Text style={styles.membersText}>👥 {members.length}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleLeave}
              style={styles.leaveBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
            >
              <Text style={styles.leaveText}>Exit</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <FlatList
        data={queue}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <NowPlayingHero item={currentPlaying} />

            <View style={styles.queueHeaderRow}>
              <View>
                <Text style={styles.queueTitle}>Up Next in Queue</Text>
                <Text style={styles.queueSubtitle}>{queue.length} songs waiting</Text>
              </View>

              <NeonButton
                title="+ Add Song"
                size="sm"
                onPress={() => navigation.navigate('SongSearch', { roomCode })}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <QueueItemCard item={item} isHost={false} />
        )}
        ListEmptyComponent={
          <EmptyQueueState
            onSearchPress={() => navigation.navigate('SongSearch', { roomCode })}
          />
        }
      />

      {/* Floating Search Floating CTA */}
      <View style={styles.floatingContainer}>
        <NeonButton
          title="🔍 Search Song Catalog"
          variant="secondary"
          size="lg"
          onPress={() => navigation.navigate('SongSearch', { roomCode })}
          style={styles.floatingBtn}
        />
      </View>

      {/* Connected Members Bottom Sheet */}
      <MemberListSheet
        visible={isMemberListVisible}
        members={members}
        onClose={() => setMemberListVisible(false)}
        isCurrentUserHost={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  membersBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderHighlight,
  },
  membersText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  leaveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  leaveText: {
    color: colors.error,
    fontWeight: '700',
    fontSize: 13,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 14,
  },
  queueTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  queueSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  floatingContainer: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
  },
  floatingBtn: {
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
});
