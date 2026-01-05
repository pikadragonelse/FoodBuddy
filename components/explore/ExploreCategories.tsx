import { Colors } from "@/constants/theme";
import {
    BUDGET_CATEGORIES,
    CategoryItem,
    MEAL_CATEGORIES,
    MOOD_CATEGORIES,
    OCCASION_CATEGORIES,
} from "@/services/exploreService";
import { exploreStyles as styles } from "@/styles/exploreStyles";
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { HeroSection } from "./ExploreComponents";
import { TagSection } from "./TagComponents";

interface ExploreCategoriesProps {
  selectedTags: Set<string>;
  onTagPress: (category: CategoryItem) => void;
  theme: typeof Colors.light;
  colorScheme: "light" | "dark";
}

export const ExploreCategories = ({
  selectedTags,
  onTagPress,
  theme,
  colorScheme,
}: ExploreCategoriesProps) => {
  return (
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
};
