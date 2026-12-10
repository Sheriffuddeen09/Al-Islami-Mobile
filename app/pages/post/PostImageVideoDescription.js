
import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";

import videoPost from "./image/video.png";

export default function PostImageVideoDescription({
  closeModal,
  submitPost,
  loading,
  handleSelectImages,
  text,
  setText,
  video,
  imagePost,
  handleVideoUpload,
  images = [],
}) {
  const pickImages = async () => {
    if (video) {
      Alert.alert(
        "Video selected",
        "Remove the selected video before uploading images."
      );
      return;
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your photos."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        quality: 0.9,
      });

      if (!result.canceled && result.assets?.length) {
        handleSelectImages(result.assets);
      }
    } catch (error) {
      console.error("Image selection error:", error);
      Alert.alert("Error", "Unable to select images.");
    }
  };

  const pickVideo = async () => {
    if (images.length > 0 || video) {
      Alert.alert(
        "Upload unavailable",
        "Remove selected images or the current video before uploading a video."
      );
      return;
    }

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your videos."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        allowsMultipleSelection: false,
        quality: 1,
      });

      if (!result.canceled && result.assets?.[0]) {
        handleVideoUpload(result.assets[0]);
      }
    } catch (error) {
      console.error("Video selection error:", error);
      Alert.alert("Error", "Unable to select video.");
    }
  };

  const imagePreview =
    typeof imagePost === "string"
      ? { uri: imagePost }
      : imagePost;

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeModal}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-3">
        <View className="bg-white dark:bg-neutral-900 border border-green-500 rounded-xl w-full max-w-2xl max-h-[95%] p-3">
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header */}
            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-neutral-900 dark:text-white text-xl font-bold">
                Create Post
              </Text>

              <Pressable
                onPress={closeModal}
                className="w-9 h-9 rounded-full bg-neutral-200 dark:bg-neutral-800 items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#888"
                />
              </Pressable>
            </View>

            {/* Description */}
            <View>
              <Text className="font-semibold text-neutral-900 dark:text-white mb-2">
                Description
              </Text>

              <TextInput
                value={text}
                onChangeText={setText}
                placeholder="Write something"
                placeholderTextColor="#888"
                multiline
                textAlignVertical="top"
                className="w-full h-40 bg-white text-black border border-neutral-300 rounded-xl p-4"
              />
            </View>

            {/* Upload Options */}
            <View className="flex-row flex-wrap justify-center items-center gap-6 mt-5">
              {/* Image Upload */}
              <View className="items-center mb-2">
                <Text className="font-semibold text-neutral-900 dark:text-white mb-2">
                  Upload Image
                </Text>

                <Pressable
                  onPress={pickImages}
                  disabled={!!video}
                  className={`rounded-lg overflow-hidden ${
                    video ? "opacity-40" : ""
                  }`}
                >
                  {imagePreview ? (
                    <Image
                      source={imagePreview}
                      className="w-36 h-36 rounded-lg"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="w-36 h-36 rounded-lg bg-blue-50 dark:bg-neutral-800 items-center justify-center">
                      <Ionicons
                        name="images-outline"
                        size={48}
                        color="#2563eb"
                      />
                      <Text className="text-blue-600 text-xs mt-2">
                        Choose Images
                      </Text>
                    </View>
                  )}
                </Pressable>

                {images.length > 0 && (
                  <Text className="text-green-500 text-xs mt-2">
                    {images.length} image(s) selected
                  </Text>
                )}
              </View>

              {/* Video Upload */}
              <View className="items-center mb-2">
                <Text className="font-semibold text-neutral-900 dark:text-white mb-2">
                  Upload Video
                </Text>

                <Pressable
                  onPress={pickVideo}
                  disabled={images.length > 0 || !!video}
                  className={`rounded-lg overflow-hidden ${
                    images.length > 0 || video
                      ? "opacity-40"
                      : ""
                  }`}
                >
                  <Image
                    source={videoPost}
                    className="w-36 h-36 rounded-lg"
                    resizeMode="cover"
                  />

                  {video && (
                    <View className="absolute inset-0 bg-black/40 items-center justify-center">
                      <Ionicons
                        name="checkmark-circle"
                        size={35}
                        color="#22c55e"
                      />
                      <Text className="text-white text-xs font-semibold mt-1">
                        Video selected
                      </Text>
                    </View>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Submit */}
            <Pressable
              onPress={submitPost}
              disabled={loading}
              className={`mt-6 w-full py-3 rounded-lg items-center justify-center ${
                loading ? "bg-blue-400" : "bg-blue-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text className="text-white font-semibold">
                  Post
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
