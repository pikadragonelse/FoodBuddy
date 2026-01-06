import { Colors } from "@/constants/theme";
import React from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

// ========================
// Types
// ========================
export type ErrorType = "general" | "quota" | "network" | "notfound";

interface ErrorScreenProps {
  type?: ErrorType;
  title?: string;
  message?: string;
  onRetry?: () => void;
  theme: typeof Colors.light;
}

// ========================
// Error Configs
// ========================
const ERROR_CONFIGS: Record<ErrorType, { icon: string; title: string; message: string }> = {
  general: {
    icon: "😅",
    title: "Oops! Có lỗi rồi",
    message: "Hệ thống đang gặp trục trặc.\nBạn thử lại sau nhé!",
  },
  quota: {
    icon: "😢",
    title: "Hết lượt truy cập",
    message: "Ứng dụng đã hết lượt sử dụng hôm nay.\nVui lòng quay lại vào ngày mai nhé!",
  },
  network: {
    icon: "📡",
    title: "Mất kết nối",
    message: "Không thể kết nối đến máy chủ.\nKiểm tra lại mạng và thử lại nhé!",
  },
  notfound: {
    icon: "🔍",
    title: "Không tìm thấy",
    message: "Không có kết quả phù hợp.\nThử tìm kiếm khác nhé!",
  },
};

// ========================
// Error Screen Component
// ========================
export const ErrorScreen = ({
  type = "general",
  title,
  message,
  onRetry,
  theme,
}: ErrorScreenProps) => {
  const config = ERROR_CONFIGS[type];

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: theme.surfaceSecondary }]}>
        <Text style={styles.icon}>{config.icon}</Text>
      </View>
      
      <Text style={[styles.title, { color: theme.text }]}>
        {title || config.title}
      </Text>
      
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {message || config.message}
      </Text>

      {onRetry && type !== "quota" && (
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: theme.tint }]}
          onPress={onRetry}
          activeOpacity={0.8}
        >
          <Text style={styles.retryText}>🔄 Thử lại</Text>
        </TouchableOpacity>
      )}

      {type === "quota" && (
        <View style={[styles.quotaNotice, { backgroundColor: theme.surfaceSecondary }]}>
          <Text style={[styles.quotaText, { color: theme.textSecondary }]}>
            💡 Mẹo: Dùng ứng dụng vào giờ thấp điểm để có trải nghiệm tốt hơn
          </Text>
        </View>
      )}
    </View>
  );
};

// ========================
// Inline Error State (for smaller areas)
// ========================
interface InlineErrorProps {
  message?: string;
  onRetry?: () => void;
  theme: typeof Colors.light;
}

export const InlineError = ({
  message = "Có lỗi xảy ra",
  onRetry,
  theme,
}: InlineErrorProps) => (
  <View style={styles.inlineContainer}>
    <Text style={styles.inlineIcon}>😅</Text>
    <Text style={[styles.inlineMessage, { color: theme.textSecondary }]}>
      {message}
    </Text>
    {onRetry && (
      <TouchableOpacity onPress={onRetry} style={styles.inlineRetry}>
        <Text style={[styles.inlineRetryText, { color: theme.tint }]}>
          Thử lại
        </Text>
      </TouchableOpacity>
    )}
  </View>
);

// ========================
// Helper to detect error type
// ========================
export const getErrorType = (error: any): ErrorType => {
  // Handle both error.message and error directly as string
  const errorMessage = (error?.message || error?.error || String(error) || "").toLowerCase();
  const errorCode = error?.code || error?.status || "";

  // Quota/Rate limit errors (including SerpApi specific)
  if (
    errorMessage.includes("quota") ||
    errorMessage.includes("rate limit") ||
    errorMessage.includes("exceeded") ||
    errorMessage.includes("run out of") ||
    errorMessage.includes("out of searches") ||
    errorMessage.includes("limit reached") ||
    errorMessage.includes("too many requests") ||
    errorMessage.includes("429") ||
    errorCode === 429 ||
    errorCode === "RESOURCE_EXHAUSTED"
  ) {
    return "quota";
  }

  // Network errors
  if (
    errorMessage.includes("network") ||
    errorMessage.includes("timeout") ||
    errorMessage.includes("fetch") ||
    errorMessage.includes("connection")
  ) {
    return "network";
  }

  // Not found errors
  if (
    errorMessage.includes("not found") ||
    errorMessage.includes("404") ||
    errorCode === 404
  ) {
    return "notfound";
  }

  return "general";
};

// ========================
// Styles
// ========================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  icon: {
    fontSize: 48,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 12,
  },
  message: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 32,
  },
  retryButton: {
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  quotaNotice: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    maxWidth: 300,
  },
  quotaText: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },
  // Inline styles
  inlineContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 8,
  },
  inlineIcon: {
    fontSize: 20,
  },
  inlineMessage: {
    fontSize: 14,
    fontWeight: "500",
  },
  inlineRetry: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  inlineRetryText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
