
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import { Ionicons } from "@expo/vector-icons";

const ReelFeedCard = ({
  reel,
  onClick,
  onImpression,
}) => {
  const impressionSentRef = useRef(false);
  const impressionSendingRef = useRef(false);

  const media = Array.isArray(reel?.media)
    ? reel.media
    : [];

  const videoMedia = media.find(
    (item) => item?.type === "video" && item?.url
  );

  const videoUrl =
    videoMedia?.url ||
    reel?.video_url ||
    reel?.media_url ||
    null;

  const viewCount = Number(
    reel?.view_count ??
    reel?.views_count ??
    reel?.views ??
    0
  );

  const [videoReady, setVideoReady] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Reset impression and video state when the reel changes.
  useEffect(() => {
    impressionSentRef.current = false;
    impressionSendingRef.current = false;

    setVideoReady(false);
    setVideoError(false);
  }, [reel?.id, videoUrl]);

  // Record impression.
  // The parent FlatList should provide onImpression
  // through onViewableItemsChanged.
  const recordImpression = async () => {
    if (
      !reel?.id ||
      typeof onImpression !== "function" ||
      impressionSentRef.current ||
      impressionSendingRef.current
    ) {
      return;
    }

    impressionSendingRef.current = true;

    try {
      await onImpression(reel);
      impressionSentRef.current = true;
    } catch (error) {
      console.error(
        "Failed to record reel impression:",
        error
      );
    } finally {
      impressionSendingRef.current = false;
    }
  };

  if (!reel) return null;

  const handleClick = () => {
    onClick?.(reel);
  };

  return (
    <Pressable
      onPress={handleClick}
      className="relative w-full overflow-hidden rounded-xl bg-gray-900 shadow-md"
      style={{
        aspectRatio: 4 / 5,
        maxWidth: 480,
      }}
      accessibilityRole="button"
      accessibilityLabel={`Open reel video with ${viewCount.toLocaleString()} views`}
    >
      {/* VIDEO PREVIEW */}
      {videoUrl && !videoError ? (
        <ReelVideoPreview
          key={`${reel.id}-${videoUrl}`}
          videoUrl={videoUrl}
          videoReady={videoReady}
          setVideoReady={setVideoReady}
          setVideoError={setVideoError}
        />
      ) : (
        <View className="absolute inset-0 items-center justify-center bg-gray-800">
          <Text className="text-sm text-white">
            {videoError
              ? "Unable to load video"
              : "Video unavailable"}
          </Text>
        </View>
      )}

      {/* DARK GRADIENT / OVERLAY */}
      <View className="absolute inset-0 bg-black/10" pointerEvents="none" />

      {/* BOTTOM DARK BACKGROUND */}
      <View
        className="absolute bottom-0 left-0 right-0 h-24 bg-black/40"
        pointerEvents="none"
      />

      {/* VIEW COUNT */}
      <View
        className="absolute bottom-3 left-3 flex-row items-center gap-2"
        pointerEvents="none"
      >
        <Ionicons
          name="eye-outline"
          size={20}
          color="white"
        />

        <Text className="text-sm font-semibold text-white">
          {viewCount.toLocaleString()}
        </Text>
      </View>
    </Pressable>
  );
};

// Separate component keeps video hooks unconditional.
function ReelVideoPreview({
  videoUrl,
  videoReady,
  setVideoReady,
  setVideoError,
}) {
  const player = useVideoPlayer(videoUrl, (player) => {
    player.muted = true;
    player.loop = true;
    player.pause();
  });

  useEffect(() => {
    setVideoReady(false);
    setVideoError(false);

    const statusSubscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          setVideoReady(true);
        }

        if (event.status === "error") {
          setVideoError(true);
        }
      }
    );

    return () => {
      statusSubscription.remove();
    };
  }, [player, videoUrl]);

  return (
    <View className="absolute inset-0 bg-gray-900">
      <VideoView
        player={player}
        style={{
          width: "100%",
          height: "100%",
        }}
        contentFit="cover"
        nativeControls={false}
        allowsFullscreen={false}
      />

      {/* LOADING */}
      {!videoReady && (
        <View className="absolute inset-0 items-center justify-center bg-gray-900">
          <ActivityIndicator
            size="large"
            color="#ffffff"
          />
        </View>
      )}

      {/* VIDEO ERROR */}
      {videoReady === false && (
        null
      )}

      {/* PLAY INDICATOR */}
      {videoReady && (
        <View className="absolute inset-0 items-center justify-center">
          <View className="w-16 h-16 rounded-full bg-black/60 items-center justify-center">
            <Ionicons
              name="play"
              size={38}
              color="white"
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>
      )}
    </View>
  );
}

export default ReelFeedCard;
