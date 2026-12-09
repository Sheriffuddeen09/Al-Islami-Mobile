
import { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Trash2, X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function ClearChatModal({
  chatId,
  onClose,
  onCleared,
}) {
  const [loading, setLoading] = useState(false);

  const clearChat = async () => {
    if (loading) return;

    setLoading(true);

    try {
      await api.delete(`/api/chats/${chatId}/clear`);

      Toast.show({
        type: "success",
        text1: "Chat cleared",
      });

      onCleared();
      onClose();
    } catch (err) {
      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to clear chat",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={!!chatId}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-5">
        {/* BACKDROP */}
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          disabled={loading}
        />

        {/* MODAL */}
        <View className="w-full max-w-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-2xl overflow-hidden">
          {/* HEADER */}
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <View className="flex-row items-center gap-2">
              <Trash2 size={19} color="#DC2626" />

              <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                Clear Chat?
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="p-1"
            >
              <X size={21} color="#9CA3AF" />
            </Pressable>
          </View>

          {/* MESSAGE */}
          <View className="px-5 py-7 items-center">
            <Text className="text-sm text-gray-700 dark:text-gray-300 text-center leading-6">
              This will remove all messages only for you?
            </Text>

            <Text className="text-sm font-bold text-gray-900 dark:text-white text-center mt-2">
              All messages will be lost.
            </Text>
          </View>

          {/* ACTIONS */}
          <View className="flex-row justify-center gap-4 pb-6 px-4">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-6 py-3 bg-gray-800 rounded-lg active:bg-gray-700"
            >
              <Text className="text-white text-sm font-medium">
                No
              </Text>
            </Pressable>

            <Pressable
              onPress={clearChat}
              disabled={loading}
              className={`px-5 py-3 rounded-lg flex-row items-center justify-center ${
                loading
                  ? "bg-red-400"
                  : "bg-red-600 active:bg-red-700"
              }`}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text className="text-white text-sm font-semibold">
                  Yes, Clear
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
