import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { theme } from '../theme/theme';

interface AdBannerProps {
  variant?: 'sticky' | 'card';
  style?: ViewStyle;
}

const OFFICIAL_TEST_BANNER_ID = 'ca-app-pub-3940256099942544/6300978111';

export function isAdMobSupported(): boolean {
  return false;
}

export function configureAdMob() {
  // No-op on Web (Native Google Mobile Ads SDK is iOS/Android only)
}

/**
 * Web AdBanner Component
 * On Web, native AdMob is not supported. This provides a clean preview banner
 * or a placeholder slot for Google AdSense in the future.
 */
export const AdBanner: React.FC<AdBannerProps> = ({ variant = 'card', style }) => {
  return (
    <View style={[variant === 'sticky' ? styles.stickyAdBar : styles.cardAdContainer, style]}>
      <View style={styles.adBadgePill}>
        <Text style={styles.adBadgeText}>GOOGLE TEST AD (WEB)</Text>
      </View>
      <Text style={styles.cardAdTitle}>Google AdMob Test Banner</Text>
      <Text style={styles.cardAdSub}>
        Web Preview • Slot ID: {OFFICIAL_TEST_BANNER_ID} (320x50)
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  stickyAdBar: {
    backgroundColor: theme.colors.surfaceMuted,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAdContainer: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  adBadgePill: {
    backgroundColor: theme.colors.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: theme.colors.textSecondary,
    letterSpacing: 0.8,
  },
  cardAdTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 2,
  },
  cardAdSub: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginTop: 2,
  },
});
