// ========================
// Tag Normalization Map
// ========================
// Maps Vietnamese category names to normalized English tags
// This ensures consistent cache queries and better performance

export const TAG_MAP: Record<string, string> = {
    // Meal Categories
    'Bữa sáng': 'breakfast',
    'Bữa trưa': 'lunch',
    'Bữa tối': 'dinner',
    'Bữa sáng muộn': 'brunch',
    'Ăn vặt': 'snack',
    'Ăn đêm': 'late_night',

    // Cuisine Types
    'Món Việt': 'vietnamese',
    'Món Hàn': 'korean',
    'Món Nhật': 'japanese',
    'Món Thái': 'thai',
    'Món Trung': 'chinese',
    'Món Ý': 'italian',
    'Món Pháp': 'french',
    'Fast Food': 'fast_food',

    // Occasion
    'Hẹn hò': 'date',
    'Gia đình': 'family',
    'Bạn bè': 'friends',
    'Công việc': 'business',
    'Một mình': 'solo',

    // Budget
    'Bình dân': 'budget',
    'Trung bình': 'mid_range',
    'Cao cấp': 'premium',
    'Sang trọng': 'luxury',
    'Xế chiều': 'afternoon_tea',
};

/**
 * Normalize a Vietnamese category name to English tag
 * @param categoryName - Vietnamese category name (e.g., "Bữa sáng")
 * @returns Normalized English tag (e.g., "breakfast")
 */
export function normalizeTag(categoryName: string): string {
    const normalized = TAG_MAP[categoryName];
    if (!normalized) {
        return categoryName.toLowerCase().replace(/\s+/g, '_');
    }
    return normalized;
}

/**
 * Normalize multiple tags
 */
export function normalizeTags(categoryNames: string[]): string[] {
    return categoryNames.map(normalizeTag);
}
