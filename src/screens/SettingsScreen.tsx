import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const { currentRoom, setQrModalVisible, setMemberListVisible, leaveRoom } = useRoomStore();
  const { role } = useAuthStore();

  const [allowGuestReorder, setAllowGuestReorder] = useState(false);
  const [allowExplicit, setAllowExplicit] = useState(true);
  const [isClosing, setIsClosing] = useState(false);

  const isHost = role === 'host';

  const handleCloseRoom = async () => {
    Alert.alert(
      'Close Party Room?',
      'Are you sure you want to end this session? All guests will be disconnected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Party',
          style: 'destructive',
          onPress: async () => {
            setIsClosing(true);
            try {
              await roomApi.closeRoom(roomCode);
              leaveRoom();
              navigation.replace('Home');
            } finally {
              setIsClosing(false);
            }
          },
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
                <Text style={styles.switchTitle}>Allow Guests to Reorder</Text>
                <Text style={styles.switchSubtitle}>
                  Let party members move their own songs up or down.
                </Text>
              </View>
              <Switch
                value={allowGuestReorder}
                onValueChange={setAllowGuestReorder}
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
                onValueChange={setAllowExplicit}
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
