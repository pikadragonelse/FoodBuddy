import {
  API_CONFIG,
  BUDGET_CATEGORIES,
  MEAL_CATEGORIES,
  MOOD_CATEGORIES,
  OCCASION_CATEGORIES,
} from "@/constants";
import { normalizeTag } from "@/constants/tags";
import type { CategoryItem, ExploreResult } from "@/types";
import { calculateDistance } from "@/utils/geoUtils";
import { GoogleGenAI, Type } from "@google/genai";
import {
  appendToSearchCache,
  getAIMatchCache,
  getKeywordCache,
  getRestaurantsByLocation,
  saveAIMatchCache,
  saveKeywordCache,
  saveRestaurant,
  searchRestaurantsByName
} from "./hybridCacheService";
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

// ✅ GOOGLE TERMS COMPLIANCE: Placeholder for offline/error cases
const PLACEHOLDER_RESTAURANT_IMAGE =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&q=80";


// ✅ TASK 3: In-flight request tracker to prevent duplicate API calls
const inFlightRequests = new Map<string, Promise<ExploreResult[]>>();
const lastSearchTimeMap = new Map<string, number>();
const SEARCH_COOLDOWN_MS = 60000; // 60s anti-spam (was 10s)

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
  relevanceScore: number; // NEW: 0-100 score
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
      relevanceScore: {
        type: Type.NUMBER,
        description: "Điểm phù hợp 0-100 (100 = hoàn hảo, 0 = không phù hợp)",
      },
      dishRecommendation: {
        type: Type.STRING,
        description: "Món ăn đặc trưng phù hợp với budget user",
      },
      description: {
        type: Type.STRING,
        description: "Mô tả ngắn gọn (1 câu) tại sao quán này phù hợp",
      },
      priceRange: {
        type: Type.STRING,
        description: "Khoảng giá chính xác (VD: 30-50k, 100-200k)",
      },
    },
    required: ["placeId", "relevanceScore", "dishRecommendation", "description", "priceRange"],
  },
};

// ========================
// Calculate Tier based on Rating & Reviews
// ========================
const calculateTier = (rating: number, reviewCount: number): 1 | 2 | 3 | undefined => {
  if (rating >= 4.3 && reviewCount >= 500) return 1;
  if (rating >= 4.5 && reviewCount >= 50 && reviewCount < 500) return 2;
  if (rating >= 4.0 && reviewCount >= 100) return 3;
  return undefined;
};

// ========================
// Generate Search Keywords from User Input
// ========================
const generateSearchKeywords = async (input: string): Promise<string[]> => {
  if (!API_KEY) return [input];

  try {
    // 1. Check cache first
    const cached = await getKeywordCache(input);
    if (cached) {
      console.log(`✨ [CACHE HIT] Found ${cached.length} keywords for: "${input}"`);
      return cached;
    }

    console.log("🧠 [AI] Generating smart keywords...");
    const prompt = `Bạn là chuyên gia ẩm thực Việt Nam.

User tìm kiếm: "${input}"

NHIỆM VỤ: Tạo 3-4 từ khóa tìm kiếm CỤ THỂ để tìm quán ăn phù hợp trên Google Maps.

QUY TẮC BẮT BUỘC:
1. Từ khóa phải là TÊN MÓN ĂN cụ thể (VD: "Cơm tấm", "Bún chả", "Phở bò", "Bánh mì")
2. Phải PHÙ HỢP với ngữ cảnh user:
   - Nếu có "Bữa sáng" → món sáng (phở, bánh mì, xôi...)
   - Nếu có "Bữa trưa" → món trưa (cơm, bún, mì...)
   - Nếu có "Bữa tối" → món tối (lẩu, nướng, cơm...)
   - Nếu có "Bình dân" → món phổ thông, giá rẻ
   - Nếu có "Cao cấp" → món sang, nhà hàng
3. Ưu tiên món ăn PHỔ BIẾN, dễ tìm ở Việt Nam
4. TUYỆT ĐỐI KHÔNG dùng từ chung chung như:
   ❌ "ẩm thực Việt", "nhà hàng cao cấp", "quán ăn ngon"
   ❌ "món ngon", "đồ ăn vặt", "trà chiều sang trọng"
5. Mỗi từ khóa nên KHÁC LOẠI món (đa dạng)

VÍ DỤ TỐT:
Input: "Bữa trưa + Bình dân"
Output: ["Cơm tấm sườn", "Bún bò Huế", "Bánh mì thịt"]

Input: "Bữa tối + Hẹn hò + Cao cấp"
Output: ["Lẩu Thái", "Bò nướng Mỹ", "Sushi Nhật Bản"]

VÍ DỤ TỆ:
❌ ["Ẩm thực Việt cao cấp", "Nhà hàng sang trọng", "Món ngon"]

CHỈ TRẢ VỀ JSON ARRAY CHỨA TÊN MÓN ĂN. KHÔNG giải thích.`;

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
    const result = keywords.length > 0 ? keywords : [input];

    // 2. Save to cache
    if (keywords.length > 0) {
      await saveKeywordCache(input, keywords);
    }

    return result;
  } catch (error) {
    console.error("❌ Keyword Generation Error:", error);
    return [input];
  }
};

