import { API_CONFIG, CACHE_CONFIG } from "@/constants";
import type {
  CookingMode,
  FetchRecipeOptions,
  IngredientItem,
  RecipeDetails,
  RecipeMeta,
  RecipeSource,
  StepItem,
  StepTimer,
} from "@/types";
import { GoogleGenAI, Type } from "@google/genai";
import { cacheRecipe, getCachedRecipe, isCacheValid } from "../db/utils";
import { getUnsplashImage } from "./imageService";
import { supabase, type SupabaseRecipe } from "./supabaseClient";

// Re-export types for backward compatibility
export type {
  CookingMode,
  FetchRecipeOptions,
  IngredientItem,
  RecipeDetails,
  RecipeMeta,
  RecipeSource,
  StepItem,
  StepTimer
};

// ========================
// Configuration
// ========================
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey: API_KEY });
const MODEL_NAME = API_CONFIG.GEMINI_MODEL;

/** Thời gian cache tối đa (từ config) */
const CACHE_MAX_AGE_MS = CACHE_CONFIG.RECIPE_DETAILS_TTL_MS;

// ========================
// Helper: Generate Slug
// ========================
/**
 * Chuẩn hóa tên món ăn thành slug
 * VD: "Phở Bò Tái" -> "pho-bo-tai"
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Bỏ dấu tiếng Việt
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-z0-9\s-]/g, '') // Chỉ giữ alphanumeric, space, hyphen
    .trim()
    .replace(/\s+/g, '-') // Thay space bằng hyphen
    .replace(/-+/g, '-'); // Loại bỏ multiple hyphens
}

// ========================
// JSON Schema for Gemini
// ========================
const recipeSchema = {
  type: Type.OBJECT,
  properties: {
    dishName: {
      type: Type.STRING,
      description: "Tên món ăn bằng Tiếng Việt",
    },
    englishName: {
      type: Type.STRING,
      description: "Tên món bằng tiếng Anh để tìm ảnh (VD: Vietnamese Pho)",
    },
    imageKeywords: {
      type: Type.STRING,
      description: "Từ khóa tiếng Anh tối ưu để tìm ảnh đẹp trên Unsplash. Bao gồm: tên món tiếng Anh + mô tả ngắn + 'food photography'. VD: 'Vietnamese pho beef noodle soup steaming bowl food photography'",
    },
    description: {
      type: Type.STRING,
      description: "Mô tả ngắn gọn hấp dẫn về hương vị món ăn (2 dòng)",
    },
    meta: {
      type: Type.OBJECT,
      properties: {
        prepTime: {
          type: Type.STRING,
          description: "Thời gian chuẩn bị (VD: 15 phút)",
        },
        cookTime: {
          type: Type.STRING,
          description: "Thời gian nấu (VD: 30 phút)",
        },
        difficulty: {
          type: Type.STRING,
          description: "Độ khó: Dễ / Vừa / Khó",
        },
        calories: {
          type: Type.STRING,
          description: "Lượng calo (VD: 450 kcal)",
        },
        servings: {
          type: Type.STRING,
          description: "Khẩu phần ăn (VD: 2 người)",
        },
      },
      required: ["prepTime", "cookTime", "difficulty", "calories", "servings"],
    },
    ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING, description: "Tên nguyên liệu" },
          amount: {
            type: Type.STRING,
            description: "Số lượng (VD: 500g, 2 muỗng canh)",
          },
          note: {
            type: Type.STRING,
            description: "Ghi chú thêm (VD: Thái lát mỏng)",
          },
        },
        required: ["item", "amount"],
      },
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          stepIndex: {
            type: Type.NUMBER,
            description: "Số thứ tự bước (1, 2, 3...)",
          },
          instruction: {
            type: Type.STRING,
            description: "Hướng dẫn chi tiết cho bước này",
          },
          timer: {
            type: Type.OBJECT,
            properties: {
              hasTimer: {
                type: Type.BOOLEAN,
                description: "true nếu bước có thời gian cụ thể cần đếm",
              },
              durationSeconds: {
                type: Type.NUMBER,
                description: "Số giây cần thực hiện (VD: 10 phút = 600)",
              },
              label: {
                type: Type.STRING,
                description: "Nhãn cho timer (VD: Luộc mì, Xào thịt)",
              },
            },
            required: ["hasTimer", "durationSeconds", "label"],
          },
          isCritical: {
            type: Type.BOOLEAN,
            description: "true nếu bước dễ sai, cần chú ý đặc biệt",
          },
        },
        required: ["stepIndex", "instruction", "timer", "isCritical"],
      },
    },
    tips: {
      type: Type.STRING,
      description: "Mẹo nhỏ từ đầu bếp để món ngon hơn",
    },
  },
  required: [
    "dishName",
    "englishName",
    "imageKeywords",
    "description",
    "meta",
    "ingredients",
    "steps",
    "tips",
  ],
};

// ========================
// Private: Generate Recipe from Gemini
// ========================
async function generateRecipeFromAI(
  dishName: string,
  cookingMode: CookingMode = 'home'
): Promise<RecipeDetails> {
  if (!API_KEY) {
    throw new Error("Chưa cấu hình Gemini API Key");
  }

  console.log(`🤖 [AI] Generating recipe for: "${dishName}" (mode: ${cookingMode})`);

  // Prompt điều chỉnh theo chế độ nấu
  const modeInstructions = cookingMode === 'home'
    ? `
CHẾ ĐỘ: NẤU TẠI NHÀ (Đơn giản)
- Sử dụng NGUYÊN LIỆU PHỔ BIẾN, dễ mua ở chợ/siêu thị gần nhà
- GIẢM BỚT nguyên liệu phức tạp, gia vị hiếm - có thể bỏ qua hoặc thay thế
- Số lượng nguyên liệu: TỐI ĐA 8-10 loại
- Các bước nấu: ĐƠN GIẢN, dễ làm, không cần kỹ thuật cao
- Thời gian nấu: NHANH GỌN, phù hợp bữa cơm gia đình
- Có thể THAY THẾ nguyên liệu khó tìm bằng nguyên liệu dễ mua hơn
- Ưu tiên cách nấu THỰC TẾ mà vẫn giữ được hương vị đặc trưng`
    : `
CHẾ ĐỘ: NẤU CHUẨN QUÁN (Chuyên nghiệp)
- Sử dụng ĐẦY ĐỦ nguyên liệu theo công thức gốc/chuẩn nhà hàng
- Bao gồm các gia vị và nguyên liệu ĐẶC BIỆT để đạt hương vị chuẩn
- Số lượng nguyên liệu: KHÔNG GIỚI HẠN, miễn là cần thiết
- Các bước nấu: CHI TIẾT, có thể bao gồm kỹ thuật chuyên nghiệp
- Thời gian nấu: KHÔNG CẦN RÚT GỌN, ưu tiên chất lượng
- Mô tả các mẹo từ đầu bếp chuyên nghiệp
- Hướng tới hương vị CHUẨN NHẤT có thể`;

  const prompt = `Bạn là một đầu bếp chuyên nghiệp đang hướng dẫn nấu ăn.

NHIỆM VỤ: Tạo công thức nấu ăn CHI TIẾT cho món: "${dishName}".
${modeInstructions}

YÊU CẦU ĐẶC BIỆT CHO CÁC BƯỚC (steps):
1. Mỗi bước phải RÕ RÀNG, DỄ HIỂU, TỪNG BƯỚC MỘT.
2. Nếu bước có thời gian cụ thể (VD: "luộc 10 phút", "xào 5 phút", "ướp 30 phút"):
   - Đặt timer.hasTimer = true
   - Tính durationSeconds chính xác (10 phút = 600, 5 phút = 300...)
   - Đặt label mô tả ngắn (VD: "Luộc mì", "Xào thịt")
3. Nếu bước QUAN TRỌNG/DỄ SAI (VD: "đừng để lửa quá to", "canh không bị cháy"):
   - Đặt isCritical = true
4. Nếu bước không có timer: hasTimer = false, durationSeconds = 0, label = ""

VÍ DỤ BƯỚC CÓ TIMER:
{
  "stepIndex": 3,
  "instruction": "Luộc mì trong nước sôi khoảng 8-10 phút cho đến khi mềm.",
  "timer": { "hasTimer": true, "durationSeconds": 540, "label": "Luộc mì" },
  "isCritical": false
}

VÍ DỤ BƯỚC CRITICAL:
{
  "stepIndex": 5,
  "instruction": "Xào thịt trên lửa lớn. CHÚ Ý: Đảo liên tục để thịt không bị cháy!",
  "timer": { "hasTimer": true, "durationSeconds": 180, "label": "Xào thịt" },
  "isCritical": true
}

YÊU CẦU CHO imageKeywords (TỪ KHÓA TÌM ẢNH):
- imageKeywords PHẢI bằng tiếng Anh
- Bao gồm: Tên món tiếng Anh + mô tả ngắn về đặc điểm của món + "food photography"
- Thêm các từ giúp tìm ảnh đẹp: close up, overhead view, steaming, fresh, colorful, appetizing
- VÍ DỤ:
  + "Phở bò" → imageKeywords: "Vietnamese pho beef noodle soup steaming bowl herbs food photography"
  + "Bún đậu mắm tôm" → imageKeywords: "Vietnamese tofu rice noodles with shrimp paste platter overhead food photography"
  + "Gỏi cuốn" → imageKeywords: "Vietnamese fresh spring rolls shrimp rice paper close up food photography"
  + "Cơm tấm sườn" → imageKeywords: "Vietnamese broken rice grilled pork chop fried egg food photography"

Trả về công thức theo đúng format JSON được yêu cầu.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: recipeSchema,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned empty response");
  }

  const recipe: RecipeDetails = JSON.parse(text);
  console.log(
    `✅ [AI] Recipe generated: ${recipe.dishName} with ${recipe.steps.length} steps (${cookingMode} mode)`,
  );

  // Fetch image from Unsplash using AI-generated keywords for better results
  const imageSearchQuery = recipe.imageKeywords || recipe.englishName || dishName;
  const imageUrl = await getUnsplashImage(imageSearchQuery);
  recipe.imageUrl = imageUrl;

  return recipe;
}

// ========================
// Private: Save to Local Cache
// ========================
async function saveToLocalCache(
  slug: string,
  name: string,
  aiData: RecipeDetails,
): Promise<void> {
  try {
    await cacheRecipe({
      slug,
      name,
      ai_data: aiData,
    });
    console.log(`💾 [Local] Recipe cached: ${slug}`);
  } catch (error) {
    console.warn(`⚠️ [Local] Failed to cache recipe:`, error);
    // Không throw - recipe vẫn có thể dùng được
  }
}

// ========================
// Private: Save to Supabase (Cloud)
// ========================
async function saveToCloud(
  slug: string,
  name: string,
  aiData: RecipeDetails,
): Promise<void> {
  try {
    const newRecord: SupabaseRecipe = {
      slug,
      name,
      ai_data: aiData,
    };

    const { error } = await supabase
      .from('recipes')
      .upsert(newRecord, { onConflict: 'slug' });

    if (error) {
      console.warn(`⚠️ [Cloud] Failed to save recipe:`, error);
    } else {
      console.log(`☁️ [Cloud] Recipe saved: ${slug}`);
    }
  } catch (error) {
    console.warn(`⚠️ [Cloud] Error saving to cloud:`, error);
    // Không throw - recipe vẫn có thể dùng được
  }
}

// ========================
// Main: Fetch Recipe Details (Cache-First Strategy)
// ========================
/**
 * Lấy công thức nấu ăn theo logic Cache-First:
 * 
 * 1. **Local Cache (SQLite)** - Siêu nhanh, ~1-5ms
 * 2. **Cloud Cache (Supabase)** - Nhanh, ~100-500ms
 * 3. **AI Generation (Gemini)** - Chậm, ~2-5s
 * 
 * @param dishName - Tên món ăn (VD: "Phở Bò Tái")
 * @param options - Options bao gồm callback và forceRefresh
 * @returns RecipeDetails
 */
