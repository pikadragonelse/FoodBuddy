// ========================
// Location & Map Types
// ========================

/** Tọa độ GPS */
export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Kết quả từ Goong API */
export interface GoongPlace {
  place_id: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  name: string;
  compound?: {
    district?: string;
    commune?: string;
    province?: string;
  };
}

/** Restaurant từ grounding search */
export interface GroundedRestaurant {
  name: string;
  address: string;
  rating?: number;
  priceLevel?: string;
  distance?: string;
  lat?: number;
  lng?: number;
  placeId?: string;
  photoUrl?: string;
}

// ========================
// Local Cache Types
// ========================

/** Cached location metadata */
export interface CachedLocation {
  key: string; // "lat_lng" rounded to 3 decimals
  name: string; // "Quận 1, TP.HCM"
  lat: number;
  lng: number;
  lastUsed: number; // timestamp
  searchCount: number;
  isFavorite: boolean;
}

/** Location metadata storage */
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
  tags?: string[]; // ✅ Search keywords for cache filtering
  lastUpdated: number;
  expiresAt: number;
}

/** Cache statistics */
export interface CacheStats {
  totalSearches: number;
  totalRestaurants: number;
  totalLocations: number;
  cacheSize: number; // bytes
  oldestEntry: number; // timestamp
  newestEntry: number; // timestamp
}
