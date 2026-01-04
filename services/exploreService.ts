import {
  API_CONFIG,
  BUDGET_CATEGORIES,
  MEAL_CATEGORIES,
  MOOD_CATEGORIES,
  OCCASION_CATEGORIES,
} from "@/constants";
import type { CategoryItem, ExploreResult } from "@/types";
import { calculateDistance } from "@/utils/geoUtils";
import { GoogleGenAI, Type } from "@google/genai";
import { getUnsplashImage } from "./imageService";
import {
  getHighQualityUrl,
  getMapsURL,
  getPlaceDetail,
  searchNearbyRestaurants
} from "./trackAsia";

// Re-export types and constants for backward compatibility
export {
  BUDGET_CATEGORIES,
  MEAL_CATEGORIES,
  MOOD_CATEGORIES,
  OCCASION_CATEGORIES
};
export type { CategoryItem, ExploreResult };

// ========================
// Configuration
// ========================
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey: API_KEY });
const MODEL_NAME = API_CONFIG.GEMINI_MODEL;

// ========================
// Types
// ========================
interface GeminiMatchResult {
  placeId: string;
  dishRecommendation: string;
  description: string;
  priceRange: string;
}

// ========================
// Gemini Schema for Matching Real Places
// ========================
const matchSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      placeId: {
        type: Type.STRING,
        description: "ID của quán ăn (giữ nguyên từ input)",
      },
      dishRecommendation: {
        type: Type.STRING,
        description: "Món ăn đặc trưng nhất tại quán này",
      },
      description: {
        type: Type.STRING,
        description: "Mô tả hấp dẫn về quán/món (1-2 câu)",
      },
      priceRange: {
        type: Type.STRING,
        description: "Khoảng giá (VD: 50-100k)",
      },
    },
    required: ["placeId", "dishRecommendation", "description", "priceRange"],
  },
};

// ========================
// Calculate Tier based on Rating & Reviews
// ========================
const calculateTier = (rating: number, reviewCount: number): 1 | 2 | 3 | undefined => {
  // Tier 1: "Huyền Thoại / Quán Hot" - Must Try
  // Sao >= 4.3 VÀ Review >= 500
  if (rating >= 4.3 && reviewCount >= 500) {
    return 1;
  }
  
  // Tier 2: "Quán Ruột / Hidden Gem" - Highly Recommended
  // Sao >= 4.5 VÀ Review >= 50 (nhưng < 500)
  if (rating >= 4.5 && reviewCount >= 50 && reviewCount < 500) {
    return 2;
  }
  
  // Tier 3: "An Toàn" - Safe Choice
  // Sao >= 4.0 VÀ Review >= 100
  if (rating >= 4.0 && reviewCount >= 100) {
    return 3;
  }
  
  // Không đủ tiêu chuẩn nào
  return undefined;
};

// ========================
// Generate Search Keywords from User Input
// ========================
const generateSearchKeywords = async (input: string): Promise<string[]> => {
  if (!API_KEY) return [input];

  const prompt = `Bạn là chuyên gia ẩm thực Việt Nam.
User tìm kiếm: "${input}".

NHIỆM VỤ: Tạo 3-4 từ khóa tìm kiếm RIÊNG BIỆT để tìm quán ăn trên bản đồ.
Các từ khóa nên bao gồm: loại món ăn cụ thể, biến thể phổ biến.

Ví dụ:
- "Phở" -> ["Phở bò", "Phở gà", "Phở 24", "Phở Hòa"]
- "Trà sữa" -> ["Trà sữa", "Gongcha", "Phúc Long", "The Alley"]
- "Cơm tấm" -> ["Cơm tấm", "Cơm tấm sườn", "Cơm tấm Cali"]

CHỈ TRẢ VỀ JSON ARRAY CHỨA CÁC CHUỖI TỪ KHÓA.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      },
    });

    const keywords: string[] = JSON.parse(response.text || "[]");
    return keywords.length > 0 ? keywords : [input];
  } catch (error) {
    console.error("❌ Keyword Generation Error:", error);
    return [input];
  }
};

// ========================
// Match Real Places with User Intent
// ========================
const matchPlacesWithIntent = async (
  searchIntent: string,
  placesList: any[]
): Promise<GeminiMatchResult[]> => {
  if (!API_KEY || placesList.length === 0) return [];

  const inputPlaces = placesList.map(p => ({
    id: p.place_id,
    name: p.name,
    address: p.vicinity || p.description,
    rating: p.rating
  }));

  const prompt = `Bạn là "Food Soulmate" thấu hiểu ẩm thực tại Việt Nam.
User đang tìm: "${searchIntent}".

Dưới đây là danh sách các quán ăn THỰC TẾ gần user:
${JSON.stringify(inputPlaces, null, 2)}

NHIỆM VỤ:
1. Chọn tối đa 15 quán PHÙ HỢP NHẤT với yêu cầu của user.
2. ƯU TIÊN quán có đánh giá cao (>= 4.3 sao) và nhiều review (>= 100).
2. Với mỗi quán, gợi ý món ăn ĐẶC TRƯNG NHẤT dựa trên TÊN QUÁN.
   - Ví dụ: Quán "Phở Hòa" -> "Phở Bò Tái Nạm"
   - Ví dụ: Quán "Highlands Coffee" -> "Phin Sữa Đá"
   - KHÔNG gợi ý món không liên quan đến loại hình quán.
3. Mô tả hấp dẫn (1-2 câu) và ước lượng giá.

PHẢI TRẢ VỀ JSON ARRAY.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: matchSchema,
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("❌ Place Matching Error:", error);
    return [];
  }
};