export const fetchRecipeDetails = async (
  dishName: string,
  options?: FetchRecipeOptions,
): Promise<RecipeDetails> => {
  const { onSourceChange, forceRefresh = false, cookingMode = 'home' } = options || {};
  let slug = generateSlug(dishName);
  
  // Append mode to slug to separate cache for Home vs Restaurant
  // Home mode keeps original slug for backward compatibility
  if (cookingMode === 'restaurant') {
    slug += '-restaurant';
  }
  
  console.log(`📚 [Recipe] Fetching: "${dishName}" (slug: ${slug}, mode: ${cookingMode})`);

  // ========================
  // STEP 1: Local Cache (SQLite via Drizzle) - Siêu nhanh
  // ========================
  if (!forceRefresh) {
    try {
      const cacheValid = await isCacheValid(slug, CACHE_MAX_AGE_MS);
      
      if (cacheValid) {
        const cached = await getCachedRecipe(slug);
        if (cached && cached.aiData) {
          console.log(`✅ [Local Cache Hit] Recipe found in SQLite: ${slug}`);
          onSourceChange?.('local');
          return cached.aiData as RecipeDetails;
        }
      }
    } catch (error) {
      console.warn(`⚠️ [Local] Cache read error, continuing to cloud:`, error);
    }
  }

  // ========================
  // STEP 2: Cloud Cache (Supabase) - Nhanh
  // ========================
  if (!forceRefresh) {
    try {
      console.log(`☁️ [Cloud] Checking Supabase for: ${slug}`);
      onSourceChange?.('cloud');
      
      const { data, error } = await supabase
        .from('recipes')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.warn(`⚠️ [Cloud] Query error:`, error);
      }

      if (data && data.ai_data) {
        console.log(`✅ [Cloud Cache Hit] Recipe found in Supabase: ${slug}`);
        
        // Lưu vào Local Cache để lần sau dùng
        await saveToLocalCache(slug, data.name, data.ai_data);
        
        return data.ai_data as RecipeDetails;
      }
    } catch (error) {
      console.warn(`⚠️ [Cloud] Connection error, falling back to AI:`, error);
    }
  }

  // ========================
  // STEP 3: AI Generation (Gemini) - Chậm nhất
  // ========================
  console.log(`🤖 [AI] No cache found, generating new recipe...`);
  onSourceChange?.('ai');
  
  const recipe = await generateRecipeFromAI(dishName, cookingMode);
  
  // ========================
  // STEP 4: Parallel Save (Lưu song song vào cả 2 nơi)
  // ========================
  console.log(`💾 [Save] Saving recipe to both Local and Cloud...`);
  
  // Lưu song song để tiết kiệm thời gian
  await Promise.all([
    saveToLocalCache(slug, recipe.dishName, recipe),
    saveToCloud(slug, recipe.dishName, recipe),
  ]);

  return recipe;
};
