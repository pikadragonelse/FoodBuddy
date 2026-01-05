import { Colors } from "@/constants/theme";
import { exploreStyles as styles } from "@/styles/exploreStyles";
import React, { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

interface LocationModalProps {
  visible: boolean;
  onClose: () => void;
  onUpdateLocation: (address: string) => Promise<boolean>;
  onUseGPS: () => void;
  theme: typeof Colors.light;
  colorScheme: "light" | "dark";
}

export const LocationModal = ({
  visible,
  onClose,
  onUpdateLocation,
  onUseGPS,
  theme,
  colorScheme,
}: LocationModalProps) => {
  const [manualAddress, setManualAddress] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSubmit = async () => {
    if (!manualAddress.trim()) return;
    
    setIsUpdating(true);
    const success = await onUpdateLocation(manualAddress);
    setIsUpdating(false);
    
    if (success) {
      setManualAddress("");
      onClose();
    }
  };

  const handleGPS = () => {
    onUseGPS();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.locationModalOverlay}>
          <View
            style={[
              styles.locationModalContent,
              { backgroundColor: theme.background }
            ]}
          >
            <View style={styles.locationModalHeader}>
              <Text style={[styles.locationModalTitle, { color: theme.text }]}>
                Chọn vị trí của bạn 📍
              </Text>
              <TouchableOpacity
                onPress={onClose}
                style={styles.locationModalCloseBtn}
              >
                <Text style={[styles.locationModalCloseText, { color: theme.textSecondary }]}>
                  ✕
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.locationModalLabel, { color: theme.textSecondary }]}>
              Nhập địa chỉ bạn muốn tìm kiếm xung quanh:
            </Text>
            <TextInput
              value={manualAddress}
              onChangeText={setManualAddress}
              placeholder="VD: 123 Nguyễn Huệ, Quận 1, TP.HCM"
              placeholderTextColor={colorScheme === "dark" ? "#666" : "#999"}
              style={[
                styles.locationModalInput,
                {
                  backgroundColor: theme.surfaceSecondary,
                  color: theme.text
                }
              ]}
              autoFocus={true}
              onSubmitEditing={handleSubmit}
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isUpdating || !manualAddress.trim()}
              style={[
                styles.locationModalSubmitBtn,
                {
                  backgroundColor: isUpdating || !manualAddress.trim()
                    ? (colorScheme === "dark" ? "#374151" : "#D1D5DB")
                    : theme.tint
                }
              ]}
            >
              {isUpdating ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.locationModalSubmitText}>Cập nhật vị trí</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleGPS}
              style={styles.locationModalGpsBtn}
            >
              <Text style={[styles.locationModalGpsText, { color: theme.tint }]}>
                📍 Sử dụng GPS hiện tại
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
