
import { useMemo } from "react";
import {
  View,
  Image,
  Pressable,
  Text,
} from "react-native";
import { Play } from "lucide-react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import api from "../../Api/axios";

const MediaVideo = ({ url }) => {
  const player = useVideoPlayer(url, (player) => {
    player.muted = true;
    player.loop = true;
    player.pause();
  });

  return (
    <View className="w-full h-full bg-black">
      <VideoView
        player={player}
        style={{
          width: "100%",
          height: "100%",
        }}
        contentFit="cover"
        nativeControls={false}
      />
    </View>
  );
};

export default function MediaItem({
  file,
  index,
  openPreview,
  msg,
  toggleSelect,
  onLongPress,
}) {
  const storageBaseUrl = (
    api.defaults.baseURL ||
    process.env.EXPO_PUBLIC_API_URL ||
    "http://10.0.2.2:8000"
  ).replace(/\/api\/?$/, "");

  const url = useMemo(() => {
    if (!file) return null;

    const fileUrl =
      typeof file.file_url === "string"
        ? file.file_url
        : null;

    const filePath =
      typeof file.file === "string"
        ? file.file
        : null;

    // Browser blob URLs are not supported in React Native.
    if (
      fileUrl?.startsWith("blob:") ||
      filePath?.startsWith("blob:")
    ) {
      return null;
    }

    if (fileUrl?.startsWith("http")) return fileUrl;
    if (filePath?.startsWith("http")) return filePath;

    const path = fileUrl || filePath;

    if (!path) return null;

    const normalizedPath = path
      .replace(/^\/+/, "")
      .replace(/^storage\//, "");

    return `${storageBaseUrl}/storage/${normalizedPath}`;
  }, [file, storageBaseUrl]);

  const isVideo = file?.type === "video";

  const handleLongPress = () => {
    if (onLongPress && msg) {
      onLongPress(msg);
    } else if (toggleSelect && msg) {
      toggleSelect(msg);
    }
  };

  const handlePress = () => {
    openPreview?.(index);
  };

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={800}
      className="relative w-full h-full overflow-hidden bg-gray-200 dark:bg-gray-800"
      style={{
        userSelect: "none",
      }}
    >
      {!url ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-xs text-gray-500">
            Media unavailable
          </Text>
        </View>
      ) : isVideo ? (
        <MediaVideo url={url} />
      ) : (
        <Image
          source={{ uri: url }}
          className="w-full h-full"
          resizeMode="cover"
        />
      )}

      {/* VIDEO PLAY ICON */}
      {isVideo && (
        <View className="absolute inset-0 items-center justify-center">
          <View className="bg-black/50 p-3 rounded-full">
            <Play
              size={20}
              color="#ffffff"
              fill="#ffffff"
            />
          </View>
        </View>
      )}
    </Pressable>
  );
}
