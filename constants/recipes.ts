import { RecipePreview } from "@/services/recipeSearchCache";

// ========================
// Popular Recipes (Default)
// ========================
export const POPULAR_RECIPES: Omit<RecipePreview, "imageUrl">[] = [
  {
    id: "1",
    dishName: "Phở Bò",
    englishName: "Vietnamese Pho Beef Noodle Soup",
    description: "Món quốc hồn quốc túy Việt Nam",
    difficulty: "Trung bình",
    cookTime: "3 giờ",
  },
  {
    id: "2",
    dishName: "Bún Chả",
    englishName: "Vietnamese Bun Cha Grilled Pork Noodle",
    description: "Đặc sản Hà Nội với thịt nướng thơm lừng",
    difficulty: "Dễ",
    cookTime: "45 phút",
  },
  {
    id: "3",
    dishName: "Cơm Tấm",
    englishName: "Saigon pork chop rice plate",
    description: "Bữa sáng đậm đà miền Nam",
    difficulty: "Dễ",
    cookTime: "30 phút",
  },
  {
    id: "4",
    dishName: "Bánh Mì",
    englishName: "Vietnamese Banh Mi Sandwich",
    description: "Street food nổi tiếng thế giới",
    difficulty: "Dễ",
    cookTime: "20 phút",
  },
  {
    id: "5",
    dishName: "Gỏi Cuốn",
    englishName: "Vietnamese Fresh Spring Rolls Shrimp",
    description: "Món khai vị thanh mát, healthy",
    difficulty: "Dễ",
    cookTime: "25 phút",
  },
  {
    id: "6",
    dishName: "Bún Bò Huế",
    englishName: "Vietnamese Bun Bo Hue Spicy Beef Noodle",
    description: "Cay nồng đậm đà xứ Huế",
    difficulty: "Khó",
    cookTime: "4 giờ",
  },
];

// ========================
// Default Food Image
// ========================
export const DEFAULT_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800";
