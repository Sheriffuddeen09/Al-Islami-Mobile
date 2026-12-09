
import { useState, useEffect } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  Modal,
  Switch,
  ActivityIndicator,
  ScrollView,
  Alert,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  Camera,
  X,
} from "lucide-react-native";

import api from "../../Api/axios";
import Toast from "react-native-toast-message";

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000";

export default function CommunitySettingsModal({
  community,
  setActiveCommunity,
  setShowModal,
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  const [onlyAdminCanMessage, setOnlyAdminCanMessage] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const getImage = (path) => {
    if (!path) return null;

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("file://")
    ) {
      return path;
    }

    if (path.startsWith("/storage/")) {
      return `${API_BASE}${path}`;
    }

    if (path.startsWith("storage/")) {
      return `${API_BASE}/${path}`;
    }

    return `${API_BASE}/storage/${path.replace(/^\/+/, "")}`;
  };

  useEffect(() => {
    if (!community) return;

    setName(community.community_name || "");
    setDescription(community.community_description || "");

    setPreview(
      community.community_image
        ? getImage(community.community_image)
        : null
    );

    setImage(null);

    setOnlyAdminCanMessage(
      Boolean(community.only_admin_can_message)
    );
  }, [community]);

  // PICK COMMUNITY IMAGE
  const handleImageChange = async () => {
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

      const file = {
        uri: asset.uri,
        name:
          asset.fileName ||
          `community_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      };

      setImage(file);
      setPreview(asset.uri);
    } catch (error) {
      console.log("Image picker error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to select image",
      });
    }
  };

  // UPDATE COMMUNITY
  const handleUpdate = async () => {
    if (!community?.id) return;

    if (!name.trim()) {
      Toast.show({
        type: "error",
        text1: "Community name is required",
      });
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("community_name", name.trim());

      formData.append(
        "community_description",
        description
      );

      formData.append(
        "only_admin_can_message",
        onlyAdminCanMessage ? "1" : "0"
      );

      if (image) {
        formData.append("community_image", {
          uri: image.uri,
          name: image.name,
          type: image.type,
        });
      }

      const { data } = await api.post(
        `/api/communities/${community.id}/update`,
        formData,
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setActiveCommunity((prev) => {
        if (!prev || prev.id !== community.id) {
          return prev;
        }

        return {
          ...prev,
          ...data.community,
          members: prev.members,
        };
      });

      Toast.show({
        type: "success",
        text1: data.message || "Channel updated successfully",
      });

      setShowModal(false);
    } catch (err) {
      console.error(
        "Community update error:",
        err?.response?.data || err
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to update channel",
      });
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    if (loading) return;
    setShowModal(false);
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeModal}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-4">

        <View className="w-full max-w-sm bg-white rounded-2xl p-5">

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >

            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-gray-900 text-lg font-semibold">
                Edit Channel
              </Text>

              <Pressable
                onPress={closeModal}
                disabled={loading}
                className="w-9 h-9 items-center justify-center"
              >
                <X size={22} color="#374151" />
              </Pressable>
            </View>

            {/* COMMUNITY IMAGE */}
            <View className="items-center mb-5">
              <View className="relative">

                <View className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 items-center justify-center">

                  {preview ? (
                    <Image
                      source={{ uri: preview }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <Text className="text-3xl font-bold text-gray-700">
                      {community?.community_name
                        ?.charAt(0)
                        ?.toUpperCase() || "?"}
                    </Text>
                  )}
                </View>

                <Pressable
                  onPress={handleImageChange}
                  disabled={loading}
                  className="absolute bottom-0 right-0 p-2 rounded-full bg-blue-600"
                >
                  <Camera size={16} color="white" />
                </Pressable>
              </View>

              <Text className="text-gray-500 text-xs mt-2">
                Tap camera to change image
              </Text>
            </View>

            {/* COMMUNITY NAME */}
            <View className="mb-4">
              <Text className="text-gray-800 font-medium mb-1">
                Channel Name
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Channel name"
                placeholderTextColor="#9ca3af"
                editable={!loading}
                className="w-full border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
              />
            </View>

            {/* DESCRIPTION */}
            <View className="mb-4">
              <Text className="text-gray-800 font-medium mb-1">
                Description
              </Text>

              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Channel description"
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                editable={!loading}
                textAlignVertical="top"
                className="w-full min-h-[100px] border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
              />
            </View>

            {/* ADMIN ONLY MESSAGING */}
            <View className="flex-row justify-between items-center mb-5 gap-3">
              <Text className="text-gray-800 flex-1">
                Only admins can send messages
              </Text>

              <Switch
                value={onlyAdminCanMessage}
                onValueChange={setOnlyAdminCanMessage}
                disabled={loading}
                trackColor={{
                  false: "#d1d5db",
                  true: "#93c5fd",
                }}
                thumbColor={
                  onlyAdminCanMessage
                    ? "#2563eb"
                    : "#f9fafb"
                }
              />
            </View>

            {/* BUTTONS */}
            <View className="flex-row gap-2">

              <Pressable
                onPress={closeModal}
                disabled={loading}
                className="flex-1 py-3 border border-gray-300 rounded-lg items-center"
              >
                <Text className="text-gray-700 font-semibold">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleUpdate}
                disabled={loading}
                className={`flex-1 py-3 rounded-lg items-center justify-center flex-row gap-2 ${
                  loading ? "bg-blue-400" : "bg-blue-600"
                }`}
              >
                {loading && (
                  <ActivityIndicator
                    size="small"
                    color="white"
                  />
                )}

                <Text className="text-white font-semibold">
                  {loading ? "Updating..." : "Update"}
                </Text>
              </Pressable>
            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
