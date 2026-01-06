import { ErrorScreen, ScreenHeader } from "@/components/common";
import {
  ExploreCategories,
  ExploreResults,
  LocationModal,
  SkeletonLoader
} from "@/components/explore";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useExplore } from "@/hooks/useExplore";
import { exploreStyles as styles } from "@/styles/exploreStyles";
import { useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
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

  const [showLocationModal, setShowLocationModal] = useState(false);

  // Custom Hook
  const {
    searchQuery, setSearchQuery,
    results,
    isLoading,
    hasSearched,
    selectedTags,
    searchRadius, setSearchRadius,
    isLoadingMore,
    userCoords,
    userAddress,
    selectedCategories,
    error,
    errorType,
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
  } = useExplore(params.q);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
      edges={["top"]}
    >
      {/* Header */}
      <ScreenHeader
        title="Khám phá"
        subtitle="Tìm món ngon quanh bạn"
        theme={theme}
      />

      {/* Location Button */}
      <View style={{ paddingHorizontal: 24 }}>
        <TouchableOpacity
          onPress={() => setShowLocationModal(true)}
          activeOpacity={0.7}
          style={[
            styles.locationBtn,
            {
              backgroundColor: colorScheme === "dark" ? "rgba(34, 197, 94, 0.1)" : "rgba(220, 252, 231, 1)",
              borderColor: colorScheme === "dark" ? "rgba(34, 197, 94, 0.3)" : "rgba(187, 247, 208, 1)",
              marginBottom: 24,
              marginTop: 0,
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
          onPress={() => selectedCategories.length > 0 ? handleSearchByTags() : handleSearch()}
          disabled={isLoading}
        >
          <Text style={styles.searchBtnText}>
            {isLoading ? "..." : selectedCategories.length > 0 ? `Tìm (${selectedCategories.length})` : "Tìm"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Selected Tags (below search bar) */}
      {selectedCategories.length > 0 && (
        <View style={styles.inlineTagsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.inlineTagsScroll}
          >
            {selectedCategories.map((cat) => (
              <View
                key={cat.id}
                style={[styles.inlineTag, { backgroundColor: cat.color }]}
              >
                <Text style={styles.inlineTagIcon}>{cat.icon}</Text>
                <Text style={styles.inlineTagText}>{cat.name}</Text>
                <TouchableOpacity
                  onPress={() => handleRemoveTag(cat.id)}
                  style={styles.inlineTagRemove}
                >
                  <Text style={styles.inlineTagRemoveText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={handleClearTags} style={styles.clearTagsBtn}>
            <Text style={[styles.clearTagsText, { color: theme.textSecondary }]}>
              Xóa
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Distance Filter */}
      {!hasSearched && (
        <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
          <Text style={{ 
            fontSize: 12, 
            fontWeight: "700", 
            color: theme.textSecondary,
            textTransform: "uppercase",
            letterSpacing: 1,
            marginBottom: 12,
          }}>
            Khoảng cách: {searchRadius}km
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: "row", gap: 12 }}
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
      {error && errorType ? (
        <ErrorScreen
          type={errorType}
          onRetry={() => {
            clearError();
            if (selectedCategories.length > 0) {
              handleSearchByTags();
            } else if (searchQuery) {
              handleSearch();
            }
          }}
          theme={theme}
        />
      ) : isLoading ? (
        <SkeletonLoader theme={theme} />
      ) : hasSearched ? (
        <ExploreResults
          results={results}
          selectedCategories={selectedCategories}
          searchQuery={searchQuery}
          onClear={handleClearSearch}
          onLoadMore={handleLoadMore}
          isLoadingMore={isLoadingMore}
          theme={theme}
        />
      ) : (
        <ExploreCategories
          selectedTags={selectedTags}
          onTagPress={handleTagPress}
          theme={theme}
          colorScheme={colorScheme}
        />
      )}

      {/* Location Modal */}
      <LocationModal
        visible={showLocationModal}
        onClose={() => setShowLocationModal(false)}
        onUpdateLocation={updateLocationByAddress}
        onUseGPS={initializeLocation}
        theme={theme}
        colorScheme={colorScheme}
      />
    </SafeAreaView>
  );
}