// ========================
/**
 * Match real places with user search intent using AI
 */
export const matchPlacesWithIntent = async (
  searchIntent: string,
  placesList: any[],
  requestId?: string
): Promise<GeminiMatchResult[]> => {
  if (placesList.length === 0) return [];
  const logPrefix = requestId ? `[${requestId}]` : '';

  const inputPlaces = placesList.map(p => ({
    id: p.place_id,
    name: p.name,
    address: p.vicinity || p.description,
    rating: p.rating,
    reviews: p.user_ratings_total || p.reviews || 0
  }));

  // ✅ PHASE 4: Cache AI match by intent + placeIds hash
  const placeIdsHash = inputPlaces.map(p => p.id).sort().join(',');
  const cacheKey = `ai_match:${searchIntent}:${placeIdsHash}`;

  const cached = await getAIMatchCache(cacheKey);
  if (cached) {
    console.log(`${logPrefix} ✨ [AI CACHE] Found matches for ${inputPlaces.length} places`);
    return cached;
  }

  const prompt = `Bạn là "Food Soulmate" - chuyên gia gợi ý quán ăn cho người Việt.

User đang tìm: "${searchIntent}"

Danh sách ${inputPlaces.length} quán ăn THỰC TẾ gần user:
${JSON.stringify(inputPlaces, null, 2)}

NHIỆM VỤ:
1. ĐÁNH GIÁ mức độ phù hợp của MỖI quán với user (điểm 0-100):
   - 90-100: Hoàn hảo, match tất cả yêu cầu
   - 70-89: Rất tốt, match hầu hết yêu cầu
   - 50-69: Tạm được, match một số yêu cầu
   - 0-49: Không phù hợp

2. GIỮ LẠI các quán có điểm ≥ 40:
   - 90-100: Hoàn hảo cho buổi hẹn
   - 70-89: Rất phù hợp
   - 50-69: Khá ổn, đáng thử
   - 40-49: Có thể cân nhắc
   - MỤC TIÊU: Trả về 15-25 quán để user có nhiều lựa chọn
   - Ưu tiên VARIETY (đa dạng món, giá, phong cách) hơn là chỉ giữ quán "hoàn hảo"

3. SẮP XẾP theo điểm từ cao xuống thấp

4. Với mỗi quán được chọn:
   - Gợi ý món ăn PHÙ HỢP với ngữ cảnh user (đặc biệt là budget)
   - Viết mô tả NGẮN GỌN (1 câu) giải thích TẠI SAO phù hợp
   - Ước lượng giá CHÍNH XÁC dựa trên rating và tên quán

TIÊU CHÍ ĐÁNH GIÁ (theo thứ tự ưu tiên):
1. MEAL TIME / LOẠI MÓN:
   - "Bữa sáng" → phở, bánh mì, xôi, cháo...
   - "Bữa trưa" → cơm, bún, mì, bánh mì...
   - "Bữa tối" → cơm, lẩu, nướng, món Âu...
   - "Xế chiều" → cafe, trà sữa, ăn vặt...
   - QUAN TRỌNG: Đây là yếu tố tiên quyết để giữ quán lại.

2. NGOẠI CẢNH (Occasion/Mood):
   - "Hẹn hò" → không gian đẹp, lãng mạn
   - "Gia đình" → rộng rãi, đa dạng món
   - "Vui vẻ" → không gian sôi động
   - "Thư giãn" → yên tĩnh, thoải mái

3. BUDGET:
   - "Bình dân" → ~20-80k
   - "Trung bình" → ~80-200k
   - "Cao cấp" → ~200k+
   - Ghi chú: Nếu budget không khớp hoàn toàn nhưng món ăn cực kỳ đúng vibe, hãy chấm điểm 50-60 thay vì loại bỏ.

VÍ DỤ ĐÁNH GIÁ:
User: "Bữa trưa + Bình dân + Hẹn hò"
Quán A: "Cơm Tấm Sài Gòn" (rating 4.5) → Score: 95 (Đúng món, đúng giá)
Quán B: "Nhà Hàng Buffet" (rating 4.8) → Score: 55 (Đúng bữa trưa/hẹn hò nhưng hơi đắt)

QUY TẮC BẮT BUỘC:
- KHÔNG thay đổi placeId
- KHÔNG tự ý thêm quán ngoài danh sách
- CÓ THỂ loại bỏ quán hoàn toàn không liên quan (score < 40)
- Trả về tối đa danh sách đã match.
- TRẢ VỀ JSON ARRAY theo schema. KHÔNG giải thích.
`;

  try {
    const startTime = Date.now();
    console.log(`${logPrefix} 🧠 [AI MATCH] Starting Gemini generation for ${inputPlaces.length} candidates...`);

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: matchSchema,
      },
    });

    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    console.log(`${logPrefix} ✅ [AI MATCH] Gemini responded in ${duration}s`);

    const result: GeminiMatchResult[] = JSON.parse(response.text || "[]");

    // Filter by relevance score (lowered to 40 for better variety in dating search)
    const MIN_RELEVANCE_SCORE = 40;
    const filteredResults = result.filter(r => r.relevanceScore >= MIN_RELEVANCE_SCORE);

    // Sort by relevance score (highest first)
    const sortedResults = filteredResults.sort((a, b) => b.relevanceScore - a.relevanceScore);

    console.log(`${logPrefix} 🎯 [AI FILTER] ${result.length} total → ${sortedResults.length} relevant (score ≥ ${MIN_RELEVANCE_SCORE})`);
    if (sortedResults.length > 0) {
      console.log(`${logPrefix} 📊 [AI SCORES] Range: ${sortedResults[0].relevanceScore} - ${sortedResults[sortedResults.length - 1].relevanceScore}`);
    }

    // Save to cache
    if (sortedResults.length > 0) {
      await saveAIMatchCache(cacheKey, sortedResults);
    }

    return sortedResults;
  } catch (error) {
    console.error(`${logPrefix} ❌ Place Matching Error:`, error);
    return [];
  }
};

