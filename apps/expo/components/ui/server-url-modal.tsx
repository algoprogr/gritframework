import { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { updateApiUrl, resetApiUrl, getCurrentApiUrl } from "@/lib/api";

interface ServerUrlModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ServerUrlModal({ visible, onClose }: ServerUrlModalProps) {
  const insets = useSafeAreaInsets();
  const [url, setUrl] = useState(getCurrentApiUrl().replace(/\/api$/, ""));
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    setError("");
    setSuccess(false);
    setTesting(true);
    try {
      await updateApiUrl(url);
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 600);
    } catch {
      setError("Cannot reach server. Check the URL and try again.");
    } finally {
      setTesting(false);
    }
  };

  const handleReset = async () => {
    setError("");
    setTesting(true);
    try {
      await resetApiUrl();
      setUrl(getCurrentApiUrl().replace(/\/api$/, ""));
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 600);
    } catch {
      setError("Failed to reset.");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        className="flex-1 items-center justify-center px-6"
        style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ width: "100%" }}
        >
          <View
            className="bg-white dark:bg-[#111118] rounded-[24px] overflow-hidden border border-[#E5E7EB] dark:border-[#1f1f2b]"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.2,
              shadowRadius: 24,
              elevation: 12,
              paddingBottom: insets.bottom + 20,
            }}
          >
            {/* Header */}
            <View className="flex-row items-center justify-between px-6 pt-5 pb-2">
              <Text className="text-[18px] font-bold text-[#0F1018] dark:text-white">
                Server URL
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                className="w-8 h-8 rounded-full items-center justify-center bg-[#F4F4F6] dark:bg-[#0a0a0f]"
              >
                <Ionicons name="close" size={18} color="#9CA3AF" />
              </Pressable>
            </View>

            <Text className="text-[13px] text-[#6B7280] dark:text-[#9090a8] px-6 mb-4 leading-5">
              Enter the address of your API server. Include the port but not
              /api — for example: http://192.168.1.8:8080
            </Text>

            {/* URL input */}
            <View className="mx-6 mb-4 bg-[#F4F4F6] dark:bg-[#0a0a0f] rounded-2xl border border-[#E5E7EB] dark:border-[#2a2a3a] flex-row items-center px-4" style={{ height: 52 }}>
              <Ionicons name="server-outline" size={17} color="#606078" />
              <TextInput
                className="flex-1 ml-2.5 text-[#0F1018] dark:text-white text-[15px]"
                placeholder="http://192.168.1.100:8080"
                placeholderTextColor="#606078"
                value={url}
                onChangeText={(t) => {
                  setUrl(t);
                  setError("");
                  setSuccess(false);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                editable={!testing}
              />
            </View>

            {/* Feedback */}
            {error ? (
              <View className="mx-6 mb-3 bg-[#ff6b6b]/10 border border-[#ff6b6b]/25 rounded-xl px-4 py-2.5 flex-row items-center">
                <Ionicons name="alert-circle" size={16} color="#ff6b6b" />
                <Text className="text-[#ff6b6b] text-[12.5px] ml-2 flex-1">{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View className="mx-6 mb-3 bg-[#22c55e]/10 border border-[#22c55e]/25 rounded-xl px-4 py-2.5 flex-row items-center">
                <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
                <Text className="text-[#22c55e] text-[12.5px] ml-2">Saved</Text>
              </View>
            ) : null}

            {/* Buttons */}
            <View className="mx-6">
              <Pressable
                onPress={handleSave}
                disabled={testing || !url.trim()}
                className="rounded-full bg-[#6c5ce7] flex-row items-center justify-center"
                style={{ height: 48, opacity: testing || !url.trim() ? 0.6 : 1 }}
              >
                {testing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white text-[15px] font-semibold">
                    Test & Save
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={handleReset}
                disabled={testing}
                className="mt-3 rounded-full border border-[#E5E7EB] dark:border-[#2a2a3a] items-center justify-center"
                style={{ height: 44 }}
              >
                <Text className="text-[#6B7280] dark:text-[#9090a8] text-[14px] font-medium">
                  Reset to Default
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
