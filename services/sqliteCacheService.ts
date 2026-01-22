/**
 * SQLite Cache Service
 * 
 * Production-grade caching using SQLite for:
 * - Restaurant data with spatial indexing
 * - Search results (reference-based)
 * - Fast queries with proper indexes
 * 
 * Benefits over AsyncStorage:
 * - 10-100x faster queries
 * - Spatial indexing for location-based queries
 * - Relational data (no duplication)
 * - Non-blocking async operations
 */

import { CACHE_CONFIG } from '@/constants/config';
import * as SQLite from 'expo-sqlite';

// ========================
// Configuration
// ========================

const DB_NAME = 'foodbuddy_cache.db';
// CACHE_EXPIRY_MS removed in favor of CACHE_CONFIG

// ========================
// Database Initialization
// ========================

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Initialize database and create tables
 */
export const initDatabase = async (): Promise<void> => {
    try {
        // Open database
        db = await SQLite.openDatabaseAsync(DB_NAME);

        console.log('📦 [SQLITE] Database opened');

        // Create restaurants table
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS restaurants (
        place_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        rating REAL,
        review_count INTEGER,
        price_level INTEGER,
        photo_reference TEXT,
        open_now INTEGER,
        tags TEXT,
        last_updated INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

        // Create indexes for fast queries
        await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_restaurants_location 
      ON restaurants(lat, lng);
      
      CREATE INDEX IF NOT EXISTS idx_restaurants_rating 
      ON restaurants(rating DESC);
      
      CREATE INDEX IF NOT EXISTS idx_restaurants_expires 
      ON restaurants(expires_at);
    `);

        // Create search_cache table
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS search_cache (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cache_key TEXT UNIQUE NOT NULL,
        location_lat REAL NOT NULL,
        location_lng REAL NOT NULL,
        location_name TEXT,
        tags TEXT NOT NULL,
        results_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

        // Create indexes for search cache
        await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_search_location 
      ON search_cache(location_lat, location_lng);
      
      CREATE INDEX IF NOT EXISTS idx_search_key 
      ON search_cache(cache_key);
      
      CREATE INDEX IF NOT EXISTS idx_search_expires 
      ON search_cache(expires_at);
    `);

        // Create keyword_cache table
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS keyword_cache (
        input_text TEXT PRIMARY KEY,
        keywords_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

        await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_keyword_expires 
      ON keyword_cache(expires_at);
    `);

        // Create ai_match_cache table
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS ai_match_cache (
        cache_key TEXT PRIMARY KEY,
        results_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

        await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_ai_match_expires 
      ON ai_match_cache(expires_at);
    `);

        // Create place_detail_cache table
        await db.execAsync(`
      CREATE TABLE IF NOT EXISTS place_detail_cache (
        place_id TEXT PRIMARY KEY,
        detail_json TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );
    `);

        await db.execAsync(`
      CREATE INDEX IF NOT EXISTS idx_detail_expires 
      ON place_detail_cache(expires_at);
    `);

        // ✅ Migration: Drop search_cache if old column exists (Simple migration)
        const tableInfo = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(search_cache)`);
        const hasResultsJson = tableInfo.some(col => col.name === 'results_json');
        if (tableInfo.length > 0 && !hasResultsJson) {
            console.log('🔄 [SQLITE] Migrating search_cache table...');
            await db.execAsync(`DROP TABLE search_cache`);
            await db.execAsync(`
          CREATE TABLE search_cache (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cache_key TEXT UNIQUE NOT NULL,
            location_lat REAL NOT NULL,
            location_lng REAL NOT NULL,
            location_name TEXT,
            tags TEXT NOT NULL,
            results_json TEXT NOT NULL,
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL
          );
        `);
        }

        console.log('✅ [SQLITE] Database initialized with tables and indexes');
    } catch (error) {
        console.error('❌ [SQLITE] Failed to initialize database:', error);
        throw error;
    }
};

/**
 * Get database instance (initialize if needed)
 */
const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
    if (!db) {
        await initDatabase();
    }
    return db!;
};

// ========================
// Types
// ========================

export interface SQLiteRestaurant {
    place_id: string;
    name: string;
    address?: string;
    lat: number;
    lng: number;
    rating?: number;
    review_count?: number;
    price_level?: number; // 1-4 (Google's price level)
    photo_reference?: string;
    open_now?: boolean;
    tags?: string[]; // Stored as JSON string
    last_updated: number;
    expires_at: number;
}

export interface SQLiteSearchCache {
    id?: number;
    cache_key: string;
    location_lat: number;
    location_lng: number;
    location_name?: string;
    tags: string[]; // Stored as JSON string
    results_json: string; // Stored as JSON string (SmartFoodSuggestion[])
    created_at: number;
    expires_at: number;
}

export interface CacheStats {
    totalRestaurants: number;
    totalSearches: number;
    cacheSize: number; // Estimated in bytes
    oldestEntry: number;
    newestEntry: number;
}

// ========================
// Restaurant Operations
// ========================

/**
 * Save restaurant to SQLite cache
 */
export const saveRestaurantSQL = async (restaurant: Omit<SQLiteRestaurant, 'last_updated' | 'expires_at'>): Promise<void> => {
    try {
        const database = await getDatabase();

        const now = Date.now();
        const expiresAt = now + CACHE_CONFIG.RESTAURANT_CORE_TTL_MS;

        await database.runAsync(
            `INSERT OR REPLACE INTO restaurants 
       (place_id, name, address, lat, lng, rating, review_count, price_level, 
        photo_reference, open_now, tags, last_updated, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                restaurant.place_id,
                restaurant.name,
                restaurant.address || null,
                restaurant.lat,
                restaurant.lng,
                restaurant.rating || null,
                restaurant.review_count || null,
                restaurant.price_level || null,
                restaurant.photo_reference || null,
                restaurant.open_now ? 1 : 0,
                restaurant.tags ? JSON.stringify(restaurant.tags) : null,
                now,
                expiresAt
            ]
        );
    } catch (error) {
        console.error('❌ [SQLITE] Failed to save restaurant:', error);
    }
};

