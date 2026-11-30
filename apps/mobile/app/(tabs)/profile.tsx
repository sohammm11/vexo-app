import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, typography, layout } from '../../src/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, isLoading, error, logout, refreshUser } = useAuth();

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.stateText}>Loading profile data...</Text>
      </SafeAreaView>
    );
  }

  if (error || !user) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.errorTitle}>Error Loading Profile</Text>
        <Text style={styles.stateText}>{error || 'Session expired or not found.'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refreshUser} activeOpacity={0.8}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.profileHeader}>
          {user.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={styles.avatar}
              contentFit="cover"
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitials}>
                {user.username.slice(0, 2).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.infoCol}>
            <Text style={styles.username}>@{user.username}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <View style={styles.badgeRow}>
              <View style={styles.clusterBadge}>
                <Text style={styles.clusterText}>{user.cluster}</Text>
              </View>
              <View style={styles.matchBadge}>
                <Text style={styles.matchText}>{user.matchScore}% Style Match</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Aesthetic Fingerprint</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{user.cluster}</Text>
              <Text style={styles.statLabel}>Primary Cluster</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: colors.purple }]}>{user.matchScore}%</Text>
              <Text style={styles.statLabel}>Affinity Score</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Wardrobe Stats</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{user.savedListings?.length || 0}</Text>
              <Text style={styles.statLabel}>Saved Pieces</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: colors.teal }]}>Active</Text>
              <Text style={styles.statLabel}>CPW Tracking</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.quizButton}
          onPress={() => router.push('/(auth)/quiz')}
          activeOpacity={0.8}
        >
          <Text style={styles.quizButtonText}>Recalibrate Style Cluster</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={refreshUser}
          activeOpacity={0.8}
        >
          <Text style={styles.refreshButtonText}>Sync with Server</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    padding: spacing.md,
    gap: spacing.md,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: layout.borderRadius,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.elevated,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.elevated,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarInitials: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 22,
    color: colors.accent,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  username: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 20,
    color: colors.text,
  },
  email: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    color: colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  clusterBadge: {
    backgroundColor: colors.elevated,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  clusterText: {
    fontFamily: typography.fontFamilyMedium,
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  matchBadge: {
    backgroundColor: colors.purple,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  matchText: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 11,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: layout.borderRadius,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  cardTitle: {
    fontFamily: typography.fontFamilySemiBold,
    fontSize: 15,
    color: colors.text,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.elevated,
    padding: spacing.md,
    borderRadius: layout.borderRadius,
  },
  statVal: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 18,
    color: colors.text,
  },
  statLabel: {
    fontFamily: typography.fontFamily,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  quizButton: {
    minHeight: layout.minTouchTarget,
    backgroundColor: colors.accent,
    borderRadius: layout.borderRadius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quizButtonText: {
    fontFamily: typography.fontFamilyBold,
    color: colors.bg,
    fontSize: 14,
  },
  refreshButton: {
    minHeight: layout.minTouchTarget,
    backgroundColor: colors.elevated,
    borderRadius: layout.borderRadius,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshButtonText: {
    fontFamily: typography.fontFamilySemiBold,
    color: colors.accent,
    fontSize: 14,
  },
  logoutButton: {
    minHeight: layout.minTouchTarget,
    backgroundColor: colors.surface,
    borderRadius: layout.borderRadius,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutButtonText: {
    fontFamily: typography.fontFamilySemiBold,
    color: colors.error,
    fontSize: 14,
  },
  errorTitle: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 18,
    color: colors.error,
    marginBottom: spacing.xs,
  },
  stateText: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minTouchTarget,
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.accent,
    borderRadius: layout.borderRadius,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryButtonText: {
    fontFamily: typography.fontFamilyBold,
    color: colors.bg,
    fontSize: 14,
  },
});

