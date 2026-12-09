
import { Image, Text, View } from "react-native";

export default function FromCommunityForward({ msg }) {
  const colors = [
    "#f87171",
    "#60a5fa",
    "#4ade80",
    "#c084fc",
    "#f472b6",
    "#facc15",
    "#fb923c",
    "#818cf8",
    "#2dd4bf",
    "#22d3ee",
    "#34d399",
    "#a3e635",
    "#fbbf24",
    "#fb7185",
    "#e879f9",
    "#a78bfa",
    "#38bdf8",
    "#94a3b8",
    "#9ca3af",
    "#a1a1aa",
    "#a8a29e",
    "#a3a3a3",
    "#ef4444",
    "#3b82f6",
  ];

  const sourceName =
    msg?.forward_source_name || "Forwarded Message";

  const sourceImage = msg?.forward_source_image;

  const isFromCommunity =
    msg?.forward_from_type === "community";

  const getColor = (name = "") => {
    const index =
      (name?.charCodeAt?.(0) || 0) % colors.length;

    return colors[index];
  };

  const getInitial = (name = "") => {
    return name?.charAt(0)?.toUpperCase() || "?";
  };

  if (!msg?.is_forwarded || !isFromCommunity) {
    return null;
  }

  return (
    <View className="overflow-hidden">
      <View className="flex-row items-center gap-2 py-2">
        {sourceImage ? (
          <Image
            source={{ uri: sourceImage }}
            className="w-10 h-10 rounded-full"
            resizeMode="cover"
          />
        ) : (
          <View
            style={{ backgroundColor: getColor(sourceName) }}
            className="w-10 h-10 rounded-full items-center justify-center"
          >
            <Text className="text-white font-bold text-xl">
              {getInitial(sourceName)}
            </Text>
          </View>
        )}

        <View>
          <Text className="text-sm font-semibold text-green-400">
            {sourceName}
          </Text>
        </View>
      </View>
    </View>
  );
}
