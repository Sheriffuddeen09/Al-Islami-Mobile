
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

const { width, height } = Dimensions.get("window");

export default function PostCommentImage({ image }) {
  const [open, setOpen] = useState(false);

  if (!image) return null;

  // Replace with your actual Laravel domain or LAN IP.
  const BASE_URL = "https://your-domain.com";

  const src = image.startsWith("http")
    ? image
    : `${BASE_URL}/storage/${image}`;

  return (
    <>
      {/* Thumbnail */}
      <Pressable
        onPress={() => setOpen(true)}
        className="mt-2 items-center"
      >
        <Image
          source={{ uri: src }}
          className="h-32 w-40 rounded-md"
          resizeMode="cover"
        />
      </Pressable>

      {/* Full-screen image modal */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <StatusBar
          backgroundColor="#000000"
          barStyle="light-content"
        />

        <View className="flex-1 items-center justify-center bg-black/95">
          {/* Close button */}
          <Pressable
            onPress={() => setOpen(false)}
            className="absolute right-5 top-12 z-50 h-11 w-11 items-center justify-center rounded-full bg-white/20"
          >
            <Ionicons
              name="close"
              size={27}
              color="#FFFFFF"
            />
          </Pressable>

          {/* Full image */}
          <Image
            source={{ uri: src }}
            style={{
              width: width,
              height: height * 0.85,
            }}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </>
  );
}
