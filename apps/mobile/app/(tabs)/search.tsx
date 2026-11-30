import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';
import { ListingCard, FeedListing } from '../../src/components/ListingCard';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'tops', label: 'Tops' },
  { id: 'bottoms', label: 'Bottoms' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'footwear', label: 'Footwear' },
  { id: 'accessories', label: 'Accessories' },
];

const BUDGET_CAPS = [
  { id: 0, label: 'Any Price' },
  { id: 3000, label: '≤ ₹3,000' },
  { id: 6000, label: '≤ ₹6,000' },
  { id: 10000, label: '≤ ₹10,000' },
];

export default function SearchScreen() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [maxPrice, setMaxPrice] = useState<number>(0);

  const [results, setResults] = useState<FeedListing[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const executeSearch = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({ page: '1', limit: '20' });
      if (debouncedQuery) params.set('q', debouncedQuery);
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (maxPrice > 0) params.set('maxPrice', String(maxPrice));

      const res = await apiClient.get<{
        listings: FeedListing[];
      }>(`/api/listings?${params.toString()}`);

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Search failed');
      }

      setResults(res.data.listings);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch search results.'
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, selectedCategory, maxPrice]);

  useEffect(() => {
    executeSearch();
  }, [executeSearch]);

  const handleToggleSave = async (listingId: string) => {
    if (savingIds[listingId]) return;

    setSavingIds((prev) => ({ ...prev, [listingId]: true }));
    setResults((prev) =>
      prev.map((item) =>
        item._id === listingId ? { ...item, isSaved: !item.isSaved } : item
      )
    );

    try {
      const res = await apiClient.post<{
        saved: boolean;
      }>(`/api/listings/${listingId}/save`, {});

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to save piece');
      }

      setResults((prev) =>
        prev.map((item) =>
          item._id === listingId ? { ...item, isSaved: res.data!.saved } : item
        )
      );

      if (refreshUser) {
        await refreshUser();
      }
    } catch (err) {
      setResults((prev) =>
        prev.map((item) =>
          item._id === listingId ? { ...item, isSaved: !item.isSaved } : item
        )
      );
      Alert.alert(
        'Action Failed',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setSavingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const handlePressCard = (listingId: string) => {
    router.push(`/listing/${listingId}`);
  };

  const resetFilters = () => {
    setQuery('');
    setDebouncedQuery('');
    setSelectedCategory('all');
    setMaxPrice(0);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Bar */}
      <View style={styles.searchHeader}>
        <Text style={styles.title}>Search Archive</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="search" size={18} color="#8E8E8E" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Brand, silhouette, or tag..."
            placeholderTextColor="#666666"
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery('')}
              style={styles.clearButton}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color="#8E8E8E" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Category Filter Strip */}
      <View style={styles.filterGroup}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[styles.chip, active && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Budget Cap Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {BUDGET_CAPS.map((cap) => {
            const active = maxPrice === cap.id;
            return (
              <Pressable
                key={cap.id}
                onPress={() => setMaxPrice(cap.id)}
                style={[styles.budgetChip, active && styles.budgetChipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.budgetChipText,
                    active && styles.budgetChipTextActive,
                  ]}
                >
                  {cap.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content States */}
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Scanning archive...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={38} color="#EF4444" />
          <Text style={styles.stateTitle}>Search error</Text>
          <Text style={styles.stateSubtitle}>{error}</Text>
          <Pressable
            onPress={executeSearch}
            style={styles.accentButton}
            accessibilityRole="button"
          >
            <Text style={styles.accentButtonText}>Try Again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
              <Ionicons name="search-outline" size={38} color="#737373" />
              <Text style={styles.stateTitle}>No matching pieces</Text>
              <Text style={styles.stateSubtitle}>
                Try clearing your filters or searching a broader keyword.
              </Text>
              <Pressable
                onPress={resetFilters}
                style={styles.accentButton}
                accessibilityRole="button"
              >
                <Text style={styles.accentButtonText}>Reset Filters</Text>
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
  searchHeader: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  inputWrapper: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    minHeight: 44,
  },
  clearButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  filterGroup: {
    gap: 8,
    paddingBottom: 12,
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 15,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: colors.accent,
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
  budgetChip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: '#2E2E2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetChipActive: {
    borderColor: colors.teal,
    backgroundColor: '#0F2922',
  },
  budgetChipText: {
    color: '#A3A3A3',
    fontSize: 12,
    fontWeight: '700',
  },
  budgetChipTextActive: {
    color: '#5EEAD4',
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
  accentButton: {
    marginTop: 8,
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  accentButtonText: {
    color: '#0A0A0A',
    fontSize: 14,
    fontWeight: '800',
  },
});
