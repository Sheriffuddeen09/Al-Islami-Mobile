
import { useEffect, useMemo, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  Modal,
  ActivityIndicator,
  Switch,
} from "react-native";

import {
  CheckCircle,
  Circle,
  ArrowLeft,
  ArrowRight,
  X,
  Camera,
  Check,
  Users,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";

import api from "../../Api/axios";
import Toast from "react-native-toast-message";

export default function CreateCommunityModal({
  chats = [],
  onClose,
  loadingUsers,
  setActiveCommunity,
  setCommunities,
  setMobileViewCommunity,
}) {
  const [step, setStep] = useState(1);

  const [search, setSearch] = useState("");

  const [selectedUsers, setSelectedUsers] = useState([]);

  const [communityName, setCommunityName] = useState("");

  const [communityImage, setCommunityImage] = useState(null);

  const [preview, setPreview] = useState(null);

  const [description, setDescription] = useState("");

  const [onlyAdminCanSend, setOnlyAdminCanSend] = useState(true);

  const [createLoading, setCreateLoading] = useState(false);

  // Reset preview when image changes
  useEffect(() => {
    if (communityImage?.uri) {
      setPreview(communityImage.uri);
    }
  }, [communityImage]);

  // Toggle selected users
  const toggleUser = (user) => {
    setSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);

      if (exists) {
        return prev.filter((u) => u.id !== user.id);
      }

      return [...prev, user];
    });
  };

  const removeUser = (id) => {
    setSelectedUsers((prev) =>
      prev.filter((u) => u.id !== id)
    );
  };

  // Filter chat users
  const filteredUsers = useMemo(() => {
    return chats.filter((chat) => {
      const user =
        chat.user ||
        chat.receiver ||
        chat.other_user;

      if (!user) return false;

      const fullName = `${user.first_name || ""} ${
        user.last_name || ""
      }`.toLowerCase();

      return fullName.includes(search.toLowerCase().trim());
    });
  }, [chats, search]);

  // Avatar colors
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

  // Select community image
  const pickCommunityImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Permission required",
          text2: "Allow photo library access to select an image.",
        });
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      setCommunityImage({
        uri: asset.uri,
        name:
          asset.fileName ||
          `community_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      });
    } catch (error) {
      console.log("Image picker error:", error);

      Toast.show({
        type: "error",
        text1: "Could not select image",
      });
    }
  };

  // Group selected users alphabetically
  const groupedSelected = useMemo(() => {
    return selectedUsers.reduce((acc, user) => {
      const letter =
        user.first_name?.charAt(0)?.toUpperCase() || "#";

      if (!acc[letter]) {
        acc[letter] = [];
      }

      acc[letter].push(user);

      return acc;
    }, {});
  }, [selectedUsers]);

  // Create community
  const createCommunity = async () => {
    if (!communityName.trim()) {
      Toast.show({
        type: "error",
        text1: "Community name is required",
      });
      return;
    }

    if (createLoading) return;

    const formData = new FormData();

    formData.append(
      "community_name",
      communityName.trim()
    );

    formData.append(
      "community_description",
      description
    );

    formData.append(
      "only_admin_can_message",
      onlyAdminCanSend ? "1" : "0"
    );

    selectedUsers.forEach((user) => {
      formData.append("users[]", String(user.id));
    });

    if (communityImage?.uri) {
      formData.append("community_image", {
        uri: communityImage.uri,
        name: communityImage.name,
        type: communityImage.type,
      });
    }

    setCreateLoading(true);

    try {
      const res = await api.post(
        "/api/communities/create",
        formData,
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const newCommunity = {
        ...res.data.community,
        is_admin: true,
        role: "admin",
        status: "approved",
      };

      setCommunities((prev) => [
        newCommunity,
        ...prev,
      ]);

      setActiveCommunity(null);

      setMobileViewCommunity("sidebarCommunitys");

      Toast.show({
        type: "success",
        text1:
          res.data.message ||
          "Community created successfully",
      });

      onClose();
    } catch (err) {
      console.log(
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to create community",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const closeModal = () => {
    if (createLoading) return;
    onClose();
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={closeModal}
    >
      <View className="flex-1 bg-black/60 px-3 py-5">

        {/* STEP 1: SELECT MEMBERS */}
        {step === 1 && (
          <View className="flex-1 w-full max-w-md self-center bg-[#111b21] border border-white/10 rounded-2xl p-4">

            {/* HEADER */}
            <View className="flex-row items-center gap-3 mb-4">
              <Pressable
                onPress={closeModal}
                className="w-9 h-9 items-center justify-center"
              >
                <ArrowLeft size={23} color="white" />
              </Pressable>

              <Text className="text-white font-bold text-lg">
                New Community
              </Text>
            </View>

            {/* SEARCH */}
            <View className="border border-gray-500 rounded-full px-4">
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search people..."
                placeholderTextColor="#9ca3af"
                className="h-12 text-white"
              />
            </View>

            {/* SELECTED USERS */}
            {selectedUsers.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="my-4 flex-grow-0"
              >
                <View className="flex-row gap-3">
                  {selectedUsers.map((user) => (
                    <View
                      key={user.id}
                      className="items-center w-14"
                    >
                      <View className="relative">
                        <View
                          className="w-12 h-12 rounded-full items-center justify-center"
                          style={{
                            backgroundColor: getColor(
                              user.first_name
                            ),
                          }}
                        >
                          <Text className="text-white font-bold">
                            {getInitial(user.first_name)}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() => removeUser(user.id)}
                          className="absolute -top-1 -right-1 bg-gray-700 rounded-full p-1"
                        >
                          <X size={12} color="white" />
                        </Pressable>
                      </View>

                      <Text
                        numberOfLines={1}
                        className="text-white text-xs mt-1"
                      >
                        {user.first_name}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}

            {/* USERS */}
            <View className="flex-1 mt-2">

              {loadingUsers ? (
                <View className="gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <View
                      key={i}
                      className="h-16 bg-[#202c33] rounded-xl"
                    />
                  ))}
                </View>
              ) : filteredUsers.length === 0 ? (
                <View className="flex-1 items-center justify-center px-4">

                  <View className="w-28 h-28 rounded-full border-4 border-green-200 items-center justify-center mb-5">
                    <View className="w-20 h-20 rounded-full border-2 border-gray-400 items-center justify-center">
                      <Users size={38} color="#9ca3af" />
                    </View>
                  </View>

                  <Text className="text-white text-xl font-semibold mb-3">
                    No chat users
                  </Text>

                  <Text className="text-gray-400 text-sm text-center mb-8">
                    Start a chat first to create a community.
                  </Text>

                  <Pressable onPress={closeModal}>
                    <Text className="text-green-400 font-semibold">
                      View all chats
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {filteredUsers.map((chat) => {
                    const user =
                      chat.user ||
                      chat.receiver ||
                      chat.other_user;

                    const selected = selectedUsers.some(
                      (u) => u.id === user.id
                    );

                    return (
                      <Pressable
                        key={chat.id}
                        onPress={() => toggleUser(user)}
                        className="flex-row items-center justify-between py-3 px-2 border-b border-gray-700"
                      >
                        <View className="flex-row items-center gap-3">
                          <View
                            className="w-10 h-10 rounded-full items-center justify-center"
                            style={{
                              backgroundColor: getColor(
                                user.first_name
                              ),
                            }}
                          >
                            <Text className="text-white font-bold">
                              {getInitial(user.first_name)}
                            </Text>
                          </View>

                          <Text className="text-white">
                            {user.first_name} {user.last_name}
                          </Text>
                        </View>

                        {selected ? (
                          <CheckCircle
                            size={21}
                            color="#25D366"
                          />
                        ) : (
                          <Circle
                            size={21}
                            color="#9ca3af"
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {/* NEXT */}
            {selectedUsers.length > 0 && (
              <Pressable
                onPress={() => setStep(2)}
                className="absolute bottom-6 right-6 w-14 h-14 rounded-full bg-[#25D366] items-center justify-center"
              >
                <ArrowRight size={25} color="white" />
              </Pressable>
            )}
          </View>
        )}

        {/* STEP 2: COMMUNITY INFO */}
        {step === 2 && (
          <View className="flex-1 w-full max-w-md self-center bg-[#111b21] border border-white/10 rounded-2xl p-4">

            {/* HEADER */}
            <View className="flex-row items-center gap-3 mb-5">
              <Pressable
                onPress={() => setStep(1)}
                disabled={createLoading}
                className="w-9 h-9 items-center justify-center"
              >
                <ArrowLeft size={23} color="white" />
              </Pressable>

              <Text className="text-white font-bold text-lg">
                Community Info
              </Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: 90 }}
            >

              {/* IMAGE + NAME */}
              <View className="flex-row items-center gap-4 mb-5">

                <Pressable
                  onPress={pickCommunityImage}
                  disabled={createLoading}
                  className="w-16 h-16 rounded-full overflow-hidden bg-[#202c33] items-center justify-center"
                >
                  {preview ? (
                    <Image
                      source={{ uri: preview }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <Camera size={25} color="white" />
                  )}
                </Pressable>

                <TextInput
                  value={communityName}
                  onChangeText={setCommunityName}
                  placeholder="Community name"
                  placeholderTextColor="#9ca3af"
                  editable={!createLoading}
                  className="flex-1 h-12 rounded-xl bg-[#202c33] border border-gray-500 px-4 text-white"
                />
              </View>

              {/* DESCRIPTION */}
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Community description"
                placeholderTextColor="#9ca3af"
                multiline
                textAlignVertical="top"
                editable={!createLoading}
                className="w-full h-28 rounded-xl bg-[#202c33] border border-gray-500 p-4 text-white"
              />

              {/* PERMISSIONS */}
              <View className="flex-row justify-between items-center mt-5">
                <Text className="text-white flex-1 mr-3">
                  Only admins can message
                </Text>

                <Switch
                  value={onlyAdminCanSend}
                  onValueChange={setOnlyAdminCanSend}
                  disabled={createLoading}
                  trackColor={{
                    false: "#6b7280",
                    true: "#15803d",
                  }}
                  thumbColor={
                    onlyAdminCanSend
                      ? "#25D366"
                      : "#f3f4f6"
                  }
                />
              </View>

              {/* SELECTED MEMBERS */}
              <View className="mt-6">
                <Text className="text-white font-semibold mb-4">
                  Members: {selectedUsers.length}
                </Text>

                {Object.keys(groupedSelected)
                  .sort()
                  .map((letter) => (
                    <View key={letter} className="mb-5">

                      <Text className="text-gray-400 text-xs font-bold mb-2">
                        {letter}
                      </Text>

                      {groupedSelected[letter].map((user) => (
                        <View
                          key={user.id}
                          className="flex-row items-center justify-between py-2"
                        >
                          <View className="flex-row items-center gap-3">
                            <View
                              className="w-10 h-10 rounded-full items-center justify-center"
                              style={{
                                backgroundColor: getColor(
                                  user.first_name
                                ),
                              }}
                            >
                              <Text className="text-white font-bold">
                                {getInitial(user.first_name)}
                              </Text>
                            </View>

                            <Text className="text-white">
                              {user.first_name} {user.last_name}
                            </Text>
                          </View>

                          <Pressable
                            onPress={() => removeUser(user.id)}
                            disabled={createLoading}
                            className="p-2"
                          >
                            <X size={21} color="#f87171" />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ))}
              </View>
            </ScrollView>

            {/* CREATE */}
            <Pressable
              onPress={createCommunity}
              disabled={createLoading || !communityName.trim()}
              className={`absolute bottom-6 right-6 w-14 h-14 rounded-full items-center justify-center ${
                createLoading || !communityName.trim()
                  ? "bg-green-700"
                  : "bg-[#25D366]"
              }`}
            >
              {createLoading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Check size={27} color="white" />
              )}
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}
