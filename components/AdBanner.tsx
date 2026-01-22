import Constants from 'expo-constants';
import { StyleSheet } from 'react-native';

// Use test ads in development, production ad unit in release
const BANNER_AD_UNIT_ID = __DEV__
  ? 'ca-app-pub-3940256099942544/6300978111' // Test banner ID
  : 'ca-app-pub-4385587131002275/2379945191';

interface AdBannerProps {
  style?: object;
}

/**
 * AdBanner Component
 * Displays a Google AdMob banner ad
 * Uses test ads in development mode for compliance
 * 
 * Note: Only works in development builds, not in Expo Go
 * In Expo Go, this component renders nothing to prevent crashes
 */
export default function AdBanner({ style }: AdBannerProps) {
  // Check if running in Expo Go
  // Expo Go doesn't support native modules like react-native-google-mobile-ads
  const isExpoGo = Constants.appOwnership === 'expo';

  // Don't render anything in Expo Go to prevent crashes
  if (isExpoGo) {
    console.log('[AdBanner] Running in Expo Go - ads disabled');
    return null;
  }

  // In development builds, ads are currently disabled via INTERSTITIAL_ENABLED flag
  // When ready to enable, this component will work in development/production builds
  console.log('[AdBanner] Ads are currently disabled');
  return null;

  // TODO: Uncomment below when ready to enable ads in development builds
  /*
  // Lazy load the ads module (only in dev builds, not Expo Go)
  let BannerAd: any, BannerAdSize: any;
  try {
    const ads = require('react-native-google-mobile-ads');
    BannerAd = ads.BannerAd;
    BannerAdSize = ads.BannerAdSize;
  } catch (error) {
    console.log('[AdBanner] Failed to load ads module:', error);
    return null;
  }

  return (
    <View style={[styles.container, style]}>
      <BannerAd
        unitId={BANNER_AD_UNIT_ID}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => {
          console.log('📢 [AdBanner] Ad loaded successfully');
        }}
        onAdFailedToLoad={(error: any) => {
          console.log('❌ [AdBanner] Failed to load ad:', error.message);
        }}
      />
    </View>
  );
  */
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
});
