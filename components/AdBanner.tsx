import React, { useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds, useForeground } from 'react-native-google-mobile-ads';

// Use test ads in development, production ad unit in release
const BANNER_AD_UNIT_ID = __DEV__ 
  ? TestIds.ADAPTIVE_BANNER 
  : 'ca-app-pub-4385587131002275/2379945191';

interface AdBannerProps {
  style?: object;
}

/**
 * AdBanner Component
 * Displays a Google AdMob banner ad
 * Uses test ads in development mode for compliance
 */
export default function AdBanner({ style }: AdBannerProps) {
  const bannerRef = useRef<BannerAd>(null);

  // (iOS) WKWebView can terminate if app is in a "suspended state", 
  // resulting in an empty banner when app returns to foreground.
  // Therefore it's advised to "manually" request a new ad when the app is foregrounded.
  useForeground(() => {
    Platform.OS === 'ios' && bannerRef.current?.load();
  });

  return (
    <View style={[styles.container, style]}>
      <BannerAd
        ref={bannerRef}
        unitId={BANNER_AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          console.log('📢 [AdBanner] Ad loaded successfully');
        }}
        onAdFailedToLoad={(error) => {
          console.log('❌ [AdBanner] Failed to load ad:', error.message);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
});
