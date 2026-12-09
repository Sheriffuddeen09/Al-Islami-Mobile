
import { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { AlertTriangle, Trash2, X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function DeleteModal({
  message,
  currentUserId,
  setMessages,
  onClose,
}) {
  const [loading, setLoading] = useState(false);

  const isOwner =
    Number(message?.sender_id) === Number(currentUserId);

  const deleteMessage = async (type) => {
    if (loading || !message?.id) return;

    setLoading(true);

    try {
      const res = await api.delete(
        `/api/messages/${message.id}`,
        {
          data: { type },
        }
      );

      Toast.show({
        type: "success",
        text1: res.data.message || "Message deleted",
      });

      setMessages((prev) =>
        prev
          .map((msg) => {
            // Delete for everyone.
            if (
              msg.id === message.id &&
              res.data.deleted_for_everyone
            ) {
              return {
                ...msg,
                deleted: true,
                message: null,
                file: null,
                files: [],
              };
            }

            // Delete only for current user.
            if (
              msg.id === message.id &&
              !res.data.deleted_for_everyone
            ) {
              return null;
            }

            return msg;
          })
          .filter(Boolean)
      );
    } catch (err) {
      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to delete message",
      });
    } finally {
      setLoading(false);
      onClose();
    }
  };

  return (
    <Modal
      visible={!!message}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={loading ? undefined : onClose}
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
          {/* INFO */}
          <View className="items-center px-5 py-5">
            <View className="w-12 h-12 rounded-full bg-red-100 items-center justify-center mb-3">
              <AlertTriangle size={25} color="#DC2626" />
            </View>

            <Text className="text-base font-bold text-gray-900 dark:text-white text-center">
              Delete Message?
            </Text>

            <Text className="text-sm text-gray-600 dark:text-gray-300 text-center mt-3 leading-6">
              This message,
              {isOwner
                ? " You can delete it for yourself or for everyone."
                : " It will only be deleted for you."}
            </Text>

            {loading && (
              <View className="mt-4">
                <ActivityIndicator
                  size="large"
                  color="#DC2626"
                />
                <Text className="text-xs text-gray-500 mt-2">
                  Deleting message...
                </Text>
              </View>
            )}
          </View>

          {/* ACTIONS */}
          <View className="border-t border-gray-200 dark:border-gray-700 px-4 py-3">
            {isOwner ? (
              <View className="gap-2">
                {/* DELETE FOR EVERYONE */}
                <Pressable
                  onPress={() => deleteMessage("forEveryone")}
                  disabled={loading}
                  className="flex-row items-center justify-center gap-2 bg-red-600 rounded-lg py-3 active:bg-red-700"
                >
                  <Trash2 size={17} color="#FFFFFF" />

                  <Text className="text-white text-sm font-semibold">
                    Delete for Everyone
                  </Text>
                </Pressable>

                {/* DELETE FOR ME */}
                <Pressable
                  onPress={() => deleteMessage("forMe")}
                  disabled={loading}
                  className="flex-row items-center justify-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg py-3"
                >
                  <Trash2 size={17} color="#6B7280" />

                  <Text className="text-gray-800 dark:text-white text-sm font-semibold">
                    Delete for Me
                  </Text>
                </Pressable>

                {/* CANCEL */}
                <Pressable
                  onPress={onClose}
                  disabled={loading}
                  className="py-3 items-center"
                >
                  <Text className="text-gray-500 text-sm font-medium">
                    Cancel
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View className="flex-row items-center justify-between gap-3">
                <Pressable
                  onPress={onClose}
                  disabled={loading}
                  className="flex-1 py-3 items-center rounded-lg bg-gray-100 dark:bg-gray-800"
                >
                  <Text className="text-gray-700 dark:text-white text-sm font-semibold">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => deleteMessage("forMe")}
                  disabled={loading}
                  className="flex-1 py-3 items-center rounded-lg bg-red-600 active:bg-red-700"
                >
                  <Text className="text-white text-sm font-semibold">
                    Delete for Me
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}
