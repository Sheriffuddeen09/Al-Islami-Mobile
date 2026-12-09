
import { useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
} from "react-native";

import { Trash2, X } from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function ClearCommunityModal({
  communityId,
  onClose,
  onCleared,
}) {
  const [loading, setLoading] = useState(false);

  const clearCommunity = async () => {
    if (!communityId || loading) return;

    setLoading(true);

    try {
      await api.delete(
        `/api/communities/${communityId}/clear`
      );

      Toast.show({
        type: "success",
        text1: "Community chat cleared",
      });

      onCleared?.();
      onClose?.();

    } catch (error) {
      console.error(
        "Clear community error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Failed to clear community",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={!!communityId}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center px-5">

        <View className="w-full max-w-sm bg-[#171717] border border-white/20 rounded-2xl overflow-hidden shadow-2xl">

          {/* HEADER */}
          <View className="flex-row items-center justify-between p-4 border-b border-white/10">
            <View className="flex-row items-center gap-2">
              <Trash2 size={19} color="#ef4444" />

              <Text className="text-white text-sm font-semibold">
                Clear Chat?
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="p-1"
            >
              <X size={20} color="#9ca3af" />
            </Pressable>
          </View>

          {/* MESSAGE */}
          <View className="px-5 py-7 items-center">
            <Text className="text-gray-300 text-sm text-center leading-6">
              This will remove all messages only for you?
            </Text>

            <Text className="text-white font-bold text-sm text-center mt-2">
              All messages will be lost.
            </Text>
          </View>

          {/* BUTTONS */}
          <View className="flex-row justify-center gap-4 mb-5 px-4">

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-6 py-3 bg-gray-800 rounded-lg min-w-[90px] items-center"
            >
              <Text className="text-white text-sm font-semibold">
                No
              </Text>
            </Pressable>

            <Pressable
              onPress={clearCommunity}
              disabled={loading}
              className={`px-5 py-3 rounded-lg min-w-[110px] items-center justify-center ${
                loading ? "bg-red-400" : "bg-red-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="white"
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
