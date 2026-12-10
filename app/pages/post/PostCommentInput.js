
import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

export function PostCommentInput({
  commentInputRef,
  newComment,
  setNewComment,
  setImage,
  showEmoji,
  setShowEmoji,
  emojiList = [],
  postComment,
  setVideo,
  commentLoading,
}) {
  const hasText = newComment?.trim().length > 0;

  // --------------------------------------------------
  // Select image
  // --------------------------------------------------

  const handleImagePicker = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your photo library to select an image."
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: false,
          quality: 0.9,
        });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      const file = {
        uri: asset.uri,
        fileName: asset.fileName || `comment-${Date.now()}.jpg`,
        mimeType: asset.mimeType || "image/jpeg",
        type: asset.mimeType || "image/jpeg",
      };

      setImage(file);

      // Preserve your original postComment arguments.
      postComment(null, file);
    } catch (error) {
      console.error("Image picker error:", error);

      Alert.alert(
        "Error",
        "Unable to select the image. Please try again."
      );
    }
  };

  // --------------------------------------------------
  // Select video
  // --------------------------------------------------

  const handleVideoPicker = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow access to your photo library to select a video."
        );
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["videos"],
          allowsEditing: false,
          videoMaxDuration: 180,
        });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      const file = {
        uri: asset.uri,
        fileName: asset.fileName || `comment-video-${Date.now()}.mp4`,
        mimeType: asset.mimeType || "video/mp4",
        type: asset.mimeType || "video/mp4",
      };

      setVideo(file);

      // Preserve your original postComment arguments.
      postComment(null, null, null, file);
    } catch (error) {
      console.error("Video picker error:", error);

      Alert.alert(
        "Error",
        "Unable to select the video. Please try again."
      );
    }
  };

  // --------------------------------------------------
  // Send comment
  // --------------------------------------------------

  const handleSend = () => {
    if (!hasText) return;

    postComment();
  };

  if (commentLoading) {
    return null;
  }

  return (
    <View className="w-full bg-transparent px-3 py-3">
      <View className="relative">

        {/* Comment composer */}
        <View className="min-h-[52px] w-full flex-row items-end gap-1 rounded-2xl border border-gray-200 bg-white px-2 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900">

          {/* Emoji button */}
          <Pressable
            onPress={() => setShowEmoji((s) => !s)}
            className={`h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              showEmoji ? "bg-blue-50" : ""
            }`}
          >
            <Ionicons
              name="happy-outline"
              size={22}
              color={showEmoji ? "#2563EB" : "#6B7280"}
            />
          </Pressable>

          {/* Image picker */}
          <Pressable
            onPress={handleImagePicker}
            className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <Ionicons
              name="image-outline"
              size={21}
              color="#6B7280"
            />
          </Pressable>

          {/* Video picker */}
          <Pressable
            onPress={handleVideoPicker}
            className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
          >
            <Ionicons
              name="videocam-outline"
              size={22}
              color="#6B7280"
            />
          </Pressable>

          {/* Text input */}
          <TextInput
            ref={commentInputRef}
            value={newComment}
            onChangeText={setNewComment}
            placeholder="Write a comment..."
            placeholderTextColor="#9CA3AF"
            multiline
            textAlignVertical="center"
            blurOnSubmit={false}
            returnKeyType="default"
            className="max-h-24 min-h-[36px] flex-1 px-1 py-2 text-sm text-gray-800 dark:text-gray-100"
          />

          {/* Send button */}
          {hasText && (
            <Pressable
              onPress={handleSend}
              className="h-9 w-9 shrink-0 items-center justify-center rounded-full"
            >
              <Ionicons
                name="send"
                size={20}
                color="#2563EB"
              />
            </Pressable>
          )}
        </View>

        {/* Emoji list */}
        {showEmoji && emojiList.length > 0 && (
          <View className="mt-2 rounded-xl border border-gray-200 bg-white p-2 shadow-md dark:border-gray-700 dark:bg-gray-900">
            <ScrollView
              horizontal={false}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              className="max-h-32"
            >
              <View className="flex-row flex-wrap gap-1">
                {emojiList.map((emoji, index) => (
                  <Pressable
                    key={`${emoji}-${index}`}
                    onPress={() => {
                      postComment(emoji);
                      setShowEmoji(false);
                    }}
                    className="h-9 w-9 items-center justify-center rounded-lg active:bg-gray-100"
                  >
                    <Text className="text-xl">
                      {emoji}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        )}
      </View>
    </View>
  );
}
