
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

export default function PostCommentCopyText({ comment }) {
  const [copied, setCopied] = useState(false);

  // Replace with your actual production domain.
  // For a physical device, do not use 127.0.0.1.
  const BASE_URL = "https://your-domain.com";

  useEffect(() => {
    if (!copied) return;

    const timer = setTimeout(() => {
      setCopied(false);
    }, 1500);

    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      let textToCopy = "";

      if (comment?.image) {
        textToCopy = comment.image.startsWith("http")
          ? comment.image
          : `${BASE_URL}/storage/${comment.image}`;
      } else {
        textToCopy = comment?.body || "";
      }

      if (!textToCopy.trim()) return;

      await Clipboard.setStringAsync(textToCopy);

      setCopied(true);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <View className="relative">
      <Pressable
        onPress={handleCopy}
        className="flex-row items-center gap-2 p-2"
      >
        <Ionicons
          name="copy-outline"
          size={16}
          color="#6B7280"
        />

        <Text className="whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
          {comment?.image ? "Copy Image Link" : "Copy Text"}
        </Text>
      </Pressable>

      {copied && (
        <View className="absolute bottom-12 left-0 z-50 w-32 items-center rounded-lg bg-green-500 px-3 py-2">
          <Text className="text-sm font-semibold text-white">
            Copied!
          </Text>
        </View>
      )}
    </View>
  );
}
