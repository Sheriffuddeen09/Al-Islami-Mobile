
import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { X, UserMinus } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function RemoveMemberModal({
  chat,
  onClose,
  currentUserId,
  setActiveChat,
}) {
  const [members, setMembers] = useState(chat?.members || []);
  const [loadingId, setLoadingId] = useState(null);

  // Keep members synchronized if the active chat changes.
  useEffect(() => {
    setMembers(chat?.members || []);
  }, [chat?.id, chat?.members]);

  const colors = [
    "#F97316",
    "#3B82F6",
    "#22C55E",
    "#A855F7",
    "#EC4899",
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
    try {
      setLoadingId(userId);

      await api.post(`/api/groups/${chat.id}/remove-member`, {
        user_id: userId,
      });

      setMembers((prev) =>
        prev.filter((member) => member.id !== userId)
      );

      setActiveChat((prev) => {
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
      console.error("Remove member error:", err);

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
        member.id !== currentUserId &&
        (member.role ?? "member") !== "admin"
      );
    });
  }, [members, currentUserId]);

  return (
    <Modal
      visible={!!chat}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/40 justify-center items-center px-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
        />

        <View className="bg-white w-full max-w-sm rounded-xl shadow-xl overflow-hidden max-h-[400px]">
          {/* HEADER */}
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <Text className="font-bold text-base text-gray-900">
              Remove Member
            </Text>

            <Pressable
              onPress={onClose}
              className="p-1 rounded-full active:bg-gray-100"
              hitSlop={8}
            >
              <X size={24} color="#374151" />
            </Pressable>
          </View>

          {/* CONTENT */}
          <ScrollView
            className="flex-1 p-3"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {filteredMembers.length === 0 ? (
              <View className="py-8 items-center">
                <UserMinus size={30} color="#9CA3AF" />

                <Text className="text-sm text-gray-400 mt-3">
                  No members available
                </Text>
              </View>
            ) : (
              filteredMembers.map((member) => {
                const isLoading = loadingId === member.id;

                const fullName = [
                  member?.first_name,
                  member?.last_name,
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <View
                    key={member.id}
                    className="flex-row justify-between items-center py-3 border-b border-gray-100"
                  >
                    {/* MEMBER INFO */}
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
                        className="text-sm text-gray-800 flex-1"
                        numberOfLines={1}
                      >
                        {fullName || "Unknown member"}
                      </Text>
                    </View>

                    {/* REMOVE BUTTON */}
                    <Pressable
                      onPress={() => removeMember(member.id)}
                      disabled={loadingId !== null}
                      className={`flex-row items-center justify-center px-3 py-2 rounded-lg ml-2 ${
                        isLoading
                          ? "bg-gray-300"
                          : loadingId !== null
                            ? "opacity-40"
                            : "bg-red-50 active:bg-red-100"
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color="#4B5563"
                          />

                          <Text className="text-xs text-gray-600 ml-2">
                            Removing
                          </Text>
                        </>
                      ) : (
                        <Text className="text-sm text-red-500 font-medium">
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
