import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { NeonButton } from '../common/NeonButton';

interface EmptyQueueStateProps {
  onSearchPress: () => void;
}

export const EmptyQueueState: React.FC<EmptyQueueStateProps> = ({ onSearchPress }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>🎙️</Text>
      <Text style={styles.title}>The Stage is Empty!</Text>
      <Text style={styles.description}>
        Be the first to queue your favorite song. Search from thousands of karaoke hits.
      </Text>
      <NeonButton
        title="+ Add Songs to Queue"
        onPress={onSearchPress}
        style={styles.button}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  icon: {
    fontSize: 54,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 24,
  },
});
