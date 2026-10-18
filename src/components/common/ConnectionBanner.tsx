import React from 'react';
import { StyleSheet, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { Box, Text } from '../../theme';
import { useRoomStore } from '../../store/useRoomStore';

/**
 * Offline indicator shown while the realtime WebSocket connection is down (spec FR-05, AC-09, AC-10).
 */
export const ConnectionBanner: React.FC = () => {
  const isConnected = useRoomStore((s) => s.isConnected);

  if (isConnected) return null;

  return (
    <View style={styles.container} testID="offline-connection-banner">
      <Box
        flexDirection="row"
        alignItems="center"
        justifyContent="center"
        gap="xs"
        paddingVertical="xs"
        paddingHorizontal="m"
        backgroundColor="accentGlow"
        borderBottomWidth={1}
        borderColor="accent"
      >
        <WifiOff size={14} color="#FBBF24" />
        <Text color="accentLight" fontSize={12} fontWeight="700">
          Offline — reconnecting…
        </Text>
      </Box>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    zIndex: 40,
  },
});
