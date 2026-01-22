import { calculateDistance } from '@/utils/geoUtils';
import { validateEnvironment } from './envService';
import { generateSearchKeywords, matchPlacesWithMood } from './gemini';
import {
  appendToSearchCache,
  getSearchCache,
  saveRestaurant,
  saveSearchCache
} from './hybridCacheService'; // ✅ Use hybrid cache (SQLite + AsyncStorage)
import { getUnsplashImage } from './imageService';
import { getMapsURL, getPlaceDetail, searchNearbyRestaurants } from './trackAsia';

// ✅ Helper: Extract photo reference from URL or return undefined
const extractPhotoReference = (photoUrl?: string): string | undefined => {
  if (!photoUrl) return undefined;
  // If it's already a reference (no http), return as-is
  if (!photoUrl.startsWith('http')) return photoUrl;
  // Extract from Google Maps photo URL
  const match = photoUrl.match(/photoreference=([^&]+)/);
  return match ? match[1] : undefined;
};

// ========================
// Types
// ========================
export interface SmartFoodSuggestion {
  id: string;
  dishName: string; // The recommendation from AI
  reason: string;
  suggestedActivity: string;
  conversationStarter?: string; // New field

  // From Google
  restaurant: string;
  address: string;
  lat: number;
  lng: number;
  distance: number;
  rating?: number;
  reviewCount?: number;
  photoUrl: string;
  placeId: string;
  googleMapsUrl: string;
  openNow?: boolean;
  priceRange?: string; // Add back for FoodCard compatibility

  keywords: {
    grab: string;
    tiktok: string;
  };
}

// Helper: Calculate Quality Tier (1 is best)
const calculateTier = (rating: number, reviewCount: number): number => {
  // Tier 1: Huyền thoại (Ngon & Nổi tiếng)
  if (rating >= 4.3 && reviewCount >= 500) return 1;

  // Tier 2: Hidden Gem (Ngon xuất sắc nhưng ít người biết hơn)
  if (rating >= 4.5 && reviewCount >= 50) return 2;

  // Tier 3: Uy tín (Ăn được, đông khách)
  if (rating >= 4.0 && reviewCount >= 100) return 3;

  // Tier 4: Còn lại
  return 4;
};

