
import { useState } from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";

import {
  X,
  LogOut,
} from "lucide-react-native";

import api from "../../Api/axios";
import Toast from "react-native-toast-message";

export default function ExitGroupModal({ chat, onClose }) {
  const [loading, setLoading] = useState(false);

  const exitGroup = async () => {
    if (loading || !chat?.id) return;

    try {
      setLoading(true);

      await api.post(`/api/groups/${chat.id}/exit`);

      Toast.show({
        type: "success",
        text1: "You left the group",
      });

      onClose?.();
    } catch (err) {
      console.error(
        "Exit group error:",
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1: "Failed to exit group",
        text2: err.response?.data?.message || "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? () => {} : onClose}
    >
      <View className="flex-1 bg-black/50 items-center justify-center px-4">
        <View className="bg-white w-full max-w-[340px] rounded-2xl py-4 shadow-xl">
          {/* HEADER */}
          <View className="flex-row justify-between items-center mb-3 py-3 px-4">
            <Text className="text-gray-900 font-semibold text-lg">
              Exit Group
            </Text>

            <Pressable
              onPress={onClose}
              disabled={loading}
              hitSlop={10}
            >
              <X size={26} color="#374151" />
            </Pressable>
          </View>

          {/* BODY */}
          <View className="px-5 py-4 border-y border-gray-100">
            <View className="items-center mb-3">
              <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">
                <LogOut size={26} color="#EF4444" />
              </View>
            </View>

            <Text className="text-sm text-gray-800 text-center leading-6">
              Are you sure you want to exit this group?
              {"\n"}
              You won't be able to access this group anymore.
            </Text>
          </View>

          {/* ACTIONS */}
          <View className="flex-row justify-end gap-3 py-3 px-4">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-5 py-2.5 rounded-lg bg-gray-100"
            >
              <Text className="text-gray-700 font-medium">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={exitGroup}
              disabled={loading}
              className={`px-5 py-2.5 rounded-lg bg-red-500 flex-row items-center justify-center ${
                loading ? "opacity-70" : "active:bg-red-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text className="text-white font-semibold">
                  Exit
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
