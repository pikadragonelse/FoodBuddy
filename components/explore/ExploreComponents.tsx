import { Colors } from "@/constants/theme";
import { CategoryItem } from "@/services/exploreService";
import { exploreStyles as styles } from "@/styles/exploreStyles";
import React from "react";
import {
    ActivityIndicator,
    ScrollView,
    Text,
    TouchableOpacity,
    View
} from "react-native";

// ========================
// Selected Tags Bar (Compact - inline with search)
// ========================
interface SelectedTagsBarProps {
  selectedCategories: CategoryItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onSearch: () => void;
  isSearching: boolean;
  theme: typeof Colors.light;
}

export const SelectedTagsBar = ({
  selectedCategories,
  onRemove,
  onClear,
  theme,
}: SelectedTagsBarProps) => {
  if (selectedCategories.length === 0) return null;

  return (
    <View style={styles.selectedBar}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.selectedTagsScroll}
      >
        {selectedCategories.map((cat) => (
          <View
            key={cat.id}
            style={[styles.selectedTag, { backgroundColor: cat.color }]}
          >
            <Text style={styles.selectedTagIcon}>{cat.icon}</Text>
            <Text style={styles.selectedTagText}>{cat.name}</Text>
            <TouchableOpacity
              onPress={() => onRemove(cat.id)}
              style={styles.removeTagBtn}
            >
              <Text style={styles.removeTagText}>×</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>
      <TouchableOpacity onPress={onClear} style={styles.clearAllBtn}>
        <Text style={[styles.clearAllText, { color: theme.textSecondary }]}>
          Xóa hết
        </Text>
      </TouchableOpacity>
    </View>
  );
};


// ========================
// Hero Section
// ========================
interface HeroSectionProps {
  theme: typeof Colors.light;
  colorScheme: string;
}

export const HeroSection = ({ theme, colorScheme }: HeroSectionProps) => (
  <View
    style={[
      styles.heroSection,
      {
        backgroundColor:
          colorScheme === "dark"
            ? "rgba(255,107,0,0.15)"
            : "rgba(255,107,0,0.08)",
      },
    ]}
  >
    <Text style={styles.heroEmoji}>🍜</Text>
    <View style={styles.heroContent}>
      <Text style={[styles.heroTitle, { color: theme.text }]}>
        Hôm nay ăn gì?
      </Text>
      <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
        Chọn nhiều tags để tìm món phù hợp nhất
      </Text>
    </View>
  </View>
);

// ========================
// Loading Quotes
// ========================
const LOADING_QUOTES = [
  "🍜 Đang tìm quán ngon cho bạn...",
  "🔍 FoodBuddy đang lướt menu...",
  "⭐ Sắp xếp theo đánh giá cao nhất...",
  "📍 Tìm quán gần bạn nhất...",
  "🍲 Đang chọn món đặc biệt...",
  "✨ Gợi ý ngon đang đến...",
];

// ========================
// Skeleton Card (for results loading)
// ========================
interface SkeletonProps {
  theme: typeof Colors.light;
}

const SkeletonCard = ({ theme }: SkeletonProps) => (
  <View
    style={[styles.skeletonCard, { backgroundColor: theme.surfaceSecondary }]}
  >
    <View style={[styles.skeletonImage, { backgroundColor: theme.border }]} />
    <View style={styles.skeletonContent}>
      <View
        style={[
          styles.skeletonText,
          { width: "70%", backgroundColor: theme.border },
        ]}
      />
      <View
        style={[
          styles.skeletonText,
          { width: "50%", backgroundColor: theme.border },
        ]}
      />
      <View
        style={[
          styles.skeletonText,
          { width: "90%", marginTop: 8, backgroundColor: theme.border },
        ]}
      />
    </View>
  </View>
);

// ========================
// Beautiful Loading Screen
// ========================
interface LoadingScreenProps {
  theme: typeof Colors.light;
  loadingQuote: string;
}

const LoadingScreen = ({ theme, loadingQuote }: LoadingScreenProps) => (
  <View style={styles.loadingContainer}>
    <View style={styles.loadingIconContainer}>
      <Text style={styles.loadingIcon}>🍽️</Text>
    </View>
    <ActivityIndicator size="large" color="#FF6B00" style={{ marginTop: 24 }} />
    <Text style={[styles.loadingQuote, { color: theme.text }]}>
      {loadingQuote}
    </Text>
    <Text style={[styles.loadingSubtext, { color: theme.textSecondary }]}>
      Xin chờ trong giây lát...
    </Text>
  </View>
);

// ========================
// Smart Skeleton Loader (with rotating quotes)
// ========================
interface SmartSkeletonProps {
  theme: typeof Colors.light;
}

export const SkeletonLoader = ({ theme }: SmartSkeletonProps) => {
  const [quoteIndex, setQuoteIndex] = React.useState(0);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % LOADING_QUOTES.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return <LoadingScreen theme={theme} loadingQuote={LOADING_QUOTES[quoteIndex]} />;
};

