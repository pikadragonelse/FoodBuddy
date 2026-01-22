import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { SmartFoodSuggestion } from './foodService';

// ========================
// Configuration
// ========================
const CACHE_PREFIX = 'foodbuddy_v2_';
const SEARCH_CACHE_PREFIX = `${CACHE_PREFIX}search_`;
const RESTAURANT_CACHE_PREFIX = `${CACHE_PREFIX}restaurant_`;
const LOCATION_METADATA_KEY = `${CACHE_PREFIX}locations_metadata`;

const CACHE_EXPIRY_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
const MAX_LOCATIONS = 5; // Keep cache for max 5 locations
const MAX_CACHE_SIZE_MB = 10; // ✅ Reduced from 50MB (text-only cache)
const SOFT_WARNING_MB = 7; // Warning threshold
const LOCATION_PRECISION = 3; // Decimal places for lat/lng (~111m precision)

// ========================
// Types
// ========================

export interface CachedLocation {
    key: string; // "lat_lng" rounded
    name: string; // "Quận 1, TP.HCM"
    lat: number;
    lng: number;
    lastUsed: number; // timestamp
    searchCount: number;
    isFavorite: boolean;
}

export interface LocationMetadata {
    locations: CachedLocation[];
    maxLocations: number;
}

/** Cached restaurant data */
export interface CachedRestaurant {
    placeId: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    rating?: number;
    reviewCount?: number;
    photoReference?: string; // ✅ CRITICAL: Store reference only, not URL (Google Terms compliance)
    openNow?: boolean;
    priceRange?: string;
    tags?: string[];    lastUpdated: number;
    expiresAt: number;
}

export interface SearchCacheEntry {
    timestamp: number;
    expiresAt: number;
    location: {
        lat: number;
        lng: number;
        name: string;
    };
    tags: string[];
    results: SmartFoodSuggestion[];
}

export interface CacheStats {
    totalSearches: number;
    totalRestaurants: number;
    totalLocations: number;
    cacheSize: number; // bytes (estimated)
    oldestEntry: number; // timestamp
    newestEntry: number; // timestamp
}

// ========================
// Helper Functions
// ========================

/**
 * Round coordinates to reduce cache key variations
 * Example: 10.775612 -> 10.776 (~111m precision)
 */
const roundCoordinate = (coord: number): number => {
    return parseFloat(coord.toFixed(LOCATION_PRECISION));
};

/**
 * Generate location key from coordinates
 */
const getLocationKey = (lat: number, lng: number): string => {
    const roundedLat = roundCoordinate(lat);
    const roundedLng = roundCoordinate(lng);
    return `${roundedLat}_${roundedLng}`;
};

/**
 * Generates a cache key based on location and scenario tags
 * ✅ Improved normalization to prevent cache misses
 */
const getCacheKey = (location: string, tags: string[]): string => {
    // Normalize location (e.g., just the district/city part to increase cache hits)
    const normalizedLoc = location.toLowerCase().replace(/\s/g, '');
    // ✅ Improved: trim, filter empty, then sort
    const sortedTags = [...tags]
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0)
        .sort()
        .join('_');
    return `${CACHE_PREFIX}${normalizedLoc}_${sortedTags}`;
};

/**
 * Generate search cache key
 */
const getSearchCacheKey = (lat: number, lng: number, tags: string[]): string => {
    const locationKey = getLocationKey(lat, lng);
    // ✅ Improved: trim, filter empty, then sort
    const sortedTags = [...tags]
        .map(t => t.trim().toLowerCase())
        .filter(t => t.length > 0)
        .sort()
        .join('_');
    return `${SEARCH_CACHE_PREFIX}${locationKey}_${sortedTags}`;
};

/**
 * Generate restaurant cache key
 */
const getRestaurantCacheKey = (placeId: string): string => {
    return `${RESTAURANT_CACHE_PREFIX}${placeId}`;
};