// ========================
// Search by Keyword
// ========================
export const searchByKeyword = async (
  keyword: string,
  userLat: number,
  userLng: number,
  searchRadius: number = 5,
  onPartialResults?: (results: ExploreResult[]) => void,
  excludedIds: string[] = [] // NEW
): Promise<ExploreResult[]> => {
  if (!API_KEY) throw new Error("Chưa cấu hình Gemini API Key");

  const requestId = Math.random().toString(36).substring(7);
  const logPrefix = `[${requestId}]`;
  const overallStartTime = Date.now();
  console.log(`${logPrefix} 🔍 [EXPLORE] Searching for: "${keyword}" within ${searchRadius}km`);

  // Step 0: Check cache for name matches FIRST (Priority)
  const nameMatches = await searchRestaurantsByName(keyword, userLat, userLng, searchRadius);
  if (nameMatches.length > 0) {
    console.log(`${logPrefix} ✅ [CACHE HIT] Found ${nameMatches.length} restaurantes matching name "${keyword}"`);
    const cachedPlaces = nameMatches.map(r => ({
      place_id: r.placeId,
      name: r.name,
      address: r.address,
      description: r.address,
      geometry: { location: { lat: r.lat, lng: r.lng } },
      rating: r.rating,
      user_ratings_total: r.reviewCount,
      thumbnail: r.photoReference,
      open_now: r.openNow,
      price: r.priceRange,
    }));

    if (onPartialResults) {
      hydrateRawPlaces(cachedPlaces.slice(0, 10), userLat, userLng, keyword)
        .then(onPartialResults)
        .catch(e => console.error("Cache name match fast hydrate error", e));
    }
  }

  // Step 1: Keywords
  const smartKeywords = await generateSearchKeywords(keyword);

  // Step 2: Track-Asia
  const radius = searchRadius * 1000;
  const searchPromises = smartKeywords.map(kw => searchNearbyRestaurants(userLat, userLng, radius, kw));
  const multiResults = await Promise.all(searchPromises);

  const uniqueMap = new Map();
  multiResults.flat().forEach(place => {
    if (place?.place_id && !uniqueMap.has(place.place_id)) {
      uniqueMap.set(place.place_id, place);
    }
  });

  const rawPlacesFromAPI = Array.from(uniqueMap.values());
  const allRawPlaces = [
    ...nameMatches.map(r => ({
      place_id: r.placeId, name: r.name, address: r.address,
      geometry: { location: { lat: r.lat, lng: r.lng } },
      rating: r.rating, user_ratings_total: r.reviewCount,
      thumbnail: r.photoReference, open_now: r.openNow, price: r.priceRange,
    })),
    ...rawPlacesFromAPI.filter(ap => !nameMatches.some(nm => nm.placeId === ap.place_id))
  ];

  if (allRawPlaces.length === 0) return [];

  // ✅ STEP: SAVE ALL to cache first (including closed ones)
  const tags = [normalizeTag(keyword)];
  await Promise.all(allRawPlaces.filter(p => p.place_id).map(place => saveRestaurant({
    placeId: place.place_id,
    name: place.title || place.name,
    address: place.address || place.vicinity || '',
    lat: place.gps_coordinates?.latitude || place.geometry?.location?.lat,
    lng: place.gps_coordinates?.longitude || place.geometry?.location?.lng,
    rating: place.rating,
    reviewCount: place.reviews || place.user_ratings_total,
    photoReference: place.thumbnail,
    openNow: place.open_state === "Open" || place.open_now,
    priceRange: place.price || "",
    tags,
  })));

  // ✅ STEP: STRICT FILTER - Only restaurants that are definitely OPEN
  const onlyOpenPlaces = allRawPlaces.filter(p => p.open_now === true);

  if (onlyOpenPlaces.length === 0) {
    console.log(`${logPrefix} ⚠️ [EXPLORE] No open restaurants found for "${keyword}".`);
    return [];
  }

  const sortedByQuality = onlyOpenPlaces.sort((a, b) => {
    const tierA = calculateTier(a.rating || 0, a.user_ratings_total || 0) || 99;
    const tierB = calculateTier(b.rating || 0, b.user_ratings_total || 0) || 99;
    if (tierA !== tierB) return tierA - tierB;
    return (b.rating || 0) - (a.rating || 0);
  });

  // ✅ PHASE 2: Filter by distance AND excludedIds BEFORE calling AI
  const availablePool = sortedByQuality.filter(p => !excludedIds.includes(p.place_id));

  const inRadius = availablePool.filter(p => {
    const lat = p.geometry?.location?.lat || p.gps_coordinates?.latitude;
    const lng = p.geometry?.location?.lng || p.gps_coordinates?.longitude;
    if (!lat || !lng) return true; // Keep if no coords (will be hydrate-filtered anyway)
    const dist = calculateDistance(userLat, userLng, lat, lng);
    return dist <= searchRadius;
  });

  if (onPartialResults) {
    // Fast hydrate only the top 8 in-radius for UX
    hydrateRawPlaces(inRadius.slice(0, 8), userLat, userLng, keyword)
      .then(r => r.length > 0 && onPartialResults(r));
  }

  // Step 3: AI
  console.log(`${logPrefix} 🧠 [EXPLORE] AI matching places with user intent...`);
  const aiMatchStart = Date.now();

  // 🎲 Stratified sampling for better variety
  const tier1 = inRadius.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 1);
  const tier2 = inRadius.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 2);
  const tier3 = inRadius.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 3);
  const others = inRadius.filter(p => !calculateTier(p.rating || 0, p.user_ratings_total || 0));

  const shuffleTier1 = [...tier1].sort(() => 0.5 - Math.random());
  const shuffleTier2 = [...tier2].sort(() => 0.5 - Math.random());
  const shuffleTier3 = [...tier3].sort(() => 0.5 - Math.random());
  const shuffleOthers = [...others].sort(() => 0.5 - Math.random());

  const TARGET_CANDIDATES = 50; // Increased from 20 to 50 for better variety
  let selected: any[] = [];

  const fromT1 = Math.min(20, shuffleTier1.length); // Increased from 10 to 20
  selected.push(...shuffleTier1.slice(0, fromT1));

  const remainingAfterT1 = TARGET_CANDIDATES - selected.length;
  const fromT2 = Math.min(Math.max(15, remainingAfterT1 - 15), shuffleTier2.length); // Increased from 6
  selected.push(...shuffleTier2.slice(0, fromT2));

  const remainingAfterT2 = TARGET_CANDIDATES - selected.length;
  const fromT3 = Math.min(Math.max(10, remainingAfterT2 - 5), shuffleTier3.length); // Increased from 3
  selected.push(...shuffleTier3.slice(0, fromT3));

  const remainingAfterT3 = TARGET_CANDIDATES - selected.length;
  const fromOthers = Math.min(remainingAfterT3, shuffleOthers.length);
  selected.push(...shuffleOthers.slice(0, fromOthers));

  console.log(`${logPrefix} 🎲 [SAMPLING] Selected: ${fromT1}T1 + ${fromT2}T2 + ${fromT3}T3 + ${fromOthers}O = ${selected.length}/${TARGET_CANDIDATES} total`);

  const matches = await matchPlacesWithIntent(keyword, selected, requestId);
  const aiMatchDuration = ((Date.now() - aiMatchStart) / 1000).toFixed(2);

  if (matches.length === 0) {
    console.log(`${logPrefix} ⚠️ [EXPLORE] AI matching failed (took ${aiMatchDuration}s)`);
    const rawResults = await hydrateRawPlaces(sortedByQuality.slice(0, 8), userLat, userLng, keyword);
    return rawResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);
  }

  console.log(`${logPrefix} ✨ [EXPLORE] AI matched ${matches.length} places in ${aiMatchDuration}s`);

  // Step 4: Hydrate
  const hydratedResults = await hydrateMatchedPlaces(matches, onlyOpenPlaces, userLat, userLng);
  const filteredResults = hydratedResults; // already filtered by distance in PHASE 2

  const overallEndTime = Date.now();
  const totalDuration = ((overallEndTime - overallStartTime) / 1000).toFixed(2);
  console.log(`${logPrefix} 🏁 [EXPLORE] Total searchByKeyword time: ${totalDuration}s`);

  return filteredResults;
};

