
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { X, UserPlus } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function AddMemberModal({
  chat,
  onClose,
  setActiveChat,
}) {
  const [chatUsers, setChatUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [search, setSearch] = useState("");

  const colors = [
    "bg-red-400",
    "bg-blue-400",
    "bg-green-400",
    "bg-purple-400",
    "bg-pink-400",
    "bg-yellow-400",
    "bg-orange-400",
    "bg-indigo-400",
    "bg-teal-400",
    "bg-cyan-400",
    "bg-emerald-400",
    "bg-lime-400",
    "bg-amber-400",
    "bg-rose-400",
    "bg-fuchsia-400",
    "bg-violet-400",
    "bg-sky-400",
    "bg-slate-400",
    "bg-gray-400",
    "bg-zinc-400",
    "bg-stone-400",
    "bg-neutral-400",
    "bg-red-500",
    "bg-blue-500",
  ];

  const getColor = (name = "") => {
    if (!name) return "bg-gray-400";

    const index =
      name.charCodeAt(0) % colors.length;

    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const memberIds = useMemo(() => {
    return (chat?.members || []).map((m) =>
      Number(m.id)
    );
  }, [chat?.members]);

  // Load users from existing private chats
  useEffect(() => {
    setLoadingUsers(true);

    if (!chat?.all_chats) {
      setChatUsers([]);
      setLoadingUsers(false);
      return;
    }

    const extractedUsers = chat.all_chats
      .filter(
        (c) => !c.is_group && c.other_user
      )
      .map((c) => c.other_user);

    const uniqueUsers = Array.from(
      new Map(
        extractedUsers.map((user) => [
          Number(user.id),
          user,
        ])
      ).values()
    );

    setChatUsers(uniqueUsers);
    setLoadingUsers(false);
  }, [chat?.all_chats]);

  // Filter out existing members and search results
  const filteredUsers = useMemo(() => {
    let list = chatUsers.filter(
      (user) =>
        !memberIds.includes(Number(user.id))
    );

    if (search.trim()) {
      const term = search.toLowerCase().trim();

      list = list.filter((user) => {
        const name =
          `${user.first_name || ""} ${user.last_name || ""}`
            .toLowerCase();

        return name.includes(term);
      });
    }

    return list;
  }, [search, chatUsers, memberIds]);

  // Add member to group
  const addMember = async (userId) => {
    if (loadingId !== null) return;

    try {
      setLoadingId(userId);

      const user = chatUsers.find(
        (u) => Number(u.id) === Number(userId)
      );

      if (!user) {
        Toast.show({
          type: "error",
          text1: "User not found",
        });
        return;
      }

      await api.post(
        `/api/groups/${chat.id}/add-member`,
        {
          user_id: userId,
        }
      );

      Toast.show({
        type: "success",
        text1: "Member added",
      });

      // Remove from available users
      setChatUsers((prev) =>
        prev.filter(
          (u) => Number(u.id) !== Number(userId)
        )
      );

      // Update active group immediately
      setActiveChat((prev) => {
        if (!prev) return prev;

        const alreadyExists = (prev.members || []).some(
          (member) =>
            Number(member.id) === Number(userId)
        );

        if (alreadyExists) return prev;

        return {
          ...prev,
          members: [
            ...(prev.members || []),
            {
              ...user,
              role: "member",
            },
          ],
        };
      });
    } catch (err) {
      console.error(
        "Failed to add group member:",
        err?.response?.data || err
      );

      Toast.show({
        type: "error",
        text1: "Failed to add member",
        text2:
          err?.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setLoadingId(null);
    }
  };

  const renderUser = ({ item: user }) => {
    const isLoading =
      Number(loadingId) === Number(user.id);

    const fullName =
      `${user.first_name || ""} ${user.last_name || ""}`.trim();

    return (
      <View className="flex-row items-center justify-between py-3 border-b border-gray-100">
        <View className="flex-row items-center flex-1 mr-3">
          <View
            className={`w-10 h-10 rounded-full items-center justify-center ${getColor(
              user?.first_name
            )}`}
          >
            <Text className="text-white font-bold text-base">
              {getInitial(fullName)}
            </Text>
          </View>

          <Text
            className="text-sm text-gray-800 ml-3 flex-1"
            numberOfLines={1}
          >
            {fullName || "Unknown user"}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => addMember(user.id)}
          disabled={loadingId !== null}
          activeOpacity={0.7}
          className={`flex-row items-center justify-center px-3 py-2 rounded-lg ${
            isLoading
              ? "bg-gray-200"
              : "bg-blue-50"
          }`}
        >
          {isLoading ? (
            <>
              <ActivityIndicator
                size="small"
                color="#6B7280"
              />
              <Text className="text-gray-600 text-xs ml-2">
                Adding
              </Text>
            </>
          ) : (
            <>
              <UserPlus
                size={15}
                color="#3B82F6"
              />
              <Text className="text-blue-500 text-sm font-semibold ml-1">
                Add
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-5">
        {/* Modal content */}
        <View className="bg-white w-full max-w-md rounded-2xl overflow-hidden max-h-[75%] shadow-xl">

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200">
            <Text className="text-lg font-bold text-gray-900">
              Add Member
            </Text>

            <TouchableOpacity
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
              activeOpacity={0.7}
            >
              <X size={21} color="#374151" />
            </TouchableOpacity>
          </View>

          {/* SEARCH */}
          <View className="px-4 py-3 border-b border-gray-100">
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search users..."
              placeholderTextColor="#9CA3AF"
              returnKeyType="search"
              className="w-full border border-gray-200 rounded-xl px-3 py-3 text-sm text-gray-800"
            />
          </View>

          {/* USER LIST */}
          <View className="flex-1 px-4">
            {loadingUsers ? (
              <View className="py-6">
                {Array.from({ length: 5 }).map(
                  (_, index) => (
                    <View
                      key={index}
                      className="flex-row items-center justify-between py-3"
                    >
                      <View className="flex-row items-center">
                        <View className="w-10 h-10 rounded-full bg-gray-200" />

                        <View className="ml-3">
                          <View className="w-32 h-3 bg-gray-200 rounded" />
                        </View>
                      </View>

                      <View className="w-16 h-7 bg-gray-200 rounded-lg" />
                    </View>
                  )
                )}
              </View>
            ) : filteredUsers.length === 0 ? (
              <View className="flex-1 items-center justify-center py-12">
                <UserPlus
                  size={35}
                  color="#9CA3AF"
                />

                <Text className="text-sm text-gray-400 mt-3 text-center">
                  No users found
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredUsers}
                keyExtractor={(item) =>
                  String(item.id)
                }
                renderItem={renderUser}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                  paddingBottom: 12,
                }}
              />
            )}
          </View>

          {/* FOOTER */}
          <View className="px-4 py-3 border-t border-gray-100">
            <TouchableOpacity
              onPress={() => {
                Keyboard.dismiss();
                onClose();
              }}
              className="bg-gray-100 rounded-xl py-3 items-center"
              activeOpacity={0.7}
            >
              <Text className="text-gray-700 font-semibold">
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
