import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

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
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1.5,
    borderTopColor: '#CBD5E1',
    paddingVertical: 6,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAdContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  adBadgePill: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  adBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  cardAdTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
    marginTop: 2,
  },
  cardAdSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 2,
  },
});
