
import React, { useState } from "react";
import {
  View,
  Image,
  Modal,
  Pressable,
  StatusBar,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";

const { width, height } = Dimensions.get("window");

export default function PostReplyImage({ image }) {
  const [open, setOpen] = useState(false);

  if (!image) return null;

  const BASE_URL = (api.defaults.baseURL || "http://127.0.0.1:8000/api")
    .replace(/\/api\/?$/, "");

  const src = image.startsWith("http")
    ? image
    : `${BASE_URL}/storage/${image}`;

  return (
    <View className="mt-2 items-center">
      {/* Thumbnail */}
      <Pressable onPress={() => setOpen(true)}>
        <Image
          source={{ uri: src }}
          className="w-40 h-32 rounded-lg"
          resizeMode="cover"
        />
      </Pressable>

      {/* Fullscreen image modal */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <StatusBar hidden={open} />

        <View className="flex-1 bg-black/95 items-center justify-center">
          {/* Close button */}
          <Pressable
            onPress={() => setOpen(false)}
            className="absolute top-12 right-5 z-50 bg-black/60 p-3 rounded-full"
            hitSlop={10}
          >
            <Ionicons name="close" size={26} color="#ffffff" />
          </Pressable>

          {/* Full image */}
          <Image
            source={{ uri: src }}
            style={{
              width: width,
              height: height * 0.9,
            }}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </View>
  );
}
