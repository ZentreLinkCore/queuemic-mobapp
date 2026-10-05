import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Home');
    }, 1200);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.glowCircle}>
        <Text style={styles.logoIcon}>🎤</Text>
      </View>
      <Text style={styles.appName}>KARAOKE PARTY</Text>
      <Text style={styles.tagline}>Sing Together. Queue Instantly.</Text>
      <View style={styles.footerBadge}>
        <Text style={styles.footerText}>POWERED BY QUEUEMIC CLOUD</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  glowCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 10,
    marginBottom: 24,
  },
  logoIcon: {
    fontSize: 52,
  },
  appName: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 3,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  footerBadge: {
    position: 'absolute',
    bottom: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textSubtle,
    letterSpacing: 1.5,
  },
});
