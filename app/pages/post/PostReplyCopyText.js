
import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import api from "../../Api/axios";

export default function PostCommentCopyText({ reply }) {
  const [copied, setCopied] = useState(false);

  const BASE_URL = (api.defaults.baseURL || "http://127.0.0.1:8000/api")
    .replace(/\/api\/?$/, "");

  const handleCopy = async () => {
    try {
      let textToCopy = "";

      if (reply?.image) {
        textToCopy = reply.image.startsWith("http")
          ? reply.image
          : `${BASE_URL}/storage/${reply.image}`;
      } else {
        textToCopy = reply?.body || "";
      }

      if (!textToCopy) return;

      await Clipboard.setStringAsync(textToCopy);

      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  return (
    <View>
      <Pressable
        onPress={handleCopy}
        className="flex-row items-center gap-2 p-1"
      >
        <Ionicons
          name="copy-outline"
          size={16}
          color="#374151"
        />

        <Text className="text-gray-700 text-sm">
          {reply?.image ? "Copy Image Link" : "Copy Text"}
        </Text>
      </Pressable>

      {copied && (
        <View className="absolute bottom-10 self-center bg-green-500 px-4 py-2 rounded-lg z-50">
          <Text className="text-white text-center font-medium">
            Copied!
          </Text>
        </View>
      )}
    </View>
  );
}
