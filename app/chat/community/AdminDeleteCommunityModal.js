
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

export default function AdminDeleteCommunityModal({
  activeCommunity,
  onClose,
  setActiveCommunity,
  setCommunities,
}) {
  const [loading, setLoading] = useState(false);

  const handleDeleteChannel = async () => {
    if (!activeCommunity?.id || loading) return;

    try {
      setLoading(true);

      await api.post(
        `/api/communities/${activeCommunity.id}/admin-delete`
      );

      Toast.show({
        type: "success",
        text1: "Channel deleted",
      });

      // Remove from admin list only
      setCommunities((prev) =>
        prev.filter(
          (community) =>
            community.id !== activeCommunity.id
        )
      );

      setActiveCommunity(null);

      onClose?.();
    } catch (error) {
      console.error(
        "Delete channel error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Failed to delete channel",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={!!activeCommunity}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 bg-black/50 items-center justify-center px-5">
        <View className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-lg">

          {/* HEADER */}
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="w-10 h-10 rounded-full bg-red-100 items-center justify-center">
                <Trash2 size={20} color="#dc2626" />
              </View>

              <Text className="text-lg font-bold text-gray-900">
                Delete Channel
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={18} color="#4b5563" />
            </Pressable>
          </View>

          {/* MESSAGE */}
          <Text className="text-sm text-gray-600 mt-4 leading-6">
            Are you sure you want to delete this Channel
            from your chat list?
          </Text>

          {/* ACTIONS */}
          <View className="flex-row justify-end gap-3 mt-6">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-5 py-2.5 rounded-lg border border-gray-300"
            >
              <Text className="text-gray-800 font-semibold">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={handleDeleteChannel}
              disabled={loading}
              className={`px-5 py-2.5 rounded-lg flex-row items-center justify-center gap-2 ${
                loading ? "bg-red-300" : "bg-red-500"
              }`}
            >
              {loading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="white"
                  />

                  <Text className="text-white font-semibold">
                    Deleting
                  </Text>
                </>
              ) : (
                <Text className="text-white font-semibold">
                  Delete
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
