import React from 'react';
import { StyleSheet } from 'react-native';
import { Box, Text } from '../../theme';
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
    <Box position="relative" width={size} height={size}>
      <Box
        width={size}
        height={size}
        borderRadius="full"
        alignItems="center"
        justifyContent="center"
        style={{
          backgroundColor: color,
          borderColor: isHost ? '#F59E0B' : 'rgba(255, 255, 255, 0.25)',
          borderWidth: isHost ? 2 : 1,
          shadowColor: isHost ? '#F59E0B' : color,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
          elevation: 3,
        }}
      >
        <Text
          color="white"
          fontWeight="800"
          style={{ fontSize: size * 0.4 }}
        >
          {initials}
        </Text>
      </Box>
      {isHost && (
        <Box
          position="absolute"
          top={-4}
          right={-4}
          backgroundColor="surfaceHighlight"
          borderWidth={1}
          borderColor="accent"
          borderRadius="s"
          paddingHorizontal="xxs"
          style={styles.crownShadow}
        >
          <Text style={{ fontSize: 10 }}>👑</Text>
        </Box>
      )}
    </Box>
  );
};

const styles = StyleSheet.create({
  crownShadow: {
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 4,
  },
});
