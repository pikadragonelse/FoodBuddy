import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { ExploreResult } from "@/services/exploreService";
import { openRestaurantInMaps } from "@/utils/mapLinker";
import React from "react";
import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface CompactFoodCardProps {
  item: ExploreResult;
  onPress?: () => void;
}

const formatDistance = (km: number): string => {
  if (km < 0) return "";
  if (km < 1) return `${Math.round(km * 1000)}m`;
  return `${km.toFixed(1)}km`;
};

const CompactFoodCard = ({ item, onPress }: CompactFoodCardProps) => {
  const colorScheme = useColorScheme() ?? "light";
  const theme = Colors[colorScheme];

  const handleDirections = () => {
    // Force Google Maps if the URL is Track-Asia (legacy/cached)
    if (item.googleMapsUrl && item.googleMapsUrl.includes('track-asia.com')) {
      openRestaurantInMaps(item.restaurantName, item.address);
      return;
    }

    if (item.googleMapsUrl) {
      Linking.openURL(item.googleMapsUrl).catch(() => {
        openRestaurantInMaps(item.restaurantName, item.address);
      });
    } else {
      openRestaurantInMaps(item.restaurantName, item.address);
    }
  };

  // Get tier badge info
  const getTierBadge = () => {
    if (item.tier === 1) {
      return { label: "🔥 Best Seller", color: "#F59E0B", bgColor: "rgba(245, 158, 11, 0.15)" };
    }
    if (item.tier === 2) {
      return { label: "💎 Hidden Gem", color: "#8B5CF6", bgColor: "rgba(139, 92, 246, 0.15)" };
    }
    return null;
  };

  const tierBadge = getTierBadge();

  return (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: theme.surfaceSecondary }]} 
      onPress={onPress} 
      activeOpacity={0.8}
    >
      {/* Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: item.photoUrl }}
          style={[styles.image, { backgroundColor: theme.border }]}
          resizeMode="cover"
        />
        {/* Open/Closed Badge */}
        {item.openNow !== undefined && (
          <View style={[
            styles.openBadge,
            { backgroundColor: item.openNow ? '#16a34a' : '#dc2626' }
          ]}>
            <Text style={styles.openBadgeText}>
              {item.openNow ? 'Mở' : 'Đóng'}
            </Text>
          </View>
        )}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Tier Badge */}
        {tierBadge && (
          <View style={[styles.tierBadge, { backgroundColor: tierBadge.bgColor }]}>
            <Text style={[styles.tierBadgeText, { color: tierBadge.color }]}>
              {tierBadge.label}
            </Text>
          </View>
        )}

        <Text style={[styles.dishName, { color: theme.text }]} numberOfLines={1}>
          {item.dishName}
        </Text>
        <Text style={[styles.restaurantName, { color: theme.textSecondary }]} numberOfLines={1}>
          {item.restaurantName}
        </Text>

        <View style={styles.metaRow}>
          {item.distance >= 0 && (
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>📍</Text>
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                {formatDistance(item.distance)}
              </Text>
            </View>
          )}
          {item.rating > 0 && (
            <View style={styles.metaItem}>
              <Text style={styles.metaIcon}>⭐</Text>
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                {item.rating}
                {item.reviewCount && item.reviewCount > 0 && (
                  <Text style={[styles.reviewCount, { color: theme.textSecondary }]}>
                    {` (${item.reviewCount})`}
                  </Text>
                )}
              </Text>
            </View>
          )}
          <View style={styles.metaItem}>
            <Text style={styles.metaIcon}>💰</Text>
            <Text style={[styles.metaText, { color: theme.textSecondary }]}>{item.priceRange}</Text>
          </View>
        </View>

        <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
          {item.description}
        </Text>
      </View>

      {/* Direction Button - Google Maps only */}
      <TouchableOpacity style={styles.directionBtn} onPress={handleDirections}>
        <Text style={styles.directionIcon}>🧭</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    borderRadius: 16,
    marginBottom: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  imageContainer: {
    position: "relative",
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  openBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  openBadgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "700",
  },
  content: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  tierBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  tierBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  dishName: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  restaurantName: {
    fontSize: 13,
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 6,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaIcon: {
    fontSize: 11,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "500",
  },
  reviewCount: {
    fontSize: 10,
    fontWeight: "400",
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
  },
  directionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#4285F4", // Google Maps blue
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginLeft: 8,
  },
  directionIcon: {
    fontSize: 20,
  },
});

export default CompactFoodCard;