/**
 * Get restaurant by place_id
 */
export const getRestaurantSQL = async (placeId: string): Promise<SQLiteRestaurant | null> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const result = await database.getFirstAsync<any>(
            `SELECT * FROM restaurants 
       WHERE place_id = ? AND expires_at > ?`,
            [placeId, now]
        );

        if (!result) return null;

        return {
            place_id: result.place_id,
            name: result.name,
            address: result.address,
            lat: result.lat,
            lng: result.lng,
            rating: result.rating,
            review_count: result.review_count,
            price_level: result.price_level,
            photo_reference: result.photo_reference,
            open_now: result.open_now === 1,
            tags: result.tags ? JSON.parse(result.tags) : undefined,
            last_updated: result.last_updated,
            expires_at: result.expires_at
        };
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get restaurant:', error);
        return null;
    }
};

/**
 * Get restaurants near a location (with radius in km)
 */
export const getRestaurantsByLocationSQL = async (
    lat: number,
    lng: number,
    radiusKm: number = 5
): Promise<SQLiteRestaurant[]> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        // Calculate bounding box (faster than Haversine for initial filter)
        const latDelta = radiusKm / 111; // 1 degree lat ≈ 111 km
        const lngDelta = radiusKm / (111 * Math.cos(lat * Math.PI / 180));

        const results = await database.getAllAsync<any>(
            `SELECT * FROM restaurants
       WHERE lat BETWEEN ? AND ?
         AND lng BETWEEN ? AND ?
         AND expires_at > ?
       ORDER BY rating DESC
       LIMIT 300`,
            [
                lat - latDelta,
                lat + latDelta,
                lng - lngDelta,
                lng + lngDelta,
                now
            ]
        );

        // Precise distance filter (Haversine)
        const restaurants = results.map(r => ({
            place_id: r.place_id,
            name: r.name,
            address: r.address,
            lat: r.lat,
            lng: r.lng,
            rating: r.rating,
            review_count: r.review_count,
            price_level: r.price_level,
            photo_reference: r.photo_reference,
            open_now: r.open_now === 1,
            tags: r.tags ? JSON.parse(r.tags) : undefined,
            last_updated: r.last_updated,
            expires_at: r.expires_at
        }));

        // Filter by precise distance
        return restaurants.filter(r => {
            const distance = calculateDistance(lat, lng, r.lat, r.lng);
            return distance <= radiusKm;
        });
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get restaurants by location:', error);
        return [];
    }
};

