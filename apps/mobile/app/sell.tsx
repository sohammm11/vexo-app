import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../src/theme';
import { apiClient } from '../src/lib/api';

const CATEGORIES = ['tops', 'bottoms', 'outerwear', 'footwear', 'accessories'] as const;
const CLUSTERS = [
  'streetwear-core',
  'y2k-cyber',
  'gorpcore',
  'minimal-archive',
  'opium-dark',
] as const;
const CONDITIONS = ['New with Tags', 'Like New', 'Good', 'Vintage'] as const;

type Category = (typeof CATEGORIES)[number];
type Cluster = (typeof CLUSTERS)[number];
type Condition = (typeof CONDITIONS)[number];

export default function SellScreen() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<Category>('outerwear');
  const [cluster, setCluster] = useState<Cluster>('streetwear-core');
  const [price, setPrice] = useState('');
  const [size, setSize] = useState('');
  const [condition, setCondition] = useState<Condition>('Like New');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePublish = async () => {
    if (submitting) return;
    setError(null);

    const numericPrice = Number(price.replace(/,/g, '').trim());

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (!brand.trim()) {
      setError('Enter the brand or archive label.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0 || numericPrice > 500000) {
      setError('Enter a valid price between ₹1 and ₹5,00,000.');
      return;
    }
    if (!size.trim()) {
      setError('Enter the garment size (e.g., M, L, 32, UK 9).');
      return;
    }
    if (!/^https?:\/\/.+/i.test(imageUrl.trim())) {
      setError('Enter a valid image URL starting with http:// or https://.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 10);

    try {
      setSubmitting(true);
      const res = await apiClient.post<{
        _id: string;
        cpw?: number;
      }>('/api/listings', {
        title: title.trim(),
        brand: brand.trim(),
        category,
        cluster,
        price: numericPrice,
        size: size.trim(),
        condition,
        imageUrl: imageUrl.trim(),
        description: description.trim() || undefined,
        tags,
      });

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Failed to publish listing');
      }

      const cpwNote =
        typeof res.data.cpw === 'number' && res.data.cpw > 0
          ? `\nComputed CPW: ₹${Math.round(res.data.cpw)}/wear`
          : '';

      Alert.alert('Drop Live', `Your piece is now live on VEXO.${cpwNote}`, [
        { text: 'View Feed', onPress: () => router.replace('/(tabs)/feed') },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create listing.');
    } finally {
      setSubmitting(false);
    }
  };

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
        <Text style={styles.navTitle}>LIST A PIECE</Text>
        <View style={styles.navSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>PIECE TITLE</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Boxy Heavyweight Zip Hoodie"
            placeholderTextColor="#666666"
            style={styles.input}
          />

          <Text style={styles.label}>BRAND / LABEL</Text>
          <TextInput
            value={brand}
            onChangeText={setBrand}
            placeholder="e.g., Almost Gods, Bluorng, Archive"
            placeholderTextColor="#666666"
            style={styles.input}
          />

          <View style={styles.row}>
            <View style={styles.half}>
              <Text style={styles.label}>PRICE (₹)</Text>
              <TextInput
                value={price}
                onChangeText={setPrice}
                placeholder="4500"
                placeholderTextColor="#666666"
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.half}>
              <Text style={styles.label}>SIZE</Text>
              <TextInput
                value={size}
                onChangeText={setSize}
                placeholder="L / 32 / UK 9"
                placeholderTextColor="#666666"
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.label}>CATEGORY</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CATEGORIES.map((item) => {
              const active = category === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>AESTHETIC CLUSTER</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CLUSTERS.map((item) => {
              const active = cluster === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCluster(item)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>CONDITION</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CONDITIONS.map((item) => {
              const active = condition === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCondition(item)}
                  style={[styles.chip, active && styles.chipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.label}>PHOTO URL</Text>
          <TextInput
            value={imageUrl}
            onChangeText={setImageUrl}
            placeholder="https://images.unsplash.com/..."
            placeholderTextColor="#666666"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={styles.input}
          />

          <Text style={styles.label}>FIT & FABRIC NOTES (OPTIONAL)</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="GSM weight, measurements, distressing details..."
            placeholderTextColor="#666666"
            multiline
            numberOfLines={3}
            style={[styles.input, styles.textArea]}
          />

          <Text style={styles.label}>TAGS (COMMA SEPARATED)</Text>
          <TextInput
            value={tagsInput}
            onChangeText={setTagsInput}
            placeholder="boxy, heavyweight, washed, hoodie"
            placeholderTextColor="#666666"
            autoCapitalize="none"
            style={styles.input}
          />
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={handlePublish}
            disabled={submitting}
            style={[styles.ctaButton, submitting && styles.ctaDisabled]}
            accessibilityRole="button"
          >
            {submitting ? (
              <ActivityIndicator color="#0A0A0A" />
            ) : (
              <Text style={styles.ctaText}>Publish Drop</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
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
    padding: 16,
    gap: 10,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#2A1215',
    borderWidth: 1,
    borderColor: '#7F1D1D',
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  label: {
    color: '#8E8E8E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 4,
  },
  input: {
    minHeight: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    borderRadius: 12,
    paddingHorizontal: 14,
    color: '#FFFFFF',
    fontSize: 15,
  },
  textArea: {
    minHeight: 84,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
    gap: 6,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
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
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#0A0A0A',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#1F1F1F',
  },
  ctaButton: {
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: {
    opacity: 0.55,
  },
  ctaText: {
    color: '#0A0A0A',
    fontSize: 15,
    fontWeight: '900',
  },
});
