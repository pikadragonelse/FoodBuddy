import { Tabs } from "expo-router";
import React from "react";
import { Platform, View } from "react-native";

import { HapticTab } from "@/components/haptic-tab";
import { IconSymbol, IconSymbolName } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

// Custom Tab Icon with Active Circle Background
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
  return (
    <View
      style={{
        alignItems: "center",
        justifyContent: "center",
        width: focused ? 52 : 40,
        height: focused ? 52 : 40,
        borderRadius: 26,
        backgroundColor: focused
          ? isDark
            ? "rgba(255, 107, 0, 0.15)"
            : "rgba(255, 107, 0, 0.1)"
          : "transparent",
        marginTop: focused ? -12 : 0, // Pop up effect for active
      }}
    >
      <IconSymbol
        size={focused ? 26 : 24}
        name={name}
        color={focused ? "#FF6B00" : color}
      />
    </View>
  );
};

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const theme = Colors[colorScheme ?? "light"];
  const isDark = colorScheme === "dark";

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
          marginTop: 2,
        },
        tabBarStyle: {
          position: "absolute",
          bottom: Platform.OS === "ios" ? 28 : 16,
          left: 16,
          right: 16,
          height: 72,
          borderRadius: 24,
          backgroundColor: isDark ? "#1E1E1E" : "#FFFFFF",
          borderTopWidth: 0,
          // Shadows
          elevation: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: isDark ? 0.3 : 0.12,
          shadowRadius: 16,
          // Layout
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarItemStyle: {
          paddingTop: 4,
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
