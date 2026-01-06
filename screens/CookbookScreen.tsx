import {
    EmptyState,
    Header,
    RecipeCard,
    SearchBar,
    SectionTitle,
    SkeletonList,
} from "@/components/cookbook";
import { POPULAR_RECIPES } from "@/constants/recipes";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { getUnsplashImage, refreshImageForKeyword } from "@/services/imageService";
import { getRecipeSearchResults } from "@/services/recipeSearchCache";
import { cookbookStyles as styles } from "@/styles/cookbookStyles";
import type { RecipePreview } from "@/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
    Alert,
    FlatList,
    Keyboard,
    Modal,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Check if we're in development mode
const isDev = __DEV__;

// ========================
// Main Screen
// ========================
export default function CookbookScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; searchKeyword?: string }>();
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme];
  const isDark = colorScheme === "dark";

  const [searchQuery, setSearchQuery] = useState(
    params.q || params.searchKeyword || ""
  );
  const [recipes, setRecipes] = useState<RecipePreview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Dev Mode: Image Reload Modal State
  const [showImageReloadModal, setShowImageReloadModal] = useState(false);
  const [selectedRecipeForReload, setSelectedRecipeForReload] = useState<RecipePreview | null>(null);
  const [isReloadingImage, setIsReloadingImage] = useState(false);

  // ========================
  // Data Loading
  // ========================
  const loadPopularRecipes = async () => {
    setIsLoading(true);
    try {
      const recipesWithImages = await Promise.all(
        POPULAR_RECIPES.map(async (recipe) => {
          const imageUrl = await getUnsplashImage(recipe.englishName);
          return { ...recipe, imageUrl };
        })
      );
      setRecipes(recipesWithImages);
    } catch (error) {
      console.error("Error loading recipes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async (query?: string) => {
    const searchTerm = query || searchQuery.trim();
    if (!searchTerm) {
      loadPopularRecipes();
      return;
    }

    Keyboard.dismiss();
    setIsSearching(true);

    try {
      const results = await getRecipeSearchResults(searchTerm, {
        onSourceChange: (source) => {
          console.log(`📊 [UI] Search source: ${source}`);
        },
      });
      setRecipes(results);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  // ========================
  // Effects
  // ========================
  useEffect(() => {
    loadPopularRecipes();
  }, []);

  useEffect(() => {
    const keyword = params.q || params.searchKeyword;
    if (keyword) {
      console.log(`🔍 [Cookbook] Auto-search from params: ${keyword}`);
      setSearchQuery(keyword);
      handleSearch(keyword);
    }
  }, [params.q, params.searchKeyword]);

  // ========================
  // Handlers
  // ========================
  const handleRecipePress = (recipe: RecipePreview) => {
    router.push({
      pathname: "/cookbook/[dishName]" as any,
      params: { dishName: recipe.dishName },
    });
  };

  const handleClear = () => {
    setSearchQuery("");
    loadPopularRecipes();
  };

  // ========================
  // Dev Mode: Image Reload Handlers
  // ========================
  const handleOpenImageReloadModal = () => {
    setShowImageReloadModal(true);
    setSelectedRecipeForReload(null);
  };

  const handleSelectRecipeForReload = (recipe: RecipePreview) => {
    setSelectedRecipeForReload(recipe);
  };

  const handleReloadImage = async () => {
    if (!selectedRecipeForReload) return;

    setIsReloadingImage(true);
    try {
      // Use englishName to refresh from Unsplash
      const englishName = POPULAR_RECIPES.find(
        r => r.dishName === selectedRecipeForReload.dishName
      )?.englishName || selectedRecipeForReload.dishName;

      console.log(`🔄 [DEV] Refreshing image for: ${englishName}`);
      const newImageUrl = await refreshImageForKeyword(englishName);

      // Update the recipe in state with new image
      setRecipes(prev =>
        prev.map(r =>
          r.id === selectedRecipeForReload.id
            ? { ...r, imageUrl: newImageUrl }
            : r
        )
      );

      Alert.alert(
        "Đã đổi ảnh! ✨",
        `Ảnh mới cho "${selectedRecipeForReload.dishName}" đã được lưu.`,
        [{ text: "OK", onPress: () => setShowImageReloadModal(false) }]
      );
    } catch (error) {
      console.error("Error reloading image:", error);
      Alert.alert("Lỗi", "Không thể tải ảnh mới. Thử lại sau.");
    } finally {
      setIsReloadingImage(false);
      setSelectedRecipeForReload(null);
    }
  };

  // ========================
  // Render
  // ========================
  const renderRecipe = ({ item }: { item: RecipePreview }) => (
    <RecipeCard
      recipe={item}
      onPress={() => handleRecipePress(item)}
      theme={theme}
    />
  );

  const renderRecipeForReload = ({ item }: { item: RecipePreview }) => {
    const isSelected = selectedRecipeForReload?.id === item.id;
    return (
      <TouchableOpacity
        style={{
          flex: 1,
          margin: 6,
          padding: 12,
          borderRadius: 12,
          backgroundColor: isSelected ? theme.tint : theme.surfaceSecondary,
          borderWidth: 2,
          borderColor: isSelected ? theme.tint : "transparent",
        }}
        onPress={() => handleSelectRecipeForReload(item)}
        activeOpacity={0.7}
      >
        <Text
          style={{
            color: isSelected ? "#FFF" : theme.text,
            fontWeight: "600",
            fontSize: 14,
            textAlign: "center",
          }}
          numberOfLines={2}
        >
          {item.dishName}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      {/* Header with Dev Reload Button */}
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Header theme={theme} />
        </View>
        {isDev && (
          <TouchableOpacity
            onPress={handleOpenImageReloadModal}
            style={{
              marginRight: 20,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 16,
              backgroundColor: isDark ? "rgba(255, 193, 7, 0.2)" : "#FFF3CD",
              borderWidth: 1,
              borderColor: isDark ? "rgba(255, 193, 7, 0.4)" : "#FFE69C",
            }}
          >
            <Text
              style={{
                color: isDark ? "#FFC107" : "#856404",
                fontWeight: "600",
                fontSize: 11,
              }}
            >
              🔄 Đổi ảnh
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search Bar */}
      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        onSearch={() => handleSearch()}
        onClear={handleClear}
        theme={theme}
      />

      {/* Section Title */}
      <SectionTitle searchQuery={searchQuery} theme={theme} />

      {/* Recipe List */}
      {isLoading || isSearching ? (
        <SkeletonList theme={theme} />
      ) : (
        <FlatList
          data={recipes}
          renderItem={renderRecipe}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          numColumns={2}
          columnWrapperStyle={styles.row}
          ListEmptyComponent={<EmptyState theme={theme} />}
        />
      )}

      {/* Dev Mode: Image Reload Modal */}
      {isDev && (
        <Modal
          visible={showImageReloadModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowImageReloadModal(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
          >
            <View
              style={{
                backgroundColor: theme.background,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                maxHeight: "70%",
              }}
            >
              {/* Modal Header */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
                }}
              >
                <Text
                  style={{
                    color: theme.text,
                    fontSize: 20,
                    fontWeight: "700",
                  }}
                >
                  🔄 Đổi ảnh món (Dev)
                </Text>
                <TouchableOpacity
                  onPress={() => setShowImageReloadModal(false)}
                  style={{ padding: 8 }}
                >
                  <Text
                    style={{
                      color: theme.textSecondary,
                      fontSize: 18,
                      fontWeight: "600",
                    }}
                  >
                    ✕
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Instructions */}
              <Text
                style={{
                  color: theme.textSecondary,
                  fontSize: 14,
                  marginBottom: 16,
                }}
              >
                Chọn món cần đổi ảnh, sau đó bấm "Đổi ảnh mới":
              </Text>

              {/* Recipe List for Selection */}
              <FlatList
                data={recipes}
                renderItem={renderRecipeForReload}
                keyExtractor={(item) => item.id}
                numColumns={2}
                style={{ marginBottom: 16 }}
                showsVerticalScrollIndicator={false}
              />

              {/* Action Buttons */}
              <TouchableOpacity
                onPress={handleReloadImage}
                disabled={!selectedRecipeForReload || isReloadingImage}
                style={{
                  backgroundColor:
                    selectedRecipeForReload && !isReloadingImage
                      ? theme.tint
                      : isDark
                      ? "#3A3A3A"
                      : "#E0E0E0",
                  paddingVertical: 16,
                  borderRadius: 16,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color:
                      selectedRecipeForReload && !isReloadingImage
                        ? "#FFF"
                        : theme.textSecondary,
                    fontWeight: "700",
                    fontSize: 16,
                  }}
                >
                  {isReloadingImage
                    ? "⏳ Đang tải ảnh mới..."
                    : selectedRecipeForReload
                    ? `🔄 Đổi ảnh cho "${selectedRecipeForReload.dishName}"`
                    : "Chọn món để đổi ảnh"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}