// ========================
// Search by Keyword (NEW LOGIC - Same as Dating tab)
// ========================
export const searchByKeyword = async (
  keyword: string,
  userLat: number,
  userLng: number,
  searchRadius: number = 5
): Promise<ExploreResult[]> => {
  if (!API_KEY) {
    throw new Error("Chưa cấu hình Gemini API Key");
  }

  console.log(`🔍 [EXPLORE] Searching for: "${keyword}" within ${searchRadius}km`);

  // Step 1: Generate smart keywords from user input
  console.log("🧠 [EXPLORE] Generating smart keywords...");
  const smartKeywords = await generateSearchKeywords(keyword);
  console.log(`💡 [EXPLORE] Keywords: ${smartKeywords.join(", ")}`);

  // Step 2: Search Track-Asia with multiple keywords (parallel)
  const radius = searchRadius * 1000; // Convert to meters
  console.log(`🌐 [EXPLORE] Searching real places within ${searchRadius}km...`);

  const searchPromises = smartKeywords.map(kw => 
    searchNearbyRestaurants(userLat, userLng, radius, kw)
  );
  const multiResults = await Promise.all(searchPromises);

  // Flatten and deduplicate by place_id
  const flatPlaces = multiResults.flat();
  const uniqueMap = new Map();
  flatPlaces.forEach(place => {
    if (place?.place_id && !uniqueMap.has(place.place_id)) {
      uniqueMap.set(place.place_id, place);
    }
  });

  const rawPlaces = Array.from(uniqueMap.values());

  if (rawPlaces.length === 0) {
    console.log("⚠️ [EXPLORE] No places found");
    return [];
  }

  console.log(`🔍 [EXPLORE] Found ${rawPlaces.length} unique real places`);

  // Filter out closed restaurants
  const openPlaces = rawPlaces.filter(p => p.open_now !== false);
  const placesToUse = openPlaces.length > 0 ? openPlaces : rawPlaces;

  if (openPlaces.length === 0) {
    console.warn(`⚠️ [EXPLORE] All restaurants appear closed, using all results`);
  }

  // Sort by tier priority (Tier 1 > Tier 2 > Tier 3 > No Tier) before AI matching
  const sortedByQuality = placesToUse.sort((a, b) => {
    const tierA = calculateTier(a.rating || 0, a.user_ratings_total || 0) || 99;
    const tierB = calculateTier(b.rating || 0, b.user_ratings_total || 0) || 99;
    if (tierA !== tierB) return tierA - tierB;
    // If same tier, sort by rating
    return (b.rating || 0) - (a.rating || 0);
  });

  // Step 3: AI matches real places with user intent
  console.log("🧠 [EXPLORE] AI matching places with user intent...");
  const matches = await matchPlacesWithIntent(keyword, sortedByQuality.slice(0, 25));

  if (matches.length === 0) {
    // Fallback: Return top places without AI matching
    console.log("⚠️ [EXPLORE] AI matching failed, using raw places");
    const rawResults = await hydrateRawPlaces(sortedByQuality.slice(0, 8), userLat, userLng, keyword);
    // Filter by distance
    const filteredResults = rawResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);
    console.log(`📍 [EXPLORE] Filtered to ${filteredResults.length} places within ${searchRadius}km`);
    return filteredResults;
  }

  console.log(`✨ [EXPLORE] AI matched ${matches.length} places`);

  // Step 4: Hydrate with photos and details
  const hydratedResults = await hydrateMatchedPlaces(matches, placesToUse, userLat, userLng);
  
  // Step 5: Filter by distance to ensure results are within selected radius
  const filteredResults = hydratedResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);
  console.log(`📍 [EXPLORE] Filtered to ${filteredResults.length} places within ${searchRadius}km`);
  
  return filteredResults;
};

