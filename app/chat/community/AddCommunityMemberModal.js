
import { useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { X, Search, UserPlus } from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function AddCommunityMemberModal({
  communityId,
  onClose,
  setActiveCommunity,
}) {
  const [chatUsers, setChatUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [search, setSearch] = useState("");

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
    const index =
      (name.charCodeAt(0) || 0) % colors.length;

    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";

    return name.charAt(0).toUpperCase();
  };

  // FETCH AVAILABLE USERS
  useEffect(() => {
    if (!communityId) {
      setLoadingUsers(false);
      return;
    }

    let cancelled = false;

    const fetchUsers = async () => {
      try {
        setLoadingUsers(true);

        const { data } = await api.get(
          `/api/communities/${communityId}/available-members`
        );

        if (!cancelled) {
          setChatUsers(data.users || []);
        }
      } catch (error) {
        console.error(
          "Fetch available members error:",
          error.response?.data || error
        );

        if (!cancelled) {
          Toast.show({
            type: "error",
            text1: "Failed to load users",
          });
        }
      } finally {
        if (!cancelled) {
          setLoadingUsers(false);
        }
      }
    };

    fetchUsers();

    return () => {
      cancelled = true;
    };
  }, [communityId]);

  // FILTER USERS
  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return chatUsers;

    return chatUsers.filter((user) => {
      const name = `${user.first_name || ""} ${
        user.last_name || ""
      }`.toLowerCase();

      return name.includes(query);
    });
  }, [chatUsers, search]);

  // ADD MEMBER
  const addMember = async (userId) => {
    if (loadingId !== null) return;

    try {
      setLoadingId(userId);

      const { data } = await api.post(
        `/api/communities/${communityId}/add-member`,
        {
          user_id: userId,
        }
      );

      Toast.show({
        type: "success",
        text1: data.message || "Member added successfully",
      });

      setChatUsers((prev) =>
        prev.filter((user) => user.id !== userId)
      );

      setActiveCommunity((prev) => {
        if (!prev) return prev;

        // Prevent duplicate members
        const alreadyMember = (prev.members || []).some(
          (member) => Number(member.id) === Number(userId)
        );

        if (alreadyMember) return prev;

        return {
          ...prev,
          members: [
            ...(prev.members || []),
            {
              ...data.member,
              pivot: {
                ...(data.member?.pivot || {}),
                role: "member",
                membership_status: "approved",
              },
            },
          ],
        };
      });
    } catch (error) {
      console.error(
        "Add community member error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Failed to add member",
      });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <Modal
      visible={!!communityId}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-5">
        <View className="bg-white w-full max-w-md rounded-2xl shadow-lg overflow-hidden max-h-[75%]">

          {/* HEADER */}
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <View className="flex-row items-center gap-2">
              <UserPlus size={21} color="#2563eb" />

              <Text className="font-bold text-lg text-gray-900">
                Add Members
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              disabled={loadingId !== null}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={21} color="#374151" />
            </Pressable>
          </View>

          {/* SEARCH */}
          <View className="p-4 border-b border-gray-200">
            <View className="flex-row items-center border border-gray-300 rounded-xl px-3">
              <Search size={19} color="#9ca3af" />

              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search users..."
                placeholderTextColor="#9ca3af"
                className="flex-1 px-3 py-3 text-gray-900"
              />

              {search.length > 0 && (
                <Pressable onPress={() => setSearch("")}>
                  <X size={17} color="#9ca3af" />
                </Pressable>
              )}
            </View>
          </View>

          {/* USERS */}
          <ScrollView
            className="flex-1 p-3"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {loadingUsers ? (
              Array.from({ length: 5 }).map((_, index) => (
                <View
                  key={index}
                  className="flex-row items-center justify-between py-3 border-b border-gray-100"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 rounded-full bg-gray-200" />

                    <View>
                      <View className="h-3 w-28 rounded bg-gray-200 mb-2" />
                      <View className="h-2 w-20 rounded bg-gray-100" />
                    </View>
                  </View>

                  <View className="h-8 w-16 rounded-lg bg-gray-200" />
                </View>
              ))
            ) : filteredUsers.length === 0 ? (
              <View className="py-12 items-center">
                <Search size={30} color="#9ca3af" />

                <Text className="text-gray-400 text-sm mt-3">
                  No users found
                </Text>
              </View>
            ) : (
              filteredUsers.map((user) => {
                const isAdding = loadingId === user.id;

                return (
                  <View
                    key={user.id}
                    className="flex-row items-center justify-between py-3 border-b border-gray-100"
                  >
                    {/* USER INFO */}
                    <View className="flex-row items-center gap-3 flex-1 mr-2">
                      {user.profile_photo ? (
                        <Image
                          source={{
                            uri: user.profile_photo,
                          }}
                          className="w-10 h-10 rounded-full bg-gray-100"
                          resizeMode="cover"
                        />
                      ) : (
                        <View
                          style={{
                            backgroundColor: getColor(
                              user.first_name
                            ),
                          }}
                          className="w-10 h-10 rounded-full items-center justify-center"
                        >
                          <Text className="text-white font-bold text-base">
                            {getInitial(user.first_name)}
                          </Text>
                        </View>
                      )}

                      <Text
                        className="text-sm font-semibold text-gray-900 flex-1"
                        numberOfLines={1}
                      >
                        {user.first_name} {user.last_name}
                      </Text>
                    </View>

                    {/* ADD BUTTON */}
                    <Pressable
                      onPress={() => addMember(user.id)}
                      disabled={loadingId !== null}
                      className={`px-4 py-2 rounded-lg min-w-[75px] items-center ${
                        isAdding
                          ? "bg-gray-300"
                          : loadingId !== null
                          ? "bg-blue-300"
                          : "bg-blue-600"
                      }`}
                    >
                      {isAdding ? (
                        <View className="flex-row items-center gap-1">
                          <ActivityIndicator
                            size="small"
                            color="#4b5563"
                          />

                          <Text className="text-gray-700 text-xs font-semibold">
                            Adding
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-white text-sm font-semibold">
                          Add
                        </Text>
                      )}
                    </Pressable>
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* FOOTER */}
          {!loadingUsers && (
            <View className="px-4 py-3 border-t border-gray-200 bg-gray-50">
              <Text className="text-xs text-gray-500 text-center">
                {filteredUsers.length} available{" "}
                {filteredUsers.length === 1 ? "user" : "users"}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
