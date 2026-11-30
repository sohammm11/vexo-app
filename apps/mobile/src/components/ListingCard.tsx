import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

export interface FeedListing {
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
  matchScore: number;
  isSaved: boolean;
  seller?: {
    _id: string;
    username: string;
    avatarUrl?: string;
    cluster?: string;
  };
}

interface ListingCardProps {
  item: FeedListing;
  onToggleSave: (listingId: string) => void;
  onPressCard: (listingId: string) => void;
  isSaving?: boolean;
}

export function ListingCard({
  item,
  onToggleSave,
  onPressCard,
  isSaving = false,
}: ListingCardProps) {
  const formattedPrice = `₹${item.price.toLocaleString('en-IN')}`;
  const formattedCpw =
    typeof item.cpw === 'number' && item.cpw > 0
      ? `₹${Math.round(item.cpw)}/wear`
      : 'CPW verified';

  return (
    <Pressable
      onPress={() => onPressCard(item._id)}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${item.brand} ${item.title}, ${formattedPrice}`}
    >
      {/* Artwork Container */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.image}
          contentFit="cover"
          transition={180}
        />

        {/* Top Badges Row */}
        <View style={styles.topOverlay}>
          {/* Purple Match Score Pill */}
          <View style={styles.matchPill}>
            <Ionicons name="sparkles" size={12} color="#FFFFFF" />
            <Text style={styles.matchText}>{item.matchScore}% Match</Text>
          </View>

          {/* 44x44 Touch Target Save Button */}
          <Pressable
            onPress={() => onToggleSave(item._id)}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.saveButton,
              item.isSaved && styles.saveButtonActive,
              pressed && styles.saveButtonPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={item.isSaved ? 'Remove from saved' : 'Save piece'}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <Ionicons
                name={item.isSaved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={item.isSaved ? '#0A0A0A' : '#FFFFFF'}
              />
            )}
          </Pressable>
        </View>

        {/* Bottom Metadata Overlay */}
        <View style={styles.bottomOverlay}>
          <View style={styles.clusterTag}>
            <Text style={styles.clusterTagText}>
              {item.cluster.toUpperCase()}
            </Text>
          </View>
          <View style={styles.sizeTag}>
            <Text style={styles.sizeTagText}>SIZE {item.size}</Text>
          </View>
        </View>
      </View>

      {/* Details Footer */}
      <View style={styles.body}>
        <View style={styles.brandRow}>
          <Text style={styles.brand} numberOfLines={1}>
            {item.brand.toUpperCase()}
          </Text>
          <Text style={styles.condition}>{item.condition}</Text>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {item.title.replace(/^\[DEV FIXTURE\]\s*/i, '')}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formattedPrice}</Text>

          {/* Teal CPW Pill */}
          <View style={styles.cpwBadge}>
            <Ionicons name="shield-checkmark" size={13} color="#FFFFFF" />
            <Text style={styles.cpwText}>{formattedCpw}</Text>
          </View>
        </View>

        {item.seller?.username ? (
          <View style={styles.sellerRow}>
            <Text style={styles.sellerText}>
              Listed by @{item.seller.username}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#242424',
    overflow: 'hidden',
    marginBottom: 16,
  },
  cardPressed: {
    opacity: 0.94,
  },
  imageContainer: {
    width: '100%',
    height: 360,
    backgroundColor: colors.elevated,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.purple, // #7F77DD
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  matchText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  saveButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(10, 10, 10, 0.78)',
    borderWidth: 1,
    borderColor: '#2E2E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonActive: {
    backgroundColor: colors.accent, // #CAFF00
    borderColor: colors.accent,
  },
  saveButtonPressed: {
    transform: [{ scale: 0.96 }],
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clusterTag: {
    backgroundColor: 'rgba(10, 10, 10, 0.82)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  clusterTagText: {
    color: '#E5E5E5',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
  sizeTag: {
    backgroundColor: 'rgba(10, 10, 10, 0.82)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  sizeTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: 16,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: '#A3A3A3',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    flex: 1,
  },
  condition: {
    color: '#8E8E8E',
    fontSize: 12,
    fontWeight: '500',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 22,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  price: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  cpwBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.teal, // #1D9E75
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  cpwText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  sellerRow: {
    borderTopWidth: 1,
    borderTopColor: '#222222',
    paddingTop: 10,
    marginTop: 4,
  },
  sellerText: {
    color: '#8E8E8E',
    fontSize: 12,
    fontWeight: '500',
  },
});