// ========================
// Search by Category (NEW LOGIC - Same as Dating tab)
// ========================
export const searchByCategory = async (
  category: CategoryItem,
  userLat: number,
  userLng: number,
  searchRadius: number = 5
): Promise<ExploreResult[]> => {
  if (!API_KEY) {
    throw new Error("Chưa cấu hình Gemini API Key");
  }

  console.log(`📂 [EXPLORE] Category search: "${category.name}" within ${searchRadius}km`);

  // Step 1: Generate keywords from category prompt
  console.log("🧠 [EXPLORE] Generating keywords from category...");
  const smartKeywords = await generateSearchKeywords(category.prompt);
  console.log(`💡 [EXPLORE] Keywords: ${smartKeywords.join(", ")}`);

  // Step 2: Search Track-Asia with multiple keywords
  const radius = searchRadius * 1000;
  console.log(`🌐 [EXPLORE] Searching real places...`);

  const searchPromises = smartKeywords.map(kw =>
    searchNearbyRestaurants(userLat, userLng, radius, kw)
  );
  const multiResults = await Promise.all(searchPromises);

  // Flatten and deduplicate
  const flatPlaces = multiResults.flat();
  const uniqueMap = new Map();
  flatPlaces.forEach(place => {
    if (place?.place_id && !uniqueMap.has(place.place_id)) {
      uniqueMap.set(place.place_id, place);
    }
  });

  const rawPlaces = Array.from(uniqueMap.values());

  if (rawPlaces.length === 0) {
    console.log("⚠️ [EXPLORE] No places found for category");
    return [];
  }

  console.log(`🔍 [EXPLORE] Found ${rawPlaces.length} unique real places`);

  // Filter out closed
  const openPlaces = rawPlaces.filter(p => p.open_now !== false);
  const placesToUse = openPlaces.length > 0 ? openPlaces : rawPlaces;

  // Sort by tier priority before AI matching
  const sortedByQuality = placesToUse.sort((a, b) => {
    const tierA = calculateTier(a.rating || 0, a.user_ratings_total || 0) || 99;
    const tierB = calculateTier(b.rating || 0, b.user_ratings_total || 0) || 99;
    if (tierA !== tierB) return tierA - tierB;
    return (b.rating || 0) - (a.rating || 0);
  });

  // Step 3: AI matches real places with category context
  console.log("🧠 [EXPLORE] AI matching places with category context...");
  const moodContext = `${category.name}: ${category.prompt}`;
  const matches = await matchPlacesWithIntent(moodContext, sortedByQuality.slice(0, 25));

  if (matches.length === 0) {
    console.log("⚠️ [EXPLORE] AI matching failed, using raw places");
    const rawResults = await hydrateRawPlaces(sortedByQuality.slice(0, 8), userLat, userLng, category.prompt);
    // Filter by distance
    const filteredResults = rawResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);
    console.log(`📍 [EXPLORE] Filtered to ${filteredResults.length} places within ${searchRadius}km`);
    return filteredResults;
  }

  console.log(`✨ [EXPLORE] AI matched ${matches.length} places`);

  // Step 4: Hydrate
  const hydratedResults = await hydrateMatchedPlaces(matches, placesToUse, userLat, userLng);
  
  // Step 5: Filter by distance
  const filteredResults = hydratedResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);
  console.log(`📍 [EXPLORE] Filtered to ${filteredResults.length} places within ${searchRadius}km`);
  
  return filteredResults;
};

