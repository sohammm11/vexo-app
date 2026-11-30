import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../src/theme';
import { apiClient } from '../src/lib/api';
import { useAuth } from '../src/context/AuthContext';

interface OrderRecord {
  _id: string;
  amount: number;
  status: string;
  createdAt: string;
  buyer?: { _id: string; username: string };
  seller?: { _id: string; username: string };
  listing?: {
    _id: string;
    title: string;
    brand: string;
    price: number;
    imageUrl: string;
    size: string;
  };
}

export default function OrdersScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [tab, setTab] = useState<'purchases' | 'sales'>('purchases');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await apiClient.get<{
        orders: OrderRecord[];
      }>('/api/orders');

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to load orders');
      }

      setOrders(res.data.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch orders.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders(false);
  }, [loadOrders]);

  const currentUserId = String((user as { _id?: string; id?: string } | null)?._id ?? (user as { id?: string } | null)?.id ?? '');

  const filtered = orders.filter((order) => {
    if (tab === 'purchases') {
      return String(order.buyer?._id ?? '') === currentUserId;
    }
    return String(order.seller?._id ?? '') === currentUserId;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.navBar}>
        <Pressable
          onPress={() => router.back()}
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.navTitle}>ORDERS</Text>
        <View style={styles.navSpacer} />
      </View>

      {/* Segment Switch */}
      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => setTab('purchases')}
          style={[styles.segmentBtn, tab === 'purchases' && styles.segmentBtnActive]}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'purchases' && styles.segmentTextActive,
            ]}
          >
            Purchases
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab('sales')}
          style={[styles.segmentBtn, tab === 'sales' && styles.segmentBtnActive]}
          accessibilityRole="button"
        >
          <Text
            style={[styles.segmentText, tab === 'sales' && styles.segmentTextActive]}
          >
            Sales
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Loading orders...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={38} color="#EF4444" />
          <Text style={styles.stateTitle}>Could not load orders</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable onPress={() => loadOrders(false)} style={styles.ctaButton}>
            <Text style={styles.ctaText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadOrders(true)}
              tintColor={colors.accent}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              {item.listing?.imageUrl ? (
                <Image
                  source={{ uri: item.listing.imageUrl }}
                  style={styles.thumb}
                  contentFit="cover"
                />
              ) : (
                <View style={styles.thumb} />
              )}

              <View style={styles.orderBody}>
                <View style={styles.topRow}>
                  <Text style={styles.orderCode}>
                    #{item._id.slice(-6).toUpperCase()}
                  </Text>
                  <View style={styles.statusPill}>
                    <Text style={styles.statusText}>
                      {item.status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <Text style={styles.itemTitle} numberOfLines={1}>
                  {(item.listing?.title ?? 'Archive Piece').replace(
                    /^\[DEV FIXTURE\]\s*/i,
                    ''
                  )}
                </Text>

                <Text style={styles.counterparty}>
                  {tab === 'purchases'
                    ? `Seller: @${item.seller?.username ?? 'vexo_seller'}`
                    : `Buyer: @${item.buyer?.username ?? 'vexo_buyer'}`}
                </Text>

                <Text style={styles.amount}>
                  ₹{(item.amount ?? item.listing?.price ?? 0).toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerState}>
              <Ionicons name="receipt-outline" size={40} color="#737373" />
              <Text style={styles.stateTitle}>
                {tab === 'purchases' ? 'No purchases yet' : 'No sales yet'}
              </Text>
              <Text style={styles.stateSubtitle}>
                {tab === 'purchases'
                  ? 'Secured pieces from the feed will appear here.'
                  : 'List a piece from your profile to start selling.'}
              </Text>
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
  segmentRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  segmentText: {
    color: '#D4D4D4',
    fontSize: 14,
    fontWeight: '800',
  },
  segmentTextActive: {
    color: '#0A0A0A',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  orderCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#242424',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 78,
    height: 92,
    borderRadius: 10,
    backgroundColor: colors.elevated,
  },
  orderBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderCode: {
    color: '#8E8E8E',
    fontSize: 11,
    fontWeight: '800',
  },
  statusPill: {
    backgroundColor: '#0E241E',
    borderWidth: 1,
    borderColor: colors.teal,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    color: '#5EEAD4',
    fontSize: 10,
    fontWeight: '800',
  },
  itemTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  counterparty: {
    color: '#9E9E9E',
    fontSize: 12,
  },
  amount: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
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
  ctaText: {
    color: '#0A0A0A',
    fontSize: 14,
    fontWeight: '800',
  },
});
