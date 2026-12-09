
import React, { useState } from "react";

import {
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
} from "react-native";

import { Trash2 } from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function DeleteMessageModal({
  open,
  onClose,
  message,
  setMessages,
}) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!message?.id || loading) return;

    setLoading(true);

    Toast.show({
      type: "info",
      text1: "Deleting message...",
    });

    try {
      const formData = new FormData();

      formData.append("action", "delete");
      formData.append(
        "community_id",
        String(message.community_id)
      );
      formData.append(
        "message_id",
        String(message.id)
      );

      const { data } = await api.post(
        "/api/community/message",
        formData,
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id
            ? {
                ...m,
                deleted_at:
                  data.deleted_at ||
                  new Date().toISOString(),
              }
            : m
        )
      );

      Toast.show({
        type: "success",
        text1: "Message deleted",
      });

      onClose();
    } catch (error) {
      console.error(
        "Delete message error:",
        error.response?.data || error.message
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          error.message ||
          "Failed to delete message",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open || !message) return null;

  return (
    <Modal
      visible={open && !!message}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onClose();
      }}
    >
      <View className="flex-1 bg-black/70 items-center justify-center px-4">

        <View className="w-full max-w-md bg-[#111] border border-white/10 rounded-3xl p-6">

          {/* ICON */}
          <View className="w-12 h-12 rounded-full bg-red-500/15 items-center justify-center mb-4">
            <Trash2 size={24} color="#ef4444" />
          </View>

          {/* TITLE */}
          <Text className="text-white text-lg font-semibold mb-2">
            Delete Message
          </Text>

          {/* DESCRIPTION */}
          <Text className="text-sm text-gray-400 mb-6 leading-5">
            This message will be deleted for everyone.
          </Text>

          {/* ACTIONS */}
          <View className="flex-row justify-end gap-3">

            <Pressable
              disabled={loading}
              onPress={onClose}
              className="px-4 py-3 rounded-xl bg-[#222] items-center justify-center"
            >
              <Text className="text-white font-medium">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              disabled={loading}
              onPress={handleDelete}
              className="px-5 py-3 rounded-xl bg-red-600 min-w-[120px] flex-row items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="white"
                  />
                  <Text className="text-white font-semibold">
                    Deleting...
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