// ========================
// Hydrate Matched Places (AI-matched results)
// ========================
const hydrateMatchedPlaces = async (
  matches: GeminiMatchResult[],
  originalPlaces: any[],
  userLat: number,
  userLng: number
): Promise<ExploreResult[]> => {
  console.log("🚀 [HYDRATE] Processing matched places...");

  const results = await Promise.all(
    matches.map(async (match, index): Promise<ExploreResult | null> => {
      const originalPlace = originalPlaces.find(p => p.place_id === match.placeId);
      if (!originalPlace) {
        console.warn(`⚠️ [HYDRATE] Place ${match.placeId} not found in original results`);
        return null;
      }

      // Get photo
      let photoUrl: string | undefined;

      try {
        const details = await getPlaceDetail(originalPlace.place_id);
        if (details?.photos?.length > 0) {
          const rawUrl = details.photos[0].image || details.photos[0].thumbnail;
          photoUrl = getHighQualityUrl(rawUrl);
          console.log(`📸 Found photo for: "${originalPlace.name}"`);
        } else if (details?.menu?.images?.length > 0) {
          photoUrl = details.menu.images[0];
        }
      } catch (err) {
        console.warn("⚠️ Error fetching place details:", err);
      }

      if (!photoUrl && originalPlace.thumbnail) {
        photoUrl = originalPlace.thumbnail;
      }

      if (!photoUrl) {
        photoUrl = await getUnsplashImage(match.dishRecommendation);
      }

      const lat = originalPlace.geometry?.location?.lat || 0;
      const lng = originalPlace.geometry?.location?.lng || 0;

      return {
        id: `explore-${index}-${originalPlace.place_id}`,
        dishName: match.dishRecommendation,
        restaurantName: originalPlace.name,
        address: originalPlace.vicinity || originalPlace.description || "Địa chỉ chưa xác định",
        lat,
        lng,
        distance: lat && lng ? parseFloat(calculateDistance(userLat, userLng, lat, lng)) : 0,
        photoUrl: photoUrl || "",
        rating: originalPlace.rating || 0,
        priceRange: match.priceRange,
        description: match.description,
        placeId: originalPlace.place_id,
        googleMapsUrl: getMapsURL(lat, lng, originalPlace.name),
        openNow: originalPlace.open_now,
        reviewCount: originalPlace.user_ratings_total,
        tier: calculateTier(originalPlace.rating || 0, originalPlace.user_ratings_total || 0),
      };
    })
  );

  const validResults = results.filter((r): r is ExploreResult => r !== null);
  console.log(`✅ [HYDRATE] Done. ${validResults.length} valid results.`);
  return validResults;
};

// ========================
// Hydrate Raw Places (Fallback when AI matching fails)
// ========================
const hydrateRawPlaces = async (
  places: any[],
  userLat: number,
  userLng: number,
  searchTerm: string
): Promise<ExploreResult[]> => {
  console.log("🚀 [HYDRATE] Processing raw places as fallback...");

  const results = await Promise.all(
    places.map(async (place, index): Promise<ExploreResult | null> => {
      try {
        let photoUrl: string | undefined;

        try {
          const details = await getPlaceDetail(place.place_id);
          if (details?.photos?.length > 0) {
            const rawUrl = details.photos[0].image || details.photos[0].thumbnail;
            photoUrl = getHighQualityUrl(rawUrl);
          }
        } catch (err) {
          // Ignore
        }

        if (!photoUrl && place.thumbnail) {
          photoUrl = place.thumbnail;
        }

        if (!photoUrl) {
          photoUrl = await getUnsplashImage(searchTerm);
        }

        const lat = place.geometry?.location?.lat || 0;
        const lng = place.geometry?.location?.lng || 0;

        return {
          id: `explore-${index}-${place.place_id}`,
          dishName: place.name,
          restaurantName: place.name,
          address: place.vicinity || place.description || "Địa chỉ chưa xác định",
          lat,
          lng,
          distance: lat && lng ? parseFloat(calculateDistance(userLat, userLng, lat, lng)) : 0,
          photoUrl: photoUrl || "",
          rating: place.rating || 0,
          priceRange: "Tùy món",
          description: `Quán ${place.name} được đánh giá ${place.rating || "N/A"} sao`,
          placeId: place.place_id,
          googleMapsUrl: getMapsURL(lat, lng, place.name),
          openNow: place.open_now,
          reviewCount: place.user_ratings_total,
          tier: calculateTier(place.rating || 0, place.user_ratings_total || 0),
        };
      } catch (error) {
        console.error(`❌ [HYDRATE] Error processing place ${index}:`, error);
        return null;
      }
    })
  );

  const validResults = results.filter((r): r is ExploreResult => r !== null);
  console.log(`✅ [HYDRATE] Done. ${validResults.length} raw results.`);
  return validResults;
};