/**
 * Search restaurants by name (fuzzy match)
 */
export const searchRestaurantsByNameSQL = async (
    query: string,
    lat: number,
    lng: number,
    radiusKm: number = 5
): Promise<SQLiteRestaurant[]> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const results = await database.getAllAsync<any>(
            `SELECT * FROM restaurants
       WHERE name LIKE ?
         AND expires_at > ?
       ORDER BY rating DESC
       LIMIT 100`,
            [`%${query}%`, now]
        );

        const restaurants = results.map(r => ({
            place_id: r.place_id,
            name: r.name,
            address: r.address,
            lat: r.lat,
            lng: r.lng,
            rating: r.rating,
            review_count: r.review_count,
            price_level: r.price_level,
            photo_reference: r.photo_reference,
            open_now: r.open_now === 1,
            tags: r.tags ? JSON.parse(r.tags) : undefined,
            last_updated: r.last_updated,
            expires_at: r.expires_at
        }));

        // Filter by precise distance
        return restaurants.filter(r => {
            const distance = calculateDistance(lat, lng, r.lat, r.lng);
            return distance <= radiusKm;
        });
    } catch (error) {
        console.error('❌ [SQLITE] Failed to search restaurants by name:', error);
        return [];
    }
};

// ========================
// Search Cache Operations
// ========================

/**
 * Generate cache key from location and tags
 */
const generateCacheKey = (lat: number, lng: number, tags: string[]): string => {
    const roundedLat = lat.toFixed(3);
    const roundedLng = lng.toFixed(3);
    const normalizedTags = [...tags]
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0)
        .sort()
        .join('_');
    return `${roundedLat}_${roundedLng}_${normalizedTags}`;
};

/**
 * Save search cache (stores place IDs only, not full data)
 */
