import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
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

    // No local-only fallback: a song the server never got would show here but never reach the room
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
      const message = err?.message || 'Could not add the song. Check your connection and try again.';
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
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View>
              <Text style={styles.headerTitle}>Search Karaoke Catalog</Text>
              <Text style={styles.headerSubtitle}>Add to Party Queue • Room: {roomCode}</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>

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
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A14',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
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
