import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getInitials } from '../../utils/formatting';
import { MemberRole } from '../../types';

interface AvatarBadgeProps {
  name: string;
  color?: string;
  role?: MemberRole;
  size?: number;
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  name,
  color = '#8B5CF6',
  role,
  size = 40,
}) => {
  const initials = getInitials(name);
  const isHost = role === 'host';

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      <View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            borderColor: isHost ? '#F59E0B' : 'rgba(255, 255, 255, 0.2)',
            borderWidth: isHost ? 2 : 1,
          },
        ]}
      >
        <Text style={[styles.text, { fontSize: size * 0.4 }]}>{initials}</Text>
      </View>
      {isHost && (
        <View style={styles.hostBadge}>
          <Text style={styles.crownText}>👑</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  hostBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#1E1B4B',
    borderRadius: 8,
    paddingHorizontal: 2,
  },
  crownText: {
    fontSize: 10,
  },
});
