
import React, { useState, useEffect } from "react";
import {
  View,
  Pressable,
  Modal,
  StatusBar,
  Dimensions,
} from "react-native";
import {
  VideoView,
  useVideoPlayer,
} from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";

const { width, height } = Dimensions.get("window");

export default function PostReplyVideo({ video }) {
  const [open, setOpen] = useState(false);

  if (!video) return null;

  const BASE_URL = (api.defaults.baseURL || "http://127.0.0.1:8000/api")
    .replace(/\/api\/?$/, "");

  const src = video.startsWith("http")
    ? video
    : `${BASE_URL}/storage/${video}`;

  return (
    <View className="mt-2 items-center">
      <VideoThumbnail
        src={src}
        onPress={() => setOpen(true)}
      />

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <StatusBar hidden={open} />

        <View className="flex-1 bg-black/95 items-center justify-center">
          <Pressable
            onPress={() => setOpen(false)}
            className="absolute top-12 right-5 z-50 bg-black/60 p-3 rounded-full"
            hitSlop={10}
          >
            <Ionicons
              name="close"
              size={26}
              color="#ffffff"
            />
          </Pressable>

          <FullscreenVideo src={src} />
        </View>
      </Modal>
    </View>
  );
}

/* Video thumbnail */
function VideoThumbnail({ src, onPress }) {
  const player = useVideoPlayer(src, (player) => {
    player.muted = true;
    player.loop = false;
  });

  useEffect(() => {
    player.pause();
    player.currentTime = 0;
  }, [player]);

  return (
    <Pressable
      onPress={onPress}
      className="w-40 h-32 rounded-lg overflow-hidden bg-black items-center justify-center"
    >
      <VideoView
        player={player}
        style={{
          width: "100%",
          height: "100%",
        }}
        contentFit="cover"
        nativeControls={false}
      />

      <View className="absolute inset-0 bg-black/20 items-center justify-center">
        <View className="w-11 h-11 rounded-full bg-black/60 items-center justify-center">
          <Ionicons
            name="play"
            size={25}
            color="#ffffff"
          />
        </View>
      </View>
    </Pressable>
  );
}

/* Fullscreen video player */
function FullscreenVideo({ src }) {
  const player = useVideoPlayer(src, (player) => {
    player.muted = false;
    player.loop = false;
    player.play();
  });

  return (
    <VideoView
      player={player}
      style={{
        width: width * 0.95,
        height: height * 0.85,
      }}
      contentFit="contain"
      nativeControls
      allowsFullscreen
    />
  );
}
