import React, { useState, useEffect } from 'react';
import { FlatList, TouchableOpacity, ScrollView, Alert, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { SearchInput } from '../components/search/SearchInput';
import { SongSearchResultItem } from '../components/search/SongSearchResultItem';
import { SongSearchSkeleton } from '../components/search/SongSearchSkeleton';
import { AddSingerModal } from '../components/search/AddSingerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { useDebounce } from '../hooks/useDebounce';
import { useSubmitGuard } from '../hooks/useSubmitGuard';
import { songApi } from '../api/songApi';
import { queueApi } from '../api/queueApi';
import { Song } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SongSearch'>;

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

export const SongSearchScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { roomCode } = route.params;
  const { nickname } = useAuthStore();
  const { queue, addToQueue } = useQueueStore();

  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  const debouncedQuery = useDebounce(query, 300);
  const guardSubmit = useSubmitGuard(500);

  useEffect(() => {
    // One character is below the server's 2-character minimum: keep showing the previous results. A request still
    // in flight from the previous query was just cancelled, so clear its loading state here
    if (debouncedQuery.trim().length === 1) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    songApi
      .searchSongs(debouncedQuery, roomCode)
      .then((res) => {
        if (isMounted && res.success && res.data) {
          setResults(res.data);
        }
      })
      .catch((err) => console.warn('⚠️ [Song Search Error]:', err))
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [debouncedQuery, roomCode]);

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
  };

  const handleConfirmAddQueue = async (singerName: string) => {
    if (!selectedSong) return;
    const singer = singerName || nickname || 'Singer';
    setSelectedSong(null);

    // Double-tap guard (500ms + one request at a time); the server also drops a repeat within 5s
    await guardSubmit(async () => {
      try {
        const res = await queueApi.addToQueue(roomCode, {
          songId: selectedSong.id,
          singerName: singer,
        });
        if (res.success && res.data) {
          addToQueue(res.data);
        }
        navigation.goBack();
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

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <HeaderBar
        title="Search Karaoke Catalog"
        subtitle={`Room: ${roomCode}`}
        onBack={() => navigation.goBack()}
      />

      <Box flex={1} padding="m">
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
        <Box marginVertical="s">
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

        <Box marginBottom="s" marginTop="xs">
          <Text variant="caption" color="textSubtle">
            {loading ? 'Searching catalog...' : `${results.length} songs available`}
          </Text>
        </Box>

        {/* Search Results / Skeleton Loading State */}
        {loading ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            <SongSearchSkeleton />
          </ScrollView>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.list,
              { paddingBottom: Math.max(insets.bottom + 36, 40) },
            ]}
            renderItem={({ item }) => {
              const isQueued = queue.some((q) => q.songId === item.id);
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
    </Box>
  );
};

const styles = StyleSheet.create({
  categories: {
    gap: 8,
    paddingHorizontal: 2,
  },
  activePillGlow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
  },
  list: {
    paddingBottom: 24,
  },
});
