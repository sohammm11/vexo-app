import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';

interface SavedListingItem {
  _id: string;
  title: string;
  brand: string;
  category: string;
  cluster: string;
  price: number;
  cpw?: number;
  size: string;
  condition: string;
  imageUrl: string;
}

interface WardrobeMetrics {
  count: number;
  totalValue: number;
  avgCpw: number;
}

export default function SavedScreen() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [items, setItems] = useState<SavedListingItem[]>([]);
  const [metrics, setMetrics] = useState<WardrobeMetrics>({
    count: 0,
    totalValue: 0,
    avgCpw: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Record<string, boolean>>({});

  const loadSaved = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const res = await apiClient.get<{
        items: SavedListingItem[];
        metrics: WardrobeMetrics;
      }>('/api/saved');

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Could not load wardrobe');
      }

      setItems(res.data.items);
      setMetrics(res.data.metrics);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load saved wardrobe.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSaved(false);
    }, [loadSaved])
  );

  const handleUnsave = async (listingId: string) => {
    if (removingIds[listingId]) return;

    setRemovingIds((prev) => ({ ...prev, [listingId]: true }));
    try {
      const res = await apiClient.post<{
        saved: boolean;
      }>(`/api/listings/${listingId}/save`, {});

      if (!res.success) {
        throw new Error(res.error || 'Could not remove item');
      }

      await loadSaved(true);
      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      Alert.alert(
        'Remove Failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setRemovingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Saved Wardrobe</Text>
        <Text style={styles.subtitle}>Curated rotation & wear value</Text>
      </View>

      {/* Metrics Strip */}
      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>PIECES</Text>
          <Text style={styles.metricValue}>{metrics.count}</Text>
        </View>
        <View style={styles.metricBox}>
          <Text style={styles.metricLabel}>ROTATION VALUE</Text>
          <Text style={styles.metricValue}>
            ₹{metrics.totalValue.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={[styles.metricBox, styles.metricBoxTeal]}>
          <Text style={styles.metricLabel}>AVG CPW</Text>
          <Text style={styles.metricValueTeal}>
            {metrics.avgCpw > 0 ? `₹${metrics.avgCpw}/w` : '—'}
          </Text>
        </View>
      </View>

      {/* States */}
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Loading wardrobe...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={38} color="#EF4444" />
          <Text style={styles.stateTitle}>Wardrobe unavailable</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable
            onPress={() => loadSaved(false)}
            style={styles.ctaButton}
            accessibilityRole="button"
          >
            <Text style={styles.ctaButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadSaved(true)}
              tintColor={colors.accent}
            />
          }
          renderItem={({ item }) => {
            const isRemoving = Boolean(removingIds[item._id]);
            return (
              <View style={styles.gridCard}>
                <View style={styles.imageWrap}>
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.cardImage}
                    contentFit="cover"
                  />
                  <Pressable
                    onPress={() => handleUnsave(item._id)}
                    disabled={isRemoving}
                    style={styles.unsaveBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Remove from saved wardrobe"
                  >
                    {isRemoving ? (
                      <ActivityIndicator size="small" color="#0A0A0A" />
                    ) : (
                      <Ionicons name="bookmark" size={16} color="#0A0A0A" />
                    )}
                  </Pressable>
                  <View style={styles.sizePill}>
                    <Text style={styles.sizePillText}>{item.size}</Text>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.brand} numberOfLines={1}>
                    {item.brand.toUpperCase()}
                  </Text>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {item.title.replace(/^\[DEV FIXTURE\]\s*/i, '')}
                  </Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>
                      ₹{item.price.toLocaleString('en-IN')}
                    </Text>
                    {typeof item.cpw === 'number' && item.cpw > 0 ? (
                      <Text style={styles.cpwTag}>
                        ₹{Math.round(item.cpw)}/w
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="bookmark-outline" size={40} color="#737373" />
              <Text style={styles.stateTitle}>Your wardrobe is empty</Text>
              <Text style={styles.stateSubtitle}>
                Bookmark pieces from the discovery feed to track value and Cost
                Per Wear.
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/feed')}
                style={styles.ctaButton}
                accessibilityRole="button"
              >
                <Text style={styles.ctaButtonText}>Explore Feed</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    color: '#8E8E8E',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 14,
  },
  metricBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#242424',
    borderRadius: 12,
    padding: 10,
  },
  metricBoxTeal: {
    borderColor: colors.teal,
  },
  metricLabel: {
    color: '#8E8E8E',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  metricValueTeal: {
    color: colors.teal,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  gridRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  gridCard: {
    width: '48.2%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#242424',
    overflow: 'hidden',
  },
  imageWrap: {
    width: '100%',
    height: 185,
    backgroundColor: colors.elevated,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  unsaveBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizePill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(10, 10, 10, 0.84)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  sizePillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  cardBody: {
    padding: 10,
    gap: 4,
  },
  brand: {
    color: '#9E9E9E',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  itemTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cpwTag: {
    color: colors.teal,
    fontSize: 11,
    fontWeight: '800',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 56,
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
  ctaButton: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaButtonText: {
    color: '#0A0A0A',
    fontSize: 14,
    fontWeight: '800',
  },
});
