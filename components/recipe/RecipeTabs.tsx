import CookingStepItem from "@/components/CookingStepItem";
import {
    CookingModeHint,
    IngredientHint,
    IngredientRow
} from "@/components/recipe";
import { Colors } from "@/constants/theme";
import { openAffiliateLink, processIngredient } from "@/services/affiliateService";
import { RecipeDetails } from "@/services/recipeService";
import { recipeDetailStyles as styles } from "@/styles/recipeDetailStyles";
import * as Haptics from "expo-haptics";
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

interface RecipeTabsProps {
  activeTab: 0 | 1;
  setActiveTab: (index: 0 | 1) => void;
  recipe: RecipeDetails;
  theme: typeof Colors.light;
  colorScheme: "light" | "dark";
  
  // Data for Ingredients
  checkedIngredients: Set<number>;
  toggleIngredient: (index: number) => void;
  scaleAmount: (amount: string) => string;

  // Data for Steps
  completedSteps: Set<number>;
  toggleStep: (index: number) => void;
}

export const RecipeTabs = ({
  activeTab,
  setActiveTab,
  recipe,
  theme,
  colorScheme,
  checkedIngredients,
  toggleIngredient,
  scaleAmount,
  completedSteps,
  toggleStep,
}: RecipeTabsProps) => {

  const handleTabPress = (index: 0 | 1) => {
    setActiveTab(index);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <>
      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: theme.surfaceSecondary }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 0 && [styles.activeTab, { backgroundColor: theme.background }],
          ]}
          onPress={() => handleTabPress(0)}
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.tabIcon}>🥬</Text>
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 0 ? theme.tint : theme.textSecondary },
              ]}
            >
              Nguyên liệu
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 1 && [styles.activeTab, { backgroundColor: theme.background }],
          ]}
          onPress={() => handleTabPress(1)}
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.tabIcon}>👨‍🍳</Text>
            <Text
              style={[
                styles.tabText,
                { color: activeTab === 1 ? theme.tint : theme.textSecondary },
              ]}
            >
              Cách nấu
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {activeTab === 0 ? (
          /* Ingredients Tab */
          <View style={styles.section}>
            <View
              style={[
                styles.ingredientsList,
                { backgroundColor: theme.surfaceSecondary },
              ]}
            >
              {recipe.ingredients.map((ingredient, index) => {
                // Process each ingredient for affiliate
                const fullIngredientText = `${ingredient.amount} ${ingredient.item} ${ingredient.note || ''}`;
                const affiliateInfo = processIngredient(fullIngredientText);
                
                return (
                  <IngredientRow
                    key={index}
                    ingredient={{
                      ...ingredient,
                      amount: scaleAmount(ingredient.amount),
                    }}
                    isChecked={checkedIngredients.has(index)}
                    onToggle={() => toggleIngredient(index)}
                    theme={theme}
                    affiliateInfo={{
                      isSellable: affiliateInfo.isSellable,
                      affiliateUrl: affiliateInfo.affiliateUrl,
                    }}
                    onShopeePress={(url) => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      openAffiliateLink(url);
                    }}
                  />
                );
              })}
            </View>
            <IngredientHint theme={theme} />
          </View>
        ) : (
          /* Instructions Tab */
          <View style={styles.section}>
            <CookingModeHint theme={theme} colorScheme={colorScheme} />
            {recipe.steps.map((step) => (
              <CookingStepItem
                key={step.stepIndex}
                step={step}
                isCompleted={completedSteps.has(step.stepIndex)}
                onToggleComplete={() => toggleStep(step.stepIndex)}
                theme={theme}
              />
            ))}
          </View>
        )}
      </View>
    </>
  );
};