// ========================
// SMART FLOW
// ========================
export const getSmartFoodSuggestions = async (
  locationName: string,
  userLat: number,
  userLng: number,
  tags: string[],
  forceRefresh: boolean = false,
  radiusKm: number = 5, // Default radius 5km
  varietyMode: boolean = false,
  excludedIds: string[] = []
): Promise<SmartFoodSuggestion[]> => {
  // ✅ 0. Environment Check
  validateEnvironment();

  console.log(`🚀 [SMART FLOW] ${varietyMode ? 'DISCOVERY MODE' : 'Google-First Discovery'} Starting...`);
  console.log(`📍 Location: ${locationName} `);
  console.log(`🏷️ Tags: ${tags.join(', ')} `);

  let existingIds = new Set<string>(excludedIds);

  if (!forceRefresh && !varietyMode) {
    // Check local cache (location-based)
    const cachedData = await getSearchCache(userLat, userLng, tags);
    if (cachedData) {
      console.log('✅ [SMART FLOW] Returning local cached data.');
      return cachedData;
    }
  } else if (varietyMode) {
    console.log('🔄 [SMART FLOW] Discovery Mode: Fetching existing results to avoid them...');
    const cachedData = await getSearchCache(userLat, userLng, tags);
    if (cachedData) {
      cachedData.forEach(s => existingIds.add(s.placeId));
      console.log(`🚫 [SMART FLOW] Will exclude ${existingIds.size} existing restaurants.`);
    }
  } else {
    console.log('🔄 [SMART FLOW] Cache bypassed (Force Refresh)');
  }

  // 1. AI-Driven Keyword Expansion
  console.log(`🧠 [SMART FLOW] Expanding tags into ${varietyMode ? 'DISCOVERY' : 'smart'} keywords...`);
  const smartKeywords = await generateSearchKeywords(tags, varietyMode);
  console.log(`💡 [SMART FLOW] Optimized keywords: ${smartKeywords.join(', ')}`);

  // 2. Multi-Keyword Search in Track-Asia (Parallel)
  const radius = radiusKm * 1000;
  console.log(`🌐 [SMART FLOW] Searching Track-Asia with multiple keywords within ${radius / 1000}km...`);

  const searchPromises = smartKeywords.map(kw => searchNearbyRestaurants(userLat, userLng, radius, kw));
  const multiLevelResults = await Promise.all(searchPromises);

  // Flatten and Deduplicate by place_id
  const flattenedPlaces = multiLevelResults.flat();
  const uniquePlacesMap = new Map();
  flattenedPlaces.forEach(place => {
    if (place && place.place_id && !uniquePlacesMap.has(place.place_id)) {
      uniquePlacesMap.set(place.place_id, place);
    }
  });

  const rawPlaces = Array.from(uniquePlacesMap.values());

  if (rawPlaces.length === 0) {
    throw new Error('Không tìm thấy quán nào quanh đây. Thử tag khác nhé!');
  }
  console.log(`🔍 [SMART FLOW] Found ${rawPlaces.length} unique places across all keywords.`);

  // Filter out closed restaurants & already seen if in discovery mode
  const openPlaces = rawPlaces.filter(place => {
    if (place.open_now === false) return false;
    if (existingIds.size > 0 && existingIds.has(place.place_id)) return false;
    return true;
  });

  const placesToUse = openPlaces.length > 0 ? openPlaces : rawPlaces;

  if (openPlaces.length === 0) {
    console.warn(`⚠️ [SMART FLOW] No new/open restaurants found among ${rawPlaces.length} results.`);
  } else {
    console.log(`🏪 [SMART FLOW] Filtered to ${openPlaces.length} potential restaurants (Removed ${rawPlaces.length - openPlaces.length} filtered).`);
  }

  // 3. Filter & Storytelling with Gemini (Top 25, Shuffled)
  const moodContext = `${tags.join(', ')} `;
  console.log(`🧠 [SMART FLOW] Asking Gemini to match places with mood: "${moodContext}"`);

  const sortedByQuality = placesToUse.sort((a, b) => {
    const tierA = calculateTier(a.rating || 0, a.user_ratings_total || 0);
    const tierB = calculateTier(b.rating || 0, b.user_ratings_total || 0);
    if (tierA !== tierB) return tierA - tierB;
    return (b.rating || 0) - (a.rating || 0);
  });

  const topQualityPool = sortedByQuality.slice(0, 40);
  const shuffledTopPlaces = topQualityPool.sort(() => 0.5 - Math.random());

  console.log(`🏆 [SMART FLOW] Selected top ${topQualityPool.length} quality places for Gemini processing.`);

  const geminiMatches = await matchPlacesWithMood(moodContext, shuffledTopPlaces.slice(0, 25).map(p => ({
    ...p,
    vicinity: p.vicinity || p.description || p.formatted_address
  })));

  if (!geminiMatches || geminiMatches.length === 0) {
    throw new Error('AI không thể chọn được quán nào phù hợp. Thử lại nha!');
  }
  console.log(`✨[SMART FLOW] Gemini matched ${geminiMatches.length} suggestions.`);

  // 3. Hydrate & Format Results
  const hydrationPromises = geminiMatches.map(async (match, index) => {
    const originalPlace = placesToUse.find(p => p.place_id === match.placeId);
    if (!originalPlace) return null;

    let photoUrl = undefined;

    try {
      const details = await getPlaceDetail(originalPlace.place_id);
      if (details) {
        // Google Maps API: details.photos is already an array of photo URLs
        if (details.photos && details.photos.length > 0) {
          photoUrl = details.photos[0]; // Already a full URL from getGooglePhotoUrl()
          console.log(`📸 Found photo from Place Details for: "${originalPlace.name}"`);
        }
      }
    } catch (err) {
      console.warn("⚠️ Error fetching place details:", err);
    }

    if (!photoUrl) {
      photoUrl = originalPlace.thumbnail;
      if (photoUrl) console.log(`📸 Using thumbnail for: "${originalPlace.name}"`);
    }

    if (!photoUrl) {
      photoUrl = await getUnsplashImage(match.dishRecommendation);
    }

    const suggestion: SmartFoodSuggestion = {
      id: `trackasia-${index}-${originalPlace.place_id}`,
      dishName: match.dishRecommendation,
      reason: match.moodDescription,
      suggestedActivity: match.suggestedActivity,
      conversationStarter: match.conversationStarter,
      restaurant: originalPlace.name || originalPlace.title || "Nhà hàng",
      address: originalPlace.vicinity || originalPlace.address || "Địa chỉ chưa xác định",
      lat: originalPlace.geometry?.location?.lat || 0,
      lng: originalPlace.geometry?.location?.lng || 0,
      distance: parseFloat(calculateDistance(userLat, userLng, originalPlace.geometry?.location?.lat || 0, originalPlace.geometry?.location?.lng || 0)),
      rating: originalPlace.rating || undefined,
      reviewCount: originalPlace.user_ratings_total || originalPlace.reviews || undefined,
      photoUrl,
      placeId: originalPlace.place_id,
      googleMapsUrl: getMapsURL(originalPlace.geometry?.location?.lat || 0, originalPlace.geometry?.location?.lng || 0, originalPlace.name || originalPlace.title || "Nhà hàng"),
      openNow: originalPlace.open_now,
      priceRange: 'Tùy món',
      keywords: {
        grab: `${match.dishRecommendation} ${originalPlace.name}`,
        tiktok: `${originalPlace.name} review`,
      }
    };
    return suggestion;
  });

  const resolvedSuggestions = await Promise.all(hydrationPromises);
  const finalSuggestions = resolvedSuggestions.filter((s): s is SmartFoodSuggestion => s !== null);

  if (finalSuggestions.length === 0) {
    throw new Error('AI không thể chọn được quán nào phù hợp. Thử lại nha!');
  }

  console.log(`✅[SMART FLOW] Done.Found ${finalSuggestions.length} final suggestions.`);

  if (varietyMode) {
    await appendToSearchCache(userLat, userLng, tags, finalSuggestions, locationName);
  } else {
    await saveSearchCache(userLat, userLng, tags, finalSuggestions, locationName);
  }

  await Promise.all(
    finalSuggestions.map(s => saveRestaurant({
      placeId: s.placeId,
      name: s.restaurant,
      address: s.address,
      lat: s.lat,
      lng: s.lng,
      rating: s.rating,
      reviewCount: s.reviewCount,
      photoReference: extractPhotoReference(s.photoUrl),
      openNow: s.openNow,
      priceRange: s.priceRange,
      tags,
    }))
  );

  return finalSuggestions;
};
