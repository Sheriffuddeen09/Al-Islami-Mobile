
import { useEffect, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
} from "react-native";
import {
  Image,
  Video,
  FileText,
  AudioLines,
} from "lucide-react-native";

export default function AttachmentMenu({
  show,
  onClose,
  onPick,
}) {
  const opacity = useRef(
    new Animated.Value(0)
  ).current;

  const translateY = useRef(
    new Animated.Value(20)
  ).current;

  const handlePick = (type) => {
    onPick(type);
    onClose();
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: show ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: show ? 0 : 20,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [show, opacity, translateY]);

  if (!show) return null;

  const items = [
    {
      label: "Image",
      type: "image",
      Icon: Image,
    },
    {
      label: "Video",
      type: "video",
      Icon: Video,
    },
    {
      label: "Document",
      type: "document",
      Icon: FileText,
    },
    {
      label: "Audio",
      type: "audio",
      Icon: AudioLines,
    },
  ];

  return (
    <Animated.View
      pointerEvents={show ? "auto" : "none"}
      style={{
        opacity,
        transform: [{ translateY }],
      }}
      className="absolute bottom-20 left-0 right-0 z-50 items-center"
    >
      <View className="bg-black/90 p-5 rounded-2xl flex-row flex-wrap justify-center gap-x-7 gap-y-6 shadow-xl">
        {items.map(({ label, type, Icon }) => (
          <TouchableOpacity
            key={type}
            onPress={() => handlePick(type)}
            activeOpacity={0.7}
            className="w-16 items-center justify-center"
          >
            <View className="w-14 h-14 bg-gray-800 rounded-xl items-center justify-center">
              <Icon
                size={25}
                color="#FFFFFF"
                strokeWidth={1.7}
              />
            </View>

            <Text className="text-xs text-white mt-2">
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </Animated.View>
  );
}
