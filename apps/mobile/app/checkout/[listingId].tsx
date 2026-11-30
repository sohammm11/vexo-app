import React, { useCallback, useEffect, useState } from 'react';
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme';
import { apiClient } from '../../src/lib/api';

interface CheckoutListing {
  _id: string;
  title: string;
  brand: string;
  price: number;
  cpw?: number;
  size: string;
  imageUrl: string;
  status: string;
}

export default function CheckoutScreen() {
  const { listingId } = useLocalSearchParams<{ listingId: string }>();
  const router = useRouter();

  const [listing, setListing] = useState<CheckoutListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [phone, setPhone] = useState('');

  const loadPiece = useCallback(async () => {
    if (!listingId) return;
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get<CheckoutListing>(`/api/listings/${listingId}`);

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Unable to load listing');
      }
      setListing(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load checkout.');
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    loadPiece();
  }, [loadPiece]);

  const handlePlaceOrder = async () => {
    if (!listing || submitting) return;
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError('Enter your full name.');
      return;
    }
    if (line1.trim().length < 5) {
      setFormError('Enter your complete street / flat address.');
      return;
    }
    if (city.trim().length < 2 || stateName.trim().length < 2) {
      setFormError('Enter both city and state.');
      return;
    }
    if (!/^\d{6}$/.test(pincode.trim())) {
      setFormError('Enter a valid 6-digit PIN code.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiClient.post<{
        order: { _id: string };
      }>('/api/orders', {
        listingId: listing._id,
        shippingAddress: {
          fullName: fullName.trim(),
          line1: line1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          phone: phone.trim(),
        },
      });

      if (!res.success || !res.data) {
        throw new Error(res.error || 'Order could not be completed');
      }

      Alert.alert(
        'Drop Secured',
        `Order #${res.data.order._id.slice(-6).toUpperCase()} is confirmed.`,
        [{ text: 'Back to Feed', onPress: () => router.replace('/(tabs)/feed') }]
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Checkout failed.');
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
        <Text style={styles.navTitle}>CHECKOUT</Text>
        <View style={styles.navSpacer} />
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.stateTitle}>Preparing order...</Text>
        </View>
      ) : error || !listing ? (
        <View style={styles.centerState}>
          <Ionicons name="alert-circle-outline" size={38} color="#EF4444" />
          <Text style={styles.stateTitle}>Checkout unavailable</Text>
          <Text style={styles.stateSubtitle}>{error ?? 'Listing not found.'}</Text>
          <Pressable onPress={loadPiece} style={styles.ctaButton}>
            <Text style={styles.ctaText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Item Summary */}
            <View style={styles.summaryCard}>
              <Image
                source={{ uri: listing.imageUrl }}
                style={styles.thumb}
                contentFit="cover"
              />
              <View style={styles.summaryInfo}>
                <Text style={styles.brand}>{listing.brand.toUpperCase()}</Text>
                <Text style={styles.itemTitle} numberOfLines={2}>
                  {listing.title.replace(/^\[DEV FIXTURE\]\s*/i, '')}
                </Text>
                <Text style={styles.meta}>Size {listing.size}</Text>
                <Text style={styles.price}>
                  ₹{listing.price.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            {formError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={styles.errorText}>{formError}</Text>
              </View>
            ) : null}

            {/* Shipping Form */}
            <Text style={styles.sectionHeading}>DELIVERY DETAILS</Text>

            <View style={styles.formStack}>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full Name"
                placeholderTextColor="#666666"
                style={styles.input}
              />
              <TextInput
                value={line1}
                onChangeText={setLine1}
                placeholder="Flat / Building / Street"
                placeholderTextColor="#666666"
                style={styles.input}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  value={city}
                  onChangeText={setCity}
                  placeholder="City"
                  placeholderTextColor="#666666"
                  style={[styles.input, styles.halfInput]}
                />
                <TextInput
                  value={stateName}
                  onChangeText={setStateName}
                  placeholder="State"
                  placeholderTextColor="#666666"
                  style={[styles.input, styles.halfInput]}
                />
              </View>
              <View style={styles.rowInputs}>
                <TextInput
                  value={pincode}
                  onChangeText={setPincode}
                  placeholder="6-Digit PIN"
                  placeholderTextColor="#666666"
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, styles.halfInput]}
                />
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="10-Digit Mobile"
                  placeholderTextColor="#666666"
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={[styles.input, styles.halfInput]}
                />
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handlePlaceOrder}
              disabled={submitting || listing.status !== 'available'}
              style={[
                styles.ctaButton,
                (submitting || listing.status !== 'available') && styles.ctaDisabled,
              ]}
              accessibilityRole="button"
            >
              {submitting ? (
                <ActivityIndicator color="#0A0A0A" />
              ) : (
                <Text style={styles.ctaText}>
                  {listing.status === 'available'
                    ? `Confirm Order · ₹${listing.price.toLocaleString('en-IN')}`
                    : 'Sold Out'}
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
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
    gap: 14,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#262626',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  thumb: {
    width: 82,
    height: 98,
    borderRadius: 10,
    backgroundColor: colors.elevated,
  },
  summaryInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  brand: {
    color: '#9E9E9E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  itemTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    color: '#8E8E8E',
    fontSize: 12,
  },
  price: {
    color: colors.accent,
    fontSize: 17,
    fontWeight: '900',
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
  sectionHeading: {
    color: '#8E8E8E',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  formStack: {
    gap: 10,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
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
  halfInput: {
    flex: 1,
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
    paddingHorizontal: 20,
  },
  ctaDisabled: {
    opacity: 0.55,
  },
  ctaText: {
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
  },
  stateSubtitle: {
    color: '#8E8E8E',
    fontSize: 13,
    textAlign: 'center',
  },
});
