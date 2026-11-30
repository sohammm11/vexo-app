import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';
import { useAuth } from '../../src/context/AuthContext';

const AESTHETIC_OPTIONS = [
  {
    id: 'streetwear-core',
    title: 'Streetwear Core',
    desc: 'Boxy hoodies, parachute cargos, heavy cotton & homegrown drops.',
  },
  {
    id: 'y2k-cyber',
    title: 'Y2K Cyber',
    desc: 'Metallic mesh runners, cropped moto jackets & retro-futuristic cuts.',
  },
  {
    id: 'gorpcore',
    title: 'Gorpcore',
    desc: '3-layer shells, ripstop utility, Salomon silhouettes & technical gear.',
  },
  {
    id: 'minimal-archive',
    title: 'Minimal Archive',
    desc: 'Raw selvedge denim, clean proportions & timeless understated staples.',
  },
  {
    id: 'opium-dark',
    title: 'Opium / Dark',
    desc: 'Monochrome black, distressed knits, sharp layering & avant-garde.',
  },
] as const;

const BRAND_OPTIONS = [
  'Almost Gods',
  'Bluorng',
  'Jaywalking',
  'Huemn',
  'Korra',
  'ASICS',
  'Salomon',
  'Nike ACG',
  'Carhartt WIP',
  'Thrifted / Archive',
];

const BUDGET_OPTIONS = [
  { id: 'under-3k', label: 'Under ₹3,000', sub: 'Everyday rotation & thrift steals' },
  { id: '3k-6k', label: '₹3,000 – ₹6,000', sub: 'Core homegrown & heavyweight pieces' },
  { id: '6k-10k', label: '₹6,000 – ₹10,000', sub: 'Technical outerwear & footwear' },
  { id: '10k-plus', label: '₹10,000+', sub: 'Grail archive & collector pieces' },
] as const;

type AestheticId = (typeof AESTHETIC_OPTIONS)[number]['id'];
type BudgetId = (typeof BUDGET_OPTIONS)[number]['id'];

export default function StyleQuizScreen() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedAesthetics, setSelectedAesthetics] = useState<AestheticId[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [budgetTier, setBudgetTier] = useState<BudgetId>('3k-6k');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAesthetic = (id: AestheticId) => {
    setError(null);
    setSelectedAesthetics((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const toggleBrand = (brand: string) => {
    setError(null);
    setSelectedBrands((prev) => {
      if (prev.includes(brand)) return prev.filter((b) => b !== brand);
      if (prev.length >= 8) return prev;
      return [...prev, brand];
    });
  };

  const handleNext = async () => {
    setError(null);

    if (step === 1) {
      if (selectedAesthetics.length === 0) {
        setError('Pick at least 1 aesthetic direction to continue.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (selectedBrands.length === 0) {
        setError('Select at least 1 brand you rate.');
        return;
      }
      setStep(3);
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiClient.post<{
        cluster: string;
        matchScore: number;
      }>('/api/quiz', {
        aesthetics: selectedAesthetics,
        brands: selectedBrands,
        budgetTier,
      });

      if (!res.success) {
        throw new Error(res.error || 'Could not calibrate style profile.');
      }

      if (refreshUser) {
        await refreshUser();
      }

      router.replace('/(tabs)/feed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Progress Bar */}
      <View style={styles.topBar}>
        {step > 1 ? (
          <Pressable
            onPress={() => setStep((prev) => (prev === 3 ? 2 : 1))}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Previous step"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
        ) : (
          <View style={styles.backPlaceholder} />
        )}

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${(step / 3) * 100}%` }]} />
        </View>

        <Text style={styles.stepCounter}>{step}/3</Text>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <>
            <Text style={styles.heading}>Define your rotation</Text>
            <Text style={styles.subheading}>
              Pick up to 3 aesthetics. Your primary pick anchors your VEXO feed.
            </Text>

            <View style={styles.stack}>
              {AESTHETIC_OPTIONS.map((item) => {
                const index = selectedAesthetics.indexOf(item.id);
                const selected = index !== -1;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleAesthetic(item.id)}
                    style={[styles.optionCard, selected && styles.optionCardSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <View style={styles.optionHeader}>
                      <Text style={styles.optionTitle}>{item.title}</Text>
                      {selected ? (
                        <View style={styles.primaryBadge}>
                          <Text style={styles.primaryBadgeText}>
                            {index === 0 ? 'PRIMARY' : `#${index + 1}`}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.optionDesc}>{item.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.heading}>Labels you check first</Text>
            <Text style={styles.subheading}>
              Select 1 to 8 labels to tune your match affinity score.
            </Text>

            <View style={styles.chipGrid}>
              {BRAND_OPTIONS.map((brand) => {
                const selected = selectedBrands.includes(brand);
                return (
                  <Pressable
                    key={brand}
                    onPress={() => toggleBrand(brand)}
                    style={[styles.brandChip, selected && styles.brandChipSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text
                      style={[
                        styles.brandChipText,
                        selected && styles.brandChipTextSelected,
                      ]}
                    >
                      {brand}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.heading}>Sweet spot per piece</Text>
            <Text style={styles.subheading}>
              Used to benchmark Cost Per Wear (CPW) across drops.
            </Text>

            <View style={styles.stack}>
              {BUDGET_OPTIONS.map((option) => {
                const selected = budgetTier === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setBudgetTier(option.id)}
                    style={[styles.optionCard, selected && styles.optionCardSelected]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={styles.optionTitle}>{option.label}</Text>
                    <Text style={styles.optionDesc}>{option.sub}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.footer}>
        <Pressable
          onPress={handleNext}
          disabled={submitting}
          style={[styles.ctaButton, submitting && styles.ctaDisabled]}
          accessibilityRole="button"
        >
          {submitting ? (
            <ActivityIndicator color="#0A0A0A" />
          ) : (
            <Text style={styles.ctaText}>
              {step === 3 ? 'Unlock My Feed' : 'Continue'}
            </Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 44,
    height: 44,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.elevated,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
  },
  stepCounter: {
    color: '#A3A3A3',
    fontSize: 13,
    fontWeight: '700',
    width: 32,
    textAlign: 'right',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  subheading: {
    color: '#8E8E8E',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  stack: {
    gap: 12,
  },
  optionCard: {
    minHeight: 72,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#262626',
    padding: 16,
    gap: 6,
  },
  optionCardSelected: {
    borderColor: colors.accent,
    backgroundColor: '#191D0D',
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  primaryBadge: {
    backgroundColor: colors.purple,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  primaryBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  optionDesc: {
    color: '#A3A3A3',
    fontSize: 13,
    lineHeight: 18,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  brandChip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandChipSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  brandChipText: {
    color: '#E5E5E5',
    fontSize: 14,
    fontWeight: '700',
  },
  brandChipTextSelected: {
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaDisabled: {
    opacity: 0.6,
  },
  ctaText: {
    color: '#0A0A0A',
    fontSize: 16,
    fontWeight: '800',
  },
});
