import React, { useState, useEffect } from 'react';
import {
  Modal,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../../theme';
import { SearchInput } from './SearchInput';
import { SongSearchResultItem } from './SongSearchResultItem';
import { AddSingerModal } from './AddSingerModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useQueueStore } from '../../store/useQueueStore';
import { useDebounce } from '../../hooks/useDebounce';
import { songApi } from '../../api/songApi';
import { queueApi } from '../../api/queueApi';
import { Song } from '../../types';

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
  const { nickname } = useAuthStore();
  const { queue, addToQueue } = useQueueStore();

  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    setLoading(true);

    songApi.searchSongs(debouncedQuery).then((res) => {
      if (isMounted && res.success && res.data) {
        setResults(res.data);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [debouncedQuery, visible]);

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
  };

  const handleConfirmAddQueue = async (singerName: string) => {
    if (!selectedSong) return;
    const singer = singerName || nickname || 'Singer';
    setSelectedSong(null);

    try {
      const res = await queueApi.addToQueue(roomCode, {
        songId: selectedSong.id,
        singerName: singer,
      });
      if (res.success && res.data) {
        addToQueue(res.data);
      }
      onClose();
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
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <Box
          paddingHorizontal="l"
          paddingTop="m"
          paddingBottom="m"
          borderBottomWidth={1}
          borderBottomColor="surfaceBorder"
        >
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Text variant="h3">Search Karaoke Catalog</Text>
              <Text variant="caption" color="textMuted" marginTop="xxs">
                Add to Party Queue • Room: {roomCode}
              </Text>
            </Box>
            <TouchableOpacity
              onPress={onClose}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Box
                width={32}
                height={32}
                borderRadius="full"
                backgroundColor="surfaceElevated"
                borderWidth={1}
                borderColor="surfaceBorderLight"
                alignItems="center"
                justifyContent="center"
              >
                <Text color="text" fontSize={13} fontWeight="800">
                  ✕
                </Text>
              </Box>
            </TouchableOpacity>
          </Box>
        </Box>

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

          <FlatList
            data={results}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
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
          />
        </Box>

        {/* Add Singer Nickname Confirmation Modal */}
        <AddSingerModal
          visible={!!selectedSong}
          song={selectedSong}
          defaultSingerName={nickname || 'Singer'}
          onConfirm={handleConfirmAddQueue}
          onCancel={() => setSelectedSong(null)}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A14',
  },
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
