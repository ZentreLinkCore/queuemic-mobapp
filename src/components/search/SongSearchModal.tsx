import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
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
import { Song, KaraokeQueueItem } from '../../types';

interface SongSearchModalProps {
  visible: boolean;
  roomCode: string;
  onClose: () => void;
}

const CATEGORIES = ['All Hits', 'Rock', 'Pop', 'Acoustic', 'Duets', '80s & 90s', 'Party Classics'];

export const SongSearchModal: React.FC<SongSearchModalProps> = ({
  visible,
  roomCode,
  onClose,
}) => {
  const { nickname } = useAuthStore();
  const { queue, addToQueue } = useQueueStore();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Hits');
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

  const handleConfirmAddQueue = (singerName: string) => {
    if (!selectedSong) return;
    const singer = singerName || nickname || 'Singer';

    queueApi
      .addToQueue(roomCode, {
        songId: selectedSong.id,
        singerName: singer,
      })
      .then((res) => {
        if (res.success && res.data) {
          addToQueue(res.data);
        }
      })
      .catch((err) => {
        console.warn('⚠️ [Queue API Error]:', err);
        const newItem: KaraokeQueueItem = {
          id: Date.now(),
          roomId: 1,
          songId: selectedSong.id,
          requestedByMemberId: 1,
          singerName: singer,
          position: queue.length + 2,
          status: 'pending',
          song: selectedSong,
        };
        addToQueue(newItem);
      });

    setSelectedSong(null);
    onClose();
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
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            placeholder="Search by song name or artist..."
          />

          {/* Category Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categories}
          >
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  onPress={() => {
                    setActiveCategory(cat);
                    setQuery(cat === 'All Hits' ? '' : cat);
                  }}
                  style={[styles.catPill, isActive && styles.activeCatPill]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.catText, isActive && styles.activeCatText]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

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
    paddingBottom: 10,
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
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  categories: {
    gap: 8,
    paddingBottom: 14,
    paddingTop: 4,
  },
  catPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeCatPill: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
  },
  activeCatText: {
    color: '#FFFFFF',
  },
  resultsHeader: {
    marginBottom: 10,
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
