const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
const PLACES_API_BASE_URL = "https://maps.googleapis.com/maps/api/place";

import { getPlaceDetailCache, savePlaceDetailCache } from "./hybridCacheService";

// Helper: Convert Google Image URL to High Res
export const getHighQualityUrl = (url: string | undefined): string | undefined => {
    if (!url) return undefined;
    // Replace scaling params like =w122-h92-k-no with =w1080-h1080-k-no to get high res
    // Or simpler: remove params entirely if possible, but often specific dimensions are safer.
    // Google LH3 URLs often use =sXXX for size or =wXXX-hXXX.

    // Pattern 1: =w122-h92-k-no -> =w1080-h1080-k-no
    if (url.includes('=w')) {
        return url.replace(/=w\d+-h\d+(-k-no)?/, '=w1080-h1080-k-no');
    }
    // Pattern 2: =s120 -> =s1080
    if (url.includes('=s')) {
        return url.replace(/=s\d+/, '=s1080');
    }

    // Fallback: Append high res param if no params found (rare)
    return `${url}=w1080-h1080-k-no`;
};

// Helper: Get photo URL from Google Places photo reference
const getGooglePhotoUrl = (photoReference: string, maxWidth: number = 1080): string => {
    return `${PLACES_API_BASE_URL}/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_MAPS_API_KEY}`;
};

export interface TrackAsiaPlace {
    place_id: string;
    name: string;
    description: string; // Mapped to address
    geometry: {
        location: {
            lat: number;
            lng: number;
        };
    };
    rating?: number;
    user_ratings_total?: number;
    open_now?: boolean; // Whether the place is currently open
    // SerpApi specific fields can be added if needed, but keeping interface compatible
    thumbnail?: string;
}

/**
 * Searches for nearby restaurants using Google Maps Places API (Nearby Search)
 * Supports pagination to get up to 60 results (3 pages x 20 results)
 */
export const searchNearbyRestaurants = async (
    lat: number,
    lng: number,
    radius: number = 5000,
    keyword: string = "restaurant",
    maxPages: number = 3 // Get up to 3 pages (60 results max)
): Promise<any[]> => {
    if (!GOOGLE_MAPS_API_KEY) {
        console.warn("⚠️ Missing GOOGLE_MAPS_API_KEY (EXPO_GOOGLE_MAPS_API_KEY)");
        return [];
    }

    try {
        const location = `${lat},${lng}`;
        let allResults: any[] = [];
        let pageToken: string | undefined = undefined;
        let currentPage = 0;

        console.log(`🔍 [GOOGLE MAPS API SEARCH]: "${keyword}" at ${location}, radius: ${radius}m (${(radius / 1000).toFixed(1)}km)`);
        console.log(`📄 [PAGINATION] Fetching up to ${maxPages} pages...`);

        // Fetch multiple pages
        while (currentPage < maxPages) {
            // Build URL with pagetoken if available
            let url = `${PLACES_API_BASE_URL}/nearbysearch/json?location=${location}&radius=${radius}&type=restaurant&keyword=${encodeURIComponent(keyword)}&language=vi&key=${GOOGLE_MAPS_API_KEY}`;

            if (pageToken) {
                url += `&pagetoken=${pageToken}`;
                // Google requires a short delay before using pagetoken
                await new Promise(resolve => setTimeout(resolve, 2000));
            }

            const response = await fetch(url);
            const data = await response.json();

            if (data.status === "REQUEST_DENIED") {
                console.error("❌ Google Maps API Error:", data.error_message || data.status);
                console.error("   Make sure Places API is enabled in Google Cloud Console");
                break;
            }

            if (data.status === "INVALID_REQUEST" && pageToken) {
                console.warn("⚠️ Invalid pagetoken, stopping pagination");
                break;
            }

            if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
                console.error("❌ Google Maps API Error:", data.status, data.error_message);
                break;
            }

            if (data.results && data.results.length > 0) {
                currentPage++;
                console.log(`� [PAGE ${currentPage}] Found ${data.results.length} results`);

                // Map results
                const mappedResults = data.results.map((result: any) => {
                    // Get photo URL from first photo if available
                    let thumbnail: string | undefined = undefined;
                    if (result.photos && result.photos.length > 0) {
                        thumbnail = getGooglePhotoUrl(result.photos[0].photo_reference);
                    }

                    return {
                        place_id: result.place_id,
                        name: result.name,
                        description: result.vicinity || result.formatted_address || "",
                        geometry: {
                            location: {
                                lat: result.geometry?.location?.lat || 0,
                                lng: result.geometry?.location?.lng || 0,
                            }
                        },
                        rating: result.rating,
                        user_ratings_total: result.user_ratings_total,
                        open_now: result.opening_hours?.open_now,
                        thumbnail: thumbnail
                    };
                });

                allResults = allResults.concat(mappedResults);

                // Check if there's a next page
                if (data.next_page_token && currentPage < maxPages) {
                    pageToken = data.next_page_token;
                    console.log(`📄 [PAGINATION] Next page token available, fetching page ${currentPage + 1}...`);
                } else {
                    // No more pages
                    break;
                }
            } else {
                console.log(`ℹ️ No results found for "${keyword}" at ${location}`);
                break;
            }
        }

        console.log(`✅ [TOTAL] Fetched ${allResults.length} results across ${currentPage} page(s)`);
        return allResults;

    } catch (error) {
        console.error("❌ Network Error calling Google Maps API:", error);
        return [];
    }
};

