import RecipeLoadingView from "@/components/RecipeLoadingView";
import {
  CompleteFAB,
  CompletionModal,
  CookingModeModal,
  ErrorState,
  HeroImage,
  MetaRow,
  ProgressSection,
  RecipeControls,
  RecipeTabs,
  SkeletonLoader,
  TipBox
} from "@/components/recipe";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useRecipeDetail } from "@/hooks/useRecipeDetail";
import { SCREEN_WIDTH, recipeDetailStyles as styles } from "@/styles/recipeDetailStyles";
import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, ScrollView, Text, View } from "react-native";
import ConfettiCannon from "react-native-confetti-cannon";
import { SafeAreaView } from "react-native-safe-area-context";

// ========================
// Main Screen Component
// ========================
export default function RecipeDetailScreen() {
  // Keep screen awake during cooking
  useKeepAwake();

  const { dishName } = useLocalSearchParams<{ dishName: string }>();
  const router = useRouter();
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme];

  // Custom Hook for Logic & Data
  const {
    recipe,
    loading,
    error,
    dataSource,
    cookingMode,
    selectedServings,
    originalServings,
    checkedIngredients,
    completedSteps,
    progress,
    totalSteps,
    loadRecipe,
    handleModeChange,
    handleIncreaseServings,
    handleDecreaseServings,
    toggleIngredient,
    toggleStep,
    scaleAmount,
  } = useRecipeDetail({ dishName });

  // UI State
  const [activeTab, setActiveTab] = useState<0 | 1>(0);
  const [isSaved, setIsSaved] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [showFAB, setShowFAB] = useState(false);
  const [showModeSelector, setShowModeSelector] = useState(false);

  // Refs
  const progressAnim = useRef(new Animated.Value(0)).current;
  const confettiRef = useRef<ConfettiCannon>(null);
  const scrollRef = useRef<ScrollView>(null);

  // ========================
  // Side Effects (UI Only)
  // ========================
  
  // Progress Bar Animation
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();

    // Show FAB when > 80% complete
    if (progress >= 0.8 && !showFAB) {
      setShowFAB(true);
    }
  }, [progress]);

  // ========================
  // UI Handlers
  // ========================
  const handleComplete = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowConfetti(true);
    setShowCompletionModal(true);
    setTimeout(() => setShowConfetti(false), 3000);
  };

  const handleSaveToggle = () => {
    setIsSaved(!isSaved);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleCloseCompletionModal = () => {
    setShowCompletionModal(false);
    router.back();
  };

  // ========================
  // Render: Loading / Error
  // ========================
  if (loading) {
    if (dataSource === "ai") return <RecipeLoadingView dishName={dishName} />;
    return <SkeletonLoader />;
  }

  if (error || !recipe) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]} edges={["top"]}>
        <ErrorState error={error} onRetry={() => loadRecipe()} onGoBack={() => router.back()} theme={theme} />
      </SafeAreaView>
    );
  }

  // ========================
  // Render: Main Content
  // ========================
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Sticky Progress Bar */}
      <Animated.View
        style={[
          styles.progressBar,
          {
            backgroundColor: theme.tint,
            width: progressAnim.interpolate({
              inputRange: [0, 1],
              outputRange: ["0%", "100%"],
            }),
          },
        ]}
      />

      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false}>
        {/* Header Image */}
        <HeroImage
          imageUrl={recipe.imageUrl}
          isSaved={isSaved}
          onGoBack={() => router.back()}
          onSaveToggle={handleSaveToggle}
        />

        <View style={[styles.body, { backgroundColor: theme.background }]}>
          {/* Title & Description */}
          <Text style={[styles.title, { color: theme.text }]}>{recipe.dishName}</Text>
          <Text style={[styles.description, { color: theme.textSecondary }]}>{recipe.description}</Text>

          {/* Progress Section */}
          <ProgressSection
            completedSteps={completedSteps.size}
            totalSteps={totalSteps}
            progress={progress}
            theme={theme}
            colorScheme={colorScheme}
          />

          {/* Meta Info */}
          <MetaRow recipe={recipe} theme={theme} />

          {/* Controls: Mode & Servings */}
          <RecipeControls
            mode={cookingMode}
            onOpenModeSelector={() => setShowModeSelector(true)}
            servings={selectedServings}
            onIncreaseServings={handleIncreaseServings}
            onDecreaseServings={handleDecreaseServings}
            theme={theme}
          />

          {/* Tabs: Ingredients & Instructions */}
          <RecipeTabs 
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            recipe={recipe}
            theme={theme}
            colorScheme={colorScheme}
            checkedIngredients={checkedIngredients}
            toggleIngredient={toggleIngredient}
            scaleAmount={scaleAmount}
            completedSteps={completedSteps}
            toggleStep={toggleStep}
          />

          {/* Tips */}
          <TipBox tips={recipe.tips} colorScheme={colorScheme} />
          
          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <CompleteFAB visible={showFAB} onPress={handleComplete} />

      {/* Effects & Modals */}
      {showConfetti && (
        <ConfettiCannon
          ref={confettiRef}
          count={200}
          origin={{ x: SCREEN_WIDTH / 2, y: 0 }}
          autoStart={true}
          fadeOut={true}
        />
      )}

      <CompletionModal
        visible={showCompletionModal}
        dishName={recipe.dishName}
        onClose={handleCloseCompletionModal}
        theme={theme}
      />

      <CookingModeModal
        visible={showModeSelector}
        currentMode={cookingMode}
        onConfirm={(mode) => {
          handleModeChange(mode);
          setShowModeSelector(false);
        }}
        onClose={() => setShowModeSelector(false)}
        theme={theme}
      />
    </View>
  );
}
