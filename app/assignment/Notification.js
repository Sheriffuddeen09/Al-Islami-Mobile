
import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import { Bell } from "lucide-react-native";
import api from "../../Api/axios";

export default function NotificationBell({ onPress }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchUnreadCount = async () => {
      try {
        const res = await api.get("/api/notifications/unread-count");

        if (isMounted) {
          setCount(Number(res.data.count) || 0);
        }
      } catch (error) {
        console.error("Failed to fetch notification count:", error);
      }
    };

    fetchUnreadCount();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="relative w-11 h-11 items-center justify-center"
    >
      <Bell size={25} color="#374151" strokeWidth={2} />

      {count > 0 && (
        <View className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 bg-red-600 rounded-full items-center justify-center border-2 border-white">
          <Text className="text-white text-[10px] font-bold">
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
