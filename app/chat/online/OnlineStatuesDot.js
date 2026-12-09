
import { View } from "react-native";
import { useUserOnlineStatus } from "./UseUserOnlineStatus";

export default function UserStatus({ user }) {
  const userId = user?.id;

  const { online } = useUserOnlineStatus(userId);

  if (!userId) return null;

  return (
    <View className="flex-row items-center gap-2">
      <View
        className={`w-2 h-2 rounded-full ${
          online ? "bg-green-500" : "bg-gray-400"
        }`}
      />
    </View>
  );
}
