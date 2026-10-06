import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { SearchInput } from '../components/search/SearchInput';
import { SongSearchResultItem } from '../components/search/SongSearchResultItem';
import { AddSingerModal } from '../components/search/AddSingerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { useDebounce } from '../hooks/useDebounce';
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
  const { roomCode } = route.params;
  const { nickname } = useAuthStore();
  const { queue, addToQueue } = useQueueStore();

  const [query, setQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [results, setResults] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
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
  }, [debouncedQuery]);

  const handleSelectSong = (song: Song) => {
    setSelectedSong(song);
  };

  const handleConfirmAddQueue = async (singerName: string) => {
    if (!selectedSong) return;
    const singer = singerName || nickname || 'Singer';
    setSelectedSong(null);

    // Save to backend API. No local-only fallback: a song the server never got would show on this
    // phone but never reach the host, which looks exactly like "guests can't queue".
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
      const message = err?.message || 'Could not add the song. Check your connection and try again.';
      if (Platform.OS === 'web') {
        window.alert(message);
      } else {
        Alert.alert('Song not queued', message);
      }
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Search Karaoke Catalog"
        subtitle={`Room: ${roomCode}`}
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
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

        {/* Sleek Category Tabs */}
        <View style={styles.categoryWrapper}>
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
                  style={[styles.catPill, isActive && styles.activeCatPill]}
                  activeOpacity={0.7}
                >
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                  <Text style={[styles.catText, isActive && styles.activeCatText]}>{cat.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {loading ? 'Searching catalog...' : `${results.length} songs available`}
          </Text>
        </View>

        <FlatList
          data={results}
          keyExtractor={(item) => item.id.toString()}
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
      </View>

      {/* Add Singer Nickname Confirmation Modal */}
      <AddSingerModal
        visible={!!selectedSong}
        song={selectedSong}
        defaultSingerName={nickname || 'Singer'}
        onConfirm={handleConfirmAddQueue}
        onCancel={() => setSelectedSong(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  categoryWrapper: {
    marginVertical: 12,
  },
  categories: {
    gap: 8,
    paddingHorizontal: 2,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 6,
  },
  activeCatPill: {
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    borderColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  catIcon: {
    fontSize: 13,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  activeCatText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  resultsHeader: {
    marginBottom: 10,
    marginTop: 2,
  },
  resultsCount: {
    fontSize: 12,
    color: colors.textSubtle,
    fontWeight: '600',
  },
  list: {
    paddingBottom: 24,
  },
});