/**
 * Check if platform supports AsyncStorage
 */
const isStorageAvailable = (): boolean => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return false;
    return true;
};

/**
 * Estimate size of object in bytes
 */
const estimateSize = (obj: any): number => {
    return JSON.stringify(obj).length;
};

// ========================
// Location Metadata Management
// ========================

/**
 * Get location metadata (list of cached locations)
 */
export const getLocationMetadata = async (): Promise<LocationMetadata> => {
    if (!isStorageAvailable()) {
        return { locations: [], maxLocations: MAX_LOCATIONS };
    }

    try {
        const raw = await AsyncStorage.getItem(LOCATION_METADATA_KEY);
        if (!raw) {
            return { locations: [], maxLocations: MAX_LOCATIONS };
        }

        const metadata: LocationMetadata = JSON.parse(raw);
        return metadata;
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to read location metadata:', error);
        return { locations: [], maxLocations: MAX_LOCATIONS };
    }
};

/**
 * Save location metadata
 */
const saveLocationMetadata = async (metadata: LocationMetadata): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        await AsyncStorage.setItem(LOCATION_METADATA_KEY, JSON.stringify(metadata));
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to save location metadata:', error);
    }
};

/**
 * Add or update a location in metadata
 */
export const addLocation = async (
    lat: number,
    lng: number,
    name: string = 'Unknown Location'
): Promise<void> => {
    const metadata = await getLocationMetadata();
    const locationKey = getLocationKey(lat, lng);

    // Find existing location
    const existingIndex = metadata.locations.findIndex(loc => loc.key === locationKey);

    if (existingIndex >= 0) {
        // Update existing location
        metadata.locations[existingIndex].lastUsed = Date.now();
        metadata.locations[existingIndex].searchCount += 1;
        metadata.locations[existingIndex].name = name; // Update name if changed
    } else {
        // Add new location
        const newLocation: CachedLocation = {
            key: locationKey,
            name,
            lat: roundCoordinate(lat),
            lng: roundCoordinate(lng),
            lastUsed: Date.now(),
            searchCount: 1,
            isFavorite: false,
        };
        metadata.locations.push(newLocation);
    }

    // Sort by lastUsed (most recent first)
    metadata.locations.sort((a, b) => b.lastUsed - a.lastUsed);

    // Cleanup old locations (keep favorites + recent ones)
    if (metadata.locations.length > metadata.maxLocations) {
        const favorites = metadata.locations.filter(loc => loc.isFavorite);
        const nonFavorites = metadata.locations.filter(loc => !loc.isFavorite);

        // Keep all favorites + most recent non-favorites
        const keepCount = metadata.maxLocations - favorites.length;
        const locationsToKeep = [...favorites, ...nonFavorites.slice(0, keepCount)];

        // Get locations to remove
        const locationsToRemove = metadata.locations.filter(
            loc => !locationsToKeep.find(keep => keep.key === loc.key)
        );

        // Clear cache for removed locations
        for (const loc of locationsToRemove) {
            await clearLocationCache(loc.lat, loc.lng);
        }

        metadata.locations = locationsToKeep;
        console.log(`🧹 [LOCAL CACHE] Cleaned up ${locationsToRemove.length} old locations`);
    }

    await saveLocationMetadata(metadata);
};

/**
 * Mark a location as favorite (won't be auto-cleaned)
 */
export const markLocationAsFavorite = async (lat: number, lng: number): Promise<void> => {
    const metadata = await getLocationMetadata();
    const locationKey = getLocationKey(lat, lng);

    const location = metadata.locations.find(loc => loc.key === locationKey);
    if (location) {
        location.isFavorite = true;
        await saveLocationMetadata(metadata);
        console.log(`⭐ [LOCAL CACHE] Marked location as favorite: ${location.name}`);
    }
};

/**
 * Unmark a location as favorite
 */
