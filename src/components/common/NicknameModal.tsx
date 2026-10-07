import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Box, Text, useTheme } from '../../theme';
import { AvatarBadge } from './AvatarBadge';
import { NeonButton } from './NeonButton';
import { useAuthStore } from '../../store/useAuthStore';

interface NicknameModalProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  isRequired?: boolean;
  onClose?: () => void;
  onSuccess?: (nickname: string, avatarColor: string) => void;
}

const AVATAR_COLORS = [
  '#8B5CF6', // Neon Violet
  '#06B6D4', // Cyan Glow
  '#EC4899', // Hot Pink
  '#F59E0B', // Sunset Amber
  '#10B981', // Emerald
  '#6366F1', // Royal Indigo
  '#EF4444', // Fiery Red
];

const RANDOM_NICKNAMES = [
  'Rockstar',
  'Karaoke Queen',
  'Songbird',
  'Mic Master',
  'Vocal Titan',
  'Party Diva',
  'Melody King',
  'Harmonix',
  'Voice Boss',
  'Groove Star',
];

export const NicknameModal: React.FC<NicknameModalProps> = ({
  visible,
  title = 'Set Your Singer Nickname',
  subtitle = 'Choose a name and color to get started. Everyone in the room will see this on the queue and leaderboard.',
  isRequired = true,
  onClose,
  onSuccess,
}) => {
  const theme = useTheme();
  const { nickname: storedNickname, avatarColor: storedColor, setNickname } = useAuthStore();

  const [name, setName] = useState(storedNickname || '');
  const [selectedColor, setSelectedColor] = useState(storedColor || AVATAR_COLORS[0]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setName(storedNickname || '');
      setSelectedColor(storedColor || AVATAR_COLORS[0]);
      setError(null);
    }
  }, [visible, storedNickname, storedColor]);

  const handleRandomize = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } catch (e) {}
    }
    const randomName = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)];
    const randomNum = Math.floor(Math.random() * 90) + 10;
    const randomColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    
    setName(`${randomName} ${randomNum}`);
    setSelectedColor(randomColor);
    setError(null);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      if (Platform.OS !== 'web') {
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } catch (e) {}
      }
      setError('Please enter a nickname to proceed');
      return;
    }

    if (trimmed.length < 2) {
      setError('Nickname must be at least 2 characters');
      return;
    }

    if (trimmed.length > 30) {
      setError('Nickname must be less than 30 characters');
      return;
    }

    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (e) {}
    }

    setNickname(trimmed, selectedColor);
    setError(null);

    if (onSuccess) {
      onSuccess(trimmed, selectedColor);
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => {
        if (!isRequired && onClose) {
          onClose();
        }
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.backdrop} />

        <View style={styles.cardContainer}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Header Icon / Avatar Preview */}
            <Box alignItems="center" marginBottom="m">
              <Box position="relative" marginBottom="s">
                <AvatarBadge
                  name={name.trim() || 'Singer'}
                  color={selectedColor}
                  size={72}
                />
              </Box>

              <Text variant="h2" textAlign="center" marginBottom="xxs">
                {title}
              </Text>
              <Text variant="bodyMuted" textAlign="center" fontSize={13} lineHeight={18}>
                {subtitle}
              </Text>
            </Box>

            {/* Error Message */}
            {error && (
              <Box
                backgroundColor="dangerGlow"
                borderWidth={1}
                borderColor="danger"
                borderRadius="m"
                padding="s"
                marginBottom="m"
              >
                <Text variant="captionBold" color="dangerLight" textAlign="center">
                  ⚠️ {error}
                </Text>
              </Box>
            )}

            {/* Nickname Input & Random Button */}
            <Box marginBottom="l">
              <Box flexDirection="row" justifyContent="space-between" alignItems="center" marginBottom="xs">
                <Text variant="bodyBold" fontSize={14}>
                  Your Singer Name
                </Text>
                <TouchableOpacity onPress={handleRandomize} activeOpacity={0.7}>
                  <Text variant="captionBold" color="primaryLight">
                    🎲 Random Name
                  </Text>
                </TouchableOpacity>
              </Box>

              <TextInput
                style={[
                  styles.input,
                  {
                    color: theme.colors.text,
                    borderColor: error ? theme.colors.danger : theme.colors.surfaceBorderLight,
                  },
                ]}
                value={name}
                onChangeText={(val) => {
                  setName(val);
                  if (error) setError(null);
                }}
                placeholder="e.g. Rockstar John"
                placeholderTextColor={theme.colors.textSubtle}
                maxLength={30}
                autoFocus={true}
                returnKeyType="done"
                onSubmitEditing={handleSave}
              />
            </Box>

            {/* Avatar Color Picker */}
            <Box marginBottom="xl">
              <Text variant="bodyBold" fontSize={14} marginBottom="s">
                Choose Avatar Color
              </Text>
              <View style={styles.colorRow}>
                {AVATAR_COLORS.map((color) => {
                  const isSelected = selectedColor === color;
                  return (
                    <TouchableOpacity
                      key={color}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedColor(color);
                        if (Platform.OS !== 'web') {
                          try {
                            Haptics.selectionAsync();
                          } catch (e) {}
                        }
                      }}
                      style={[
                        styles.colorCircle,
                        { backgroundColor: color },
                        isSelected && styles.colorCircleSelected,
                      ]}
                    >
                      {isSelected && (
                        <Text style={styles.checkMark}>✓</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </Box>

            {/* Actions */}
            <Box gap="s">
              <NeonButton
                title="Let's Sing! 🎤"
                onPress={handleSave}
                variant="primary"
                size="lg"
              />

              {!isRequired && onClose && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  activeOpacity={0.7}
                  onPress={onClose}
                >
                  <Text variant="bodyMuted" textAlign="center">
                    Cancel
                  </Text>
                </TouchableOpacity>
              )}
            </Box>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(5, 5, 15, 0.88)',
  },
  cardContainer: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(20, 20, 38, 0.96)',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
    overflow: 'hidden',
  },
  scrollContent: {
    padding: 24,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  colorCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorCircleSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  checkMark: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
  cancelButton: {
    paddingVertical: 12,
  },
});
