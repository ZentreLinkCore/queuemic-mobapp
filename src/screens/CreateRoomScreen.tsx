import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateRoom'>;

export const CreateRoomScreen: React.FC<Props> = ({ navigation }) => {
  const { setAuth, nickname: storedNickname } = useAuthStore();
  const { setCurrentRoom } = useRoomStore();

  const [roomName, setRoomName] = useState('');
  const [nickname, setNickname] = useState(storedNickname || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!nickname.trim()) {
      setError('Please enter your host nickname');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await roomApi.createRoom({
        roomName: roomName.trim(),
        nickname: nickname.trim(),
        deviceUuid: useAuthStore.getState().deviceUuid,
      });

      if (response.success && response.data) {
        setAuth({
          token: response.data.token,
          memberId: response.data.member.id,
          nickname: response.data.member.nickname,
          avatarColor: response.data.member.avatarColor,
          role: 'host',
        });
        setCurrentRoom(response.data.room);

        // Host lands directly on Host Player TV mode
        navigation.replace('HostPlayer', { roomCode: response.data.room.code });
      }
    } catch (err: any) {
      const msg = err?.message || (typeof err === 'string' ? err : 'Failed to create room. Please check backend connection.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Host a QueueMic Room" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <GlassCard style={styles.formCard} highlight>
          <Text style={styles.sectionTitle}>Room Details</Text>
          <Text style={styles.sectionSubtitle}>
            Setup your room name and identify yourself as the Host.
          </Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>QueueMic Room Name</Text>
            <TextInput
              style={styles.input}
              value={roomName}
              onChangeText={setRoomName}
              placeholder="e.g. Friday Night QueueMic"
              placeholderTextColor={colors.textSubtle}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your Nickname (Host)</Text>
            <TextInput
              style={styles.input}
              value={nickname}
              onChangeText={setNickname}
              placeholder="e.g. Alex"
              placeholderTextColor={colors.textSubtle}
            />
          </View>

          <View style={styles.noticeBox}>
            <Text style={styles.noticeEmoji}>👑</Text>
            <Text style={styles.noticeText}>
              As the Host, you will control playback (Play, Pause, Skip, Reorder) and connect this
              screen to your TV or sound system.
            </Text>
          </View>

          <NeonButton
            title="Launch QueueMic Room 🚀"
            onPress={handleCreate}
            loading={loading}
            size="lg"
            style={styles.submitBtn}
          />
        </GlassCard>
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
    padding: 20,
  },
  formCard: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: colors.error,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '600',
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    marginBottom: 24,
  },
  noticeEmoji: {
    fontSize: 18,
    marginRight: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  submitBtn: {
    width: '100%',
  },
});