export const unmarkLocationAsFavorite = async (lat: number, lng: number): Promise<void> => {
    const metadata = await getLocationMetadata();
    const locationKey = getLocationKey(lat, lng);

    const location = metadata.locations.find(loc => loc.key === locationKey);
    if (location) {
        location.isFavorite = false;
        await saveLocationMetadata(metadata);
        console.log(`⭐ [LOCAL CACHE] Unmarked location as favorite: ${location.name}`);
    }
};

// ========================
// Search Cache Operations
// ========================

/**
 * Get search results from cache
 */
export const getSearchCache = async (
    lat: number,
    lng: number,
    tags: string[]
): Promise<SmartFoodSuggestion[] | null> => {
    if (!isStorageAvailable()) return null;

    try {
        const key = getSearchCacheKey(lat, lng, tags);
        const raw = await AsyncStorage.getItem(key);

        if (!raw) return null;

        const entry: SearchCacheEntry = JSON.parse(raw);

        // Check expiration
        if (Date.now() > entry.expiresAt) {
            console.log(`🧹 [LOCAL CACHE] Search cache expired for: ${key}`);
            await AsyncStorage.removeItem(key);
            return null;
        }

        console.log(`✨ [LOCAL CACHE] Search cache hit for: ${entry.location.name}`);
        return entry.results;
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to read search cache:', error);
        return null;
    }
};

/**
 * Save search results to cache
 */
export const saveSearchCache = async (
    lat: number,
    lng: number,
    tags: string[],
    results: SmartFoodSuggestion[],
    locationName: string = 'Unknown Location'
): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        const key = getSearchCacheKey(lat, lng, tags);
        const entry: SearchCacheEntry = {
            timestamp: Date.now(),
            expiresAt: Date.now() + CACHE_EXPIRY_MS,
            location: {
                lat: roundCoordinate(lat),
                lng: roundCoordinate(lng),
                name: locationName,
            },
            tags,
            results,
        };

        await AsyncStorage.setItem(key, JSON.stringify(entry));

        // Update location metadata
        await addLocation(lat, lng, locationName);

        console.log(`💾 [LOCAL CACHE] Saved search cache for: ${locationName} (${results.length} results)`);
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to save search cache:', error);
    }
};

/**
 * Append new results to existing search cache (for load more)
 * Automatically deduplicates by placeId
 */
export const appendToSearchCache = async (
    lat: number,
    lng: number,
    tags: string[],
    newResults: SmartFoodSuggestion[],
    locationName: string = 'Unknown Location'
): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        // Get existing cache
        const existing = await getSearchCache(lat, lng, tags);

        if (!existing) {
            // No existing cache, just save new results
            await saveSearchCache(lat, lng, tags, newResults, locationName);
            console.log(`💾 [LOCAL CACHE] No existing cache, saved ${newResults.length} results`);
            return;
        }

        // Deduplicate: Merge existing + new, remove duplicates by placeId
        const existingIds = new Set(existing.map(r => r.placeId));
        const uniqueNewResults = newResults.filter(r => !existingIds.has(r.placeId));

        if (uniqueNewResults.length === 0) {
            console.log('📍 [LOCAL CACHE] No new unique results to append');
            return;
        }

        // Append to cache
        const mergedResults = [...existing, ...uniqueNewResults];
        await saveSearchCache(lat, lng, tags, mergedResults, locationName);

        console.log(`➕ [LOCAL CACHE] Appended ${uniqueNewResults.length} new results (total: ${mergedResults.length})`);
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to append to cache:', error);
    }
};


// ========================
// Restaurant Cache Operations
// ========================

/**
 * Get restaurant from cache
 */
export const getRestaurant = async (placeId: string): Promise<CachedRestaurant | null> => {
    if (!isStorageAvailable()) return null;

    try {
        const key = getRestaurantCacheKey(placeId);
        const raw = await AsyncStorage.getItem(key);

        if (!raw) return null;

        const restaurant: CachedRestaurant = JSON.parse(raw);

        // Check expiration
        if (Date.now() > restaurant.expiresAt) {
            console.log(`🧹 [LOCAL CACHE] Restaurant cache expired: ${restaurant.name}`);
            await AsyncStorage.removeItem(key);
            return null;
        }

        return restaurant;
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to read restaurant cache:', error);
        return null;
    }
};