// ========================
// Search by Category
// ========================
export const searchByCategory = async (
  category: CategoryItem,
  userLat: number,
  userLng: number,
  searchRadius: number = 5,
  onPartialResults?: (results: ExploreResult[]) => void,
  excludedIds: string[] = [] // NEW
): Promise<ExploreResult[]> => {
  if (!API_KEY) throw new Error("Chưa cấu hình Gemini API Key");

  const requestId = Math.random().toString(36).substring(7);
  const logPrefix = `[${requestId}]`;
  const overallStartTime = Date.now();
  console.log(`${logPrefix} 📂 [EXPLORE] Category search: "${category.name}" within ${searchRadius}km`);

  const baseCategory = category.name.split(' + ')[0] || category.name;
  const cacheKey = `${userLat.toFixed(3)}_${userLng.toFixed(3)}_${category.id}_${searchRadius}`;

  if (inFlightRequests.has(cacheKey)) return inFlightRequests.get(cacheKey)!;

  const searchPromise = (async () => {
    try {
      const MIN_CACHED_RESULTS = 36;
      console.log(`🔍 [EXPLORE] Checking cache for category: "${baseCategory}"`);
      const cachedPlaces = await getRestaurantsByLocation(userLat, userLng, searchRadius);
      const normalizedBase = normalizeTag(baseCategory);
      const tagMatches = cachedPlaces.filter(r =>
        r.tags?.some(tag => tag.toLowerCase() === normalizedBase.toLowerCase())
      );

      let rawPlaces: any[] = [];
      if (tagMatches.length >= MIN_CACHED_RESULTS) {
        console.log(`✅ [CACHE HIT] Found ${tagMatches.length} results for "${baseCategory}"`);
        rawPlaces = tagMatches.map(r => ({
          place_id: r.placeId, name: r.name, address: r.address,
          geometry: { location: { lat: r.lat, lng: r.lng } },
          rating: r.rating, user_ratings_total: r.reviewCount,
          thumbnail: r.photoReference, open_now: r.openNow, price: r.priceRange,
        }));
      } else {
        console.log(`🌐 [EXPLORE] Cache low (${tagMatches.length}), fetching from API...`);
        const searchInput = `${category.name}${category.prompt ? `: ${category.prompt}` : ''}`;
        const smartKeywords = await generateSearchKeywords(searchInput);
        console.log(`💡 [EXPLORE] Smart keywords for category: ${smartKeywords.join(", ")}`);

        const radius = searchRadius * 1000;
        const searchPromises = smartKeywords.map(kw => searchNearbyRestaurants(userLat, userLng, radius, kw));
        const multiResults = await Promise.all(searchPromises);

        const uniqueMap = new Map();
        multiResults.flat().forEach(place => {
          if (place?.place_id && !uniqueMap.has(place.place_id)) {
            uniqueMap.set(place.place_id, place);
          }
        });
        rawPlaces = Array.from(uniqueMap.values());

        const allCategoryTags = category.name.split(' + ').map(t => normalizeTag(t.trim()));

        console.log(`💾 [EXPLORE] Found ${rawPlaces.length} raw candidates, saving to cache...`);
        await Promise.all(rawPlaces.filter(p => p.place_id).map(place => saveRestaurant({
          placeId: place.place_id,
          name: place.title || place.name,
          address: place.address || place.vicinity || '',
          lat: place.gps_coordinates?.latitude || place.geometry?.location?.lat,
          lng: place.gps_coordinates?.longitude || place.geometry?.location?.lng,
          rating: place.rating,
          reviewCount: place.reviews || place.user_ratings_total,
          photoReference: place.thumbnail,
          openNow: place.open_state === "Open" || place.open_now,
          priceRange: place.price || "",
          tags: allCategoryTags,
        })));
      }

      if (onPartialResults && rawPlaces.length > 0) {
        const sortedFast = [...rawPlaces].sort((a, b) => (b.rating || 0) - (a.rating || 0));
        hydrateRawPlaces(sortedFast.slice(0, 8), userLat, userLng, baseCategory).then(r => r.length > 0 && onPartialResults(r));
      }

      if (rawPlaces.length === 0) return [];

      // ✅ STEP: STRICT FILTER - Only restaurants that are definitely OPEN
      const onlyOpenPlaces = rawPlaces.filter(p => p.open_now === true);

      if (onlyOpenPlaces.length === 0) {
        console.log(`${logPrefix} ⚠️ [EXPLORE] No open restaurants found for category "${category.name}".`);
        return [];
      }

      // ✅ PHASE 2: Filter by distance AND excludedIds BEFORE calling AI
      const availablePool = onlyOpenPlaces.filter(p => !excludedIds.includes(p.place_id));

      const inRadius = availablePool.filter(p => {
        const lat = p.geometry?.location?.lat || p.gps_coordinates?.latitude;
        const lng = p.geometry?.location?.lng || p.gps_coordinates?.longitude;
        if (!lat || !lng) return true;
        const dist = calculateDistance(userLat, userLng, lat, lng);
        return dist <= searchRadius;
      });

      const sortedByQuality = inRadius.sort((a, b) => {
        const tierA = calculateTier(a.rating || 0, a.user_ratings_total || 0) || 99;
        const tierB = calculateTier(b.rating || 0, b.user_ratings_total || 0) || 99;
        if (tierA !== tierB) return tierA - tierB;
        return (b.rating || 0) - (a.rating || 0);
      });

      if (onPartialResults && sortedByQuality.length > 0) {
        hydrateRawPlaces(sortedByQuality.slice(0, 8), userLat, userLng, baseCategory).then(r => r.length > 0 && onPartialResults(r));
      }

      console.log(`${logPrefix} 🧠 [EXPLORE] AI matching places with category context...`);
      const aiMatchStart = Date.now();
      const moodContext = `${category.name}: ${category.prompt}`;

      // 🎲 IMPROVED: Stratified sampling for better variety
      // Mix different quality tiers instead of just randomizing top tier
      const tier1 = sortedByQuality.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 1);
      const tier2 = sortedByQuality.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 2);
      const tier3 = sortedByQuality.filter(p => calculateTier(p.rating || 0, p.user_ratings_total || 0) === 3);
      const others = sortedByQuality.filter(p => !calculateTier(p.rating || 0, p.user_ratings_total || 0));

      console.log(`${logPrefix} 📊 [TIER DISTRIBUTION] Total: ${sortedByQuality.length} | T1: ${tier1.length}, T2: ${tier2.length}, T3: ${tier3.length}, Others: ${others.length}`);

      // Check if we have enough variety in cache
      const totalAvailable = tier1.length + tier2.length + tier3.length + others.length;
      if (totalAvailable < 20) {
        console.log(`${logPrefix} ⚠️ [LOW CACHE] Only ${totalAvailable} places available, may need to fetch from API`);
      }

      // Shuffle each tier
      const shuffleTier1 = [...tier1].sort(() => 0.5 - Math.random());
      const shuffleTier2 = [...tier2].sort(() => 0.5 - Math.random());
      const shuffleTier3 = [...tier3].sort(() => 0.5 - Math.random());
      const shuffleOthers = [...others].sort(() => 0.5 - Math.random());

      // IMPROVED: Adaptive sampling - fill up to 20 by taking more from lower tiers if needed
      const TARGET_CANDIDATES = 50; // Increased from 20 to 50 for better variety
      let selected: any[] = [];

      // Take from Tier 1 (target: 20, but take what's available)
      const fromT1 = Math.min(20, shuffleTier1.length); // Increased from 10 to 20
      selected.push(...shuffleTier1.slice(0, fromT1));

      // Take from Tier 2 (target: 15, but take more if T1 was short)
      const remainingAfterT1 = TARGET_CANDIDATES - selected.length;
      const fromT2 = Math.min(Math.max(15, remainingAfterT1 - 15), shuffleTier2.length); // Increased from 6
      selected.push(...shuffleTier2.slice(0, fromT2));

      // Take from Tier 3 (target: 10, but take more if still short)
      const remainingAfterT2 = TARGET_CANDIDATES - selected.length;
      const fromT3 = Math.min(Math.max(10, remainingAfterT2 - 5), shuffleTier3.length); // Increased from 3
      selected.push(...shuffleTier3.slice(0, fromT3));

      // Take from Others (fill remaining to reach 50)
      const remainingAfterT3 = TARGET_CANDIDATES - selected.length;
      const fromOthers = Math.min(remainingAfterT3, shuffleOthers.length);
      selected.push(...shuffleOthers.slice(0, fromOthers));

      console.log(`${logPrefix} 🎲 [SAMPLING] Selected: ${fromT1}T1 + ${fromT2}T2 + ${fromT3}T3 + ${fromOthers}O = ${selected.length}/${TARGET_CANDIDATES} total`);

      const matches = await matchPlacesWithIntent(moodContext, selected, requestId);
      const aiMatchDuration = ((Date.now() - aiMatchStart) / 1000).toFixed(2);

      if (matches.length === 0) {
        console.log(`⚠️ [EXPLORE] AI matching failed (took ${aiMatchDuration}s)`);
        const rawResults = await hydrateRawPlaces(sortedByQuality.slice(0, 10), userLat, userLng, category.prompt);
        return rawResults; // already filtered by distance
      }

      console.log(`✨ [EXPLORE] AI matched ${matches.length} places in ${aiMatchDuration}s`);
      const hydratedResults = await hydrateMatchedPlaces(matches, onlyOpenPlaces, userLat, userLng);
      const final_results = hydratedResults.filter(r => r.distance >= 0 && r.distance <= searchRadius);

      const overallEndTime = Date.now();
      const totalDuration = ((overallEndTime - overallStartTime) / 1000).toFixed(2);
      console.log(`🏁 [EXPLORE] Total searchByCategory time: ${totalDuration}s`);

      return final_results;
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, searchPromise);
  return searchPromise;
};

