import { Tabs } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol, IconSymbolName } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

// Animated Tab Icon with Scale Animation
const TabIcon = ({
  name,
  color,
  focused,
  isDark,
}: {
  name: IconSymbolName;
  color: string;
  focused: boolean;
  isDark: boolean;
}) => {
  const scaleAnim = useRef(new Animated.Value(focused ? 1 : 0.9)).current;
  const bgOpacity = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: focused ? 1.05 : 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }),
      Animated.timing(bgOpacity, {
        toValue: focused ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused]);

  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: 36,
        height: 36,
      }}
    >
      {/* Animated Background */}
      <Animated.View
        style={{
          position: "absolute",
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: isDark
            ? "rgba(255, 107, 0, 0.15)"
            : "rgba(255, 107, 0, 0.12)",
          opacity: bgOpacity,
          transform: [{ scale: scaleAnim }],
        }}
      />
      {/* Icon with Animation */}
      <Animated.View
        style={{
          transform: [{ scale: scaleAnim }],
        }}
      >
        <IconSymbol
          size={22}
          name={name}
          color={focused ? "#FF6B00" : color}
        />
      </Animated.View>
    </View>
  );
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? "light"];
  const isDark = colorScheme === "dark";
  const insets = useSafeAreaInsets();

  // Calculate tab bar height based on safe area
  const tabBarHeight = 60 + insets.bottom;
  const tabBarPaddingBottom = insets.bottom > 0 ? insets.bottom : 8;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: "#FF6B00",
        tabBarInactiveTintColor: theme.tabIconDefault,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          marginTop: 4,
        },
        tabBarStyle: {
          height: tabBarHeight,
          backgroundColor: isDark ? "#1E1E1E" : "#FFFFFF",
          borderTopWidth: 1,
          borderTopColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
          // Subtle shadows
          elevation: 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0.2 : 0.08,
          shadowRadius: 8,
          // Layout
          paddingBottom: tabBarPaddingBottom,
          paddingTop: 6,
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Khám phá",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="house.fill" color={color} focused={focused} isDark={isDark} />
          ),
        }}
      />
      <Tabs.Screen
        name="dating"
        options={{
          title: "Hẹn hò",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="heart.fill" color={color} focused={focused} isDark={isDark} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Trợ lý",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="message.fill" color={color} focused={focused} isDark={isDark} />
          ),
        }}
      />
      <Tabs.Screen
        name="cookbook"
        options={{
          title: "Công thức",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="book.fill" color={color} focused={focused} isDark={isDark} />
          ),
        }}
      />
    </Tabs>
  );
}