/**
 * Save restaurant to cache (with deduplication check)
 * Only saves if restaurant doesn't exist or has better data
 */
export const saveRestaurant = async (restaurant: Omit<CachedRestaurant, 'lastUpdated' | 'expiresAt'>): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        const key = getRestaurantCacheKey(restaurant.placeId);

        // Check if already exists
        const existingRaw = await AsyncStorage.getItem(key);
        if (existingRaw) {
            const existingRestaurant: CachedRestaurant = JSON.parse(existingRaw);

            // Only update if new data is fresher or has more info
            const hasNewPhoto = restaurant.photoReference && !existingRestaurant.photoReference;
            const hasNewRating = restaurant.rating && !existingRestaurant.rating;
            const hasNewReviews = restaurant.reviewCount && !existingRestaurant.reviewCount;

            if (hasNewPhoto || hasNewRating || hasNewReviews) {
                console.log(`🔄 [LOCAL CACHE] Updating restaurant with better data: ${restaurant.name}`);
            } else {
                // Skip saving duplicate with same or worse data
                return;
            }
        }

        const cachedRestaurant: CachedRestaurant = {
            ...restaurant,
            lastUpdated: Date.now(),
            expiresAt: Date.now() + CACHE_EXPIRY_MS,
        };

        await AsyncStorage.setItem(key, JSON.stringify(cachedRestaurant));
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to save restaurant:', error);
    }
};

/**
 * Get all cached restaurants near a location
 */
export const getRestaurantsByLocation = async (
    lat: number,
    lng: number,
    radiusKm: number = 5
): Promise<CachedRestaurant[]> => {
    if (!isStorageAvailable()) return [];

    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const restaurantKeys = allKeys.filter(key => key.startsWith(RESTAURANT_CACHE_PREFIX));

        const restaurants: CachedRestaurant[] = [];

        for (const key of restaurantKeys) {
            const raw = await AsyncStorage.getItem(key);
            if (!raw) continue;

            const restaurant: CachedRestaurant = JSON.parse(raw);

            // Check expiration
            if (Date.now() > restaurant.expiresAt) {
                await AsyncStorage.removeItem(key);
                continue;
            }

            // Calculate distance (simple Haversine approximation)
            const R = 6371; // Earth radius in km
            const dLat = ((restaurant.lat - lat) * Math.PI) / 180;
            const dLng = ((restaurant.lng - lng) * Math.PI) / 180;
            const a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos((lat * Math.PI) / 180) *
                Math.cos((restaurant.lat * Math.PI) / 180) *
                Math.sin(dLng / 2) *
                Math.sin(dLng / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            const distance = R * c;

            if (distance <= radiusKm) {
                restaurants.push(restaurant);
            }
        }

        console.log(`📍 [LOCAL CACHE] Found ${restaurants.length} cached restaurants within ${radiusKm}km`);
        return restaurants;
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to get restaurants by location:', error);
        return [];
    }
};

// ========================
// Cache Management
// ========================

/**
 * Get cache statistics
 */
