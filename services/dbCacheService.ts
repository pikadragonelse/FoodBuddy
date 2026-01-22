import { SmartFoodSuggestion } from './foodService';

/**
 * API Client for Database Cache
 * Calls backend API server for PostgreSQL operations
 */

// API base URL
const getApiBaseUrl = () => {
    // For web, use environment variable or default
    if (typeof window !== 'undefined') {
        return process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
    }
    // For mobile, use localhost or configured URL
    return process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
};

const API_BASE_URL = getApiBaseUrl();

/**
 * Get search results from database cache via API
 */
export async function getSearchFromDB(
    location: string,
    tags: string[]
): Promise<SmartFoodSuggestion[] | null> {
    try {
        const tagsParam = tags.join(',');
        const url = `${API_BASE_URL}/api/cache/search?location=${encodeURIComponent(location)}&tags=${encodeURIComponent(tagsParam)}`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            console.warn(`⚠️ [DB API] Failed to fetch cache: ${response.status}`);
            return null;
        }

        const result = await response.json();

        if (result.data) {
            console.log(`✅ [DB API] Cache hit`);
            return result.data as SmartFoodSuggestion[];
        }

        return null;

    } catch (error) {
        console.warn('⚠️ [DB API] Error fetching cache:', error);
        return null;
    }
}

/**
 * Save search results to database cache via API
 */
export async function saveSearchToDB(
    location: string,
    tags: string[],
    suggestions: SmartFoodSuggestion[]
): Promise<void> {
    try {
        const url = `${API_BASE_URL}/api/cache/search`;

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                location,
                tags,
                suggestions,
            }),
        });

        if (!response.ok) {
            console.warn(`⚠️ [DB API] Failed to save cache: ${response.status}`);
            return;
        }

        console.log(`💾 [DB API] Saved cache successfully`);

    } catch (error) {
        console.warn('⚠️ [DB API] Error saving cache:', error);
    }
}

/**
 * Save individual restaurant to database via API
 */
export async function saveRestaurantToDB(
    suggestion: SmartFoodSuggestion
): Promise<void> {
    try {
        const url = `${API_BASE_URL}/api/cache/restaurant`;

        await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                placeId: suggestion.placeId,
                name: suggestion.restaurant,
                address: suggestion.address,
                lat: suggestion.lat,
                lng: suggestion.lng,
                rating: suggestion.rating,
                reviewCount: suggestion.reviewCount,
                photoUrl: suggestion.photoUrl,
                openNow: suggestion.openNow,
                priceRange: suggestion.priceRange,
            }),
        });

    } catch (error) {
        // Silently fail for individual restaurant saves
    }
}

/**
 * Get cache statistics via API
 */
export async function getCacheStats(): Promise<{
    searchCacheCount: number;
    restaurantCount: number;
}> {
    try {
        const url = `${API_BASE_URL}/api/cache/stats`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            return { searchCacheCount: 0, restaurantCount: 0 };
        }

        const stats = await response.json();
        return stats;

    } catch (error) {
        return { searchCacheCount: 0, restaurantCount: 0 };
    }
}

/**
 * Cleanup expired cache (called by backend cron/manually)
 */
export async function cleanupExpiredCache(): Promise<void> {
    // This is handled by backend
    return;
}
