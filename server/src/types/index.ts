export interface SmartFoodSuggestion {
    id: string;
    dishName: string;
    reason: string;
    suggestedActivity: string;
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
    priceRange?: string;
    keywords: {
        grab: string;
        tiktok: string;
    };
}

export interface CacheSearchRequest {
    location: string;
    tags: string[];
    radius?: number;
    suggestions: SmartFoodSuggestion[];
}

export interface RestaurantRequest {
    placeId: string;
    name: string;
    address?: string;
    lat?: number;
    lng?: number;
    rating?: number;
    reviewCount?: number;
    photoUrl?: string;
    openNow?: boolean;
    priceRange?: string;
}
