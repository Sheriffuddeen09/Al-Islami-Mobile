
import { useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Trash2 } from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function DeleteGroupModal({
  chat,
  onClose,
  setChats,
  setActiveChat,
}) {
  const [loading, setLoading] = useState(false);

  const deleteGroup = async () => {
    if (!chat?.id || loading) return;

    try {
      setLoading(true);

      await api.post(`/api/groups/${chat.id}/delete`);

      // Remove group from chat list.
      setChats((prev) =>
        prev.filter((item) => item.id !== chat.id)
      );

      // Close active chat.
      setActiveChat(null);

      Toast.show({
        type: "success",
        text1: "Group deleted",
      });

      onClose();
    } catch (err) {
      console.error(
        "Delete group error:",
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to delete group",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 bg-black/60 items-center justify-center px-5">
        <View className="bg-white w-full max-w-80 rounded-xl p-5 shadow-lg">

          {/* Icon */}
          <View className="items-center mb-3">
            <View className="w-12 h-12 rounded-full bg-red-100 items-center justify-center">
              <Trash2 size={23} color="#EF4444" />
            </View>
          </View>

          {/* Title */}
          <Text className="text-lg font-semibold text-gray-900 text-center">
            Delete Group
          </Text>

          {/* Description */}
          <Text className="text-sm text-gray-800 text-center mt-2 leading-5">
            Are you sure you want to delete this group
            from your chat list?
          </Text>

          {/* Actions */}
          <View className="flex-row justify-end gap-3 mt-5">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-lg border border-gray-300"
            >
              <Text className="text-gray-700 font-medium">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={deleteGroup}
              disabled={loading}
              className={`bg-red-500 px-4 py-2.5 rounded-lg flex-row items-center justify-center gap-2 ${
                loading ? "opacity-70" : ""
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
