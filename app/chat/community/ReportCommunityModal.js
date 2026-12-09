
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Circle, CircleDot } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export function ReportCommunityModal({ community, onClose }) {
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

  // Select an admin as the reported user.
  const reportedUserId =
    community?.members?.find((member) => member.role === "admin")?.id ||
    community?.created_by ||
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

    try {
      setLoading(true);

      const res = await api.post("/api/community/report", {
        community_id: community.id,
        reported_user_id: reportedUserId,
        reason,
        details,
      });

      Toast.show({
        type: "success",
        text1: res.data.message || "Group reported successfully",
      });

      onClose?.();
    } catch (err) {
      console.error("Report community error:", err);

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
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onClose?.();
      }}
    >
      <View className="flex-1 bg-black/40 justify-center items-center px-5">
        <Pressable
          className="absolute inset-0"
          disabled={loading}
          onPress={onClose}
        />

        <View className="bg-white text-black w-full max-w-sm rounded-xl shadow-lg p-4">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* HEADER */}
            <Text className="font-semibold text-lg text-black mb-4">
              Report Group
            </Text>

            {/* REASONS */}
            {reasons.map((item) => {
              const selected = reason === item;

              return (
                <Pressable
                  key={item}
                  onPress={() => setReason(item)}
                  disabled={loading}
                  className="flex-row items-center gap-3 mb-3 py-1"
                >
                  {selected ? (
                    <CircleDot size={20} color="#dc2626" />
                  ) : (
                    <Circle size={20} color="#9ca3af" />
                  )}

                  <Text className="text-sm text-black flex-1">
                    {item}
                  </Text>
                </Pressable>
              );
            })}

            {/* DETAILS */}
            <TextInput
              value={details}
              onChangeText={setDetails}
              placeholder="Additional details (optional)"
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              editable={!loading}
              className="w-full border border-gray-300 text-black rounded-lg p-3 mt-2 min-h-[100px] text-sm"
            />

            {/* ACTIONS */}
            <View className="flex-row justify-end gap-2 mt-5">
              <Pressable
                onPress={onClose}
                disabled={loading}
                className="bg-gray-500 px-4 py-2.5 rounded-lg"
              >
                <Text className="text-white font-medium text-sm">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={!reason || loading}
                onPress={submitReport}
                className={`px-4 py-2.5 rounded-lg flex-row items-center justify-center ${
                  !reason || loading
                    ? "bg-red-300"
                    : "bg-red-500"
                }`}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text className="text-white font-medium text-sm">
                    Report Group
                  </Text>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
