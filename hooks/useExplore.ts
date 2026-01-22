import { ErrorType, getErrorType } from "@/components/common";
import { useInterstitialAd } from "@/hooks/useInterstitialAd";
import {
  BUDGET_CATEGORIES,
  CategoryItem,
  ExploreResult,
  MEAL_CATEGORIES,
  MOOD_CATEGORIES,
  OCCASION_CATEGORIES,
  searchByCategory,
  searchByKeyword,
} from "@/services/exploreService";
import { getAddressFromCoords, getCoordsFromAddress, getCurrentLocation } from "@/utils/geoUtils";
import { useEffect, useState } from "react";
import { Alert, Keyboard } from "react-native";

export const useExplore = (initialQuery?: string) => {
  // State: Search & Data
  const [searchQuery, setSearchQuery] = useState(initialQuery || "");
  const [results, setResults] = useState<ExploreResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [searchRadius, setSearchRadius] = useState(5); // Default 5km
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastSearchContext, setLastSearchContext] = useState<{
    type: 'keyword' | 'category';
    keyword?: string;
    category?: CategoryItem;
  } | null>(null);
  const [allMatchedResults, setAllMatchedResults] = useState<ExploreResult[]>([]);
  const [loadMoreCount, setLoadMoreCount] = useState(0);
  const PAGE_SIZE = 12;

  // State: Error handling
  const [error, setError] = useState<Error | null>(null);
  const [errorType, setErrorType] = useState<ErrorType | null>(null);

  // State: Location
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [userAddress, setUserAddress] = useState<string>("");
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);

  // Constants
  const ALL_CATEGORIES = [
    ...MEAL_CATEGORIES,
    ...MOOD_CATEGORIES,
    ...OCCASION_CATEGORIES,
    ...BUDGET_CATEGORIES,
  ];

  const selectedCategories = ALL_CATEGORIES.filter((cat) => selectedTags.has(cat.id));

  // Ad hook
  const { showAd: showInterstitialAd, isLoaded: isAdLoaded } = useInterstitialAd();

  // === Location Logic ===
  const initializeLocation = async () => {
    try {
      const coords = await getCurrentLocation();
      if (coords) {
        setUserCoords({ lat: coords.latitude, lng: coords.longitude });
        const address = await getAddressFromCoords(coords.latitude, coords.longitude);
        setUserAddress(address);
      } else {
        // Default: HCMC
        setUserCoords({ lat: 10.7769, lng: 106.7009 });
        setUserAddress("TP. Hồ Chí Minh");
      }
    } catch (error) {
      console.error("Failed to get location:", error);
      setUserCoords({ lat: 10.7769, lng: 106.7009 });
      setUserAddress("TP. Hồ Chí Minh");
    }
  };

  const updateLocationByAddress = async (address: string) => {
    if (!address.trim()) return false;

    setIsUpdatingLocation(true);
    try {
      const coords = await getCoordsFromAddress(address);
      if (coords) {
        setUserCoords({ lat: coords.latitude, lng: coords.longitude });
        setUserAddress(address);
        setIsUpdatingLocation(false);
        return true;
      } else {
        Alert.alert("Không tìm thấy", "Không tìm thấy địa chỉ này. Vui lòng thử lại cụ thể hơn.");
        setIsUpdatingLocation(false);
        return false;
      }
    } catch (e) {
      Alert.alert("Lỗi", "Không thể cập nhật vị trí.");
      setIsUpdatingLocation(false);
      return false;
    }
  };

  // Initialize location on mount
  useEffect(() => {
    initializeLocation();
  }, []);

  // Update search query from props
  useEffect(() => {
    if (initialQuery && userCoords) {
      setSearchQuery(initialQuery);
      handleSearch(initialQuery);
    }
  }, [initialQuery, userCoords]);

  // === Search Logic ===
  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery.trim();
    if (!searchTerm || !userCoords) return;

    Keyboard.dismiss();
    setIsLoading(true);
    setHasSearched(true);
    setSelectedTags(new Set());
    setError(null);
    setErrorType(null);
    setResults([]); // Clear previous results for a new search

    try {
      const data = await searchByKeyword(
        searchTerm,
        userCoords.lat,
        userCoords.lng,
        searchRadius,
        (partialData) => {
          // Optimistic UI for fast response
          setResults(prev => {
            const existingIds = new Set(prev.map(r => r.placeId));
            const unique = partialData.filter(r => !existingIds.has(r.placeId));
            return [...prev, ...unique].slice(0, PAGE_SIZE);
          });
        }
      );
      setAllMatchedResults(data);
      setResults(data.slice(0, PAGE_SIZE));
      setLastSearchContext({ type: 'keyword', keyword: searchTerm });
      setError(null);
    } catch (err: any) {
      console.error("Search error:", err);
      setError(err);
      setErrorType(getErrorType(err));
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchByTags = async () => {
    if (!userCoords || selectedCategories.length === 0) return;

    Keyboard.dismiss();
    setSearchQuery("");
    setIsLoading(true);
    setHasSearched(true);
    setError(null);
    setErrorType(null);

    try {
      const combinedPrompt = selectedCategories.map((cat) => cat.prompt).join(", ");

      const virtualCategory: CategoryItem = {
        id: "multi-select",
        name: selectedCategories.map((c) => c.name).join(" + "),
        icon: selectedCategories[0].icon,
        prompt: combinedPrompt,
        color: selectedCategories[0].color,
      };

      console.log(`🏷️ [Multi-Tag Search] ${virtualCategory.name}`);
      setResults([]); // Clear previous results

      const data = await searchByCategory(
        virtualCategory,
        userCoords.lat,
        userCoords.lng,
        searchRadius,
        (partialData) => {
          setResults(prev => {
            const existingIds = new Set(prev.map(r => r.placeId));
            const unique = partialData.filter(r => !existingIds.has(r.placeId));
            return [...prev, ...unique].slice(0, PAGE_SIZE);
          });
        }
      );
      setAllMatchedResults(data);
      setResults(data.slice(0, PAGE_SIZE));
      setLastSearchContext({ type: 'category', category: virtualCategory });
      setError(null);
    } catch (err: any) {
      console.error("Tag search error:", err);
      setError(err);
      setErrorType(getErrorType(err));
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (!userCoords || !lastSearchContext || isLoadingMore) return;

    // ✅ Pagination logic: If we have more matched results, just show them
    if (results.length < allMatchedResults.length) {
      console.log(`📄 [PAGINATION] Showing next page (${results.length} -> ${results.length + PAGE_SIZE})`);
      const nextBatch = allMatchedResults.slice(results.length, results.length + PAGE_SIZE);
      setResults(prev => [...prev, ...nextBatch]);

      // Ad logic
      const newCount = loadMoreCount + 1;
      setLoadMoreCount(newCount);
      if (newCount % 2 === 0 && isAdLoaded) {
        showInterstitialAd();
      }
      return;
    }

    // ✅ If no more AI results, we COULD try to fetch more from API (existing logic)
    setIsLoadingMore(true);
    try {
      console.log('🌐 [EXPLORE] No more AI results, fetching additional from API/Cache...');
      let newResults: ExploreResult[] = [];
      const excludedIds = results.map(r => r.placeId).filter(id => !!id);

      if (lastSearchContext.type === 'keyword' && lastSearchContext.keyword) {
        newResults = await searchByKeyword(
          lastSearchContext.keyword,
          userCoords.lat,
          userCoords.lng,
          searchRadius,
          (partialData) => {
            setResults(prev => {
              const existingIds = new Set(prev.map(r => r.placeId));
              const unique = partialData.filter(r => !existingIds.has(r.placeId));
              return [...prev, ...unique];
            });
          },
          excludedIds
        );
      } else if (lastSearchContext.type === 'category' && lastSearchContext.category) {
        newResults = await searchByCategory(
          lastSearchContext.category,
          userCoords.lat,
          userCoords.lng,
          searchRadius,
          (partialData) => {
            setResults(prev => {
              const existingIds = new Set(prev.map(r => r.placeId));
              const unique = partialData.filter(r => !existingIds.has(r.placeId));
              return [...prev, ...unique];
            });
          },
          excludedIds
        );
      }

      // Filter duplicates for UI
      const existingIds = new Set(results.map(r => r.placeId));
      const uniqueNewResults = newResults.filter(r => !existingIds.has(r.placeId));

      if (uniqueNewResults.length > 0) {
        // Since this is a "deep load", we add them to both
        setAllMatchedResults(prev => [...prev, ...uniqueNewResults]);
        setResults(prev => [...prev, ...uniqueNewResults.slice(0, PAGE_SIZE)]);

        // ✅ Append to cache (deduplicates automatically)
        const { appendToCacheExplore } = await import('@/services/exploreService');
        await appendToCacheExplore(
          userCoords.lat,
          userCoords.lng,
          lastSearchContext.type === 'keyword' ? lastSearchContext.keyword! : lastSearchContext.category!.name,
          searchRadius,
          uniqueNewResults
        );

        console.log(`💾 [EXPLORE] Appended ${uniqueNewResults.length} results to cache`);
      }

      // Ad logic
      const newCount = loadMoreCount + 1;
      setLoadMoreCount(newCount);
      if (newCount % 2 === 0 && isAdLoaded) {
        showInterstitialAd();
      }
    } catch (error) {
      console.error("Load more error:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setResults([]);
    setAllMatchedResults([]);
    setHasSearched(false);
    setSelectedTags(new Set());
    setLastSearchContext(null);
  };

  // === Tag Logic ===
  const handleTagPress = (category: CategoryItem) => {
    setSelectedTags((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(category.id)) {
        newSet.delete(category.id);
      } else {
        newSet.add(category.id);
      }
      return newSet;
    });
  };

  const handleRemoveTag = (id: string) => {
    setSelectedTags((prev) => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
  };

  const handleClearTags = () => {
    setSelectedTags(new Set());
  };

  const clearError = () => {
    setError(null);
    setErrorType(null);
  };

  return {
    // State
    searchQuery, setSearchQuery,
    results,
    isLoading,
    hasSearched,
    selectedTags,
    searchRadius, setSearchRadius,
    isLoadingMore,
    userCoords,
    userAddress,
    isUpdatingLocation,
    selectedCategories,
    error,
    errorType,

    // Actions
    handleSearch,
    handleSearchByTags,
    handleLoadMore,
    handleClearSearch,
    handleTagPress,
    handleRemoveTag,
    handleClearTags,
    initializeLocation,
    updateLocationByAddress,
    clearError,
  };
};
