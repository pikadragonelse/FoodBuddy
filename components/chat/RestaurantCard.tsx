import { Colors } from "@/constants/theme";
import type { ChatRestaurant } from "@/types";
import { Image } from "expo-image";
import * as Linking from "expo-linking";
import React from "react";
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

// ========================
// Restaurant Card Component
// ========================
interface RestaurantCardProps {
  restaurant: ChatRestaurant;
  theme: typeof Colors.light;
  colorScheme: "light" | "dark";
}

export const RestaurantCard = ({
  restaurant,
  theme,
  colorScheme,
}: RestaurantCardProps) => {
  const isDark = colorScheme === "dark";

  const handleOpenMaps = () => {
    if (restaurant.googleMapsUrl) {
      Linking.openURL(restaurant.googleMapsUrl);
    }
  };

  const formatDistance = (km: number): string => {
    if (km < 1) return `${Math.round(km * 1000)}m`;
    return `${km.toFixed(1)}km`;
  };

  return (
    <View
      style={[
        cardStyles.container,
        { backgroundColor: isDark ? "#1E1E1E" : "#FFFFFF" },
      ]}
    >
      {/* Restaurant Image */}
      <Image
        source={{ uri: restaurant.photoUrl }}
        style={cardStyles.image}
        contentFit="cover"
        transition={200}
      />

      {/* Content */}
      <View style={cardStyles.content}>
        {/* Restaurant Name */}
        <Text
          style={[cardStyles.name, { color: theme.text }]}
          numberOfLines={1}
        >
          {restaurant.name}
        </Text>

        {/* Rating & Distance Row */}
        <View style={cardStyles.infoRow}>
          {restaurant.rating && (
            <View style={cardStyles.ratingContainer}>
              <Text style={cardStyles.star}>⭐</Text>
              <Text style={[cardStyles.rating, { color: theme.text }]}>
                {restaurant.rating}
              </Text>
              {restaurant.reviewCount && (
                <Text
                  style={[cardStyles.reviewCount, { color: theme.textSecondary }]}
                >
                  ({restaurant.reviewCount})
                </Text>
              )}
            </View>
          )}
          <Text style={[cardStyles.distance, { color: theme.tint }]}>
            📍 {formatDistance(restaurant.distance)}
          </Text>
        </View>

        {/* Address */}
        <Text
          style={[cardStyles.address, { color: theme.textSecondary }]}
          numberOfLines={2}
        >
          {restaurant.address}
        </Text>

        {/* Open Status */}
        {restaurant.openNow !== undefined && (
          <View
            style={[
              cardStyles.statusBadge,
              {
                backgroundColor: restaurant.openNow
                  ? isDark
                    ? "rgba(34, 197, 94, 0.2)"
                    : "#DCFCE7"
                  : isDark
                  ? "rgba(239, 68, 68, 0.2)"
                  : "#FEE2E2",
              },
            ]}
          >
            <Text
              style={[
                cardStyles.statusText,
                { color: restaurant.openNow ? "#16a34a" : "#dc2626" },
              ]}
            >
              {restaurant.openNow ? "Đang mở cửa" : "Đã đóng cửa"}
            </Text>
          </View>
        )}

        {/* Google Maps Button */}
        <TouchableOpacity
          style={[cardStyles.mapsButton, { backgroundColor: theme.tint }]}
          onPress={handleOpenMaps}
          activeOpacity={0.8}
        >
          <Text style={cardStyles.mapsButtonText}>🗺️ Chỉ đường</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ========================
// Restaurant Cards List (Horizontal Scroll)
// ========================
interface RestaurantCardsListProps {
  restaurants: ChatRestaurant[];
  theme: typeof Colors.light;
  colorScheme: "light" | "dark";
}

export const RestaurantCardsList = ({
  restaurants,
  theme,
  colorScheme,
}: RestaurantCardsListProps) => {
  if (!restaurants || restaurants.length === 0) return null;

  return (
    <View style={cardStyles.listContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={cardStyles.scrollContent}
      >
        {restaurants.map((restaurant, index) => (
          <RestaurantCard
            key={restaurant.id || index}
            restaurant={restaurant}
            theme={theme}
            colorScheme={colorScheme}
          />
        ))}
      </ScrollView>
    </View>
  );
};

// ========================
// Styles
// ========================
const cardStyles = StyleSheet.create({
  listContainer: {
    marginTop: 12,
    marginHorizontal: -8,
  },
  scrollContent: {
    paddingHorizontal: 4,
    gap: 12,
  },
  container: {
    width: 220,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  image: {
    width: "100%",
    height: 120,
  },
  content: {
    padding: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  star: {
    fontSize: 12,
  },
  rating: {
    fontSize: 13,
    fontWeight: "600",
  },
  reviewCount: {
    fontSize: 11,
  },
  distance: {
    fontSize: 12,
    fontWeight: "600",
  },
  address: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginBottom: 10,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  mapsButton: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  mapsButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
});
