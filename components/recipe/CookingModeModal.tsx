import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from "react-native";
import { CookingMode } from "./RecipeComponents";

interface CookingModeModalProps {
  visible: boolean;
  currentMode: CookingMode;
  onConfirm: (mode: CookingMode) => void;
  onClose: () => void;
  theme: typeof Colors.light;
}

export const CookingModeModal = ({
  visible,
  currentMode,
  onConfirm,
  onClose,
  theme,
}: CookingModeModalProps) => {
  const [selectedMode, setSelectedMode] = useState<CookingMode>(currentMode);

  // Reset selection when modal opens
  useEffect(() => {
    if (visible) {
      setSelectedMode(currentMode);
    }
  }, [visible, currentMode]);

  const handleConfirm = () => {
    onConfirm(selectedMode);
  };

  const options: { mode: CookingMode; icon: string; title: string; desc: string }[] = [
    {
      mode: "home",
      icon: "🏠",
      title: "Nấu tại nhà",
      desc: "Nguyên liệu dễ tìm, cách làm đơn giản hóa.",
    },
    {
      mode: "restaurant",
      icon: "👨‍🍳",
      title: "Chuẩn quán",
      desc: "Đầy đủ gia vị, kỹ thuật chuyên sâu.",
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.container,
                { backgroundColor: theme.background },
              ]}
            >
              {/* Header */}
              <View style={styles.header}>
                <Text style={[styles.title, { color: theme.text }]}>
                  Chế độ nấu
                </Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={theme.text} />
                </TouchableOpacity>
              </View>

              {/* Body */}
              <View style={styles.body}>
                {options.map((option) => {
                  const isSelected = selectedMode === option.mode;
                  return (
                    <TouchableOpacity
                      key={option.mode}
                      style={[
                        styles.optionItem,
                        {
                          backgroundColor: theme.surfaceSecondary,
                          borderColor: isSelected ? theme.tint : "transparent",
                        },
                      ]}
                      onPress={() => setSelectedMode(option.mode)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.optionIcon}>{option.icon}</Text>
                      <View style={styles.optionContent}>
                        <Text
                          style={[
                            styles.optionTitle,
                            { color: isSelected ? theme.tint : theme.text },
                          ]}
                        >
                          {option.title}
                        </Text>
                        <Text
                          style={[
                            styles.optionDesc,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {option.desc}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.radioCircle,
                          {
                            borderColor: isSelected ? theme.tint : theme.border,
                          },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.radioDot,
                              { backgroundColor: theme.tint },
                            ]}
                          />
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Footer */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={[styles.btnCancel, { borderColor: theme.border }]}
                  onPress={onClose}
                >
                  <Text style={[styles.btnTextCancel, { color: theme.text }]}>
                    Hủy
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btnConfirm, { backgroundColor: theme.tint }]}
                  onPress={handleConfirm}
                >
                  <Text style={styles.btnTextConfirm}>Xác nhận</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  container: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 30,
    width: "100%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
  },
  closeButton: {
    padding: 4,
  },
  body: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1.5,
  },
  optionIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 12,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  btnTextCancel: {
    fontSize: 16,
    fontWeight: "600",
  },
  btnTextConfirm: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});
