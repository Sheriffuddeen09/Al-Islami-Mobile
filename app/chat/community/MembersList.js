
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";

export default function MembersList({
  activeCommunity,
  currentUser,
}) {
  const [showMoreModal, setShowMoreModal] = useState(false);
  const router = useRouter();

  const members = activeCommunity?.members || [];

  const visibleMembers = members.slice(0, 2);
  const hiddenMembers = members.slice(2);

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

  const openProfile = (userId) => {
    setShowMoreModal(false);
    router.push(`/profile/${userId}`);
  };

  return (
    <View className="mt-2 flex-1 items-center justify-center">
      {/* VISIBLE MEMBERS */}
      <View className="flex-row flex-wrap items-start justify-center gap-2">
        {visibleMembers.map((user, index) => {
          const isYou =
            Number(user.id) === Number(currentUser?.id);

          const isLastVisible =
            index === visibleMembers.length - 1;

          return (
            <View
              key={user.id}
              className="flex-row items-start gap-2"
            >
              {/* AVATAR */}
              <View
                className="h-6 w-6 shrink-0 items-center justify-center rounded-full"
                style={{
                  backgroundColor: getColor(user.first_name),
                }}
              >
                <Text className="text-xs font-bold text-white">
                  {getInitial(user.first_name)}
                </Text>
              </View>

              {/* NAME AND ROLE */}
              <View>
                <View className="flex-row items-center gap-2">
                  <Text className="text-sm font-medium text-gray-900 dark:text-white">
                    {isYou ? "You" : user.first_name}
                  </Text>

                  {isLastVisible &&
                    hiddenMembers.length > 0 && (
                      <Pressable
                        onPress={() => setShowMoreModal(true)}
                        hitSlop={8}
                      >
                        <Text className="text-sm font-medium text-blue-400">
                          +{hiddenMembers.length}
                        </Text>
                      </Pressable>
                    )}
                </View>

                <Text className="-mt-0.5 text-xs text-gray-400">
                  {user.pivot?.role}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* ALL MEMBERS MODAL */}
      <Modal
        visible={showMoreModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMoreModal(false)}
        statusBarTranslucent
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-4">
          <View className="max-h-[75%] w-full max-w-md rounded-2xl bg-white p-5 dark:bg-gray-900">
            {/* HEADER */}
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                All Members ({members.length})
              </Text>

              <Pressable
                onPress={() => setShowMoreModal(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
              >
                <X size={19} color="#9ca3af" />
              </Pressable>
            </View>

            {/* MEMBER LIST */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {members.map((user) => {
                const isYou =
                  Number(user.id) === Number(currentUser?.id);

                return (
                  <View
                    key={user.id}
                    className="flex-row items-center justify-between border-b border-gray-200 py-3 dark:border-gray-700"
                  >
                    <View className="mr-3 flex-1">
                      <Text className="text-sm font-medium text-gray-900 dark:text-white">
                        {isYou
                          ? "You"
                          : `${user.first_name || ""} ${user.last_name || ""}`.trim()}
                      </Text>

                      <Text className="mt-1 text-xs text-gray-400">
                        {user.pivot?.role}
                      </Text>
                    </View>

                    {/* PROFILE LINK */}
                    <Pressable
                      onPress={() => openProfile(user.id)}
                      hitSlop={8}
                    >
                      <Text className="text-xs font-medium text-blue-400">
                        View Profile
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            {/* CLOSE */}
            <Pressable
              onPress={() => setShowMoreModal(false)}
              className="mt-4 items-center rounded-lg bg-gray-200 py-3 dark:bg-gray-800"
            >
              <Text className="font-semibold text-gray-800 dark:text-white">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
