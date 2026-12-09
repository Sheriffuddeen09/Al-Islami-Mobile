
import { useRef, useEffect } from "react";

import {
  View,
  Image,
  Pressable,
  Text,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import { Play } from "lucide-react-native";

import api from "../../Api/axios";

// VIDEO COMPONENT
function CommunityVideo({ uri, onPreview, thumbnail }) {
  const player = useVideoPlayer(uri, (player) => {
    player.pause();
  });

  return (
    <Pressable
      onPress={onPreview}
      className="relative w-full mt-2 overflow-hidden rounded-xl"
    >
      {thumbnail ? (
        <Image
          source={{ uri: thumbnail }}
          resizeMode="cover"
          className="w-full h-[250px]"
        />
      ) : (
        <VideoView
          player={player}
          style={{
            width: "100%",
            height: 250,
          }}
          contentFit="cover"
          nativeControls={false}
        />
      )}

      <View className="absolute inset-0 items-center justify-center">
        <View className="w-12 h-12 rounded-full bg-black/60 items-center justify-center">
          <Play size={28} color="white" fill="white" />
        </View>
      </View>
    </Pressable>
  );
}

export default function CommunityMediaMessage({
  msg,
  onPreview,
  setSelectedMessage,
  setReactionMsg,
}) {
  const pressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const isPressing = useRef(false);

  const files = msg?.files || [];
  const media = files[0] || null;

  const rawMediaUrl =
    media?.file_url ||
    media?.file ||
    "";

  const isImage = msg?.type === "image";
  const isVideo = msg?.type === "video";

  const getMediaUrl = (url) => {
    if (!url || typeof url !== "string") return "";

    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("file://") ||
      url.startsWith("content://")
    ) {
      return url;
    }

    const baseURL =
      api.defaults?.baseURL ||
      process.env.EXPO_PUBLIC_API_URL ||
      "http://10.0.2.2:8000";

    if (url.startsWith("/storage/")) {
      return `${baseURL}${url}`;
    }

    if (url.startsWith("storage/")) {
      return `${baseURL}/${url}`;
    }

    return `${baseURL}/storage/${url.replace(/^\/+/, "")}`;
  };

  const mediaUrl = getMediaUrl(rawMediaUrl);

  const clearPressTimer = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const handleLongPress = () => {
    longPressTriggered.current = true;

    setSelectedMessage?.(msg);
    setReactionMsg?.(msg);
  };

  const handlePressIn = () => {
    clearPressTimer();

    longPressTriggered.current = false;
    isPressing.current = true;

    pressTimer.current = setTimeout(() => {
      if (isPressing.current) {
        handleLongPress();
      }
    }, 500);
  };

  const handlePressOut = () => {
    isPressing.current = false;
    clearPressTimer();
  };

  const handlePress = () => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }

    onPreview?.(msg);
  };

  useEffect(() => {
    return () => {
      clearPressTimer();
    };
  }, []);

  if (!mediaUrl || (!isImage && !isVideo)) {
    return null;
  }

  return (
    <View className="w-full px-3 overflow-hidden">
      {/* IMAGE */}
      {isImage && (
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          delayLongPress={500}
          onLongPress={handleLongPress}
          className="w-full mt-2"
        >
          <Image
            source={{ uri: mediaUrl }}
            resizeMode="cover"
            className="w-full h-[250px] rounded-xl"
          />
        </Pressable>
      )}

      {/* VIDEO */}
      {isVideo && (
        <CommunityVideo
          uri={mediaUrl}
          thumbnail={media?.thumbnail ? getMediaUrl(media.thumbnail) : null}
          onPreview={onPreview ? () => onPreview(msg) : undefined}
        />
      )}

      {/* VIDEO LONG PRESS OVERLAY */}
      {isVideo && (
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLongPress={handleLongPress}
          delayLongPress={500}
          className="absolute top-2 left-3 right-3 h-[250px]"
          style={{
            backgroundColor: "transparent",
          }}
        />
      )}
    </View>
  );
}
