import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StatusBar } from 'react-native';

// Don't import the module at the top level - it will crash on web
// Instead, we'll lazy-load it inside the hook

// Use test ads in development, production ad unit in release
const INTERSTITIAL_AD_UNIT_ID = __DEV__
  ? 'ca-app-pub-3940256099942544/1033173712' // Test ID fallback
  : 'ca-app-pub-4385587131002275/8954776618';

// ⚠️ TEMPORARY: Set to false to disable interstitial ads during initial launch period
// Change to true when ready to enable ads
// Also disable on web since ads are not supported there
const INTERSTITIAL_ENABLED = false;

interface UseInterstitialAdOptions {
  /** Keywords for better ad targeting */
  keywords?: string[];
  /** Load ad immediately on mount */
  loadOnMount?: boolean;
}

interface UseInterstitialAdReturn {
  /** Whether the ad is loaded and ready to show */
  isLoaded: boolean;
  /** Whether the ad is currently being shown */
  isShowing: boolean;
  /** Show the interstitial ad */
  showAd: () => Promise<boolean>;
  /** Load a new ad (call after showing) */
  loadAd: () => void;
}

/**
 * Custom hook to manage Interstitial Ads
 * Usage: 
 * - Call showAd() when you want to display the ad
 * - After ad is closed, loadAd() is automatically called to preload next ad
 * 
 * NOTE: Currently disabled via INTERSTITIAL_ENABLED flag
 */
export function useInterstitialAd(options: UseInterstitialAdOptions = {}): UseInterstitialAdReturn {
  const { keywords = ['food', 'restaurant', 'dining'], loadOnMount = true } = options;

  // If disabled, return dummy values without loading any ads
  if (!INTERSTITIAL_ENABLED) {
    return {
      isLoaded: false,
      isShowing: false,
      showAd: async () => false,
      loadAd: () => { },
    };
  }

  const [isLoaded, setIsLoaded] = useState(false);
  const [isShowing, setIsShowing] = useState(false);
  const interstitialRef = useRef<any>(null);

  // Create interstitial ad instance
  useEffect(() => {
    // Skip on web or if ads are disabled
    if (Platform.OS === 'web' || !INTERSTITIAL_ENABLED) {
      return;
    }

    // Lazy load the ads module only when needed
    let AdEventType: any, InterstitialAd: any;
    try {
      const ads = require('react-native-google-mobile-ads');
      AdEventType = ads.AdEventType;
      InterstitialAd = ads.InterstitialAd;
    } catch (error) {
      console.log('[Ads] Failed to load ads module:', error);
      return;
    }

    const interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID, {
      keywords,
    });

    interstitialRef.current = interstitial;

    // Event: Ad loaded
    const unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
      console.log('📢 [Interstitial] Ad loaded and ready');
      setIsLoaded(true);
    });

    // Event: Ad opened (showing)
    const unsubscribeOpened = interstitial.addAdEventListener(AdEventType.OPENED, () => {
      console.log('📢 [Interstitial] Ad opened');
      setIsShowing(true);
      // Hide status bar on iOS to prevent close button being unreachable
      if (Platform.OS === 'ios') {
        StatusBar.setHidden(true);
      }
    });

    // Event: Ad closed
    const unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('📢 [Interstitial] Ad closed');
      setIsShowing(false);
      setIsLoaded(false);
      // Restore status bar on iOS
      if (Platform.OS === 'ios') {
        StatusBar.setHidden(false);
      }
      // Preload next ad
      interstitial.load();
    });

    // Event: Ad failed to load
    const unsubscribeError = interstitial.addAdEventListener(AdEventType.ERROR, (error: any) => {
      console.log('❌ [Interstitial] Ad failed to load:', error);
      setIsLoaded(false);
    });

    // Load ad on mount if enabled
    if (loadOnMount) {
      console.log('📢 [Interstitial] Loading ad...');
      interstitial.load();
    }

    // Cleanup
    return () => {
      unsubscribeLoaded();
      unsubscribeOpened();
      unsubscribeClosed();
      unsubscribeError();
    };
  }, []);

  // Show the ad
  const showAd = useCallback(async (): Promise<boolean> => {
    if (!isLoaded || !interstitialRef.current) {
      console.log('📢 [Interstitial] Ad not ready, skipping...');
      return false;
    }

    try {
      await interstitialRef.current.show();
      return true;
    } catch (error) {
      console.log('❌ [Interstitial] Failed to show ad:', error);
      return false;
    }
  }, [isLoaded]);

  // Load a new ad manually
  const loadAd = useCallback(() => {
    if (interstitialRef.current && !isLoaded) {
      console.log('📢 [Interstitial] Loading new ad...');
      interstitialRef.current.load();
    }
  }, [isLoaded]);

  return {
    isLoaded,
    isShowing,
    showAd,
    loadAd,
  };
}

export default useInterstitialAd;
