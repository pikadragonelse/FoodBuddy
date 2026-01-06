import { Image } from "expo-image";
import React from "react";
import { StyleSheet, View } from "react-native";

// ========================
// App Logo Component
// ========================

interface AppLogoProps {
  /** Kích thước logo (default: 36) */
  size?: number;
  /** Style cho container */
  style?: object;
}

/**
 * Logo FoodBuddy dùng chung cho toàn app
 * Sử dụng trong headers, chat avatar, splash screen...
 */
export const AppLogo = ({ size = 36, style }: AppLogoProps) => {
  return (
    <View style={[styles.container, style]}>
      <Image
        source={require("@/assets/images/icon.png")}
        style={[
          styles.logo,
          {
            width: size,
            height: size,
            borderRadius: size * 0.22, // Rounded corners like app icon
          },
        ]}
        contentFit="cover"
        transition={100}
      />
    </View>
  );
};

// ========================
// Small Logo for Headers
// ========================
interface HeaderLogoProps {
  style?: object;
}

export const HeaderLogo = ({ style }: HeaderLogoProps) => (
  <AppLogo size={48} style={style} />
);

// ========================
// Chat Avatar Logo
// ========================
interface ChatAvatarLogoProps {
  style?: object;
}

export const ChatAvatarLogo = ({ style }: ChatAvatarLogoProps) => (
  <AppLogo size={32} style={style} />
);

// ========================
// Styles
// ========================
const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  logo: {
    backgroundColor: "transparent",
  },
});

export default AppLogo;
