
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  X,
  Image as ImageIcon,
  FileVideo,
  Megaphone,
  Handshake,
  Link as LinkIcon,
  Info,
  Trash2,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../Api/axios";

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function CreateAdvertisementModal({
  isOpen,
  onClose,
}) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    link: "",
    type: "advertisement",
    media: null,
  });

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      link: "",
      type: "advertisement",
      media: null,
    });

    setPreview(null);
  };

  const closeModal = () => {
    if (loading) return;

    resetForm();
    onClose?.();
  };

  const handleChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFile = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      if (asset.fileSize && asset.fileSize > MAX_FILE_SIZE) {
        Toast.show({
          type: "error",
          text1: "File is too large.",
          text2: "Advertisement media must not exceed 50 MB.",
        });
        return;
      }

      const isVideo =
        asset.type === "video" ||
        asset.mimeType?.startsWith("video/");

      const extension =
        asset.fileName?.split(".").pop()?.toLowerCase() ||
        (isVideo ? "mp4" : "jpg");

      const allowedVideoExtensions = [
        "mp4",
        "mov",
        "avi",
        "webm",
      ];

      const allowedImageExtensions = [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "gif",
      ];

      if (
        isVideo &&
        !allowedVideoExtensions.includes(extension)
      ) {
        Toast.show({
          type: "error",
          text1: "Unsupported video format.",
        });
        return;
      }

      if (
        !isVideo &&
        !allowedImageExtensions.includes(extension)
      ) {
        Toast.show({
          type: "error",
          text1: "Unsupported image format.",
        });
        return;
      }

      const mimeType =
        asset.mimeType ||
        (isVideo
          ? `video/${extension === "mov" ? "quicktime" : extension}`
          : extension === "jpg" || extension === "jpeg"
          ? "image/jpeg"
          : `image/${extension}`);

      const file = {
        uri: asset.uri,
        name:
          asset.fileName ||
          `advertisement_${Date.now()}.${extension}`,
        type: mimeType,
        size: asset.fileSize,
      };

      setFormData((prev) => ({
        ...prev,
        media: file,
      }));

      setPreview({
        uri: asset.uri,
        type: isVideo ? "video" : "image",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Unable to select media.",
      });
    }
  };

  const removeMedia = () => {
    setFormData((prev) => ({
      ...prev,
      media: null,
    }));

    setPreview(null);
  };

  const handleSubmit = async () => {
    if (!formData.media) {
      Toast.show({
        type: "error",
        text1: "Please upload an image or video.",
      });
      return;
    }

    if (!formData.title.trim()) {
      Toast.show({
        type: "error",
        text1: "Please enter an advertisement title.",
      });
      return;
    }

    if (!formData.description.trim()) {
      Toast.show({
        type: "error",
        text1: "Please enter a description.",
      });
      return;
    }

    if (formData.media.size && formData.media.size > MAX_FILE_SIZE) {
      Toast.show({
        type: "error",
        text1: "File must not exceed 50 MB.",
      });
      return;
    }

    try {
      setLoading(true);

      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description.trim());
      data.append("link", formData.link.trim());
      data.append("type", formData.type);

      data.append("media", {
        uri: formData.media.uri,
        name: formData.media.name,
        type: formData.media.type,
      });

      const response = await api.post(
        "/api/advertisement/create",
        data,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Advertisement submitted successfully.",
      });

      resetForm();
      onClose?.();
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={closeModal}
    >
      <View className="flex-1 bg-black/60 justify-center">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-center px-3 py-5"
        >
          <View className="bg-white dark:bg-gray-950 rounded-3xl overflow-hidden max-h-[95%]">
            {/* HEADER */}
            <View className="p-5 border-b border-gray-200 dark:border-gray-800 flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="font-bold text-2xl text-gray-900 dark:text-white">
                  Advertisement / Sponsorship
                </Text>

                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Submit your advertisement for approval.
                </Text>
              </View>

              <Pressable
                onPress={closeModal}
                disabled={loading}
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800"
              >
                <X
                  color="#9ca3af"
                  size={23}
                />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: 20,
                paddingBottom: 30,
              }}
            >
              {/* UPLOAD */}
              <Pressable
                onPress={handleFile}
                disabled={loading}
                className="border-2 border-dashed border-gray-400 dark:border-gray-600 rounded-2xl p-7 items-center"
              >
                <View className="flex-row items-center gap-4 mb-3">
                  <ImageIcon
                    size={30}
                    color="#3b82f6"
                  />

                  <FileVideo
                    size={30}
                    color="#3b82f6"
                  />
                </View>

                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                  Upload Image or Video
                </Text>

                <Text className="text-sm text-gray-500 text-center mt-2">
                  Select an image or video from your device.
                </Text>

                <Text className="text-sm text-gray-500 mt-2">
                  MP4, MOV and common image formats.
                </Text>

                <Text className="text-sm text-red-500 mt-2 font-semibold">
                  Maximum file size: 50 MB
                </Text>
              </Pressable>

              {/* PREVIEW */}
              {preview && (
                <View className="mt-5">
                  <View className="flex-row items-center justify-between mb-3">
                    <Text className="font-semibold text-gray-900 dark:text-white">
                      Preview
                    </Text>

                    <Pressable
                      onPress={removeMedia}
                      disabled={loading}
                      className="flex-row items-center"
                    >
                      <Trash2
                        size={17}
                        color="#ef4444"
                      />

                      <Text className="text-red-500 ml-1 text-sm">
                        Remove
                      </Text>
                    </Pressable>
                  </View>

                  {preview.type === "video" ? (
                    <AdvertisementVideo uri={preview.uri} />
                  ) : (
                    <Image
                      source={{ uri: preview.uri }}
                      className="w-full h-56 rounded-2xl bg-gray-200"
                      resizeMode="contain"
                    />
                  )}
                </View>
              )}

              {/* TITLE */}
              <View className="mt-6">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Title
                </Text>

                <TextInput
                  value={formData.title}
                  onChangeText={(value) =>
                    handleChange("title", value)
                  }
                  placeholder="Advertisement Title"
                  placeholderTextColor="#9ca3af"
                  editable={!loading}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-2 text-gray-900 dark:text-white"
                />
              </View>

              {/* DESCRIPTION */}
              <View className="mt-5">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Description
                </Text>

                <TextInput
                  value={formData.description}
                  onChangeText={(value) =>
                    handleChange("description", value)
                  }
                  placeholder="Write your advertisement description."
                  placeholderTextColor="#9ca3af"
                  multiline
                  textAlignVertical="top"
                  editable={!loading}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-2 min-h-32 text-gray-900 dark:text-white"
                />
              </View>

              {/* LINK */}
              <View className="mt-5">
                <View className="flex-row items-center">
                  <LinkIcon
                    size={18}
                    color="#9ca3af"
                  />

                  <Text className="font-semibold text-gray-900 dark:text-white ml-2">
                    Website Link (Optional)
                  </Text>
                </View>

                <TextInput
                  value={formData.link}
                  onChangeText={(value) =>
                    handleChange("link", value)
                  }
                  placeholder="https://example.com"
                  placeholderTextColor="#9ca3af"
                  keyboardType="url"
                  autoCapitalize="none"
                  editable={!loading}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-2 text-gray-900 dark:text-white"
                />
              </View>

              {/* TYPE */}
              <View className="mt-6">
                <Text className="font-bold text-lg text-gray-900 dark:text-white mb-4">
                  Select Type
                </Text>

                <View className="flex-row gap-3">
                  <Pressable
                    onPress={() =>
                      handleChange("type", "advertisement")
                    }
                    disabled={loading}
                    className={`flex-1 p-5 rounded-2xl border items-center ${
                      formData.type === "advertisement"
                        ? "bg-blue-600 border-blue-600"
                        : "bg-gray-200 dark:bg-gray-800 border-gray-400 dark:border-gray-700"
                    }`}
                  >
                    <Megaphone
                      size={27}
                      color={
                        formData.type === "advertisement"
                          ? "#ffffff"
                          : "#9ca3af"
                      }
                    />

                    <Text
                      className={`font-bold mt-2 text-center ${
                        formData.type === "advertisement"
                          ? "text-white"
                          : "text-gray-900 dark:text-white"
                      }`}
                    >
                      Advertisement
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      handleChange("type", "sponsorship")
                    }
                    disabled={loading}
                    className={`flex-1 p-5 rounded-2xl border items-center ${
                      formData.type === "sponsorship"
                        ? "bg-green-600 border-green-600"
                        : "bg-gray-200 dark:bg-gray-800 border-gray-400 dark:border-gray-700"
                    }`}
                  >
                    <Handshake
                      size={27}
                      color={
                        formData.type === "sponsorship"
                          ? "#ffffff"
                          : "#9ca3af"
                      }
                    />

                    <Text
                      className={`font-bold mt-2 text-center ${
                        formData.type === "sponsorship"
                          ? "text-white"
                          : "text-gray-900 dark:text-white"
                      }`}
                    >
                      Sponsorship
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* IMPORTANT INFORMATION */}
              <View className="rounded-2xl border border-gray-300 dark:border-gray-700 p-4 mt-6">
                <View className="flex-row items-start">
                  <Info
                    size={22}
                    color="#3b82f6"
                  />

                  <View className="flex-1 ml-3">
                    <Text className="font-bold text-gray-900 dark:text-white mb-3">
                      Important Information
                    </Text>

                    {[
                      "Creating an advertisement is FREE.",
                      "Admin must approve your advertisement.",
                      "You will receive an email after approval or decline.",
                      "Visibility can be unlocked after approval.",
                      "50 badges = 1/4 users.",
                      "100 badges = 1/2 users.",
                      "200 badges = 3/4 users.",
                      "300 badges = All users.",
                    ].map((item, index) => (
                      <Text
                        key={index}
                        className="text-sm text-gray-600 dark:text-gray-300 mb-2"
                      >
                        {"• "}{item}
                      </Text>
                    ))}
                  </View>
                </View>
              </View>

              {/* BUTTONS */}
              <View className="flex-row gap-3 mt-6">
                <Pressable
                  onPress={closeModal}
                  disabled={loading}
                  className="flex-1 p-4 rounded-xl border border-gray-300 dark:border-gray-700 items-center"
                >
                  <Text className="font-bold text-gray-800 dark:text-white">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleSubmit}
                  disabled={loading}
                  className={`flex-1 p-4 rounded-xl items-center justify-center flex-row ${
                    loading ? "bg-blue-400" : "bg-blue-600"
                  }`}
                >
                  {loading ? (
                    <>
                      <ActivityIndicator color="#ffffff" />

                      <Text className="text-white font-bold ml-2">
                        Submitting
                      </Text>
                    </>
                  ) : (
                    <Text className="text-white font-bold">
                      Submit
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/* VIDEO PREVIEW */

function AdvertisementVideo({ uri }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={{
        width: "100%",
        height: 224,
        backgroundColor: "#000000",
        borderRadius: 16,
      }}
      contentFit="contain"
      nativeControls
    />
  );
}
