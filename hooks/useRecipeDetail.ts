import { CookingMode, fetchRecipeDetails, RecipeDetails, RecipeSource } from "@/services/recipeService";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";

interface UseRecipeDetailProps {
  dishName: string;
}

export function useRecipeDetail({ dishName }: UseRecipeDetailProps) {
  // State: Data
  const [recipe, setRecipe] = useState<RecipeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<RecipeSource | null>(null);

  // State: User Interaction
  const [cookingMode, setCookingMode] = useState<CookingMode>('home');
  const [selectedServings, setSelectedServings] = useState<number>(4);
  const [originalServings, setOriginalServings] = useState<number>(4);
  const [checkedIngredients, setCheckedIngredients] = useState<Set<number>>(new Set());
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  // === Computed ===
  const totalSteps = recipe?.steps.length || 1;
  const progress = completedSteps.size / totalSteps;

  // === Data Loading ===
  const loadRecipe = async (mode: CookingMode = cookingMode) => {
    if (!dishName) return;

    setLoading(true);
    setError(null);
    setDataSource(null);
    
    // Reset interaction states when reloading recipe
    setCheckedIngredients(new Set());
    setCompletedSteps(new Set());

    try {
      const data = await fetchRecipeDetails(dishName, {
        cookingMode: mode,
        onSourceChange: (source) => {
          setDataSource(source);
          console.log(`📊 [Hook] Data source: ${source}`);
        },
      });
      setRecipe(data);
    } catch (err: any) {
      console.error("Failed to load recipe:", err);
      setError(err.message || "Không thể tải công thức. Vui lòng thử lại!");
    } finally {
      setLoading(false);
    }
  };

  // Initial Load
  useEffect(() => {
    loadRecipe();
  }, [dishName]);

  // Parse Servings from meta
  useEffect(() => {
    if (recipe?.meta?.servings) {
      const match = recipe.meta.servings.match(/(\d+)/);
      if (match) {
        const parsed = parseInt(match[1], 10);
        setOriginalServings(parsed);
        setSelectedServings(parsed);
      }
    }
  }, [recipe]);

  // === Handlers ===

  const handleModeChange = (mode: CookingMode) => {
    if (mode === cookingMode) return;
    setCookingMode(mode);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    loadRecipe(mode);
  };

  const handleIncreaseServings = () => {
    if (selectedServings < 20) {
      setSelectedServings(prev => prev + 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleDecreaseServings = () => {
    if (selectedServings > 1) {
      setSelectedServings(prev => prev - 1);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const toggleIngredient = (index: number) => {
    setCheckedIngredients((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const toggleStep = (stepIndex: number) => {
    setCompletedSteps((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(stepIndex)) {
        newSet.delete(stepIndex);
      } else {
        newSet.add(stepIndex);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      return newSet;
    });
  };

  const scaleAmount = (amount: string): string => {
    if (originalServings === selectedServings) return amount;
    
    // Scale logic
    const ratio = selectedServings / originalServings;
    return amount.replace(/(\d+(?:\/\d+)?(?:\.\d+)?)/g, (match) => {
      let num: number;
      if (match.includes('/')) {
        const [numerator, denominator] = match.split('/').map(Number);
        num = numerator / denominator;
      } else {
        num = parseFloat(match);
      }
      const scaled = num * ratio;
      // Round to 1 decimal place if needed
      return scaled % 1 === 0 ? scaled.toString() : scaled.toFixed(1);
    });
  };

  return {
    // State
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

    // Actions
    loadRecipe,
    handleModeChange,
    handleIncreaseServings,
    handleDecreaseServings,
    toggleIngredient,
    toggleStep,
    scaleAmount,
  };
}
