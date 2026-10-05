import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Banner */}
      <View style={styles.header}>
        <View style={styles.logoBadge}>
          <Text style={styles.micEmoji}>🎤</Text>
        </View>
        <Text style={styles.title}>KARAOKE PARTY</Text>
        <Text style={styles.subtitle}>
          No passwords. No login. One host screen on the TV, everyone queues from their phone.
        </Text>
      </View>

      {/* Main Mode Selection Cards */}
      <View style={styles.cardsContainer}>
        {/* Host Mode Card */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('CreateRoom')}
        >
          <GlassCard style={styles.actionCard} highlight>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(139, 92, 246, 0.2)' }]}>
                <Text style={styles.cardIcon}>👑</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>TV / SOUND HOST</Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>Host a Room</Text>
            <Text style={styles.cardDesc}>
              Connect this device to the TV or Bluetooth speaker. Control playback and video lyrics.
            </Text>

            <NeonButton
              title="Create Party Room →"
              onPress={() => navigation.navigate('CreateRoom')}
              variant="primary"
              style={styles.cardBtn}
            />
          </GlassCard>
        </TouchableOpacity>

        {/* Guest Mode Card */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('JoinRoom')}
        >
          <GlassCard style={styles.actionCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(6, 182, 212, 0.2)' }]}>
                <Text style={styles.cardIcon}>📱</Text>
              </View>
              <View style={[styles.tag, { backgroundColor: 'rgba(6, 182, 212, 0.2)' }]}>
                <Text style={[styles.tagText, { color: colors.secondary }]}>GUEST SINGER</Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>Join a Room</Text>
            <Text style={styles.cardDesc}>
              Scan the Host's TV QR code or enter a 6-digit room code to search and queue songs.
            </Text>

            <NeonButton
              title="Enter Room Code →"
              onPress={() => navigation.navigate('JoinRoom')}
              variant="secondary"
              style={styles.cardBtn}
            />
          </GlassCard>
        </TouchableOpacity>
      </View>

      {/* Quick Tips */}
      <GlassCard style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>💡 How it works</Text>
        <Text style={styles.tipsBody}>
          1. Host creates room and opens Player mode on the TV.
          {'\n'}2. Friends scan the QR code to join from their phones.
          {'\n'}3. Search any song, pick your nickname, and hit queue!
        </Text>
      </GlassCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 48,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  micEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
    maxWidth: 320,
  },
  cardsContainer: {
    gap: 18,
    marginBottom: 24,
  },
  actionCard: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIcon: {
    fontSize: 24,
  },
  tag: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
    marginBottom: 18,
  },
  cardBtn: {
    width: '100%',
  },
  tipsCard: {
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 6,
  },
  tipsBody: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
});
