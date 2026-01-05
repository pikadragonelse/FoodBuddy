import AdBanner from "@/components/AdBanner";
import CompactFoodCard from "@/components/CompactFoodCard";
import { Colors } from "@/constants/theme";
import { CategoryItem, ExploreResult } from "@/services/exploreService";
import { exploreStyles as styles } from "@/styles/exploreStyles";
import React from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";

interface ExploreResultsProps {
  results: ExploreResult[];
  selectedCategories: CategoryItem[];
  searchQuery: string;
  onClear: () => void;
  onLoadMore: () => void;
  isLoadingMore: boolean;
  theme: typeof Colors.light;
}

export const ExploreResults = ({
  results,
  selectedCategories,
  searchQuery,
  onClear,
  onLoadMore,
  isLoadingMore,
  theme,
}: ExploreResultsProps) => {
  const renderItem = ({ item }: { item: ExploreResult }) => (
    <CompactFoodCard item={item} />
  );

  return (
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
};
