
import { useState, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import {
  X,
  Check,
  Pencil,
} from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

import api from "../../Api/axios";
import { encryptMessage } from "../../utils/encryption";

export default function EditModal({
  message,
  onMessageUpdate,
  onClose,
  chatId,
}) {
  const [editText, setEditText] = useState(
    message?.message || ""
  );

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setEditText(message?.message || "");
  }, [message?.id]);

  const saveEdit = async () => {
    if (!editText.trim()) {
      Toast.show({
        type: "error",
        text1: "Message cannot be empty",
      });
      return;
    }

    if (loading) return;

    setLoading(true);

    try {
      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      if (!chatKey) {
        Toast.show({
          type: "error",
          text1: "Encryption key missing",
        });
        return;
      }

      const encrypted = await encryptMessage(
        editText,
        chatKey
      );

      const res = await api.put(
        `/api/messages/${message.id}`,
        {
          message: encrypted.encrypted,
          iv: encrypted.iv,
        }
      );

      const updatedMessage = {
        ...res.data.message,
        message: editText,
      };

      onMessageUpdate(updatedMessage);

      Toast.show({
        type: "success",
        text1: "Message updated",
      });

      onClose();
    } catch (err) {
      console.error("Edit message error:", err);

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          err.message ||
          "Failed to update message",
      });
    } finally {
      setLoading(false);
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
      <KeyboardAvoidingView
        className="flex-1 bg-black/60 justify-center items-center px-4"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* BACKDROP */}
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          disabled={loading}
        />

        {/* MODAL CONTENT */}
        <View className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden shadow-2xl">
          {/* HEADER */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-xl bg-blue-500/10 items-center justify-center">
                <Pencil size={19} color="#3B82F6" />
              </View>

              <View>
                <Text className="text-base font-semibold text-gray-900 dark:text-white">
                  Edit message
                </Text>

                <Text className="text-xs text-gray-500 mt-0.5">
                  Make changes to your message
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="w-9 h-9 rounded-full items-center justify-center active:bg-gray-100 dark:active:bg-gray-800"
            >
              <X size={19} color="#9CA3AF" />
            </Pressable>
          </View>

          {/* BODY */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            className="max-h-[450px]"
          >
            <View className="p-5">
              <Text className="text-xs font-medium text-gray-500 mb-2">
                Your message
              </Text>

              {/* TEXT INPUT */}
              <View className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <TextInput
                  value={editText}
                  onChangeText={setEditText}
                  editable={!loading}
                  multiline
                  autoFocus
                  textAlignVertical="top"
                  placeholder="Write your message..."
                  placeholderTextColor="#9CA3AF"
                  className="w-full min-h-[130px] px-4 py-3 text-sm text-gray-900 dark:text-white"
                />

                {/* CHARACTER COUNT */}
                <View className="flex-row justify-end px-4 pb-3">
                  <Text className="text-[10px] text-gray-400">
                    {editText.length} characters
                  </Text>
                </View>
              </View>

              <Text className="mt-2 text-[11px] text-gray-400">
                Edit your message and tap Save changes.
              </Text>
            </View>
          </ScrollView>

          {/* FOOTER */}
          <View className="flex-row items-center justify-end gap-2 px-5 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-4 h-10 rounded-xl items-center justify-center"
            >
              <Text className="text-sm font-medium text-gray-600 dark:text-gray-300">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={saveEdit}
              disabled={loading || !editText.trim()}
              className={`flex-row items-center justify-center gap-2 min-w-[125px] h-10 px-4 rounded-xl ${
                loading || !editText.trim()
                  ? "bg-blue-300"
                  : "bg-blue-500 active:bg-blue-600"
              }`}
            >
              {loading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />

                  <Text className="text-white text-sm font-medium">
                    Saving...
                  </Text>
                </>
              ) : (
                <>
                  <Check size={17} color="#FFFFFF" />

                  <Text className="text-white text-sm font-medium">
                    Save changes
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
