import AdBanner from "@/components/AdBanner";
import CompactFoodCard from "@/components/CompactFoodCard";
import {
  HeroSection,
  SelectedTagsBar,
  SkeletonLoader,
  TagSection,
} from "@/components/explore";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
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
import { exploreStyles as styles } from "@/styles/exploreStyles";
import { getAddressFromCoords, getCoordsFromAddress, getCurrentLocation } from "@/utils/geoUtils";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ========================
// Main Screen
// ========================
export default function ExploreScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme];

  const [searchQuery, setSearchQuery] = useState(params.q || "");
  const [results, setResults] = useState<ExploreResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set());
  const [userCoords, setUserCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [userAddress, setUserAddress] = useState<string>("");
  const [searchRadius, setSearchRadius] = useState(5); // Default 5km
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [lastSearchContext, setLastSearchContext] = useState<{
    type: 'keyword' | 'category';
    keyword?: string;
    category?: CategoryItem;
  } | null>(null);

  // Location modal state
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [manualAddress, setManualAddress] = useState("");
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [loadMoreCount, setLoadMoreCount] = useState(0);

  // Interstitial Ad
  const { showAd: showInterstitialAd, isLoaded: isAdLoaded } = useInterstitialAd();

  // Get all categories
  const ALL_CATEGORIES = [
    ...MEAL_CATEGORIES,
    ...MOOD_CATEGORIES,
    ...OCCASION_CATEGORIES,
    ...BUDGET_CATEGORIES,
  ];

  // Get selected category objects
  const selectedCategories = ALL_CATEGORIES.filter((cat) =>
    selectedTags.has(cat.id)
  );

  // Get user location on mount
  useEffect(() => {
    initializeLocation();
  }, []);

  const initializeLocation = async () => {
    try {
      const coords = await getCurrentLocation();
      if (coords) {
        setUserCoords({ lat: coords.latitude, lng: coords.longitude });
        const address = await getAddressFromCoords(coords.latitude, coords.longitude);
        setUserAddress(address);
      } else {
        // Default to HCMC center
        setUserCoords({ lat: 10.7769, lng: 106.7009 });
        setUserAddress("TP. Hồ Chí Minh");
      }
    } catch (error) {
      console.error("Failed to get location:", error);
      setUserCoords({ lat: 10.7769, lng: 106.7009 });
      setUserAddress("TP. Hồ Chí Minh");
    }
  };

  const handleUpdateLocation = async () => {
    if (!manualAddress.trim()) return;

    setIsUpdatingLocation(true);
    try {
      const coords = await getCoordsFromAddress(manualAddress);
      if (coords) {
        setUserCoords({ lat: coords.latitude, lng: coords.longitude });
        setUserAddress(manualAddress);
        setShowLocationModal(false);
        setManualAddress("");
      } else {
        Alert.alert("Không tìm thấy", "Không tìm thấy địa chỉ này. Vui lòng thử lại cụ thể hơn.");
      }
    } catch (e) {
      Alert.alert("Lỗi", "Không thể cập nhật vị trí.");
    } finally {
      setIsUpdatingLocation(false);
    }
  };

  // Auto search if query param is provided
  useEffect(() => {
    if (params.q && userCoords) {
      setSearchQuery(params.q);
      handleSearch(params.q);
    }
  }, [params.q, userCoords]);

  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery.trim();
    if (!searchTerm || !userCoords) return;

    Keyboard.dismiss();
    setIsLoading(true);
    setHasSearched(true);
    setSelectedTags(new Set());

    try {
      const data = await searchByKeyword(
        searchTerm,
        userCoords.lat,
        userCoords.lng,
        searchRadius
      );
      setResults(data);
      setLastSearchContext({ type: 'keyword', keyword: searchTerm });
    } catch (error) {
      console.error("Search error:", error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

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

  const handleSearchByTags = async () => {
    if (!userCoords || selectedCategories.length === 0) return;

    Keyboard.dismiss();
    setSearchQuery("");
    setIsLoading(true);
    setHasSearched(true);

    try {
      // Combine prompts from all selected categories
      const combinedPrompt = selectedCategories
        .map((cat) => cat.prompt)
        .join(", ");

      // Create a virtual category with combined prompt
      const virtualCategory: CategoryItem = {
        id: "multi-select",
        name: selectedCategories.map((c) => c.name).join(" + "),
        icon: selectedCategories[0].icon,
        prompt: combinedPrompt,
        color: selectedCategories[0].color,
      };

      console.log(
        `🏷️ [Multi-Tag Search] ${virtualCategory.name}: ${combinedPrompt}`
      );

      const data = await searchByCategory(
        virtualCategory,
        userCoords.lat,
        userCoords.lng,
        searchRadius
      );
      setResults(data);
      setLastSearchContext({ type: 'category', category: virtualCategory });
    } catch (error) {
      console.error("Tag search error:", error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setResults([]);
    setHasSearched(false);
    setSelectedTags(new Set());
    setLastSearchContext(null);
  };

  const handleLoadMore = async () => {
    if (!userCoords || !lastSearchContext || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      let newResults: ExploreResult[] = [];
      
      if (lastSearchContext.type === 'keyword' && lastSearchContext.keyword) {
        newResults = await searchByKeyword(
          lastSearchContext.keyword,
          userCoords.lat,
          userCoords.lng,
          searchRadius
        );
      } else if (lastSearchContext.type === 'category' && lastSearchContext.category) {
        newResults = await searchByCategory(
          lastSearchContext.category,
          userCoords.lat,
          userCoords.lng,
          searchRadius
        );
      }

      // Filter out duplicates and append new results
      const existingIds = new Set(results.map(r => r.placeId));
      const uniqueNewResults = newResults.filter(r => !existingIds.has(r.placeId));
      
      if (uniqueNewResults.length > 0) {
        setResults(prev => [...prev, ...uniqueNewResults]);
      }

      // Show interstitial ad every 2nd load more
      const newCount = loadMoreCount + 1;
      setLoadMoreCount(newCount);
      if (newCount % 2 === 0 && isAdLoaded) {
        console.log('📺 [Explore] Showing interstitial ad...');
        showInterstitialAd();
      }
    } catch (error) {
      console.error("Load more error:", error);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const renderResultItem = ({ item }: { item: ExploreResult }) => (
    <CompactFoodCard item={item} />
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Khám phá
        </Text>
        <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>
          Tìm món ngon quanh bạn 📍
        </Text>
        
        {/* Location Button */}
        <TouchableOpacity
          onPress={() => setShowLocationModal(true)}
          activeOpacity={0.7}
          style={[
            styles.locationBtn,
            {
              backgroundColor: colorScheme === "dark" ? "rgba(34, 197, 94, 0.1)" : "rgba(220, 252, 231, 1)",
              borderColor: colorScheme === "dark" ? "rgba(34, 197, 94, 0.3)" : "rgba(187, 247, 208, 1)",
            }
          ]}
        >
          <Text
            style={[
              styles.locationText,
              { color: colorScheme === "dark" ? "#4ade80" : "#15803d" }
            ]}
          >
            📍 {userAddress || "Đang lấy vị trí..."}
          </Text>
          <View
            style={[
              styles.locationChangeBtn,
              { backgroundColor: colorScheme === "dark" ? "rgba(255, 255, 255, 0.1)" : "#FFFFFF" }
            ]}
          >
            <Text
              style={[
                styles.locationChangeBtnText,
                { color: colorScheme === "dark" ? "#4ade80" : "#15803d" }
              ]}
            >
              ĐỔI
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View
          style={[
            styles.searchInputWrapper,
            {
              backgroundColor: theme.surfaceSecondary,
              borderColor:
                colorScheme === "dark"
                  ? "rgba(255,255,255,0.1)"
                  : "rgba(0,0,0,0.05)",
              borderWidth: 1,
            },
          ]}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Phở, Bún bò, Trà sữa..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={() => handleSearch()}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={handleClearSearch} style={styles.clearBtn}>
              <Text style={[styles.clearBtnText, { color: theme.textSecondary }]}>
                ✕
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.searchBtn, { backgroundColor: theme.tint }]}
          onPress={() => handleSearch()}
        >
          <Text style={styles.searchBtnText}>Tìm</Text>
        </TouchableOpacity>
      </View>

      {/* Selected Tags Bar */}
      <SelectedTagsBar
        selectedCategories={selectedCategories}
        onRemove={handleRemoveTag}
        onClear={handleClearTags}
        onSearch={handleSearchByTags}
        isSearching={isLoading}
        theme={theme}
      />

      {/* Distance Filter */}
      {!hasSearched && (
        <View style={styles.distanceSection}>
          <Text style={[styles.distanceTitle, { color: theme.text }]}>
            📍 Khoảng cách tìm kiếm
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.distanceScroll}
          >
            {[2, 5, 10, 15, 20].map((km) => {
              const isSelected = searchRadius === km;
              return (
                <TouchableOpacity
                  key={km}
                  onPress={() => setSearchRadius(km)}
                  activeOpacity={0.7}
                  style={[
                    styles.distancePill,
                    {
                      backgroundColor: isSelected
                        ? (colorScheme === "dark" ? "#FFFFFF" : "#1F2937")
                        : (colorScheme === "dark" ? "#2A2D2E" : "#FFFFFF"),
                      borderColor: isSelected
                        ? (colorScheme === "dark" ? "#FFFFFF" : "#1F2937")
                        : (colorScheme === "dark" ? "#3A3D3E" : "#E5E7EB"),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.distancePillText,
                      {
                        color: isSelected
                          ? (colorScheme === "dark" ? "#000000" : "#FFFFFF")
                          : theme.textSecondary,
                      },
                    ]}
                  >
                    {km}km
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Content */}
      {isLoading ? (
        <SkeletonLoader theme={theme} />
      ) : hasSearched ? (
        <ResultsView
          results={results}
          selectedCategories={selectedCategories}
          searchQuery={searchQuery}
          onClear={handleClearSearch}
          onLoadMore={handleLoadMore}
          isLoadingMore={isLoadingMore}
          theme={theme}
          renderItem={renderResultItem}
        />
      ) : (
        <CategoriesView
          selectedTags={selectedTags}
          onTagPress={handleTagPress}
          theme={theme}
          colorScheme={colorScheme}
        />
      )}

      {/* Location Modal */}
      <Modal
        visible={showLocationModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          <View style={styles.locationModalOverlay}>
            <View
              style={[
                styles.locationModalContent,
                { backgroundColor: theme.background }
              ]}
            >
              <View style={styles.locationModalHeader}>
                <Text style={[styles.locationModalTitle, { color: theme.text }]}>
                  Chọn vị trí của bạn 📍
                </Text>
                <TouchableOpacity
                  onPress={() => setShowLocationModal(false)}
                  style={styles.locationModalCloseBtn}
                >
                  <Text style={[styles.locationModalCloseText, { color: theme.textSecondary }]}>
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.locationModalLabel, { color: theme.textSecondary }]}>
                Nhập địa chỉ bạn muốn tìm kiếm xung quanh:
              </Text>
              <TextInput
                value={manualAddress}
                onChangeText={setManualAddress}
                placeholder="VD: 123 Nguyễn Huệ, Quận 1, TP.HCM"
                placeholderTextColor={colorScheme === "dark" ? "#666" : "#999"}
                style={[
                  styles.locationModalInput,
                  {
                    backgroundColor: theme.surfaceSecondary,
                    color: theme.text
                  }
                ]}
                autoFocus={true}
                onSubmitEditing={handleUpdateLocation}
              />

              <TouchableOpacity
                onPress={handleUpdateLocation}
                disabled={isUpdatingLocation || !manualAddress.trim()}
                style={[
                  styles.locationModalSubmitBtn,
                  {
                    backgroundColor: isUpdatingLocation || !manualAddress.trim()
                      ? (colorScheme === "dark" ? "#374151" : "#D1D5DB")
                      : theme.tint
                  }
                ]}
              >
                {isUpdatingLocation ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.locationModalSubmitText}>Cập nhật vị trí</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  initializeLocation();
                  setShowLocationModal(false);
                }}
                style={styles.locationModalGpsBtn}
              >
                <Text style={[styles.locationModalGpsText, { color: theme.tint }]}>
                  📍 Sử dụng GPS hiện tại
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// ========================
// Results View
// ========================
interface ResultsViewProps {
  results: ExploreResult[];
  selectedCategories: CategoryItem[];
  searchQuery: string;
  onClear: () => void;
  onLoadMore: () => void;
  isLoadingMore: boolean;
  theme: typeof Colors.light;
  renderItem: ({ item }: { item: ExploreResult }) => React.JSX.Element;
}

const ResultsView = ({
  results,
  selectedCategories,
  searchQuery,
  onClear,
  onLoadMore,
  isLoadingMore,
  theme,
  renderItem,
}: ResultsViewProps) => (
  <View style={styles.resultsContainer}>
    <View style={styles.resultsHeader}>
      <Text style={[styles.resultsTitle, { color: theme.text }]}>
        {selectedCategories.length > 0
          ? `🏷️ ${selectedCategories.map((c) => c.name).join(" + ")}`
          : `🔍 "${searchQuery}"`}
      </Text>
      <TouchableOpacity onPress={onClear}>
        <Text style={[styles.clearLink, { color: theme.tint }]}>← Quay lại</Text>
      </TouchableOpacity>
    </View>

    {results.length > 0 ? (
      <FlatList
        data={results}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.resultsList}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <AdBanner style={{ marginBottom: 16 }} />
        }
        ListFooterComponent={
          <TouchableOpacity
            style={[
              styles.loadMoreBtn,
              { 
                backgroundColor: theme.tint,
                opacity: isLoadingMore ? 0.7 : 1 
              }
            ]}
            onPress={onLoadMore}
            disabled={isLoadingMore}
            activeOpacity={0.8}
          >
            {isLoadingMore ? (
              <Text style={styles.loadMoreText}>Đang tìm thêm... 🔍</Text>
            ) : (
              <Text style={styles.loadMoreText}>✨ Gợi ý thêm món khác</Text>
            )}
          </TouchableOpacity>
        }
      />
    ) : (
      <View style={styles.emptyState}>
        <Text style={styles.emptyEmoji}>🍽️</Text>
        <Text style={[styles.emptyText, { color: theme.text }]}>
          Không tìm thấy kết quả
        </Text>
        <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
          Thử từ khóa khác hoặc chọn tags khác nhé!
        </Text>
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: theme.tint }]}
          onPress={onClear}
        >
          <Text style={styles.retryBtnText}>Thử lại</Text>
        </TouchableOpacity>
      </View>
    )}
  </View>
);

// ========================
// Categories View
// ========================
interface CategoriesViewProps {
  selectedTags: Set<string>;
  onTagPress: (category: CategoryItem) => void;
  theme: typeof Colors.light;
  colorScheme: string;
}

const CategoriesView = ({
  selectedTags,
  onTagPress,
  theme,
  colorScheme,
}: CategoriesViewProps) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    style={styles.categoriesScroll}
    contentContainerStyle={styles.categoriesContent}
  >
    {/* Hero */}
    <HeroSection theme={theme} colorScheme={colorScheme} />

    {/* Tag Sections */}
    <TagSection
      title="🍽️ Theo bữa ăn"
      subtitle="Chạm để chọn"
      categories={MEAL_CATEGORIES}
      selectedTags={selectedTags}
      onTagPress={onTagPress}
      theme={theme}
      colorScheme={colorScheme}
    />

    <TagSection
      title="😊 Theo tâm trạng"
      subtitle="Bạn đang cảm thấy..."
      categories={MOOD_CATEGORIES}
      selectedTags={selectedTags}
      onTagPress={onTagPress}
      theme={theme}
      colorScheme={colorScheme}
    />

    <TagSection
      title="🎉 Theo dịp"
      subtitle="Ăn cùng ai?"
      categories={OCCASION_CATEGORIES}
      selectedTags={selectedTags}
      onTagPress={onTagPress}
      theme={theme}
      colorScheme={colorScheme}
    />

    <TagSection
      title="💰 Theo chi phí"
      subtitle="Ngân sách hôm nay?"
      categories={BUDGET_CATEGORIES}
      selectedTags={selectedTags}
      onTagPress={onTagPress}
      theme={theme}
      colorScheme={colorScheme}
    />

    {/* Tips */}
    <View
      style={[
        styles.tipsContainer,
        {
          backgroundColor:
            colorScheme === "dark"
              ? "rgba(255,179,0,0.1)"
              : "rgba(255,179,0,0.08)",
          borderColor:
            colorScheme === "dark"
              ? "rgba(255,179,0,0.3)"
              : "rgba(255,179,0,0.2)",
        },
      ]}
    >
      <Text style={[styles.tipsTitle, { color: theme.tint }]}>💡 Mẹo hay</Text>
      <Text style={[styles.tipsText, { color: theme.textSecondary }]}>
        Chọn nhiều tags để AI tìm món phù hợp nhất với bạn!{"\n"}
        Ví dụ: "Bữa sáng" + "Một mình" = Phở nóng, Xôi, Bánh mì...
      </Text>
    </View>

    <View style={{ height: 100 }} />
  </ScrollView>
);
