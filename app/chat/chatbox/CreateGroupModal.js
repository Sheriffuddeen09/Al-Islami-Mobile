
import { useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import {
  CheckCircle,
  Circle,
  ChevronLeft,
  Camera,
  Trash2,
  Check,
  Send,
} from "lucide-react-native";

import api from "../../Api/imageAxios";
import { useAuth } from "../../layout/AuthProvider";
import Toast from "react-native-toast-message";

const avatarColors = [
  "#F87171",
  "#60A5FA",
  "#4ADE80",
  "#C084FC",
  "#F472B6",
  "#FACC15",
  "#FB923C",
  "#818CF8",
  "#2DD4BF",
  "#22D3EE",
  "#34D399",
  "#A3E635",
  "#FBBF24",
  "#FB7185",
  "#E879F9",
  "#A78BFA",
  "#38BDF8",
  "#94A3B8",
  "#9CA3AF",
  "#A1A1AA",
  "#A8A29E",
  "#A3A3A3",
  "#EF4444",
  "#3B82F6",
];

const getColor = (name = "") => {
  const index = name.charCodeAt(0) % avatarColors.length;
  return avatarColors[index];
};

const getInitial = (name) => {
  if (!name) return "?";
  return name.charAt(0).toUpperCase();
};

const getChatUser = (chat, authUser) => {
  if (chat.user) return chat.user;
  if (chat.receiver) return chat.receiver;
  if (chat.other_user) return chat.other_user;

  if (chat.teacher || chat.student) {
    return chat.teacher_id === authUser?.id
      ? chat.student
      : chat.teacher;
  }

  return null;
};

export default function CreateGroupModal({
  chats = [],
  onClose,
  loadingUsers,
  setChats,
  setActiveChat,
}) {
  const [step, setStep] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);

  const [groupName, setGroupName] = useState("");
  const [groupImage, setGroupImage] = useState(null);
  const [preview, setPreview] = useState(null);

  const [onlyAdminCanSend, setOnlyAdminCanSend] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const { user: authUser } = useAuth();

  // Resolve users and filter by name.
  const filteredUsers = useMemo(() => {
    return chats.filter((chat) => {
      const user = getChatUser(chat, authUser);

      if (!user) return false;

      const fullName =
        `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();

      return fullName
        .toLowerCase()
        .includes(search.trim().toLowerCase());
    });
  }, [chats, search, authUser]);

  const toggleUser = (user) => {
    if (!user) return;

    setSelectedUsers((prev) => {
      const exists = prev.some((item) => item.id === user.id);

      if (exists) {
        return prev.filter((item) => item.id !== user.id);
      }

      return [...prev, user];
    });
  };

  const removeUser = (id) => {
    setSelectedUsers((prev) =>
      prev.filter((user) => user.id !== id)
    );
  };

  const groupedSelected = useMemo(() => {
    return selectedUsers.reduce((acc, user) => {
      const letter = getInitial(user.first_name);

      if (!acc[letter]) {
        acc[letter] = [];
      }

      acc[letter].push(user);

      return acc;
    }, {});
  }, [selectedUsers]);

  // Select group image.
  const handleImageChange = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Permission required",
          text2: "Allow photo library access to select a group image.",
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      setGroupImage({
        uri: asset.uri,
        name: asset.fileName || `group-${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      });

      setPreview(asset.uri);
    } catch (error) {
      console.error("Image picker error:", error);

      Toast.show({
        type: "error",
        text1: "Could not select image",
      });
    }
  };

  // Create group.
  const createGroup = async () => {
    if (!groupName.trim()) {
      Toast.show({
        type: "error",
        text1: "Group name required",
      });
      return;
    }

    if (!authUser?.id) {
      Toast.show({
        type: "error",
        text1: "You must be logged in to create a group",
      });
      return;
    }

    const formData = new FormData();

    formData.append("name", groupName.trim());
    formData.append(
      "only_admin_send",
      onlyAdminCanSend ? "1" : "0"
    );

    selectedUsers.forEach((user) => {
      formData.append("users[]", String(user.id));
    });

    if (groupImage?.uri) {
      formData.append("image", {
        uri: groupImage.uri,
        name: groupImage.name,
        type: groupImage.type,
      });
    }

    setCreateLoading(true);

    try {
      const res = await api.post("/api/groups", formData);

      const newGroup =
        res.data.chat ||
        res.data.group ||
        res.data.data ||
        res.data;

      const normalizedGroup = {
        ...newGroup,
        users: [
          {
            id: authUser.id,
            first_name: authUser.first_name,
            last_name: authUser.last_name,
            pivot: {
              role: "admin",
            },
          },
          ...selectedUsers.map((user) => ({
            id: user.id,
            first_name: user.first_name,
            last_name: user.last_name,
            pivot: {
              role: "member",
            },
          })),
        ],
        users_count: selectedUsers.length + 1,
        membership_status: "approved",
        my_role: "admin",
      };

      setChats((prev) => [
        normalizedGroup,
        ...prev.filter((chat) => chat.id !== normalizedGroup.id),
      ]);

      setActiveChat(normalizedGroup);

      Toast.show({
        type: "success",
        text1: "Group created successfully",
      });

      onClose();
    } catch (error) {
      console.error(
        "Create group error:",
        error.response?.data || error.message
      );

      Toast.show({
        type: "error",
        text1: "Failed to create group",
        text2:
          error.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const renderAvatar = (user, size = 40) => {
    const name = user?.first_name || "";

    return (
      <View
        style={{
          width: size,
          height: size,
          backgroundColor: getColor(name),
        }}
        className="rounded-full items-center justify-center"
      >
        <Text
          style={{ fontSize: size * 0.42 }}
          className="font-bold text-white"
        >
          {getInitial(name)}
        </Text>
      </View>
    );
  };

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-[#0B141A]">
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* ================= STEP 1 ================= */}
          {step === 1 && (
            <View className="flex-1">
              {/* Header */}
              <View className="flex-row items-center px-4 pt-4 pb-3 gap-4">
                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                >
                  <ChevronLeft size={26} color="white" />
                </Pressable>

                <Text className="text-white text-base font-bold">
                  New group
                </Text>
              </View>

              {/* Search */}
              <View className="px-4">
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search name or number..."
                  placeholderTextColor="#8696A0"
                  className="bg-[#202C33] text-white rounded-full px-4 py-3"
                  autoCapitalize="none"
                />
              </View>

              {/* Selected users */}
              {selectedUsers.length > 0 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="max-h-28 my-4"
                  contentContainerStyle={{
                    paddingHorizontal: 16,
                    gap: 14,
                  }}
                >
                  {selectedUsers.map((user) => (
                    <View
                      key={user.id}
                      className="items-center"
                    >
                      <View>
                        {renderAvatar(user, 48)}

                        <Pressable
                          onPress={() => removeUser(user.id)}
                          className="absolute -top-1 -right-1 bg-gray-600 rounded-full w-5 h-5 items-center justify-center"
                        >
                          <Text className="text-white text-xs">
                            ✕
                          </Text>
                        </Pressable>
                      </View>

                      <Text
                        numberOfLines={1}
                        className="text-white text-xs mt-1 max-w-14"
                      >
                        {user.first_name}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              )}

              {/* User list */}
              <ScrollView
                className="flex-1 mt-2"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {loadingUsers ? (
                  Array.from({ length: 14 }).map((_, index) => (
                    <View
                      key={index}
                      className="flex-row items-center justify-between p-3 border-b border-gray-700"
                    >
                      <View className="flex-row items-center gap-3">
                        <View className="w-10 h-10 rounded-full bg-[#202C33]" />

                        <View className="gap-2">
                          <View className="w-32 h-3 rounded bg-[#202C33]" />
                          <View className="w-20 h-3 rounded bg-[#202C33]" />
                        </View>
                      </View>

                      <View className="w-5 h-5 rounded-full border-2 border-[#202C33]" />
                    </View>
                  ))
                ) : filteredUsers.length === 0 ? (
                  <View className="items-center py-12 px-5">
                    <Text className="text-gray-400 text-sm">
                      No users found
                    </Text>
                  </View>
                ) : (
                  filteredUsers.map((chat) => {
                    const user = getChatUser(chat, authUser);

                    if (!user) return null;

                    const selected = selectedUsers.some(
                      (item) => item.id === user.id
                    );

                    return (
                      <Pressable
                        key={`${chat.id}-${user.id}`}
                        onPress={() => toggleUser(user)}
                        className="flex-row justify-between items-center p-3 border-b border-gray-700"
                      >
                        <View className="flex-row items-center gap-3">
                          {renderAvatar(user, 40)}

                          <Text className="text-white text-sm">
                            {user.first_name} {user.last_name}
                          </Text>
                        </View>

                        {selected ? (
                          <CheckCircle
                            size={22}
                            color="#25D366"
                          />
                        ) : (
                          <Circle
                            size={22}
                            color="#8696A0"
                          />
                        )}
                      </Pressable>
                    );
                  })
                )}
              </ScrollView>

              {/* Next button */}
              {selectedUsers.length > 0 && (
                <Pressable
                  onPress={() => setStep(2)}
                  className="absolute bottom-7 right-6 bg-[#25D366] w-14 h-14 rounded-full items-center justify-center"
                  style={{
                    elevation: 5,
                  }}
                >
                  <ChevronLeft
                    size={27}
                    color="white"
                    style={{
                      transform: [{ rotate: "180deg" }],
                    }}
                  />
                </Pressable>
              )}
            </View>
          )}

          {/* ================= STEP 2 ================= */}
          {step === 2 && (
            <View className="flex-1">
              {/* Header */}
              <View className="flex-row items-center px-4 pt-4 pb-4 gap-4">
                <Pressable
                  onPress={() => setStep(1)}
                  hitSlop={10}
                >
                  <ChevronLeft size={26} color="white" />
                </Pressable>

                <Text className="text-white text-base font-bold">
                  New group
                </Text>
              </View>

              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: 110,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Group image and name */}
                <View className="flex-row items-center gap-4 mb-5">
                  <Pressable
                    onPress={handleImageChange}
                    className="w-16 h-16 rounded-full bg-gray-700 items-center justify-center overflow-hidden"
                  >
                    {preview ? (
                      <Image
                        source={{ uri: preview }}
                        className="w-16 h-16"
                        resizeMode="cover"
                      />
                    ) : (
                      <Camera size={27} color="white" />
                    )}
                  </Pressable>

                  <TextInput
                    value={groupName}
                    onChangeText={setGroupName}
                    placeholder="Group subject"
                    placeholderTextColor="#8696A0"
                    className="flex-1 bg-[#202C33] text-white rounded-lg px-4 py-3"
                    maxLength={100}
                  />
                </View>

                {/* Permissions */}
                <Pressable
                  onPress={() =>
                    setOnlyAdminCanSend((prev) => !prev)
                  }
                  className="flex-row justify-between items-center mb-5 py-3"
                >
                  <Text className="text-white text-sm flex-1 mr-3">
                    Only admins can send messages
                  </Text>

                  <View
                    className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                      onlyAdminCanSend
                        ? "bg-[#25D366] border-[#25D366]"
                        : "border-gray-400"
                    }`}
                  >
                    {onlyAdminCanSend && (
                      <Check size={16} color="#000000" />
                    )}
                  </View>
                </Pressable>

                {/* Members */}
                <View className="mt-2">
                  <Text className="text-gray-400 mb-3 border-b border-white pb-3">
                    Members: {selectedUsers.length}
                  </Text>

                  {Object.keys(groupedSelected)
                    .sort()
                    .map((letter) => (
                      <View key={letter} className="mb-3">
                        {groupedSelected[letter].map((user) => (
                          <View
                            key={user.id}
                            className="flex-row justify-between items-center p-2"
                          >
                            <View className="flex-row items-center gap-3">
                              {renderAvatar(user, 40)}

                              <Text className="text-white text-sm">
                                {user.first_name} {user.last_name}
                              </Text>
                            </View>

                            <Pressable
                              onPress={() => removeUser(user.id)}
                              hitSlop={10}
                              className="p-2"
                            >
                              <Trash2
                                size={21}
                                color="#F87171"
                              />
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    ))}
                </View>
              </ScrollView>

              {/* Create button */}
              <Pressable
                onPress={createGroup}
                disabled={createLoading}
                className={`absolute bottom-7 right-6 w-14 h-14 rounded-full items-center justify-center ${
                  createLoading
                    ? "bg-green-800"
                    : "bg-[#25D366]"
                }`}
                style={{
                  elevation: 5,
                }}
              >
                {createLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Send size={23} color="white" />
                )}
              </Pressable>
            </View>
          )}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