export const saveSearchCacheSQL = async (
    lat: number,
    lng: number,
    tags: string[],
    results: any[],
    locationName?: string
): Promise<void> => {
    try {
        const database = await getDatabase();

        const cacheKey = generateCacheKey(lat, lng, tags);
        const now = Date.now();
        const expiresAt = now + CACHE_CONFIG.EXPLORE_RESULTS_TTL_MS;

        await database.runAsync(
            `INSERT OR REPLACE INTO search_cache 
       (cache_key, location_lat, location_lng, location_name, tags, results_json, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                cacheKey,
                lat,
                lng,
                locationName || null,
                JSON.stringify(tags),
                JSON.stringify(results),
                now,
                expiresAt
            ]
        );

        console.log(`💾 [SQLITE] Saved search cache: ${cacheKey} (${results.length} results)`);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to save search cache:', error);
    }
};

/**
 * Get search cache by location and tags
 * Returns place IDs only (need to fetch full data separately)
 */
export const getSearchCacheSQL = async (
    lat: number,
    lng: number,
    tags: string[]
): Promise<any[] | null> => {
    try {
        const database = await getDatabase();
        const cacheKey = generateCacheKey(lat, lng, tags);
        const now = Date.now();

        const result = await database.getFirstAsync<any>(
            `SELECT results_json FROM search_cache 
       WHERE cache_key = ? AND expires_at > ?`,
            [cacheKey, now]
        );

        if (!result) return null;

        const results = JSON.parse(result.results_json);
        console.log(`✨ [SQLITE] Search cache hit: ${cacheKey} (${results.length} results)`);
        return results;
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get search cache:', error);
        return null;
    }
};

/**
 * Append place IDs to existing search cache
 */
export const appendSearchCacheSQL = async (
    lat: number,
    lng: number,
    tags: string[],
    newResults: any[]
): Promise<void> => {
    try {
        const database = await getDatabase();
        const cacheKey = generateCacheKey(lat, lng, tags);
        const now = Date.now();

        // Get existing cache
        const existing = await database.getFirstAsync<any>(
            `SELECT results_json FROM search_cache WHERE cache_key = ?`,
            [cacheKey]
        );

        if (!existing) {
            // No existing cache, just save new
            await saveSearchCacheSQL(lat, lng, tags, newResults);
            return;
        }

        // Merge and deduplicate by ID or placeId
        const existingResults = JSON.parse(existing.results_json);
        const existingIds = new Set(existingResults.map((r: any) => r.placeId || r.id));
        const uniqueNewResults = newResults.filter(r => !existingIds.has(r.placeId || r.id));

        if (uniqueNewResults.length === 0) {
            console.log('📍 [SQLITE] No new unique results to append');
            return;
        }

        const mergedResults = [...existingResults, ...uniqueNewResults];

        // Update cache
        await database.runAsync(
            `UPDATE search_cache 
       SET results_json = ?, created_at = ?
       WHERE cache_key = ?`,
            [JSON.stringify(mergedResults), now, cacheKey]
        );

        console.log(`➕ [SQLITE] Appended ${uniqueNewResults.length} results (total: ${mergedResults.length})`);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to append search cache:', error);
    }
};

// ========================
// Cache Management
// ========================

/**
 * Get cache statistics
 */
export const getCacheStatsSQL = async (): Promise<CacheStats> => {
    try {
        const database = await getDatabase();

        const restaurantCount = await database.getFirstAsync<{ count: number }>(
            `SELECT COUNT(*) as count FROM restaurants WHERE expires_at > ?`,
            [Date.now()]
        );

        const searchCount = await database.getFirstAsync<{ count: number }>(
            `SELECT COUNT(*) as count FROM search_cache WHERE expires_at > ?`,
            [Date.now()]
        );

        const oldestEntry = await database.getFirstAsync<{ min_time: number }>(
            `SELECT MIN(last_updated) as min_time FROM restaurants`
        );

        const newestEntry = await database.getFirstAsync<{ max_time: number }>(
            `SELECT MAX(last_updated) as max_time FROM restaurants`
        );

        // Estimate cache size (rough approximation)
        const estimatedSize =
            (restaurantCount?.count || 0) * 500 + // ~500 bytes per restaurant
            (searchCount?.count || 0) * 200;      // ~200 bytes per search

        return {
            totalRestaurants: restaurantCount?.count || 0,
            totalSearches: searchCount?.count || 0,
            cacheSize: estimatedSize,
            oldestEntry: oldestEntry?.min_time || 0,
            newestEntry: newestEntry?.max_time || 0
        };
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get cache stats:', error);
        return {
            totalRestaurants: 0,
            totalSearches: 0,
            cacheSize: 0,
            oldestEntry: 0,
            newestEntry: 0
        };
    }
};

/**
 * Cleanup expired cache entries
 */
export const cleanupExpiredCacheSQL = async (): Promise<void> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const restaurantResult = await database.runAsync(
            `DELETE FROM restaurants WHERE expires_at <= ?`,
            [now]
        );

        const searchResult = await database.runAsync(
            `DELETE FROM search_cache WHERE expires_at <= ?`,
            [now]
        );

        const totalDeleted = restaurantResult.changes + searchResult.changes;

        if (totalDeleted > 0) {
            console.log(`🧹 [SQLITE] Cleaned up ${totalDeleted} expired entries`);
        }
    } catch (error) {
        console.error('❌ [SQLITE] Failed to cleanup expired cache:', error);
    }
};

/**
 * Clear all cache
 */
export const clearAllCacheSQL = async (): Promise<void> => {
    try {
        const database = await getDatabase();

        await database.runAsync(`DELETE FROM restaurants`);
        await database.runAsync(`DELETE FROM search_cache`);

        console.log('🧹 [SQLITE] Cleared all cache');
    } catch (error) {
        console.error('❌ [SQLITE] Failed to clear all cache:', error);
    }
};

// ========================
// Keyword Cache Operations
// ========================

/**
 * Save keywords to cache
 */
export const saveKeywordCacheSQL = async (input: string, keywords: string[]): Promise<void> => {
    try {
        const database = await getDatabase();
        const now = Date.now();
        const expiresAt = now + (14 * 24 * 60 * 60 * 1000); // 14 days

        await database.runAsync(
            `INSERT OR REPLACE INTO keyword_cache (input_text, keywords_json, created_at, expires_at)
             VALUES (?, ?, ?, ?)`,
            [input.trim().toLowerCase(), JSON.stringify(keywords), now, expiresAt]
        );
        console.log(`💾 [SQLITE] Saved keyword cache for: "${input}"`);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to save keyword cache:', error);
    }
};

/**
 * Get keywords from cache
 */
export const getKeywordCacheSQL = async (input: string): Promise<string[] | null> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const result = await database.getFirstAsync<{ keywords_json: string }>(
            `SELECT keywords_json FROM keyword_cache 
             WHERE input_text = ? AND expires_at > ?`,
            [input.trim().toLowerCase(), now]
        );

        if (!result) return null;
        return JSON.parse(result.keywords_json);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get keyword cache:', error);
        return null;
    }
};

// ========================
// AI Match Cache Operations
// ========================

/**
 * Save AI matches to cache
 */
export const saveAIMatchCacheSQL = async (key: string, matches: any[]): Promise<void> => {
    try {
        const database = await getDatabase();
        const now = Date.now();
        const expiresAt = now + (7 * 24 * 60 * 60 * 1000); // 7 days

        await database.runAsync(
            `INSERT OR REPLACE INTO ai_match_cache (cache_key, results_json, created_at, expires_at)
             VALUES (?, ?, ?, ?)`,
            [key, JSON.stringify(matches), now, expiresAt]
        );
        console.log(`💾 [SQLITE] Saved AI match cache: ${key.substring(0, 10)}...`);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to save AI match cache:', error);
    }
};

/**
 * Get AI matches from cache
 */
export const getAIMatchCacheSQL = async (key: string): Promise<any[] | null> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const result = await database.getFirstAsync<{ results_json: string }>(
            `SELECT results_json FROM ai_match_cache 
             WHERE cache_key = ? AND expires_at > ?`,
            [key, now]
        );

        if (!result) return null;
        return JSON.parse(result.results_json);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get AI match cache:', error);
        return null;
    }
};

// ========================
// Place Detail Cache Operations
// ========================

/**
 * Save Place Details to cache
 */
export const savePlaceDetailCacheSQL = async (placeId: string, detail: any): Promise<void> => {
    try {
        const database = await getDatabase();
        const now = Date.now();
        const expiresAt = now + (14 * 24 * 60 * 60 * 1000); // 14 days

        await database.runAsync(
            `INSERT OR REPLACE INTO place_detail_cache (place_id, detail_json, created_at, expires_at)
             VALUES (?, ?, ?, ?)`,
            [placeId, JSON.stringify(detail), now, expiresAt]
        );
    } catch (error) {
        console.error('❌ [SQLITE] Failed to save place detail cache:', error);
    }
};

/**
 * Get Place Details from cache
 */
export const getPlaceDetailCacheSQL = async (placeId: string): Promise<any | null> => {
    try {
        const database = await getDatabase();
        const now = Date.now();

        const result = await database.getFirstAsync<{ detail_json: string }>(
            `SELECT detail_json FROM place_detail_cache 
             WHERE place_id = ? AND expires_at > ?`,
            [placeId, now]
        );

        if (!result) return null;
        return JSON.parse(result.detail_json);
    } catch (error) {
        console.error('❌ [SQLITE] Failed to get place detail cache:', error);
        return null;
    }
};

// ========================
// Utility Functions
// ========================

/**
 * Calculate distance between two points (Haversine formula)
 */
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}
