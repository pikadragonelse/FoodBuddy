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
 * Custom hook to manage Interstitial Ads (Web Stub)
 * 
 * On web, ads are disabled/stubbed out to prevent native crashes.
 */
export function useInterstitialAd(options: UseInterstitialAdOptions = {}): UseInterstitialAdReturn {
    return {
        isLoaded: false,
        isShowing: false,
        showAd: async () => false,
        loadAd: () => { },
    };
}

export default useInterstitialAd;
