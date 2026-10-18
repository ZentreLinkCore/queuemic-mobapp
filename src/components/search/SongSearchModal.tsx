import React, { useState, useEffect, useRef } from 'react';
import {
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  StyleSheet,
  Animated,
  Dimensions,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { Box, Text, useTheme } from '../../theme';
import { SearchInput } from './SearchInput';
import { SongSearchResultItem } from './SongSearchResultItem';
import { SongSearchSkeleton } from './SongSearchSkeleton';
import { AddSingerModal } from './AddSingerModal';
import { Toast } from '../common/Toast';
import { useAuthStore } from '../../store/useAuthStore';
import { useQueueStore } from '../../store/useQueueStore';
import { useDebounce } from '../../hooks/useDebounce';
import { useSubmitGuard } from '../../hooks/useSubmitGuard';
import { songApi } from '../../api/songApi';
import { queueApi } from '../../api/queueApi';
import { Song } from '../../types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface SongSearchModalProps {
  visible: boolean;
  roomCode: string;
  onClose: () => void;
}

interface CategoryItem {
  id: string;
  label: string;
  icon: string;
  query: string;
}

const CATEGORIES: CategoryItem[] = [
  { id: 'all', label: 'All Hits', icon: '🔥', query: '' },
  { id: 'opm', label: 'OPM & Rock', icon: '🎸', query: 'OPM Rock' },
  { id: 'pop', label: 'Pop & Billboard', icon: '✨', query: 'Pop' },
  { id: 'acoustic', label: 'Acoustic & Chill', icon: '🎵', query: 'Acoustic' },
  { id: 'duets', label: 'Duets & Love', icon: '🎤', query: 'Duet' },
  { id: 'retro', label: '80s & 90s', icon: '📼', query: '80s 90s' },
  { id: 'party', label: 'Party Bangers', icon: '🎉', query: 'Party' },
];