/**
 * Searches for a specific place using keyword (Text Search via Google Maps Places API)
 */
export const smartLocationSearch = async (
    query: string,
    lat: number,
    lng: number
): Promise<any> => {
    if (!GOOGLE_MAPS_API_KEY) {
        console.warn("⚠️ Missing GOOGLE_MAPS_API_KEY");
        return null;
    }

    try {
        const location = `${lat},${lng}`;
        // Using Text Search (findplacefromtext or textsearch)
        // textsearch is more flexible for general queries
        const url = `${PLACES_API_BASE_URL}/textsearch/json?query=${encodeURIComponent(query)}&location=${location}&radius=5000&language=vi&key=${GOOGLE_MAPS_API_KEY}`;

        console.log(`🔍 [GOOGLE MAPS TEXT SEARCH]: "${query}"`);

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === "REQUEST_DENIED") {
            console.error("❌ Google Maps Text Search Error:", data.error_message || data.status);
            return null;
        }

        if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
            console.error("❌ Google Maps Text Search Error:", data.status, data.error_message);
            return null;
        }

        const results = data.results;

        if (results && results.length > 0) {
            const place = results[0];

            // Get photo URL from first photo if available
            let thumbnail: string | undefined = undefined;
            if (place.photos && place.photos.length > 0) {
                thumbnail = getGooglePhotoUrl(place.photos[0].photo_reference);
            }

            return {
                name: place.name,
                address: place.formatted_address || place.vicinity || "",
                lat: place.geometry?.location?.lat || 0,
                lng: place.geometry?.location?.lng || 0,
                place_id: place.place_id,
                distance: 0, // Distance calculation can be added if needed
                thumbnail: thumbnail
            };
        }
        return null;
    } catch (error) {
        console.error("❌ Google Maps Text Search Error:", error);
        return null;
    }
};

/**
 * Gets place details from Google Maps Places API
 * Returns detailed information about a specific place
 */
export const getPlaceDetail = async (placeId: string): Promise<any> => {
    if (!GOOGLE_MAPS_API_KEY) return null;
    try {
        // 1. Check cache first
        const cached = await getPlaceDetailCache(placeId);
        if (cached) {
            console.log(`📦 [CACHE HIT] Place detail for ${placeId}`);
            return cached;
        }

        console.log(`🔍 [GOOGLE MAPS PLACE DETAILS]: Fetching details for ${placeId}`);

        const url = `${PLACES_API_BASE_URL}/details/json?place_id=${placeId}&fields=name,formatted_address,geometry,rating,user_ratings_total,opening_hours,photos,reviews,formatted_phone_number,website,price_level,types&language=vi&key=${GOOGLE_MAPS_API_KEY}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.status === "REQUEST_DENIED") {
            console.error("❌ Google Maps Place Details Error:", data.error_message || data.status);
            return null;
        }

        if (data.status !== "OK") {
            console.error("❌ Google Maps Place Details Error:", data.status, data.error_message);
            return null;
        }

        if (data.result) {
            // Transform to match expected structure
            const result = data.result;

            // Get all photo URLs if available
            const photos = result.photos?.map((photo: any) =>
                getGooglePhotoUrl(photo.photo_reference)
            ) || [];
            console.log(`📸 [PLACE DETAILS] ${result.name}: Found ${photos.length} photos`);
            if (photos.length > 0) console.log(`📸 [FIRST PHOTO] ${photos[0].substring(0, 80)}...`);

            const placeDetail = {
                place_id: placeId,
                name: result.name,
                address: result.formatted_address,
                location: result.geometry?.location,
                rating: result.rating,
                user_ratings_total: result.user_ratings_total,
                opening_hours: result.opening_hours,
                photos: photos,
                reviews: result.reviews,
                phone: result.formatted_phone_number,
                website: result.website,
                price_level: result.price_level,
                types: result.types
            };

            // 2. Save to cache
            await savePlaceDetailCache(placeId, placeDetail);

            return placeDetail;
        }
        return null;
    } catch (error) {
        console.error("❌ Google Maps Place Details Error:", error);
        return null;
    }
};

/**
 * Generates a Google Maps link from coordinates and name
 * This allows users to open the location in Google Maps 
 */
export const getMapsURL = (lat: number, lng: number, name: string): string => {
    const safeName = name || "Nhà hàng";
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(safeName)}&location=${lat},${lng}`;
};

/**
 * Fallback Photo URL
 */
export const getPhotoUrl = (photoReference?: string): string => {
    if (!photoReference) {
        return 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800';
    }
    // If we have a URL (from SerpApi thumbnail), use it.
    if (photoReference.startsWith('http')) {
        return photoReference;
    }
    return `https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&q=80&w=800`;
};