// ========================
// Search by Tags
// ========================
export const searchByTags = async (
  tagStrs: string[],
  userLat: number,
  userLng: number,
  searchRadius: number = 5
): Promise<ExploreResult[]> => {
  console.log(`🔍 [EXPLORE] Search by tags: [${tagStrs.join(', ')}]`);
  const radius = searchRadius * 1000;
  const searchPromises = tagStrs.map(tag => searchNearbyRestaurants(userLat, userLng, radius, tag));
  const multiResults = await Promise.all(searchPromises);

  const uniqueMap = new Map();
  multiResults.flat().forEach(place => {
    if (place?.place_id && !uniqueMap.has(place.place_id)) uniqueMap.set(place.place_id, place);
  });

  const rawPlaces = Array.from(uniqueMap.values());
  const sorted = rawPlaces.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  return hydrateRawPlaces(sorted.slice(0, 20), userLat, userLng, tagStrs.join(' '));
};

// ========================
// Hydrate Helpers
// ========================
const hydrateMatchedPlaces = async (
  matches: GeminiMatchResult[],
  originalPlaces: any[],
  userLat: number,
  userLng: number
): Promise<ExploreResult[]> => {
  console.log("🚀 [HYDRATE] Processing matched places...");

  // Parallel track for all places
  const results = await Promise.all(matches.map(async (match, index) => {
    const originalPlace = originalPlaces.find(p => p.place_id === match.placeId);
    if (!originalPlace) return null;

    const lat = originalPlace.geometry?.location?.lat || originalPlace.gps_coordinates?.latitude || 0;
    const lng = originalPlace.geometry?.location?.lng || originalPlace.gps_coordinates?.longitude || 0;
    const restaurantName = originalPlace.name || originalPlace.title || "Nhà hàng";

    // 🏎 PHASE 5: Fast photo path
    let photoUrl: string = PLACEHOLDER_RESTAURANT_IMAGE;
    let needsUnsplashFallback = false;

    try {
      if (originalPlace.thumbnail && originalPlace.thumbnail.startsWith('http')) {
        photoUrl = getHighQualityUrl(originalPlace.thumbnail) || originalPlace.thumbnail;
      } else {
        const details = await getPlaceDetail(originalPlace.place_id);
        if (details?.photos?.length > 0) {
          // Google Maps API: photos array already contains full URLs
          photoUrl = details.photos[0]; // Already a full URL from getGooglePhotoUrl()
          console.log(`📸 [EXPLORE] Found photo for: "${restaurantName}"`);
        } else if (originalPlace.thumbnail) {
          photoUrl = originalPlace.thumbnail;
        } else {
          needsUnsplashFallback = true;
        }
      }
    } catch (err) {
      needsUnsplashFallback = true;
    }

    // 🕒 NON-BLOCKING ENRICHMENT: If we still need a photo, return placeholder and let UI/Cache handle it later
    // In a real app, you might start the Unsplash fetch in the background but NOT await it here.
    if (needsUnsplashFallback) {
      // For simplicity in this implementation, we'll return placeholder
      // and update the cache with Unsplash image in the background.
      getUnsplashImage(match.dishRecommendation).then(url => {
        // We could emit an event or update some state here if needed
      }).catch(() => { });
    }

    return {
      id: `explore-${Date.now()}-${index}-${originalPlace.place_id}`,
      dishName: match.dishRecommendation,
      restaurantName,
      address: originalPlace.address || originalPlace.vicinity || "Địa chỉ chưa xác định",
      lat, lng,
      distance: lat && lng ? calculateDistance(userLat, userLng, lat, lng) : 0,
      photoUrl,
      rating: originalPlace.rating || 0,
      priceRange: match.priceRange,
      description: match.description,
      placeId: originalPlace.place_id,
      googleMapsUrl: getMapsURL(lat, lng, restaurantName),
      openNow: originalPlace.open_now,
      reviewCount: originalPlace.reviews || originalPlace.user_ratings_total,
      tier: calculateTier(originalPlace.rating || 0, originalPlace.user_ratings_total || 0),
    } as ExploreResult;
  }));
  return results.filter((r): r is ExploreResult => r !== null);
};

