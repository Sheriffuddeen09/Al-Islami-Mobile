
import { useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

import {
  X,
  Video,
  Phone,
  Copy,
  Check,
  Search,
  Users,
} from "lucide-react-native";

const APP_URL = (
  process.env.EXPO_PUBLIC_APP_URL || "http://localhost:8000"
).replace(/\/$/, "");

export default function MeetingForwardModal({
  meeting,
  users = [],
  groups = [],
  onSend,
  onClose,
}) {
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  const meetingLink = meeting?.room_id
    ? `${APP_URL}/meeting/${meeting.room_id}`
    : "";

  const allTargets = useMemo(() => {
    const result = [];

    users.forEach((chat) => {
      const user =
        chat.other_user ||
        chat.other ||
        chat.user ||
        null;

      if (!user) return;

      result.push({
        id: chat.id,
        user_id: user.id,
        __type: "user",
        name: `${user.first_name || ""} ${
          user.last_name || ""
        }`.trim() || "Unknown User",
      });
    });

    groups.forEach((group) => {
      result.push({
        id: group.id,
        __type: "group",
        name:
          group.name ||
          group.group_name ||
          "Unnamed Group",
      });
    });

    return result;
  }, [users, groups]);

  const filteredTargets = useMemo(() => {
    return allTargets.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [allTargets, search]);

  const toggleTarget = (item) => {
    const id =
      item.__type === "user"
        ? item.user_id
        : item.id;

    const key = `${item.__type}-${id}`;

    setSelectedTargets((prev) =>
      prev.includes(key)
        ? prev.filter((x) => x !== key)
        : [...prev, key]
    );
  };

  const handleCopyLink = async () => {
    try {
      if (!meetingLink) {
        Toast.show({
          type: "error",
          text1: "Meeting link unavailable",
        });
        return;
      }

      await Clipboard.setStringAsync(meetingLink);

      setCopied(true);

      Toast.show({
        type: "success",
        text1: "Meeting link copied",
      });

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Failed to copy link",
      });
    }
  };

  const handleForward = async () => {
    if (!selectedTargets.length || sending) return;

    try {
      setSending(true);

      await onSend(meeting, selectedTargets);

      Toast.show({
        type: "success",
        text1: "Meeting sent",
      });

      onClose();
    } catch (error) {
      console.error("MEETING ERROR:", error);
      console.error("RESPONSE:", error?.response?.data);

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to send meeting",
      });
    } finally {
      setSending(false);
    }
  };

  if (!meeting) return null;

  return (
    <Modal
      visible={!!meeting}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-center px-4 py-6">
        <View className="bg-white rounded-2xl w-full max-w-md self-center overflow-hidden">

          {/* Header */}
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-100">
            <Text className="text-lg font-bold text-gray-900">
              Forward Meeting
            </Text>

            <Pressable
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={20} color="#374151" />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 16 }}
          >
            {/* Meeting Preview */}
            <View className="border border-gray-200 rounded-xl p-3 mb-4 bg-gray-50">

              <View className="flex-row items-center gap-2">
                {meeting.call_type === "video" ? (
                  <Video size={21} color="#2563eb" />
                ) : (
                  <Phone size={21} color="#16a34a" />
                )}

                <Text className="font-semibold text-gray-900">
                  {meeting.call_type === "video"
                    ? "Video Meeting"
                    : "Audio Meeting"}
                </Text>
              </View>

              <Text className="text-xs text-gray-500 mt-2">
                Expires:{" "}
                {meeting.expires_at
                  ? new Date(meeting.expires_at).toLocaleString()
                  : "Not specified"}
              </Text>

              {/* Meeting Link */}
              <View className="mt-3 border border-gray-200 rounded-lg p-3 bg-white">
                <Text className="text-xs text-gray-500 mb-2">
                  Meeting Link
                </Text>

                <Text
                  selectable
                  numberOfLines={2}
                  className="text-xs text-gray-700 mb-3"
                >
                  {meetingLink || "Meeting link unavailable"}
                </Text>

                <Pressable
                  onPress={handleCopyLink}
                  disabled={!meetingLink}
                  className={`flex-row items-center justify-center gap-2 py-2.5 rounded-lg ${
                    copied ? "bg-green-600" : "bg-blue-600"
                  }`}
                >
                  {copied ? (
                    <Check size={16} color="#ffffff" />
                  ) : (
                    <Copy size={16} color="#ffffff" />
                  )}

                  <Text className="text-white text-sm font-semibold">
                    {copied ? "Copied!" : "Copy Meeting Link"}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Search */}
            <View className="flex-row items-center border border-gray-300 rounded-lg px-3 mb-3">
              <Search size={18} color="#9ca3af" />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search users or groups..."
                placeholderTextColor="#9ca3af"
                className="flex-1 py-3 px-2 text-gray-900"
              />
            </View>

            {/* Selected count */}
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-sm font-semibold text-gray-800">
                Select recipients
              </Text>

              <Text className="text-xs text-gray-500">
                {selectedTargets.length} selected
              </Text>
            </View>

            {/* Recipients */}
            <View className="max-h-64">
              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator
                keyboardShouldPersistTaps="handled"
              >
                {filteredTargets.length === 0 ? (
                  <View className="items-center py-8">
                    <Users size={30} color="#9ca3af" />

                    <Text className="text-gray-500 text-sm mt-2">
                      No users or groups found
                    </Text>
                  </View>
                ) : (
                  filteredTargets.map((item) => {
                    const targetId =
                      item.__type === "user"
                        ? item.user_id
                        : item.id;

                    const key = `${item.__type}-${targetId}`;

                    const selected =
                      selectedTargets.includes(key);

                    return (
                      <Pressable
                        key={key}
                        onPress={() => toggleTarget(item)}
                        className={`flex-row items-center justify-between border rounded-xl p-3 mb-2 ${
                          selected
                            ? "bg-green-50 border-green-500"
                            : "bg-white border-gray-200"
                        }`}
                      >
                        <View className="flex-1">
                          <Text className="font-medium text-gray-900">
                            {item.name}
                          </Text>

                          <Text className="text-xs text-gray-500 mt-1">
                            {item.__type === "group"
                              ? "Group"
                              : "User"}
                          </Text>
                        </View>

                        <View
                          className={`w-5 h-5 rounded border items-center justify-center ${
                            selected
                              ? "bg-green-600 border-green-600"
                              : "border-gray-400 bg-white"
                          }`}
                        >
                          {selected && (
                            <Check size={14} color="#ffffff" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>
            </View>

            {/* Forward Button */}
            <Pressable
              onPress={handleForward}
              disabled={
                selectedTargets.length === 0 || sending
              }
              className={`flex-row items-center justify-center gap-2 mt-4 py-3.5 rounded-xl ${
                selectedTargets.length === 0 || sending
                  ? "bg-green-300"
                  : "bg-green-600"
              }`}
            >
              {sending ? (
                <>
                  <ActivityIndicator color="#ffffff" size="small" />

                  <Text className="text-white font-semibold">
                    Forwarding Link...
                  </Text>
                </>
              ) : (
                <Text className="text-white font-semibold">
                  Forward Meeting Link
                  {selectedTargets.length > 0
                    ? ` (${selectedTargets.length})`
                    : ""}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
