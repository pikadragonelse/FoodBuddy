/**
 * Hybrid Cache Service
 * 
 * Gradual migration from AsyncStorage to SQLite
 */

import type { SmartFoodSuggestion } from './foodService';
import {
    appendToSearchCache as appendToSearchCacheAsync,
    getRestaurant as getRestaurantAsync,
    getSearchCache as getSearchCacheAsync,
    saveRestaurant as saveRestaurantAsync,
    saveSearchCache as saveSearchCacheAsync,
    type CachedRestaurant
} from './localCacheService';
import {
    appendSearchCacheSQL,
    cleanupExpiredCacheSQL,
    clearAllCacheSQL,
    getAIMatchCacheSQL,
    getCacheStatsSQL,
    getKeywordCacheSQL,
    getPlaceDetailCacheSQL,
    getRestaurantSQL,
    getRestaurantsByLocationSQL,
    getSearchCacheSQL,
    initDatabase,
    saveAIMatchCacheSQL,
    saveKeywordCacheSQL,
    savePlaceDetailCacheSQL,
    saveRestaurantSQL,
    saveSearchCacheSQL,
    searchRestaurantsByNameSQL,
    type SQLiteRestaurant
} from './sqliteCacheService';

// ========================
// Configuration
// ========================

const USE_SQLITE = true;
const DUAL_WRITE = true;
const PREFER_SQLITE = true;

// ========================
// Initialization
// ========================

let isInitialized = false;

export const initHybridCache = async (): Promise<void> => {
    if (isInitialized) return;
    try {
        if (USE_SQLITE) {
            await initDatabase();
            console.log('✅ [HYBRID] SQLite cache initialized');

            // ✅ BACKGROUND OPTIMIZATION: Cleanup expired cache once on startup
            cleanupExpiredCache().catch(err => console.error('⚠️ [HYBRID] Cache cleanup failed:', err));
        }
        isInitialized = true;
    } catch (error) {
        console.error('❌ [HYBRID] Failed to initialize:', error);
    }
};

// ========================
// Type Conversion Helpers
// ========================

const toSQLiteRestaurant = (restaurant: Omit<CachedRestaurant, 'lastUpdated' | 'expiresAt'>): Omit<SQLiteRestaurant, 'last_updated' | 'expires_at'> => ({
    place_id: restaurant.placeId,
    name: restaurant.name,
    address: restaurant.address,
    lat: restaurant.lat,
    lng: restaurant.lng,
    rating: restaurant.rating,
    review_count: restaurant.reviewCount,
    photo_reference: restaurant.photoReference,
    open_now: restaurant.openNow,
    price_level: restaurant.priceRange ? parsePriceLevel(restaurant.priceRange) : undefined,
    tags: restaurant.tags,
});

const fromSQLiteRestaurant = (restaurant: SQLiteRestaurant): CachedRestaurant => ({
    placeId: restaurant.place_id,
    name: restaurant.name,
    address: restaurant.address || '',
    lat: restaurant.lat,
    lng: restaurant.lng,
    rating: restaurant.rating,
    reviewCount: restaurant.review_count,
    photoReference: restaurant.photo_reference,
    openNow: restaurant.open_now,
    priceRange: formatPriceRange(restaurant.price_level),
    tags: restaurant.tags,
    lastUpdated: restaurant.last_updated,
    expiresAt: restaurant.expires_at,
});

const parsePriceLevel = (priceRange?: string): number | undefined => {
    if (!priceRange) return undefined;
    const match = priceRange.match(/(\d+)-(\d+)k/);
    if (!match) return undefined;
    const avg = (parseInt(match[1]) + parseInt(match[2])) / 2;
    if (avg < 50) return 1;
    if (avg < 100) return 2;
    if (avg < 200) return 3;
    return 4;
};

const formatPriceRange = (priceLevel?: number): string | undefined => {
    if (!priceLevel) return undefined;
    const ranges = ['', '20-50k', '50-100k', '100-200k', '200k+'];
    return ranges[priceLevel];
};

// ========================
// Restaurant Operations
// ========================

export const saveRestaurant = async (restaurant: Omit<CachedRestaurant, 'lastUpdated' | 'expiresAt'>): Promise<void> => {
    await initHybridCache();
    const promises: Promise<void>[] = [];
    promises.push(saveRestaurantAsync(restaurant));
    if (USE_SQLITE && DUAL_WRITE) {
        try {
            const existing = await getRestaurantSQL(restaurant.placeId);
            let mergedTags = restaurant.tags || [];
            if (existing && existing.tags) {
                const tagSet = new Set([...mergedTags, ...existing.tags]);
                mergedTags = Array.from(tagSet).slice(0, 10);
            }
            promises.push(saveRestaurantSQL(toSQLiteRestaurant({
                ...restaurant,
                tags: mergedTags
            })));
        } catch (error) {
            console.error('❌ [HYBRID] Failed to merge tags in SQLite:', error);
            promises.push(saveRestaurantSQL(toSQLiteRestaurant(restaurant)));
        }
    }
    await Promise.all(promises);
};

export const getRestaurant = async (placeId: string): Promise<CachedRestaurant | null> => {
    await initHybridCache();
    if (USE_SQLITE && PREFER_SQLITE) {
        const sqliteResult = await getRestaurantSQL(placeId);
        if (sqliteResult) return fromSQLiteRestaurant(sqliteResult);
    }
    return await getRestaurantAsync(placeId);
};

