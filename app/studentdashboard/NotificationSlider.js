
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Easing,
  useWindowDimensions,
} from "react-native";

export default function NotificationSlider({
  notifications = [],
  navigation,
  onNotificationPress,
}) {
  const { width } = useWindowDimensions();
  const translateX = useRef(new Animated.Value(width)).current;
  const [contentWidth, setContentWidth] = useState(0);

  const validNotifications = Array.isArray(notifications)
    ? notifications
    : [];

  useEffect(() => {
    if (!validNotifications.length || !contentWidth) return;

    translateX.setValue(width);

    const distance = width + contentWidth;
    const duration = Math.max(8000, (distance / 80) * 1000);

    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: -contentWidth,
        duration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [width, contentWidth, validNotifications.length, translateX]);

  if (!validNotifications.length) return null;

  const handleAction = (notification) => {
    if (onNotificationPress) {
      onNotificationPress(notification);
      return;
    }

    if (notification.action_url && navigation) {
      // For app routes, action_url should match your
      // configured React Navigation route name.
      navigation.navigate(
        notification.action_url,
        notification.params || {}
      );
    }
  };

  return (
    <View className="w-full bg-gray-100 rounded-lg p-2 mb-4 overflow-hidden">
      <Animated.View
        onLayout={(event) => {
          setContentWidth(event.nativeEvent.layout.width);
        }}
        style={{
          flexDirection: "row",
          alignItems: "center",
          transform: [{ translateX }],
        }}
      >
        {validNotifications.map((notification, index) => (
          <View
            key={notification.id || index}
            className="flex-row items-center gap-2 p-2 bg-red-100 rounded mr-4"
          >
            <Text
              className="text-sm font-medium text-red-700"
              numberOfLines={1}
            >
              {notification.message}
            </Text>

            {notification.action_url && (
              <Pressable
                onPress={() => handleAction(notification)}
                className="px-3 py-2 bg-red-700 rounded active:bg-red-800"
              >
                <Text className="text-white text-xs font-semibold">
                  Select Choice
                </Text>
              </Pressable>
            )}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
