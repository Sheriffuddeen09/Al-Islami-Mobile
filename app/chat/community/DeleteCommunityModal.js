
import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
} from "react-native";

import { Trash2, X } from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function DeleteCommunityModal({
  community,
  onClose,
  setActiveCommunity,
  setCommunities,
}) {
  const [loading, setLoading] = useState(false);

  const deleteCommunity = async () => {
    if (!community?.id || loading) return;

    try {
      setLoading(true);

      await api.post(
        `/api/communities/${community.id}/delete`
      );

      setCommunities((prev) =>
        prev.filter((c) => c.id !== community.id)
      );

      setActiveCommunity((prev) =>
        prev?.id === community.id ? null : prev
      );

      Toast.show({
        type: "success",
        text1: "Community removed",
      });

      onClose();
    } catch (err) {
      console.error(
        "Delete community error:",
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to remove community",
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
      onRequestClose={() => {
        if (!loading) onClose();
      }}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-5">

        <View className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl">

          {/* ICON */}
          <View className="items-center mb-3">
            <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">
              <Trash2 size={27} color="#ef4444" />
            </View>
          </View>

          {/* TITLE */}
          <Text className="text-lg font-bold text-gray-900 text-center">
            Delete Channel
          </Text>

          {/* DESCRIPTION */}
          <Text className="text-sm text-gray-600 text-center mt-2 leading-5">
            Are you sure you want to delete this channel from your chat list?
          </Text>

          {/* COMMUNITY NAME */}
          {community?.community_name ? (
            <Text
              numberOfLines={1}
              className="text-gray-900 font-semibold text-center mt-3"
            >
              {community.community_name}
            </Text>
          ) : null}

          {/* ACTIONS */}
          <View className="flex-row justify-end gap-3 mt-6">

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="flex-1 py-3 rounded-xl border border-gray-300 items-center justify-center"
            >
              <Text className="text-gray-800 font-semibold">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={deleteCommunity}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-red-500 items-center justify-center flex-row gap-2"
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
