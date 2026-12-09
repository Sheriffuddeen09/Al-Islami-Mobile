
import { useEffect, useRef, useState } from "react";

import {
  Animated,
  Pressable,
  Text,
  View,
} from "react-native";

import { Image, Video } from "lucide-react-native";

export default function AttachmentMenuCommunity({
  show,
  onClose,
  onPick,
}) {
  const [visible, setVisible] = useState(show);

  const animation = useRef(
    new Animated.Value(show ? 1 : 0)
  ).current;

  const timeoutRef = useRef(null);

  useEffect(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (show) {
      setVisible(true);

      Animated.timing(animation, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(animation, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();

      timeoutRef.current = setTimeout(() => {
        setVisible(false);
        timeoutRef.current = null;
      }, 200);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [show, animation]);

  const handlePick = (type) => {
    onPick?.(type);
    onClose?.();
  };

  if (!visible) return null;

  const translateY = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });

  const Item = ({ icon: Icon, label, onPress }) => (
    <Pressable
      onPress={onPress}
      className="items-center justify-center gap-2"
    >
      {({ pressed }) => (
        <>
          <View
            className="w-16 h-16 bg-gray-800 rounded-xl items-center justify-center"
            style={{
              transform: [
                {
                  scale: pressed ? 0.95 : 1,
                },
              ],
            }}
          >
            <Icon size={32} color="white" strokeWidth={1.5} />
          </View>

          <Text className="text-xs text-white">
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );

  return (
    <Animated.View
      pointerEvents={show ? "auto" : "none"}
      className="absolute bottom-20 left-0 right-0 items-center z-50"
      style={{
        opacity: animation,
        transform: [{ translateY }],
      }}
    >
      <View className="bg-black/90 p-5 rounded-2xl flex-row gap-6 shadow-xl">
        <Item
          icon={Image}
          label="Image"
          onPress={() => handlePick("image")}
        />

        <Item
          icon={Video}
          label="Video"
          onPress={() => handlePick("video")}
        />
      </View>
    </Animated.View>
  );
}
