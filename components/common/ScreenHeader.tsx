import { Colors } from "@/constants/theme";
import { Image } from "expo-image";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

// ========================
// Screen Header Component
// ========================

interface ScreenHeaderProps {
  /** Tiêu đề chính */
  title: string;
  /** Phụ đề */
  subtitle: string;
  /** Theme colors */
  theme: typeof Colors.light;
  /** Component bên phải (VD: button) */
  rightComponent?: React.ReactNode;
  /** Custom style cho container */
  style?: object;
}

/**
 * Header dùng chung cho tất cả các screens
 * Bao gồm: Logo + Title/Subtitle + Optional right component
 */
export const ScreenHeader = ({
  title,
  subtitle,
  theme,
  rightComponent,
  style,
}: ScreenHeaderProps) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.leftContent}>
        {/* Logo */}
        <Image
          source={require("@/assets/images/icon.png")}
          style={styles.logo}
          contentFit="cover"
          transition={100}
        />
        
        {/* Title & Subtitle */}
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: theme.text }]}>
            {title}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {subtitle}
          </Text>
        </View>
      </View>

      {/* Right Component (optional) */}
      {rightComponent && (
        <View style={styles.rightContent}>
          {rightComponent}
        </View>
      )}
    </View>
  );
};

// ========================
// Styles
// ========================
const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  leftContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 13,
  },
  rightContent: {
    marginLeft: 12,
  },
});

export default ScreenHeader;