export const SongSearchModal: React.FC<SongSearchModalProps> = ({
  visible,
  roomCode,
  onClose,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const { nickname } = useAuthStore();
  const { queue, currentPlaying, addToQueue } = useQueueStore();

  const [isRendered, setIsRendered] = useState(visible);
  const animValue = useRef(new Animated.Value(0)).current;

  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [recentlyQueuedIds, setRecentlyQueuedIds] = useState<Set<number>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 300);
  const guardSubmit = useSubmitGuard(500);

  useEffect(() => {
    if (visible) {
      setIsRendered(true);
      Animated.spring(animValue, {
        toValue: 1,
        damping: 24,
        mass: 0.8,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    } else if (isRendered) {
      Animated.timing(animValue, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start(() => {
        setIsRendered(false);
      });
    }
  }, [visible]);

  const handleAnimatedClose = () => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start(() => {
      setIsRendered(false);
      onClose();
    });
  };

  // Intercept Android hardware / gesture back button to close the modal smoothly
  useEffect(() => {
    if (!visible) return;

    const onBackPress = () => {
      if (selectedSong) {
        setSelectedSong(null);
        return true;
      }
      handleAnimatedClose();
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [visible, selectedSong]);

  // Each search is cached for the session: category chips and reopening search come back instantly,
  // and the previous results stay on screen while a new search loads instead of blanking out.
  // The default "All Hits" list is prefetched while the modal is still closed.
  const searchKey = debouncedQuery.trim().toLowerCase();
  const {
    data: results = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ['songSearch', searchKey],
    queryFn: async () => (await songApi.searchSongs(debouncedQuery, roomCode)).data ?? [],
    // One character is below the server's 2-character minimum: keep showing the previous results
    enabled: (visible || searchKey === '') && searchKey.length !== 1,
    staleTime: 10 * 60 * 1000,
    placeholderData: keepPreviousData,
    retry: 1,
  });

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
  };

  const handleConfirmAddQueue = async (singerName: string) => {
    if (!selectedSong) return;
    const songToQueue = selectedSong;
    const singer = singerName || nickname || 'Singer';
    setSelectedSong(null);

    // Double-tap guard (500ms + one request at a time); the server also drops a repeat within 5s
    await guardSubmit(async () => {
      try {
        const res = await queueApi.addToQueue(roomCode, {
          songId: songToQueue.id,
          singerName: singer,
        });
        if (res.success && res.data) {
          addToQueue(res.data);
          setRecentlyQueuedIds((prev) => new Set(prev).add(songToQueue.id));
          setToastMessage(`Queued "${songToQueue.title}" for ${singer}!`);
        }
        // Stays open so more songs can be added; the result row flips to "Queued"
      } catch (err: any) {
        console.warn('⚠️ [Queue API Error]:', err);
        const message =
          err?.message || 'Could not add the song. Check your connection and try again.';
        if (Platform.OS === 'web') {
          window.alert(message);
        } else {
          Alert.alert('Song not queued', message);
        }
      }
    });
  };

  if (!isRendered) return null;

  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT * 0.75, 0],
  });

  const opacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.fullScreenOverlay,
        {
          opacity,
          transform: [{ translateY }],
          paddingTop: Math.max(insets.top + 8, 16),
          paddingBottom: Math.max(insets.bottom + 12, 16),
        },
      ]}
    >
      <Box flex={1} width="100%" style={isTablet && styles.modalContentTablet}>
        {/* Modal Top Header Bar */}
        <Box
          paddingHorizontal="l"
          paddingTop="xs"
          paddingBottom="m"
          borderBottomWidth={1}
          borderBottomColor="surfaceBorder"
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
        >
          <Box flex={1} marginRight="m">
            <Text variant="h2" fontSize={18} numberOfLines={1}>
              Search Karaoke Catalog
            </Text>
            <Text variant="caption" color="textMuted" marginTop="xxs">
              Add to Party Queue • Room: <Text color="secondary" fontWeight="800">{roomCode}</Text>
            </Text>
          </Box>

          <TouchableOpacity
            onPress={handleAnimatedClose}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Box
              width={38}
              height={38}
              borderRadius="l"
              backgroundColor="surfaceElevated"
              borderWidth={1}
              borderColor="surfaceBorderLight"
              alignItems="center"
              justifyContent="center"
              style={styles.headerBtnShadow}
            >
              <Text color="text" fontSize={14} fontWeight="800">
                ✕
              </Text>
            </Box>
          </TouchableOpacity>
        </Box>

        <Box flex={1} paddingHorizontal="m" paddingTop="m">
          {/* Search Input Bar */}
          <SearchInput
            value={query}
            onChangeText={(text) => {
              setQuery(text);
              if (text === '') setActiveCategoryId('all');
            }}
            onClear={() => {
              setQuery('');
              setActiveCategoryId('all');
            }}
            placeholder="Search by song name or artist..."
          />

          {/* Sleek Category Filter Chips */}
          <Box marginVertical="xs">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.categories}
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setActiveCategoryId(cat.id);
                      setQuery(cat.query);
                    }}
                    activeOpacity={0.7}
                  >
                    <Box
                      flexDirection="row"
                      alignItems="center"
                      backgroundColor={isActive ? 'surfaceElevated' : 'glass'}
                      borderWidth={1}
                      borderColor={isActive ? 'primary' : 'surfaceBorderLight'}
                      paddingHorizontal="m"
                      paddingVertical="s"
                      borderRadius="full"
                      gap="xs"
                      style={isActive ? styles.activePillGlow : undefined}
                    >
                      <Text fontSize={13}>{cat.icon}</Text>
                      <Text
                        variant={isActive ? 'captionBold' : 'caption'}
                        color={isActive ? 'white' : 'textMuted'}
                      >
                        {cat.label}
                      </Text>
                    </Box>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Box>

          {/* Results Counter / Status */}
          <Box marginBottom="s" marginTop="s" paddingHorizontal="xs">
            <Text variant="caption" color="textSubtle">
              {isFetching
                ? '⚡️ Searching karaoke tracks...'
                : `${results.length} songs available`}
            </Text>
          </Box>

          {/* Search Results / Skeleton Loading State */}
          {isLoading ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
              <SongSearchSkeleton />
            </ScrollView>
          ) : (
            <FlatList
              data={results}
              keyExtractor={(item) => item.id.toString()}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              renderItem={({ item }) => {
                const isQueued =
                  currentPlaying?.songId === item.id ||
                  queue.some((q) => q.songId === item.id) ||
                  recentlyQueuedIds.has(item.id);
                return (
                  <SongSearchResultItem
                    song={item}
                    onAddQueue={handleSelectSong}
                    isQueued={isQueued}
                  />
                );
              }}
              ListEmptyComponent={
                <Box alignItems="center" justifyContent="center" paddingVertical="xxl" paddingHorizontal="l">
                  <Text fontSize={36} marginBottom="m">
                    🎵
                  </Text>
                  <Text variant="h3" textAlign="center" marginBottom="xs">
                    No songs found
                  </Text>
                  <Text variant="bodyMuted" textAlign="center">
                    Try searching for another song title or artist name.
                  </Text>
                </Box>
              }
            />
          )}
        </Box>

        {/* Add Singer Nickname Confirmation Modal */}
        <AddSingerModal
          visible={!!selectedSong}
          song={selectedSong}
          defaultSingerName={nickname || 'Singer'}
          onConfirm={handleConfirmAddQueue}
          onCancel={() => setSelectedSong(null)}
        />

        {/* Floating Queue Success Toast Notification */}
        {toastMessage && (
          <Toast
            message={toastMessage}
            onDone={() => setToastMessage(null)}
          />
        )}
      </Box>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  fullScreenOverlay: {
    backgroundColor: '#0D0E15',
    zIndex: 9999,
    elevation: 10,
  },
  modalContentTablet: {
    maxWidth: 680,
    alignSelf: 'center',
  },
  categories: {
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  activePillGlow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 3,
  },
  list: {
    paddingBottom: 28,
  },
  headerBtnShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
});
