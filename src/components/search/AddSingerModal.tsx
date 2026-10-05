import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Modal } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';
import { Song } from '../../types';

interface AddSingerModalProps {
  visible: boolean;
  song: Song | null;
  defaultSingerName: string;
  onConfirm: (singerName: string) => void;
  onCancel: () => void;
}

export const AddSingerModal: React.FC<AddSingerModalProps> = ({
  visible,
  song,
  defaultSingerName,
  onConfirm,
  onCancel,
}) => {
  const [singerName, setSingerName] = useState(defaultSingerName);

  if (!song) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <GlassCard style={styles.card} highlight>
          <Text style={styles.mic}>🎤</Text>
          <Text style={styles.title}>Who's Singing?</Text>
          <Text style={styles.songTitle} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={styles.artist}>{song.artist}</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Singer Name / Nickname</Text>
            <TextInput
              style={styles.input}
              value={singerName}
              onChangeText={setSingerName}
              placeholder="Enter singer name..."
              placeholderTextColor={colors.textSubtle}
              autoCapitalize="words"
            />
          </View>

          <View style={styles.actions}>
            <NeonButton
              title="Cancel"
              variant="ghost"
              onPress={onCancel}
              style={styles.actionBtn}
            />
            <NeonButton
              title="Add to Queue"
              variant="primary"
              onPress={() => onConfirm(singerName.trim() || defaultSingerName)}
              style={styles.actionBtn}
            />
          </View>
        </GlassCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 10, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    padding: 24,
  },
  mic: {
    fontSize: 40,
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  songTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.secondary,
    textAlign: 'center',
  },
  artist: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 18,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 6,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
