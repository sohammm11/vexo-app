import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';
import { ListingCard, FeedListing } from '../../src/components/ListingCard';

const CLUSTERS = [
  { id: 'all', label: 'For You' },
  { id: 'streetwear-core', label: 'Streetwear' },
  { id: 'y2k-cyber', label: 'Y2K Cyber' },
  { id: 'gorpcore', label: 'Gorpcore' },
  { id: 'minimal-archive', label: 'Minimal' },
  { id: 'opium-dark', label: 'Opium' },
];

interface ListingsResponse {
  listings: FeedListing[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

export default function FeedScreen() {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const [selectedCluster, setSelectedCluster] = useState<string>('all');
  const [listings, setListings] = useState<FeedListing[]>([]);
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});

  const fetchFeed = useCallback(
    async (targetPage: number, clusterFilter: string, mode: 'initial' | 'refresh' | 'more') => {
      try {
        if (mode === 'initial') setLoading(true);
        if (mode === 'refresh') setRefreshing(true);
        if (mode === 'more') setLoadingMore(true);
        setError(null);

        const params = new URLSearchParams({
          page: String(targetPage),
          limit: '10',
        });
        if (clusterFilter !== 'all') {
          params.set('cluster', clusterFilter);
        }

        const res = await apiClient.get<ListingsResponse>(
          `/api/listings?${params.toString()}`
        );

        if (!res.success || !res.data) {
          throw new Error(res.error || 'Unable to load discovery feed');
        }

        const incoming = res.data.listings;
        setListings((prev) =>
          targetPage === 1 ? incoming : [...prev, ...incoming]
        );
        setPage(res.data.pagination.page);
        setHasMore(res.data.pagination.hasMore);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Something went wrong loading the feed.';
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchFeed(1, selectedCluster, 'initial');
  }, [selectedCluster, fetchFeed]);

  const handleRefresh = () => {
    fetchFeed(1, selectedCluster, 'refresh');
  };

  const handleLoadMore = () => {
    if (!loadingMore && !loading && hasMore) {
      fetchFeed(page + 1, selectedCluster, 'more');
    }
  };

  const handleToggleSave = async (listingId: string) => {
    if (savingIds[listingId]) return;

    // Optimistic update
    setSavingIds((prev) => ({ ...prev, [listingId]: true }));
    setListings((prev) =>
      prev.map((item) =>
        item._id === listingId ? { ...item, isSaved: !item.isSaved } : item
      )
    );

    try {
      const res = await apiClient.post<{ saved: boolean; savedCount: number }>(
        `/api/listings/${listingId}/save`,
        {}
      );

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Could not update saved state');
      }

      setListings((prev) =>
        prev.map((item) =>
          item._id === listingId ? { ...item, isSaved: res.data!.saved } : item
        )
      );

      // Keep AuthContext savedListings count in sync
      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      // Revert optimistic toggle
      setListings((prev) =>
        prev.map((item) =>
          item._id === listingId ? { ...item, isSaved: !item.isSaved } : item
        )
      );
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSavingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const handlePressCard = (listingId: string) => {
    router.push(`/listing/${listingId}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>VEXO</Text>
          <Text style={styles.subtitle}>
            {user?.cluster
              ? `Curated for ${user.cluster.toUpperCase()}`
              : 'Style-first discovery'}
          </Text>
        </View>

        {typeof user?.matchScore === 'number' ? (
          <View style={styles.affinityBadge}>
            <Text style={styles.affinityLabel}>AFFINITY</Text>
            <Text style={styles.affinityValue}>{user.matchScore}%</Text>
          </View>
        ) : null}
      </View>

      {/* Cluster Filter Strip (44px min touch height) */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {CLUSTERS.map((cluster) => {
            const active = selectedCluster === cluster.id;
            return (
              <Pressable
                key={cluster.id}
                onPress={() => setSelectedCluster(cluster.id)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cluster.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* States: Loading / Error / Empty / Feed */}
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Curating your drop...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text style={styles.stateTitle}>Feed unavailable</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable
            onPress={() => fetchFeed(1, selectedCluster, 'initial')}
            style={styles.retryButton}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.accent}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <ListingCard
              item={item}
              onToggleSave={handleToggleSave}
              onPressCard={handlePressCard}
              isSaving={Boolean(savingIds[item._id])}
            />
          )}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="shirt-outline" size={40} color="#737373" />
              <Text style={styles.stateTitle}>No drops in this aesthetic</Text>
              <Text style={styles.stateSubtitle}>
                Switch aesthetic filters above or pull down to refresh.
              </Text>
              {selectedCluster !== 'all' ? (
                <Pressable
                  onPress={() => setSelectedCluster('all')}
                  style={styles.retryButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.retryButtonText}>View All Drops</Text>
                </Pressable>
              ) : null}
            </View>
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.accent} />
              </View>
            ) : undefined
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg, // #0A0A0A
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  subtitle: {
    color: '#8E8E8E',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  affinityBadge: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.purple,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'flex-end',
  },
  affinityLabel: {
    color: '#A3A3A3',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  affinityValue: {
    color: colors.purple,
    fontSize: 14,
    fontWeight: '800',
  },
  filterContainer: {
    paddingBottom: 12,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.accent, // #CAFF00
    borderColor: colors.accent,
  },
  chipText: {
    color: '#D4D4D4',
    fontSize: 13,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#0A0A0A',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
    gap: 10,
  },
  stateTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateSubtitle: {
    color: '#8E8E8E',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  retryButton: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#0A0A0A',
    fontSize: 14,
    fontWeight: '800',
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
});
