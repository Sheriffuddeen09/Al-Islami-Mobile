
import { useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import Toast from "react-native-toast-message";
import { X, Flag } from "lucide-react-native";
import api from "../../Api/axios";

export function ReportGroupModal({ chat, onClose }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);

  const reasons = [
    "Spam or misleading",
    "Harassment or hate",
    "Sexual content",
    "Violence",
    "Other",
  ];

  // Pick group admin as reported user.
  const reportedUserId =
    chat?.members?.find((member) => member.role === "admin")?.id ||
    chat?.created_by ||
    null;

  const submitReport = async () => {
    if (!reason || loading) return;

    if (!reportedUserId) {
      Toast.show({
        type: "error",
        text1: "No admin found to report",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await api.post("/api/chat/report", {
        chat_id: chat.id,
        reported_user_id: reportedUserId,
        reason,
        details,
      });

      Toast.show({
        type: "success",
        text1: res.data.message || "Group reported successfully",
      });

      onClose();
    } catch (err) {
      console.error("Report group error:", err);

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to report group",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={!!chat}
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

        <View className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-xl">
          {/* HEADER */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Flag size={21} color="#EF4444" />

              <Text className="text-lg font-semibold text-gray-900">
                Report Group
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="p-2 rounded-full active:bg-gray-100"
            >
              <X size={21} color="#6B7280" />
            </Pressable>
          </View>

          <Text className="text-sm text-gray-600 mb-3">
            Why are you reporting this group?
          </Text>

          {/* REASONS */}
          <View className="gap-3">
            {reasons.map((item) => {
              const selected = reason === item;

              return (
                <Pressable
                  key={item}
                  onPress={() => setReason(item)}
                  disabled={loading}
                  className="flex-row items-center gap-3 py-1"
                >
                  <View
                    className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                      selected
                        ? "border-red-500"
                        : "border-gray-400"
                    }`}
                  >
                    {selected && (
                      <View className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    )}
                  </View>

                  <Text className="text-sm text-gray-800 flex-1">
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* DETAILS */}
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Additional details (optional)"
            placeholderTextColor="#9CA3AF"
            multiline
            textAlignVertical="top"
            editable={!loading}
            className="w-full min-h-[100px] border border-gray-300 rounded-lg p-3 mt-5 text-black text-sm"
          />

          {/* ACTIONS */}
          <View className="flex-row justify-end gap-3 mt-5">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="bg-gray-500 px-4 py-3 rounded-lg active:bg-gray-600"
            >
              <Text className="text-white font-medium text-sm">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={submitReport}
              disabled={!reason || loading}
              className={`px-4 py-3 rounded-lg flex-row items-center justify-center ${
                !reason || loading
                  ? "bg-red-300"
                  : "bg-red-500 active:bg-red-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text className="text-white font-medium text-sm">
                  Report Group
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
