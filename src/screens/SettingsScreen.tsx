import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const { currentRoom, updateRoomSettings, setQrModalVisible, setMemberListVisible, leaveRoom } = useRoomStore();
  const { role } = useAuthStore();
  const { setCurrentPlaying, setQueue } = useQueueStore();
  const { resetPlayback } = usePlaybackStore();

  const [allowGuestReorder, setAllowGuestReorder] = useState(
    currentRoom?.settings?.allow_guest_reorder ?? currentRoom?.settings?.allowGuestReorder ?? false
  );
  const [allowExplicit, setAllowExplicit] = useState(
    currentRoom?.settings?.allow_explicit ?? currentRoom?.settings?.allowExplicit ?? true
  );
  const [allowGuestPlaybackControl, setAllowGuestPlaybackControl] = useState(
    currentRoom?.settings?.allow_guest_playback_control ?? currentRoom?.settings?.allowGuestPlaybackControl ?? false
  );
  const [isClosing, setIsClosing] = useState(false);

  const isHost = role === 'host';

  const handleToggleGuestPlayback = async (value: boolean) => {
    setAllowGuestPlaybackControl(value);
    updateRoomSettings({ allow_guest_playback_control: value, allowGuestPlaybackControl: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: allowGuestReorder,
        allow_explicit: allowExplicit,
        allow_guest_playback_control: value,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const handleToggleGuestReorder = async (value: boolean) => {
    setAllowGuestReorder(value);
    updateRoomSettings({ allow_guest_reorder: value, allowGuestReorder: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: value,
        allow_explicit: allowExplicit,
        allow_guest_playback_control: allowGuestPlaybackControl,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const handleToggleExplicit = async (value: boolean) => {
    setAllowExplicit(value);
    updateRoomSettings({ allow_explicit: value, allowExplicit: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: allowGuestReorder,
        allow_explicit: value,
        allow_guest_playback_control: allowGuestPlaybackControl,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const executeClose = async () => {
    setIsClosing(true);
    try {
      await roomApi.closeRoom(roomCode);
    } catch (e: any) {
      console.warn('⚠️ [Close Room Error]:', e);
    } finally {
      leaveRoom();
      resetPlayback();
      setCurrentPlaying(null);
      setQueue([]);
      setIsClosing(false);
      // reset, not replace: replace would only swap out Settings and leave the closed room's
      // HostPlayer mounted underneath, still playing and posting playback for the dead room
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }
  };

  const handleCloseRoom = () => {
    if (Platform.OS === 'web') {
      const confirmed = typeof window !== 'undefined' ? window.confirm('Are you sure you want to end this session? All guests will be disconnected.') : true;
      if (confirmed) {
        executeClose();
      }
      return;
    }

    Alert.alert(
      'Close Party Room?',
      'Are you sure you want to end this session? All guests will be disconnected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Party',
          style: 'destructive',
          onPress: executeClose,
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Room Settings"
        subtitle={`Code: ${roomCode}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Room Info */}
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Room Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Room Name</Text>
            <Text style={styles.infoValue}>{currentRoom?.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Room Code</Text>
            <Text style={styles.codeValue}>{roomCode}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Your Role</Text>
            <Text style={[styles.infoValue, { color: isHost ? colors.accent : colors.secondary }]}>
              {isHost ? 'Host 👑' : 'Guest'}
            </Text>
          </View>
        </GlassCard>

        {/* Quick Actions */}
        <GlassCard style={styles.card}>
          <Text style={styles.sectionTitle}>Party Shortcuts</Text>
          <NeonButton
            title="📱 Show Room QR Code"
            variant="ghost"
            onPress={() => {
              navigation.goBack();
              setQrModalVisible(true);
            }}
            style={styles.actionBtn}
          />
          <NeonButton
            title="👥 Manage Party Members"
            variant="ghost"
            onPress={() => {
              navigation.goBack();
              setMemberListVisible(true);
            }}
            style={styles.actionBtn}
          />
        </GlassCard>

        {/* Host Rules & Toggles */}
        {isHost && (
          <GlassCard style={styles.card}>
            <Text style={styles.sectionTitle}>Queue & Content Controls</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.switchTitle}>Allow Guests to Play / Pause & Skip</Text>
                <Text style={styles.switchSubtitle}>
                  Let connected party guests pause, resume, and skip songs from their phones.
                </Text>
              </View>
              <Switch
                value={allowGuestPlaybackControl}
                onValueChange={handleToggleGuestPlayback}
                trackColor={{ false: '#334155', true: colors.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.switchTitle}>Allow Guests to Reorder</Text>
                <Text style={styles.switchSubtitle}>
                  Let party members move their own songs up or down.
                </Text>
              </View>
              <Switch
                value={allowGuestReorder}
                onValueChange={handleToggleGuestReorder}
                trackColor={{ false: '#334155', true: colors.primary }}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchInfo}>
                <Text style={styles.switchTitle}>Allow Explicit Song Titles</Text>
                <Text style={styles.switchSubtitle}>Show unfiltered search results.</Text>
              </View>
              <Switch
                value={allowExplicit}
                onValueChange={handleToggleExplicit}
                trackColor={{ false: '#334155', true: colors.primary }}
              />
            </View>
          </GlassCard>
        )}

        {/* Danger Zone */}
        {isHost && (
          <GlassCard style={[styles.card, styles.dangerCard]}>
            <Text style={styles.dangerTitle}>Danger Zone</Text>
            <Text style={styles.dangerSubtitle}>
              Ending the room immediately stops TV playback and disconnects all connected phones.
            </Text>
            <NeonButton
              title="End & Close Room 🛑"
              variant="danger"
              loading={isClosing}
              onPress={handleCloseRoom}
              style={styles.dangerBtn}
            />
          </GlassCard>
        )}
      </ScrollView>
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
    gap: 16,
  },
  card: {
    padding: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  codeValue: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  actionBtn: {
    marginBottom: 10,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  switchInfo: {
    flex: 1,
    marginRight: 14,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  switchSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  dangerCard: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
  },
  dangerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.error,
  },
  dangerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 17,
  },
  dangerBtn: {
    width: '100%',
  },
});
