
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { SmartFoodSuggestion } from '@/services/foodService';
import { Image } from 'expo-image';
import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');

interface FoodCardProps {
  item: SmartFoodSuggestion;
}

export default function FoodCard({ item }: FoodCardProps) {
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme];

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceSecondary }]}>
      {/* Background Image */}
      <Image
        source={{ uri: item.photoUrl }}
        style={styles.image}
        contentFit="cover"
        transition={500}
      />

      {/* Dark Overlay */}
      <View style={styles.overlay} />

      {/* Price & Rating Badge - Moved to Top Right */}
      <View style={styles.badgeContainer}>
        {item.rating && (
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>⭐ {item.rating} ({item.reviewCount || 0})</Text>
          </View>
        )}
        <View style={styles.priceBadge}>
          <Text style={styles.priceText}>{item.priceRange || "Tùy món"}</Text>
        </View>
      </View>

      {/* Content Container */}
      <View style={styles.contentContainer}>
        {/* Restaurant Name */}
        <View style={styles.restaurantContainer}>
          <Text style={styles.restaurantName} numberOfLines={1}>
             📍 {item.restaurant}
          </Text>
        </View>

        {/* Mood Description */}
        <Text style={styles.moodText} numberOfLines={3}>
          "{item.reason}"
        </Text>

        {/* Separator */}
        <View style={styles.separator} />

        {/* Suggested Activity */}
        <View style={styles.activityContainer}>
          <Text style={styles.activityLabel}>✨ Sau đó thì sao?</Text>
          <Text style={styles.activityText} numberOfLines={2}>
            {item.suggestedActivity}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: width * 0.9,
    height: height * 0.7,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)', // Darken background for text legibility
    // Adding a subtle gradient effect using nested views or just solid is fine for "Phủ đen mờ"
    // For better readability at bottom, we might want a localized gradient, 
    // but a full overlay works for the "Blind Date" mystery feel.
  },
  contentContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: 40,
    justifyContent: 'flex-end',
  },
  restaurantContainer: {
    marginBottom: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  restaurantName: {
    color: '#FFCB45',
    fontWeight: 'bold',
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  moodText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
    marginBottom: 10,
    fontStyle: 'italic',
    lineHeight: 34,
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.4)',
    marginVertical: 12,
    width: '20%',
  },
  activityContainer: {
    marginBottom: 0,
  },
  activityLabel: {
    color: '#ddd', 
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  activityText: {
    fontSize: 15,
    color: '#E0E0E0',
    fontWeight: '500',
    lineHeight: 20,
  },
  badgeContainer: {
    position: 'absolute',
    top: 20,
    right: 20,
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  priceBadge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  priceText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  ratingBadge: {
    backgroundColor: 'rgba(255,107,0,0.9)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  ratingText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },
});
