
import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function RemoveCommunityMemberModal({
  chat,
  onClose,
  currentUserId,
  setActiveCommunity,
}) {
  const [members, setMembers] = useState(chat?.members || []);
  const [loadingId, setLoadingId] = useState(null);

  useEffect(() => {
    setMembers(chat?.members || []);
  }, [chat?.id]);

  const colors = [
    "#f87171",
    "#60a5fa",
    "#4ade80",
    "#c084fc",
    "#f472b6",
    "#facc15",
    "#fb923c",
    "#818cf8",
    "#2dd4bf",
    "#22d3ee",
    "#34d399",
    "#a3e635",
    "#fbbf24",
    "#fb7185",
    "#e879f9",
    "#a78bfa",
    "#38bdf8",
    "#94a3b8",
    "#9ca3af",
    "#a1a1aa",
    "#a8a29e",
    "#a3a3a3",
    "#ef4444",
    "#3b82f6",
  ];

  const getColor = (name = "") => {
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const removeMember = async (userId) => {
    if (loadingId !== null) return;

    try {
      setLoadingId(userId);

      await api.post(
        `/api/communities/${chat.id}/remove-member`,
        {
          user_id: userId,
        }
      );

      setMembers((prev) =>
        prev.filter((member) => member.id !== userId)
      );

      setActiveCommunity((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          members: (prev.members || []).filter(
            (member) => member.id !== userId
          ),
        };
      });

      Toast.show({
        type: "success",
        text1: "Member removed",
      });
    } catch (err) {
      console.error("Remove community member error:", err);

      Toast.show({
        type: "error",
        text1: "Failed to remove member",
      });
    } finally {
      setLoadingId(null);
    }
  };

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      return (
        Number(member.id) !== Number(currentUserId) &&
        (member.role ?? "member") !== "admin"
      );
    });
  }, [members, currentUserId]);

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (loadingId === null) onClose?.();
      }}
    >
      <View className="flex-1 bg-black/40 justify-center items-center px-5">
        <Pressable
          className="absolute inset-0"
          disabled={loadingId !== null}
          onPress={onClose}
        />

        <View className="bg-white w-80 max-w-full rounded-xl shadow-lg overflow-hidden max-h-[400px]">
          {/* HEADER */}
          <View className="flex-row items-center justify-between p-3 border-b border-gray-200">
            <Text className="font-bold text-base text-black">
              Remove Member
            </Text>

            <Pressable
              onPress={onClose}
              disabled={loadingId !== null}
              className="p-1 rounded-lg"
            >
              <X size={24} color="#333" />
            </Pressable>
          </View>

          {/* MEMBERS */}
          <ScrollView
            className="p-3"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 12 }}
          >
            {filteredMembers.length === 0 ? (
              <Text className="text-sm text-gray-400 text-center py-6">
                No members available
              </Text>
            ) : (
              filteredMembers.map((member) => {
                const isLoading = loadingId === member.id;

                const fullName =
                  `${member?.first_name || ""} ${member?.last_name || ""}`.trim();

                return (
                  <View
                    key={member.id}
                    className="flex-row justify-between items-center py-3 border-b border-gray-100"
                  >
                    {/* MEMBER DETAILS */}
                    <View className="flex-row items-center gap-3 flex-1">
                      <View
                        style={{
                          backgroundColor: getColor(
                            member?.first_name || ""
                          ),
                        }}
                        className="w-10 h-10 rounded-full items-center justify-center"
                      >
                        <Text className="text-white font-bold text-base">
                          {getInitial(fullName)}
                        </Text>
                      </View>

                      <Text
                        numberOfLines={1}
                        className="text-sm text-gray-800 flex-1"
                      >
                        {fullName || "Unknown member"}
                      </Text>
                    </View>

                    {/* REMOVE BUTTON */}
                    <Pressable
                      onPress={() => removeMember(member.id)}
                      disabled={loadingId !== null}
                      className={`px-3 py-2 rounded-lg ${
                        isLoading
                          ? "bg-gray-300"
                          : "bg-red-50"
                      }`}
                    >
                      {isLoading ? (
                        <View className="flex-row items-center gap-1">
                          <ActivityIndicator
                            size="small"
                            color="#4b5563"
                          />
                          <Text className="text-xs text-gray-600">
                            Removing
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-sm font-medium text-red-500">
                          Remove
                        </Text>
                      )}
                    </Pressable>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
