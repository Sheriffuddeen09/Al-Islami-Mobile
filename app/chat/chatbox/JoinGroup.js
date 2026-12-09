
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Users,
  CheckCircle,
  XCircle,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function JoinGroup() {
  const { token } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("idle");
  // idle | success | error

  const handleJoin = async () => {
    if (loading || !token) return;

    try {
      setLoading(true);
      setStatus("idle");

      const res = await api.post(
        `/api/invite/group/${token}`
      );

      Toast.show({
        type: "success",
        text1: "Request sent",
        text2: res.data?.message || "Joined successfully",
      });

      setStatus("success");
    } catch (error) {
      console.error(
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Join failed",
        text2:
          error.response?.data?.message ||
          "Invalid or expired invite link",
      });

      setStatus("error");
    } finally {
      setLoading(false);
    }
  };

  const goBack = () => {
    router.replace("/chat");
  };

  return (
    <View className="flex-1 bg-blue-50 dark:bg-gray-950 justify-center items-center px-5">
      <StatusBar barStyle="dark-content" />

      <View className="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl p-6 items-center shadow-lg">

        {/* ICON */}
        <View className="mb-5">
          {status === "success" ? (
            <CheckCircle
              size={60}
              color="#22c55e"
            />
          ) : status === "error" ? (
            <XCircle
              size={60}
              color="#ef4444"
            />
          ) : (
            <View className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-950 items-center justify-center">
              <Users
                size={30}
                color="#2563eb"
              />
            </View>
          )}
        </View>

        {/* TITLE */}
        <Text className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">
          {status === "success"
            ? "Request Sent"
            : status === "error"
            ? "Join Failed"
            : "Join Group"}
        </Text>

        {/* MESSAGE */}
        <Text className="text-gray-600 dark:text-gray-300 text-sm text-center mb-6 leading-6">
          {status === "success"
            ? "🎉 Thank you for requesting to join this group. Your request has been sent and is waiting for admin approval."
            : status === "error"
            ? "This invite link is invalid or expired."
            : "You've been invited to join a group. Click below to continue."}
        </Text>

        {/* JOIN BUTTON */}
        {status === "idle" && (
          <Pressable
            onPress={handleJoin}
            disabled={loading || !token}
            className={`w-full py-3 rounded-lg items-center justify-center flex-row ${
              loading || !token
                ? "bg-gray-400"
                : "bg-blue-500 active:bg-blue-600"
            }`}
          >
            {loading ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#fff"
                />
                <Text className="text-white font-semibold ml-2">
                  Joining...
                </Text>
              </>
            ) : (
              <Text className="text-white font-semibold">
                Join Group
              </Text>
            )}
          </Pressable>
        )}

        {/* BACK BUTTON */}
        {(status === "error" || status === "success") && (
          <Pressable
            onPress={goBack}
            className="mt-3 py-3 px-5"
          >
            <Text className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              Go back to Chats
            </Text>
          </Pressable>
        )}

      </View>
    </View>
  );
}