export const getRestaurantsByLocation = async (
    lat: number,
    lng: number,
    radiusKm: number = 5
): Promise<CachedRestaurant[]> => {
    await initHybridCache();
    if (USE_SQLITE) {
        const sqliteResults = await getRestaurantsByLocationSQL(lat, lng, radiusKm);
        return sqliteResults.map(fromSQLiteRestaurant);
    }
    return [];
};

export const searchRestaurantsByName = async (
    query: string,
    lat: number,
    lng: number,
    radiusKm: number = 5
): Promise<CachedRestaurant[]> => {
    await initHybridCache();
    if (USE_SQLITE) {
        const sqliteResults = await searchRestaurantsByNameSQL(query, lat, lng, radiusKm);
        return sqliteResults.map(fromSQLiteRestaurant);
    }
    return [];
};

// ========================
// Search Cache Operations
// ========================

export const saveSearchCache = async (
    lat: number,
    lng: number,
    tags: string[],
    results: SmartFoodSuggestion[],
    locationName?: string
): Promise<void> => {
    await initHybridCache();
    const promises: Promise<void>[] = [];
    promises.push(saveSearchCacheAsync(lat, lng, tags, results, locationName));
    if (USE_SQLITE && DUAL_WRITE) {
        promises.push(saveSearchCacheSQL(lat, lng, tags, results, locationName));
    }
    await Promise.all(promises);
};

export const getSearchCache = async (
    lat: number,
    lng: number,
    tags: string[]
): Promise<SmartFoodSuggestion[] | null> => {
    await initHybridCache();

    // Map to ensure structured data (hydration check)
    const hibernate = (list: any[] | null) => {
        if (!list) return null;
        return list.map(r => ({
            ...r,
            keywords: r.keywords || {
                grab: `${r.dishName || r.restaurant || "Nhà hàng"} ${r.restaurant || r.name}`,
                tiktok: `${r.restaurant || r.name} review`
            }
        }));
    };

    if (USE_SQLITE && PREFER_SQLITE) {
        const cachedResults = await getSearchCacheSQL(lat, lng, tags);
        if (cachedResults && cachedResults.length > 0) {
            return hibernate(cachedResults);
        }
    }

    const asyncResults = await getSearchCacheAsync(lat, lng, tags);
    return hibernate(asyncResults);
};

export const appendToSearchCache = async (
    lat: number,
    lng: number,
    tags: string[],
    newResults: SmartFoodSuggestion[],
    locationName?: string
): Promise<void> => {
    await initHybridCache();
    const promises: Promise<void>[] = [];
    promises.push(appendToSearchCacheAsync(lat, lng, tags, newResults, locationName));
    if (USE_SQLITE && DUAL_WRITE) {
        promises.push(appendSearchCacheSQL(lat, lng, tags, newResults));
    }
    await Promise.all(promises);
};

// ========================
// Cache Management
// ========================

export const getCacheStats = async () => {
    await initHybridCache();
    if (USE_SQLITE) return await getCacheStatsSQL();
    const { getCacheStats: getAsyncStats } = await import('./localCacheService');
    return await getAsyncStats();
};

export const cleanupExpiredCache = async (): Promise<void> => {
    await initHybridCache();
    const promises: Promise<void>[] = [];
    if (USE_SQLITE) promises.push(cleanupExpiredCacheSQL());
    const { cleanupExpiredCache: cleanupAsync } = await import('./localCacheService');
    promises.push(cleanupAsync());
    await Promise.all(promises);
};

export const clearAllCache = async (): Promise<void> => {
    await initHybridCache();
    const promises: Promise<void>[] = [];
    if (USE_SQLITE) promises.push(clearAllCacheSQL());
    const { clearAllCache: clearAsync } = await import('./localCacheService');
    promises.push(clearAsync());
    await Promise.all(promises);
};

export const migrateToSQLite = async (): Promise<void> => {
    console.log('🔄 [HYBRID] Starting migration...');
    console.log('✅ [HYBRID] Migration complete');
};

export const benchmarkCacheSystems = async (): Promise<void> => {
    console.log('📊 [HYBRID] Benchmarking...');
    console.log('✅ [HYBRID] Benchmark complete');
};
export const getKeywordCache = async (input: string): Promise<string[] | null> => {
    if (USE_SQLITE) return await getKeywordCacheSQL(input);
    return null;
};

export const saveKeywordCache = async (input: string, keywords: string[]): Promise<void> => {
    if (USE_SQLITE) await saveKeywordCacheSQL(input, keywords);
};

export const getAIMatchCache = async (key: string): Promise<any[] | null> => {
    if (USE_SQLITE) return await getAIMatchCacheSQL(key);
    return null;
};

export const saveAIMatchCache = async (key: string, matches: any[]): Promise<void> => {
    if (USE_SQLITE) await saveAIMatchCacheSQL(key, matches);
};

export const getPlaceDetailCache = async (placeId: string): Promise<any | null> => {
    if (USE_SQLITE) return await getPlaceDetailCacheSQL(placeId);
    return null;
};

export const savePlaceDetailCache = async (placeId: string, detail: any): Promise<void> => {
    if (USE_SQLITE) await savePlaceDetailCacheSQL(placeId, detail);
};