const hydrateRawPlaces = async (
  places: any[],
  userLat: number,
  userLng: number,
  searchTerm: string
): Promise<ExploreResult[]> => {
  console.log("🚀 [HYDRATE] Processing raw places as fallback...");
  const results = await Promise.all(places.map(async (place, index) => {
    try {
      const lat = place.geometry?.location?.lat || 0;
      const lng = place.geometry?.location?.lng || 0;
      const name = place.name || place.title || "Nhà hàng";

      // 🏎 PHASE 5: Faster photo logic for fallback
      let photoUrl: string = PLACEHOLDER_RESTAURANT_IMAGE;
      let needsUnsplashFallback = false;

      if (place.thumbnail && place.thumbnail.startsWith('http')) {
        photoUrl = getHighQualityUrl(place.thumbnail) || place.thumbnail;
      } else {
        try {
          const details = await getPlaceDetail(place.place_id);
          if (details?.photos?.length > 0) {
            // Google Maps API: photos array already contains full URLs
            photoUrl = details.photos[0]; // Already a full URL from getGooglePhotoUrl()
            console.log(`📸 [EXPLORE FALLBACK] Found photo for: "${name}"`);
          } else {
            needsUnsplashFallback = true;
          }
        } catch (err) {
          needsUnsplashFallback = true;
        }
      }

      if (needsUnsplashFallback) {
        getUnsplashImage(searchTerm).then(() => { }).catch(() => { });
      }

      return {
        id: `explore-${Date.now()}-${index}-${place.place_id}`,
        dishName: name,
        restaurantName: name,
        address: place.vicinity || place.address || "Địa chỉ chưa xác định",
        lat, lng,
        distance: lat && lng ? calculateDistance(userLat, userLng, lat, lng) : 0,
        photoUrl,
        rating: place.rating || 0,
        priceRange: "Tùy món",
        description: `Quán ${name} được đánh giá ${place.rating || "N/A"} sao`,
        placeId: place.place_id,
        googleMapsUrl: getMapsURL(lat, lng, name),
        openNow: place.open_now,
        reviewCount: place.user_ratings_total || place.reviews,
        tier: calculateTier(place.rating || 0, place.user_ratings_total || 0),
      } as ExploreResult;
    } catch (error) { return null; }
  }));
  return results.filter((r): r is ExploreResult => r !== null);
};

// ========================
// Cache Helpers
// ========================
export const appendToCacheExplore = async (
  lat: number,
  lng: number,
  searchTerm: string,
  _radius: number,
  results: ExploreResult[]
): Promise<void> => {
  try {
    const tags = [normalizeTag(searchTerm)];
    const mapped = results.map(r => ({
      ...r, restaurant: r.restaurantName, reason: r.description,
      suggestedActivity: '', keywords: { grab: '', tiktok: '' }
    }));
    await appendToSearchCache(lat, lng, tags, mapped as any);
  } catch (err) { }
};

export const clearExploreCache = async () => {
  // Logic to clear explore cache if needed
};

export const getExploreCacheStats = async () => {
  return { count: 0 };
};
