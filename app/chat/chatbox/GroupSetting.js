
import { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
  Switch,
  ScrollView,
} from "react-native";
import { Camera, X } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function GroupSettingsModal({
  chat,
  setChat,
  setShowModal,
}) {
  const [name, setName] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [onlyAdminCanSend, setOnlyAdminCanSend] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (chat) {
      setName(chat.name || "");
      setPreview(chat.image_url || null);
      setImage(null);
      setOnlyAdminCanSend(
        chat.only_admin_send === 1 ||
        chat.only_admin_send === true ||
        chat.only_admin_send === "1"
      );
    }
  }, [chat]);

  const handleImageChange = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Permission required",
          text2: "Allow photo library access to change the group image.",
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) return;

      const selectedImage = result.assets[0];

      setImage({
        uri: selectedImage.uri,
        name:
          selectedImage.fileName ||
          `group-${Date.now()}.jpg`,
        type: selectedImage.mimeType || "image/jpeg",
      });

      setPreview(selectedImage.uri);
    } catch (error) {
      console.error("Image picker error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to select image",
      });
    }
  };

  const handleUpdate = async () => {
    if (!chat?.id || loading) return;

    if (!name.trim()) {
      Toast.show({
        type: "error",
        text1: "Group name is required",
      });
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append(
        "only_admin_send",
        onlyAdminCanSend ? "1" : "0"
      );

      if (image) {
        formData.append("image", image);
      }

      const res = await api.post(
        `/api/groups/${chat.id}/update`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setChat((prev) => ({
        ...prev,
        ...res.data.chat,
        members: prev?.members || [],
      }));

      Toast.show({
        type: "success",
        text1: "Group updated successfully",
      });

      setShowModal(false);
    } catch (error) {
      console.error(
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Update failed",
        text2:
          error.response?.data?.message ||
          "Could not update group settings.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={!!chat}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setShowModal(false)}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-5">
        <View className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-2xl p-5">
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Group Settings
              </Text>

              <Pressable
                onPress={() => setShowModal(false)}
                className="p-2 rounded-full"
                disabled={loading}
              >
                <X size={22} color="#888" />
              </Pressable>
            </View>

            {/* GROUP IMAGE */}
            <View className="items-center mb-6">
              <View className="relative">
                <View className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 dark:bg-gray-700 items-center justify-center">
                  {preview ? (
                    <Image
                      source={{ uri: preview }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <Text className="text-3xl font-bold text-gray-500">
                      {name?.charAt(0)?.toUpperCase() || "?"}
                    </Text>
                  )}
                </View>

                <Pressable
                  onPress={handleImageChange}
                  disabled={loading}
                  className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full"
                >
                  <Camera size={17} color="#fff" />
                </Pressable>
              </View>

              <Text className="text-xs text-gray-500 mt-2">
                Tap the camera icon to change photo
              </Text>
            </View>

            {/* GROUP NAME */}
            <View className="mb-5">
              <Text className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                Group Name
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter group name"
                placeholderTextColor="#9ca3af"
                editable={!loading}
                className="w-full px-3 py-3 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
              />
            </View>

            {/* ADMIN-ONLY MESSAGES */}
            <View className="flex-row justify-between items-center mb-5">
              <View className="flex-1 pr-3">
                <Text className="text-sm text-gray-800 dark:text-gray-200">
                  Only admins can send messages
                </Text>
              </View>

              <Switch
                value={onlyAdminCanSend}
                onValueChange={setOnlyAdminCanSend}
                disabled={loading}
                trackColor={{
                  false: "#d1d5db",
                  true: "#22c55e",
                }}
                thumbColor="#ffffff"
              />
            </View>

            {/* ACTIONS */}
            <View className="flex-row gap-3 pt-3">
              <Pressable
                onPress={() => setShowModal(false)}
                disabled={loading}
                className="flex-1 py-3 rounded-lg border border-gray-300 dark:border-gray-700 items-center"
              >
                <Text className="text-gray-700 dark:text-gray-200 font-medium">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleUpdate}
                disabled={loading}
                className={`flex-1 py-3 rounded-lg bg-blue-600 flex-row items-center justify-center ${
                  loading ? "opacity-60" : ""
                }`}
              >
                {loading ? (
                  <>
                    <ActivityIndicator
                      size="small"
                      color="#fff"
                    />
                    <Text className="text-white font-semibold ml-2">
                      Updating
                    </Text>
                  </>
                ) : (
                  <Text className="text-white font-semibold">
                    Update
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
