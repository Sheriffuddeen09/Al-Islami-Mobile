
import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { X } from "lucide-react-native";

export default function MessageActionModal({
  open,
  type,
  message,
  onClose,
  onConfirm,
}) {
  const [editText, setEditText] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && type === "edit" && message) {
      setEditText(message.message || "");
    }
  }, [open, type, message]);

  const handleClose = () => {
    if (loading) return;
    onClose();
  };

  const handleConfirm = async () => {
    if (loading || !message) return;

    try {
      setLoading(true);

      await onConfirm(message, editText);

      onClose();
    } catch (err) {
      console.log("Message action error:", err);
    } finally {
      setLoading(false);
    }
  };

  const titles = {
    edit: "Edit Message",
    delete: "Delete Message",
    clear: "Clear Message",
  };

  const descriptions = {
    edit: "Update this message content",
    delete: "Are you sure you want to delete this message?",
    clear: "This will clear the message content but keep the message shell.",
  };

  if (!message) return null;

  const isEdit = type === "edit";
  const isDelete = type === "delete";

  const confirmLabel = isEdit
    ? "Save"
    : isDelete
    ? "Delete"
    : "Clear";

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <Pressable
          onPress={handleClose}
          className="flex-1 items-center justify-center bg-black/60 px-4"
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white dark:bg-gray-900"
          >
            {/* HEADER */}
            <View className="flex-row items-start justify-between border-b border-gray-200 px-5 py-5 dark:border-white/10">
              <View className="flex-1 pr-3">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  {titles[type] || "Message Action"}
                </Text>

                <Text className="mt-3 text-center text-sm font-semibold text-gray-500 dark:text-gray-400">
                  {descriptions[type]}
                </Text>
              </View>

              <Pressable
                onPress={handleClose}
                disabled={loading}
                className="rounded-full p-2"
                hitSlop={8}
              >
                <X size={20} color="#9ca3af" />
              </Pressable>
            </View>

            {/* BODY */}
            <View className="p-5">
              {isEdit && (
                <TextInput
                  value={editText}
                  onChangeText={setEditText}
                  multiline
                  numberOfLines={5}
                  textAlignVertical="top"
                  editable={!loading}
                  autoFocus
                  placeholder="Enter your message..."
                  placeholderTextColor="#9ca3af"
                  className="min-h-32 rounded-2xl border border-gray-300 bg-gray-100 p-4 text-sm text-gray-900 dark:border-white/10 dark:bg-black/20 dark:text-white"
                />
              )}

              {isDelete && (
                <Text className="-mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                  This action cannot be undone.
                </Text>
              )}

              {type === "clear" && (
                <Text className="-mt-2 text-center text-sm text-gray-500 dark:text-gray-400">
                  Message text and files will be removed.
                </Text>
              )}
            </View>

            {/* FOOTER */}
            <View className="flex-row justify-end gap-3 border-t border-gray-200 px-5 py-4 dark:border-white/10">
              {/* CANCEL */}
              <Pressable
                onPress={handleClose}
                disabled={loading}
                className="rounded-2xl bg-gray-200 px-5 py-3 dark:bg-white/10"
              >
                <Text className="text-sm font-medium text-gray-800 dark:text-white">
                  Cancel
                </Text>
              </Pressable>

              {/* CONFIRM */}
              <Pressable
                onPress={handleConfirm}
                disabled={
                  loading ||
                  (isEdit && !editText.trim())
                }
                className={`min-w-28 flex-row items-center justify-center gap-2 rounded-2xl px-5 py-3 ${
                  isDelete ? "bg-red-600" : "bg-green-600"
                } ${
                  loading || (isEdit && !editText.trim())
                    ? "opacity-50"
                    : ""
                }`}
              >
                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />
                    <Text className="text-sm font-semibold text-white">
                      Processing...
                    </Text>
                  </>
                ) : (
                  <Text className="text-sm font-semibold text-white">
                    {confirmLabel}
                  </Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
