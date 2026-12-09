
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
} from "react-native";
import { Bell } from "lucide-react-native";
import api from "../../Api/axios";

export default function NotificationBell({ onPress }) {
  const [count, setCount] = useState(0);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get("/api/notifications/unread-count");
      setCount(Number(res.data.count) || 0);
    } catch (error) {
      console.log(
        "Failed to fetch notification count:",
        error.response?.data || error.message
      );
    }
  };

  useEffect(() => {
    fetchUnreadCount();
  }, []);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="relative items-center justify-center p-2"
      accessibilityRole="button"
      accessibilityLabel={
        count > 0
          ? `${count} unread notifications`
          : "Notifications"
      }
    >
      <Bell size={25} color="#374151" />

      {count > 0 && (
        <View className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-500 items-center justify-center border-2 border-white">
          <Text className="text-white text-[10px] font-bold">
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
