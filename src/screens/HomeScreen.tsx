import React, { useEffect, useState } from 'react';
import {
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  StyleSheet,
  View,
  Text,
  useWindowDimensions,
  Dimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Text as SvgText,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';
import { Sparkles, Music, Radio, QrCode, MicVocal } from 'lucide-react-native';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { NicknameModal } from '../components/common/NicknameModal';
import { theme } from '../theme';
import { roomApi } from '../api/roomApi';
import { CURRENT_APP_VERSION } from '../api/client';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const isWideTablet = windowWidth >= 960;
  const screenHeight = Dimensions.get('screen').height;
  const effectiveViewportHeight = Math.max(windowHeight, screenHeight);

  const { currentRoom, leaveRoom } = useRoomStore();
  const { role, clearAuth, nickname, avatarColor } = useAuthStore();

  const [isNicknameModalVisible, setIsNicknameModalVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<'CreateRoom' | 'JoinRoom' | null>(null);

  // Prompt nickname modal automatically on app open if no nickname has been configured yet
  useEffect(() => {
    if (!nickname || !nickname.trim()) {
      setIsNicknameModalVisible(true);
    }
  }, [nickname]);

  // Verify whether the cached active room still exists and is active in the backend
  useEffect(() => {
    if (currentRoom?.code) {
      roomApi
        .getRoomDetails(currentRoom.code)
        .then((res) => {
          if (!res.success || !res.data || res.data.status !== 'active') {
            console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} is inactive. Clearing banner.`);
            leaveRoom();
            clearAuth();
          }
        })
        .catch(() => {
          console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} no longer exists. Clearing banner.`);
          leaveRoom();
          clearAuth();
        });
    }
  }, [currentRoom?.code]);

  const handleResumeRoom = async () => {
    if (!currentRoom) return;

    try {
      const res = await roomApi.getRoomDetails(currentRoom.code);
      if (res.success) {
        if (role === 'host') {
          navigation.navigate('HostPlayer', { roomCode: currentRoom.code });
        } else {
          navigation.navigate('GuestRoom', { roomCode: currentRoom.code });
        }
      }
    } catch (err: any) {
      if (
        err?.code === 'ROOM_NOT_FOUND' ||
        err?.status === 404 ||
        err?.message?.includes('not found') ||
        err?.message?.includes('closed')
      ) {
        leaveRoom();
        clearAuth();
        const msg = 'This party room has ended or no longer exists.';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Room Expired', msg);
        }
      } else {
        if (role === 'host') {
          navigation.navigate('HostPlayer', { roomCode: currentRoom.code });
        } else {
          navigation.navigate('GuestRoom', { roomCode: currentRoom.code });
        }
      }
    }
  };

  const handleDismissRoom = () => {
    leaveRoom();
    clearAuth();
  };

  const handleHostPress = () => {
    if (!nickname || !nickname.trim()) {
      setPendingAction('CreateRoom');
      setIsNicknameModalVisible(true);
      return;
    }
    navigation.navigate('CreateRoom');
  };

  const handleJoinPress = () => {
    if (!nickname || !nickname.trim()) {
      setPendingAction('JoinRoom');
      setIsNicknameModalVisible(true);
      return;
    }
    navigation.navigate('JoinRoom');
  };

  const handleNicknameSuccess = () => {
    setIsNicknameModalVisible(false);
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      navigation.navigate(action);
    }
  };

  return (
    <View style={styles.rootContainer}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
        bounces={true}
      >
        {/* 1st Viewport / Above the Fold: Fills full viewport (minHeight: effectiveViewportHeight)
            so Party Features is 100% off-screen and strictly requires scrolling to view */}
        <View
          style={[
            styles.firstFold,
            {
              paddingTop: Math.max(insets.top + 8, 20),
              paddingBottom: Math.max(insets.bottom + 8, 16),
              minHeight: effectiveViewportHeight,
            },
          ]}
        >
          {/* Top Section: Brand Navbar + Singer Profile Card */}
          <View style={[styles.topSection, isTablet && styles.adaptiveWidthNarrow]}>
            {/* Top Navbar / Header Brand with Web Gradient Icon Box & Metallic Logo */}
            <View style={styles.topNav}>
              <View style={styles.brandRow}>
                <LinearGradient
                  colors={['#8B5CF6', '#EC4899']}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.logoGradient}
                >
                  <MicVocal size={20} color="#FFFFFF" />
                </LinearGradient>
                <View style={styles.brandTitleRow}>
                  <Svg height={24} width={105} viewBox="0 0 105 24">
                    <Defs>
                      <SvgLinearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <Stop offset="0%" stopColor="#FFFFFF" />
                        <Stop offset="50%" stopColor="#F1F5F9" />
                        <Stop offset="100%" stopColor="#94A3B8" />
                      </SvgLinearGradient>
                    </Defs>
                    <SvgText
                      x="0"
                      y="19"
                      fill="url(#logoGrad)"
                      fontSize="21"
                      fontWeight="900"
                      letterSpacing="-0.5"
                    >
                      QueueMic
                    </SvgText>
                  </Svg>
                  <View style={styles.liveBadge}>
                    <Text style={styles.liveBadgeText}>LIVE</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Singer Profile Badge matching webapp */}
            <View style={styles.singerProfileCard}>
              <View style={styles.singerProfileLeft}>
                <AvatarBadge
                  name={nickname || '🎤'}
                  color={avatarColor || '#8B5CF6'}
                  size={36}
                />
                <View style={styles.singerInfo}>
                  <Text style={styles.singerProfileLabel}>
                    SINGER PROFILE
                  </Text>
                  <Text style={styles.singerProfileName} numberOfLines={1}>
                    {nickname || 'Set your nickname'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsNicknameModalVisible(true)}
                activeOpacity={0.7}
                style={styles.editBadge}
              >
                <Text style={styles.editBadgeText}>
                  {nickname ? '✏️ Change' : '+ Set'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Active Session Quick-Resume Banner */}
            {currentRoom && (
              <View style={styles.activeRoomCard}>
                <View style={styles.activeRoomHeader}>
                  <View style={styles.activeRoomDotRow}>
                    <View style={styles.activeDot} />
                    <Text style={styles.activeRoomBadge}>
                      ACTIVE ROOM DETECTED
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handleDismissRoom} activeOpacity={0.7}>
                    <View style={styles.leaveBtn}>
                      <Text style={styles.leaveBtnText}>
                        ✕ Leave
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <Text style={styles.activeRoomTitle}>
                  {currentRoom.name || 'QueueMic Lounge'}
                </Text>
                <Text style={styles.activeRoomSubtitle}>
                  Room Code:{' '}
                  <Text style={styles.activeRoomCode}>
                    {currentRoom.code}
                  </Text>{' '}
                  ({role.toUpperCase()})
                </Text>

                <NeonButton
                  title="⚡️ Return to Active Room →"
                  onPress={handleResumeRoom}
                  variant="primary"
                  size="md"
                />
              </View>
            )}
          </View>

          {/* Center Hero Section */}
          <View style={[styles.centerHero, isTablet && styles.adaptiveWidthNarrow]}>
            {/* Sparkles Tag with Web Exact Colors */}
            <View style={styles.sparklesTag}>
              <Sparkles size={14} color="#EC4899" />
              <Text style={styles.sparklesText}>
                Real-time collaborative karaoke party
              </Text>
            </View>

            {/* Hero Headline: Matching Web Horizontal Gradient Colors exactly
                Line 1: "Sing Together." (White)
                Line 2: "In Perfect Sync." (SVG Horizontal Gradient: #8B5CF6 -> #EC4899 -> #06B6D4) */}
            <View style={styles.headlineWrapper}>
              <Text style={styles.headlineTitle}>
                Sing Together.
              </Text>
              <View style={styles.gradientLineWrapper}>
                <Svg height={50} width="100%" viewBox="0 0 320 50">
                  <Defs>
                    <SvgLinearGradient id="heroGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <Stop offset="0%" stopColor="#8B5CF6" />
                      <Stop offset="50%" stopColor="#EC4899" />
                      <Stop offset="100%" stopColor="#06B6D4" />
                    </SvgLinearGradient>
                  </Defs>
                  <SvgText
                    x="160"
                    y="38"
                    textAnchor="middle"
                    fontSize="38"
                    fontWeight="900"
                    letterSpacing="-0.5"
                    fill="url(#heroGradient)"
                  >
                    In Perfect Sync.
                  </SvgText>
                </Svg>
              </View>
            </View>

            {/* Hero Subtitle Text matching web text-slate-400 */}
            <Text style={styles.heroSubtitle}>
              Queue karaoke tracks from any phone or laptop. Watch video playback and lyrics in real time, with sub-second synchronization and zero latency drift.
            </Text>

            {/* Action Buttons: Themed with exact web primary (Gradient) and outline (Dark Glass) */}
            <View style={[styles.actionButtonsCol, isTablet && styles.actionButtonsTablet]}>
              <NeonButton
                title="Host a Party Room"
                onPress={handleHostPress}
                variant="primary"
                size="lg"
                icon={<Text style={styles.buttonEmoji}>👑</Text>}
                style={isTablet ? styles.flex1 : styles.fullWidth}
              />

              <NeonButton
                title="Join as Singer"
                onPress={handleJoinPress}
                variant="outline"
                size="lg"
                icon={<Text style={styles.buttonEmoji}>📱</Text>}
                style={isTablet ? styles.flex1 : styles.fullWidth}
              />
            </View>

            {/* 3 Party Pillar Badges matching web colors */}
            <View style={[styles.pillarsRow, isTablet && styles.adaptiveWidthNarrow]}>
              {/* Pillar 1: Host TV (Big Screen) */}
              <View style={styles.pillarCard}>
                <Text style={styles.pillarIcon}>👑</Text>
                <Text style={styles.pillarTitle}>Host TV</Text>
                <Text style={styles.pillarSubtitlePurple}>Big Screen</Text>
              </View>

              {/* Pillar 2: Phone Mic (Remote Queue) */}
              <View style={styles.pillarCard}>
                <Text style={styles.pillarIcon}>📱</Text>
                <Text style={styles.pillarTitle}>Phone Mic</Text>
                <Text style={styles.pillarSubtitleCyan}>Remote Queue</Text>
              </View>

              {/* Pillar 3: Real-time (Zero Drift) */}
              <View style={styles.pillarCard}>
                <Text style={styles.pillarIcon}>⚡</Text>
                <Text style={styles.pillarTitle}>Real-time</Text>
                <Text style={styles.pillarSubtitleGreen}>Zero Drift</Text>
              </View>
            </View>
          </View>

          {/* Scroll Hint strictly at the bottom of the 1st fold */}
          <View style={styles.scrollHintRow}>
            <Text style={styles.scrollHintText}>
              Scroll down for party features
            </Text>
            <Text style={styles.scrollHintArrow}>
              ↓
            </Text>
          </View>
        </View>

        {/* 2nd Screen / Below the Fold: Feature Highlights Grid (Visible ONLY upon scrolling!) */}
        <View
          style={[
            styles.secondFold,
            { paddingBottom: Math.max(insets.bottom + 36, 44) },
            isTablet && styles.secondFoldTablet,
          ]}
        >
          <View style={styles.secondFoldHeader}>
            <Text style={styles.secondFoldTitle}>
              Party Features
            </Text>
            <Text style={styles.secondFoldSubtitle}>
              Built for effortless synchronization and karaoke fun
            </Text>
          </View>

          <View style={[styles.featureCardsCol, isTablet && styles.featureCardsGridTablet]}>
            {/* Feature 1 */}
            <View
              style={[
                styles.featureCard,
                isWideTablet
                  ? styles.featureCardWideTablet
                  : isTablet
                  ? styles.featureCardTablet
                  : undefined,
              ]}
            >
              <View style={[styles.featureIconBox, styles.featureIconBoxPurple]}>
                <Music size={20} color="#8B5CF6" />
              </View>
              <Text style={styles.featureCardTitle}>
                Collaborative Queue
              </Text>
              <Text style={styles.featureCardText}>
                Anyone in the room can search YouTube and line up tracks with singer tags.
              </Text>
            </View>

            {/* Feature 2 */}
            <View
              style={[
                styles.featureCard,
                isWideTablet
                  ? styles.featureCardWideTablet
                  : isTablet
                  ? styles.featureCardTablet
                  : undefined,
              ]}
            >
              <View style={[styles.featureIconBox, styles.featureIconBoxPink]}>
                <Radio size={20} color="#EC4899" />
              </View>
              <Text style={styles.featureCardTitle}>
                Real-time Echo Sync
              </Text>
              <Text style={styles.featureCardText}>
                Automatic NTP clock estimation keeps guest progress bars aligned to the millisecond.
              </Text>
            </View>

            {/* Feature 3 */}
            <View
              style={[
                styles.featureCard,
                isWideTablet
                  ? styles.featureCardWideTablet
                  : isTablet
                  ? styles.featureCardTabletFull
                  : undefined,
              ]}
            >
              <View style={[styles.featureIconBox, styles.featureIconBoxCyan]}>
                <QrCode size={20} color="#06B6D4" />
              </View>
              <Text style={styles.featureCardTitle}>
                Instant QR Join
              </Text>
              <Text style={styles.featureCardText}>
                Scan from any camera phone to connect instantly without app installation.
              </Text>
            </View>
          </View>

          {/* Brand Footer */}
          <View style={styles.footerContainer}>
            <Text style={styles.footerText}>
              © 2026 QueueMic. Realtime Karaoke Architecture.
            </Text>
            <Text style={styles.versionText}>
              App Version v{CURRENT_APP_VERSION}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Mandatory / Interactive Nickname Setup Modal */}
      <NicknameModal
        visible={isNicknameModalVisible}
        isRequired={!nickname || !nickname.trim()}
        onClose={() => setIsNicknameModalVisible(false)}
        onSuccess={handleNicknameSuccess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: theme.colors.mainBackground,
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: theme.colors.mainBackground,
  },
  firstFold: {
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  topSection: {
    width: '100%',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoGradient: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveBadgeText: {
    color: '#C084FC',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  singerProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  singerProfileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  singerInfo: {
    flex: 1,
  },
  singerProfileLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  singerProfileName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  editBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  editBadgeText: {
    color: '#A78BFA',
    fontSize: 11,
    fontWeight: '700',
  },
  activeRoomCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1.5,
    borderColor: '#10B981',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  activeRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  activeRoomDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 8,
  },
  activeRoomBadge: {
    color: '#10B981',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  leaveBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F43F5E',
  },
  leaveBtnText: {
    color: '#FDA4AF',
    fontSize: 11,
    fontWeight: '700',
  },
  activeRoomTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  activeRoomSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    marginBottom: 12,
  },
  activeRoomCode: {
    color: '#06B6D4',
    fontWeight: '800',
  },
  centerHero: {
    alignItems: 'center',
    paddingVertical: 4,
    width: '100%',
  },
  sparklesTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    marginBottom: 14,
  },
  sparklesText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '500',
  },
  headlineWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  headlineTitle: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  gradientLineWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSubtitle: {
    color: '#94A3B8',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  buttonEmoji: {
    fontSize: 21,
  },
  actionButtonsCol: {
    width: '100%',
    gap: 13,
    marginBottom: 18,
  },
  pillarsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  pillarCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  pillarIcon: {
    fontSize: 18,
    marginBottom: 2,
  },
  pillarTitle: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  pillarSubtitlePurple: {
    color: '#A78BFA',
    fontSize: 9.5,
    fontWeight: '600',
  },
  pillarSubtitleCyan: {
    color: '#06B6D4',
    fontSize: 9.5,
    fontWeight: '600',
  },
  pillarSubtitleGreen: {
    color: '#34D399',
    fontSize: 9.5,
    fontWeight: '600',
  },
  scrollHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    paddingBottom: 4,
    opacity: 0.9,
  },
  scrollHintText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '500',
  },
  scrollHintArrow: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },
  secondFold: {
    paddingHorizontal: 20,
    paddingTop: 48,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  secondFoldHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  secondFoldTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  secondFoldSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
  },
  featureCardsCol: {
    gap: 12,
  },
  featureCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 16,
    padding: 16,
  },
  featureIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 1,
  },
  featureIconBoxPurple: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  featureIconBoxPink: {
    backgroundColor: 'rgba(236, 72, 153, 0.15)',
    borderColor: 'rgba(236, 72, 153, 0.3)',
  },
  featureIconBoxCyan: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  featureCardTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureCardText: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 18,
  },
  footerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    marginTop: 24,
    gap: 4,
  },
  footerText: {
    color: '#64748B',
    fontSize: 11,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  versionText: {
    color: '#475569',
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  flex1: {
    flex: 1,
  },
  adaptiveWidthNarrow: {
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  actionButtonsTablet: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  secondFoldTablet: {
    maxWidth: 860,
    width: '100%',
    alignSelf: 'center',
  },
  featureCardsGridTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  featureCardTablet: {
    width: '48.5%',
    marginBottom: 14,
  },
  featureCardTabletFull: {
    width: '100%',
    marginBottom: 14,
  },
  featureCardWideTablet: {
    width: '31.8%',
    marginBottom: 14,
  },
});
