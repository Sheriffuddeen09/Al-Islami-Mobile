
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { X, Flag } from "lucide-react-native";
import Toast from "react-native-toast-message";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

export function ReportModal({ chat, onClose }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);

  const { user: authUser } = useAuth();

  // Determine who is being reported
  const reportedUserId =
    Number(chat?.id) === Number(authUser?.id)
      ? chat?.user_two_id
      : chat?.user_one_id;

  const reasons = [
    "Spam or misleading",
    "Harassment or hate",
    "Sexual content",
    "Violence",
    "Other",
  ];

  const submitReport = async () => {
    if (!reason || loading) return;

    if (!chat?.id || !reportedUserId) {
      Toast.show({
        type: "error",
        text1: "Unable to identify the user being reported.",
      });
      return;
    }

    try {
      setLoading(true);

      const res = await api.post("/api/chat/report", {
        chat_id: chat.id,
        reported_user_id: reportedUserId,
        reason,
        details,
      });

      Toast.show({
        type: "success",
        text1:
          res.data?.message ||
          "Report submitted successfully",
      });

      onClose?.();
    } catch (err) {
      console.error(
        "REPORT ERROR:",
        err.response?.data || err
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          err.message ||
          "Failed to submit report",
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
      <View className="flex-1 bg-black/50 items-center justify-center px-5">
        <View className="bg-white w-full max-w-md rounded-2xl p-5">

          {/* HEADER */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <View className="w-9 h-9 rounded-full bg-red-50 items-center justify-center">
                <Flag size={19} color="#ef4444" />
              </View>

              <Text className="font-bold text-lg text-gray-900">
                Report message
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={18} color="#6b7280" />
            </Pressable>
          </View>

          <Text className="text-sm text-gray-500 mb-4">
            Why are you reporting this conversation?
          </Text>

          {/* REASONS */}
          <ScrollView
            className="max-h-52"
            showsVerticalScrollIndicator={false}
          >
            {reasons.map((item) => {
              const selected = reason === item;

              return (
                <Pressable
                  key={item}
                  onPress={() => setReason(item)}
                  disabled={loading}
                  className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                    selected
                      ? "bg-red-50 border-red-400"
                      : "bg-white border-gray-200"
                  }`}
                >
                  <View
                    className={`w-5 h-5 rounded-full border-2 items-center justify-center mr-3 ${
                      selected
                        ? "border-red-500"
                        : "border-gray-400"
                    }`}
                  >
                    {selected && (
                      <View className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    )}
                  </View>

                  <Text
                    className={`flex-1 text-sm ${
                      selected
                        ? "text-red-600 font-semibold"
                        : "text-gray-800"
                    }`}
                  >
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* DETAILS */}
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Additional details (optional)"
            placeholderTextColor="#9ca3af"
            multiline
            textAlignVertical="top"
            editable={!loading}
            className="w-full border border-gray-300 text-gray-900 rounded-xl p-3 mt-3 min-h-[100px]"
          />

          {/* ACTIONS */}
          <View className="flex-row justify-end items-center gap-4 mt-5">
            <Pressable
              onPress={onClose}
              disabled={loading}
              className="px-3 py-2"
            >
              <Text className="text-gray-700 font-medium">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={submitReport}
              disabled={!reason || loading}
              className={`px-5 py-2.5 rounded-xl min-w-[105px] items-center ${
                !reason || loading
                  ? "bg-red-300"
                  : "bg-red-500"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text className="text-white font-semibold">
                  Report
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
