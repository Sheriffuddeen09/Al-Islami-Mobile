
import { useEffect, useRef } from "react";

import {
  Animated,
  Pressable,
  View,
} from "react-native";

import { MessageCircleDashed } from "lucide-react-native";

export default function CommunityButton({
  onOpenChannel,
  hasUnreadCommunity,
  isScrolling,
}) {
  const animation = useRef(
    new Animated.Value(isScrolling ? 0 : 1)
  ).current;

  useEffect(() => {
    Animated.timing(animation, {
      toValue: isScrolling ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isScrolling, animation]);

  const translateY = animation.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <Animated.View
      pointerEvents={isScrolling ? "none" : "auto"}
      className="absolute bottom-10 right-3 z-50"
      style={{
        opacity: animation,
        transform: [{ translateY }],
      }}
    >
      <Pressable
        onPress={onOpenChannel}
        accessibilityRole="button"
        accessibilityLabel="Open community channels"
        className="w-12 h-12 rounded-full bg-[#00a884] shadow-2xl items-center justify-center active:opacity-80"
      >
        <View className="relative">
          <MessageCircleDashed
            size={35}
            color="white"
            strokeWidth={2}
          />

          {hasUnreadCommunity && (
            <View className="absolute -top-1 -right-1">
              <View className="w-3 h-3 rounded-full bg-red-600 border border-[#00a884]" />
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}
