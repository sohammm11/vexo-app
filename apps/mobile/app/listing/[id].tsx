import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';

interface ListingDetail {
  _id: string;
  title: string;
  brand: string;
  category: string;
  cluster: string;
  price: number;
  cpw?: number;
  size: string;
  condition: string;
  description?: string;
  imageUrl: string;
  tags?: string[];
  isSaved: boolean;
  seller?: {
    _id: string;
    username: string;
    avatarUrl?: string;
    cluster?: string;
    bio?: string;
  };
}

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchListing = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const res = await apiClient.get<ListingDetail>(`/api/listings/${id}`);

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Listing not found');
      }

      setListing(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load listing.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchListing();
  }, [fetchListing]);

  const handleToggleSave = async () => {
    if (!listing || saving) return;

    setSaving(true);
    const previous = listing.isSaved;
    setListing({ ...listing, isSaved: !previous });

    try {
      const res = await apiClient.post<{ saved: boolean }>(
        `/api/listings/${listing._id}/save`,
        {}
      );

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Could not update saved status');
      }

      setListing((curr) => (curr ? { ...curr, isSaved: res.data!.saved } : curr));
      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      setListing((curr) => (curr ? { ...curr, isSaved: previous } : curr));
      Alert.alert(
        'Action Failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Nav */}
      <View style={styles.navBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.navTitle} numberOfLines={1}>
          {listing ? listing.brand.toUpperCase() : 'ARCHIVE PIECE'}
        </Text>
        <View style={styles.navSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Loading piece details...</Text>
        </View>
      ) : error || !listing ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
          <Text style={styles.stateTitle}>Piece unavailable</Text>
          <Text style={styles.stateSubtitle}>{error ?? 'Listing not found.'}</Text>
          <Pressable
            onPress={fetchListing}
            style={styles.accentBtn}
            accessibilityRole="button"
          >
            <Text style={styles.accentBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Image
              source={{ uri: listing.imageUrl }}
              style={styles.heroImage}
              contentFit="cover"
            />

            <View style={styles.content}>
              {/* Tags Row */}
              <View style={styles.badgeRow}>
                <View style={styles.clusterPill}>
                  <Text style={styles.clusterText}>
                    {listing.cluster.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaText}>SIZE {listing.size}</Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaText}>{listing.condition}</Text>
                </View>
              </View>

              <Text style={styles.brand}>{listing.brand.toUpperCase()}</Text>
              <Text style={styles.title}>
                {listing.title.replace(/^\[DEV FIXTURE\]\s*/i, '')}
              </Text>

              {/* Price & Teal CPW Breakdown Card */}
              <View style={styles.valueCard}>
                <View>
                  <Text style={styles.valueLabel}>ASKING PRICE</Text>
                  <Text style={styles.price}>
                    ₹{listing.price.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.cpwBlock}>
                  <View style={styles.cpwHeader}>
                    <Ionicons name="shield-checkmark" size={14} color={colors.teal} />
                    <Text style={styles.cpwLabel}>EST. COST PER WEAR</Text>
                  </View>
                  <Text style={styles.cpwValue}>
                    {typeof listing.cpw === 'number' && listing.cpw > 0
                      ? `₹${Math.round(listing.cpw)} / wear`
                      : 'Verified Benchmark'}
                  </Text>
                </View>
              </View>

              {listing.description ? (
                <View style={styles.section}>
                  <Text style={styles.sectionHeading}>NOTES</Text>
                  <Text style={styles.description}>{listing.description}</Text>
                </View>
              ) : null}

              {listing.seller ? (
                <View style={styles.sellerCard}>
                  <View style={styles.sellerAvatar}>
                    <Text style={styles.sellerInitial}>
                      {listing.seller.username.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.sellerInfo}>
                    <Text style={styles.sellerName}>
                      @{listing.seller.username}
                    </Text>
                    <Text style={styles.sellerBio} numberOfLines={2}>
                      {listing.seller.bio
                        ? listing.seller.bio.replace(/^\[DEV FIXTURE\]\s*/i, '')
                        : 'Verified VEXO seller'}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          </ScrollView>

          {/* Bottom Bar */}
          <View style={[styles.bottomBar, { flexDirection: 'row', gap: 10 }]}>
            <Pressable
              onPress={handleToggleSave}
              disabled={saving}
              style={{
                width: 52,
                minHeight: 50,
                borderRadius: 12,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: listing.isSaved ? colors.accent : '#2E2E2E',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityRole="button"
              accessibilityLabel={listing.isSaved ? 'Remove from wardrobe' : 'Save to wardrobe'}
            >
              {saving ? (
                <ActivityIndicator color={colors.accent} size="small" />
              ) : (
                <Ionicons
                  name={listing.isSaved ? 'bookmark' : 'bookmark-outline'}
                  size={20}
                  color={listing.isSaved ? colors.accent : '#FFFFFF'}
                />
              )}
            </Pressable>

            <Pressable
              onPress={() => router.push(`/checkout/${listing._id}`)}
              style={[styles.saveCta, { flex: 1 }]}
              accessibilityRole="button"
            >
              <Text style={styles.saveCtaText}>
                Buy Now · ₹{listing.price.toLocaleString('en-IN')}
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    color: '#A3A3A3',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  navSpacer: {
    width: 44,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  heroImage: {
    width: '100%',
    height: 410,
    backgroundColor: colors.elevated,
  },
  content: {
    padding: 16,
    gap: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  clusterPill: {
    backgroundColor: colors.purple,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  clusterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metaPill: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  metaText: {
    color: '#D4D4D4',
    fontSize: 11,
    fontWeight: '700',
  },
  brand: {
    color: '#9E9E9E',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.9,
    marginTop: 4,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
  },
  valueCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 14,
    padding: 16,
    marginTop: 4,
  },
  valueLabel: {
    color: '#8E8E8E',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  price: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 4,
  },
  cpwBlock: {
    alignItems: 'flex-end',
    backgroundColor: '#0E241E',
    borderWidth: 1,
    borderColor: colors.teal,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cpwHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cpwLabel: {
    color: '#99F6E4',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  cpwValue: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 3,
  },
  section: {
    gap: 6,
    marginTop: 4,
  },
  sectionHeading: {
    color: '#8E8E8E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  description: {
    color: '#D4D4D4',
    fontSize: 14,
    lineHeight: 21,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#242424',
    borderRadius: 14,
    padding: 14,
    marginTop: 6,
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerInitial: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '900',
  },
  sellerInfo: {
    flex: 1,
    gap: 2,
  },
  sellerName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  sellerBio: {
    color: '#8E8E8E',
    fontSize: 12,
    lineHeight: 17,
  },
  bottomBar: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1F1F1F',
    backgroundColor: colors.bg,
  },
  saveCta: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveCtaActive: {
    backgroundColor: '#E2FF66',
  },
  saveCtaText: {
    color: '#0A0A0A',
    fontSize: 15,
    fontWeight: '900',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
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
  },
  accentBtn: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 22,
    borderRadius: 10,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accentBtnText: {
    color: '#0A0A0A',
    fontSize: 14,
    fontWeight: '800',
  },
});
