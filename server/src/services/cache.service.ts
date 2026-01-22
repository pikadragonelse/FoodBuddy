import { and, eq, gt, lt } from 'drizzle-orm';
import { db } from '../config/database';
import { restaurants, searchCache } from '../db/schema-pg';
import type { RestaurantRequest, SmartFoodSuggestion } from '../types';

const CACHE_EXPIRY_DAYS = 7;

/**
 * Generate cache key from location and tags
 */
function getCacheKey(location: string, tags: string[], radius?: number): string {
    const normalizedLoc = location.toLowerCase().replace(/\s/g, '');
    const allTags = radius ? [...tags, `radius:${radius}km`] : tags;
    const sortedTags = [...allTags].sort().join('_').toLowerCase();
    return `${normalizedLoc}_${sortedTags}`;
}

/**
 * Get search results from cache
 */
export async function getSearchCache(
    location: string,
    tags: string[],
    radius?: number
): Promise<SmartFoodSuggestion[] | null> {
    try {
        const cacheKey = getCacheKey(location, tags, radius);
        const now = new Date();

        const results = await db
            .select()
            .from(searchCache)
            .where(
                and(
                    eq(searchCache.cacheKey, cacheKey),
                    gt(searchCache.expiresAt, now)
                )
            )
            .limit(1);

        if (results.length === 0) {
            console.log(`❌ [CACHE] Miss for: ${cacheKey}`);
            return null;
        }

        console.log(`✅ [CACHE] Hit for: ${cacheKey}`);
        return results[0].suggestions as SmartFoodSuggestion[];
    } catch (error) {
        console.error('❌ [CACHE] Error fetching:', error);
        throw error;
    }
}

/**
 * Save search results to cache
 */
export async function saveSearchCache(
    location: string,
    tags: string[],
    suggestions: SmartFoodSuggestion[],
    radius?: number
): Promise<void> {
    try {
        const cacheKey = getCacheKey(location, tags, radius);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + CACHE_EXPIRY_DAYS);

        // Delete existing
        await db.delete(searchCache).where(eq(searchCache.cacheKey, cacheKey));

        // Insert new
        await db.insert(searchCache).values({
            cacheKey,
            location,
            tags: tags as any,
            suggestions: suggestions as any,
            expiresAt,
        });

        console.log(`💾 [CACHE] Saved for: ${cacheKey}`);

        // Save individual restaurants
        await Promise.all(suggestions.map(s => saveRestaurant({
            placeId: s.placeId,
            name: s.restaurant,
            address: s.address,
            lat: s.lat,
            lng: s.lng,
            rating: s.rating,
            reviewCount: s.reviewCount,
            photoUrl: s.photoUrl,
            openNow: s.openNow,
            priceRange: s.priceRange,
        })));
    } catch (error) {
        console.error('❌ [CACHE] Error saving:', error);
        throw error;
    }
}

/**
 * Get restaurant by place ID
 */
export async function getRestaurant(placeId: string) {
    try {
        const results = await db
            .select()
            .from(restaurants)
            .where(eq(restaurants.placeId, placeId))
            .limit(1);

        return results.length > 0 ? results[0] : null;
    } catch (error) {
        console.error('❌ [CACHE] Error fetching restaurant:', error);
        throw error;
    }
}

/**
 * Save/update restaurant
 */
export async function saveRestaurant(data: RestaurantRequest): Promise<void> {
    try {
        const existing = await getRestaurant(data.placeId);

        if (existing) {
            await db
                .update(restaurants)
                .set({
                    name: data.name,
                    address: data.address,
                    lat: data.lat?.toString(),
                    lng: data.lng?.toString(),
                    rating: data.rating?.toString(),
                    reviewCount: data.reviewCount,
                    photoUrl: data.photoUrl,
                    openNow: data.openNow,
                    priceRange: data.priceRange,
                    updatedAt: new Date(),
                })
                .where(eq(restaurants.placeId, data.placeId));
        } else {
            await db.insert(restaurants).values({
                placeId: data.placeId,
                name: data.name,
                address: data.address,
                lat: data.lat?.toString(),
                lng: data.lng?.toString(),
                rating: data.rating?.toString(),
                reviewCount: data.reviewCount,
                photoUrl: data.photoUrl,
                openNow: data.openNow,
                priceRange: data.priceRange,
                rawData: null,
            });
        }
    } catch (error) {
        console.error('❌ [CACHE] Error saving restaurant:', error);
        throw error;
    }
}

/**
 * Get cache statistics
 */
export async function getCacheStats() {
    try {
        const searchCount = await db.select().from(searchCache);
        const restaurantCount = await db.select().from(restaurants);

        return {
            searchCacheCount: searchCount.length,
            restaurantCount: restaurantCount.length,
        };
    } catch (error) {
        console.error('❌ [CACHE] Error fetching stats:', error);
        throw error;
    }
}

/**
 * Cleanup expired cache entries
 */
export async function cleanupExpiredCache(): Promise<number> {
    try {
        const now = new Date();
        const result = await db
            .delete(searchCache)
            .where(lt(searchCache.expiresAt, now));

        console.log('🧹 [CACHE] Cleaned up expired entries');
        return 0; // Drizzle doesn't return affected rows easily
    } catch (error) {
        console.error('❌ [CACHE] Error cleaning up:', error);
        throw error;
    }
}