export const getCacheStats = async (): Promise<CacheStats> => {
    if (!isStorageAvailable()) {
        return {
            totalSearches: 0,
            totalRestaurants: 0,
            totalLocations: 0,
            cacheSize: 0,
            oldestEntry: 0,
            newestEntry: 0,
        };
    }

    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const searchKeys = allKeys.filter(key => key.startsWith(SEARCH_CACHE_PREFIX));
        const restaurantKeys = allKeys.filter(key => key.startsWith(RESTAURANT_CACHE_PREFIX));

        const metadata = await getLocationMetadata();

        let totalSize = 0;
        let oldestEntry = Date.now();
        let newestEntry = 0;

        // Calculate size and timestamps
        for (const key of [...searchKeys, ...restaurantKeys]) {
            const raw = await AsyncStorage.getItem(key);
            if (raw) {
                totalSize += estimateSize(raw);
                const data = JSON.parse(raw);
                const timestamp = data.timestamp || data.lastUpdated || 0;
                if (timestamp < oldestEntry) oldestEntry = timestamp;
                if (timestamp > newestEntry) newestEntry = timestamp;
            }
        }

        const stats: CacheStats = {
            totalSearches: searchKeys.length,
            totalRestaurants: restaurantKeys.length,
            totalLocations: metadata.locations.length,
            cacheSize: totalSize,
            oldestEntry,
            newestEntry,
        };

        // Warning if cache size is too large
        const sizeMB = totalSize / (1024 * 1024);
        if (sizeMB > MAX_CACHE_SIZE_MB) {
            console.error(`🚨 [LOCAL CACHE] Cache size (${sizeMB.toFixed(2)}MB) exceeds HARD limit (${MAX_CACHE_SIZE_MB}MB)`);
        } else if (sizeMB > SOFT_WARNING_MB) {
            console.warn(`⚠️ [LOCAL CACHE] Cache size (${sizeMB.toFixed(2)}MB) approaching limit (soft: ${SOFT_WARNING_MB}MB, hard: ${MAX_CACHE_SIZE_MB}MB)`);
        }

        return stats;
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to get cache stats:', error);
        return {
            totalSearches: 0,
            totalRestaurants: 0,
            totalLocations: 0,
            cacheSize: 0,
            oldestEntry: 0,
            newestEntry: 0,
        };
    }
};

/**
 * Clear cache for a specific location
 */
export const clearLocationCache = async (lat: number, lng: number): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        const locationKey = getLocationKey(lat, lng);
        const allKeys = await AsyncStorage.getAllKeys();
        const keysToRemove = allKeys.filter(key =>
            key.startsWith(SEARCH_CACHE_PREFIX) && key.includes(locationKey)
        );

        if (keysToRemove.length > 0) {
            await AsyncStorage.multiRemove(keysToRemove);
            console.log(`🧹 [LOCAL CACHE] Cleared ${keysToRemove.length} cache entries for location: ${locationKey}`);
        }
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to clear location cache:', error);
    }
};

/**
 * Clear all cache (search + restaurants + metadata)
 */
export const clearAllCache = async (): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const cacheKeys = allKeys.filter(key => key.startsWith(CACHE_PREFIX));

        if (cacheKeys.length > 0) {
            await AsyncStorage.multiRemove(cacheKeys);
            console.log(`🧹 [LOCAL CACHE] Cleared all cache (${cacheKeys.length} entries)`);
        }
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to clear all cache:', error);
    }
};

/**
 * Cleanup expired cache entries
 */
export const cleanupExpiredCache = async (): Promise<void> => {
    if (!isStorageAvailable()) return;

    try {
        const allKeys = await AsyncStorage.getAllKeys();
        const cacheKeys = allKeys.filter(key =>
            key.startsWith(SEARCH_CACHE_PREFIX) || key.startsWith(RESTAURANT_CACHE_PREFIX)
        );

        let expiredCount = 0;

        for (const key of cacheKeys) {
            const raw = await AsyncStorage.getItem(key);
            if (!raw) continue;

            const data = JSON.parse(raw);
            const expiresAt = data.expiresAt || 0;

            if (Date.now() > expiresAt) {
                await AsyncStorage.removeItem(key);
                expiredCount++;
            }
        }

        if (expiredCount > 0) {
            console.log(`🧹 [LOCAL CACHE] Cleaned up ${expiredCount} expired entries`);
        }
    } catch (error) {
        console.warn('⚠️ [LOCAL CACHE] Failed to cleanup expired cache:', error);
    }
};
