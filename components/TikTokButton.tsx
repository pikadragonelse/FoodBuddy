import { FontAwesome5 } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { openTikTokSearch } from '../utils/tiktokLinker';

interface TikTokButtonProps {
    /** The search keyword to pass to TikTok (e.g., restaurant name or food type) */
    keyword: string;
}

/**
 * A reusable button component to open TikTok with a review search query
 * Uses TikTok's brand aesthetic with black background
 * Automatically prepends "Review" to the search keyword
 */
export default function TikTokButton({ keyword }: TikTokButtonProps) {
    const handlePress = () => {
        openTikTokSearch(keyword);
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            activeOpacity={0.7}
            className="bg-black w-full rounded-xl px-4 py-4 flex-row items-center shadow-lg"
            style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 8,
            }}
        >
            <View style={{ width: 30, alignItems: 'center' }}>
                <FontAwesome5 name="tiktok" size={20} color="white" />
            </View>
            <Text 
                className="flex-1 text-center text-white font-bold text-base" 
                numberOfLines={1} 
                adjustsFontSizeToFit
            >
                Xem Review trên TikTok
            </Text>
            <View style={{ width: 30 }} />
        </TouchableOpacity>
    );
}
