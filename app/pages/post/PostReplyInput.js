
import React from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

export function PostReplyInput({
  replyInputRef,
  sendImageReply,
  isSubmitting,
  sendTextReply,
  setEmojiClick,
  sendEmojiReply,
  REPLY_EMOJIS,
  emojiClick,
  replyText,
  setReplyText,
  setReplyTo,
  replyTo,
  sendVideoReply,
}) {
  const hasText = replyText?.trim().length > 0;

  const handleTextChange = (value) => {
    setReplyText(value);

    if (
      replyTo &&
      !value.includes(`@${replyTo.name}`)
    ) {
      setReplyTo(null);
    }
  };

  const handleSend = () => {
    if (!hasText || isSubmitting) return;

    Keyboard.dismiss();
    sendTextReply();
  };

  const handleImagePick = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;

      sendImageReply(result.assets[0]);
    } catch (error) {
      console.error("Image selection failed:", error);
    }
  };

  const handleVideoPick = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled || !result.assets?.length) return;

      sendVideoReply(result.assets[0]);
    } catch (error) {
      console.error("Video selection failed:", error);
    }
  };

  return (
    <View className="px-3 py-3 bg-transparent">
      <View className="relative">

        {/* Reply composer */}
        <View className="flex-row items-end gap-1 w-full min-h-[52px] px-2 py-2 rounded-2xl bg-white border border-gray-200">

          {/* Emoji button */}
          <Pressable
            onPress={() => setEmojiClick(!emojiClick)}
            className="w-9 h-9 rounded-full items-center justify-center"
            accessibilityLabel="Choose emoji"
          >
            <Ionicons
              name="happy-outline"
              size={23}
              color="#6b7280"
            />
          </Pressable>

          {/* Image button */}
          <Pressable
            onPress={handleImagePick}
            className="w-9 h-9 rounded-full items-center justify-center"
            accessibilityLabel="Add image"
          >
            <Ionicons
              name="image-outline"
              size={22}
              color="#6b7280"
            />
          </Pressable>

          {/* Video button */}
          <Pressable
            onPress={handleVideoPick}
            className="w-9 h-9 rounded-full items-center justify-center"
            accessibilityLabel="Add video"
          >
            <Ionicons
              name="videocam-outline"
              size={23}
              color="#6b7280"
            />
          </Pressable>

          {/* Reply text */}
          <TextInput
            ref={replyInputRef}
            value={replyText}
            onChangeText={handleTextChange}
            placeholder={
              replyTo
                ? `Reply to @${replyTo.name}...`
                : "Write a reply..."
            }
            placeholderTextColor="#9ca3af"
            multiline
            blurOnSubmit={false}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            className="flex-1 min-w-0 text-sm text-gray-800 px-1 py-2"
            style={{
              maxHeight: 96,
              textAlignVertical: "center",
            }}
          />

          {/* Send button */}
          {hasText && (
            <Pressable
              onPress={handleSend}
              disabled={isSubmitting}
              className={`w-9 h-9 rounded-full items-center justify-center ${
                isSubmitting ? "opacity-50" : ""
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#2563eb" />
              ) : (
                <Ionicons
                  name="send"
                  size={21}
                  color="#2563eb"
                />
              )}
            </Pressable>
          )}
        </View>

        {/* Emoji picker */}
        {emojiClick && REPLY_EMOJIS?.length > 0 && (
          <View className="absolute bottom-full left-0 mb-2 p-2 rounded-xl bg-white border border-gray-200 shadow-lg z-50 max-w-[280px]">
            <ScrollView
              horizontal={false}
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 180 }}
            >
              <View className="flex-row flex-wrap gap-1">
                {REPLY_EMOJIS.map((emoji, index) => (
                  <Pressable
                    key={`${emoji}-${index}`}
                    onPress={() => {
                      sendEmojiReply(emoji);
                      setEmojiClick(false);
                    }}
                    className="w-9 h-9 rounded-lg items-center justify-center active:bg-gray-100"
                  >
                    <Text className="text-xl">{emoji}</Text>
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
