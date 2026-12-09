
import React, { useState } from "react";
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

export default function JoinCommunity() {
  const { token } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("idle");

  const handleJoin = async () => {
    if (!token || loading) return;

    try {
      setLoading(true);
      setStatus("idle");

      const inviteToken = Array.isArray(token)
        ? token[0]
        : token;

      const res = await api.post(
        `/api/invite/communities/${encodeURIComponent(inviteToken)}`
      );

      Toast.show({
        type: "success",
        text1: res.data?.message || "Joined successfully",
      });

      setStatus("success");
    } catch (err) {
      console.error(
        "JOIN COMMUNITY ERROR:",
        err?.response?.data || err
      );

      Toast.show({
        type: "error",
        text1:
          err?.response?.data?.message ||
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
    <View className="flex-1 bg-blue-50 justify-center items-center px-5">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#EFF6FF"
      />

      <View className="bg-white w-full max-w-md rounded-3xl p-7 items-center shadow-lg">

        {/* ICON */}
        <View className="mb-5">
          {status === "success" ? (
            <CheckCircle
              size={58}
              color="#22C55E"
              strokeWidth={1.8}
            />
          ) : status === "error" ? (
            <XCircle
              size={58}
              color="#EF4444"
              strokeWidth={1.8}
            />
          ) : (
            <View className="w-16 h-16 rounded-full bg-blue-100 items-center justify-center">
              <Users
                size={30}
                color="#2563EB"
              />
            </View>
          )}
        </View>

        {/* TITLE */}
        <Text className="text-xl font-bold text-gray-900 text-center mb-2">
          {status === "success"
            ? "Request Sent"
            : status === "error"
            ? "Join failed"
            : "Join Group"}
        </Text>

        {/* MESSAGE */}
        <Text className="text-gray-600 text-sm text-center leading-6 mb-7">
          {status === "success"
            ? "🎉 Thank you for joining this group. Your request has been sent and is waiting for admin approval."
            : status === "error"
            ? "This invite link is invalid or expired."
            : "You've been invited to join a group. Click below to continue."}
        </Text>

        {/* JOIN BUTTON */}
        {status === "idle" && (
          <Pressable
            onPress={handleJoin}
            disabled={loading}
            className={`w-full py-3.5 rounded-xl items-center justify-center ${
              loading
                ? "bg-gray-400"
                : "bg-blue-600 active:bg-blue-700"
            }`}
          >
            {loading ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
                <Text className="text-white font-semibold">
                  Joining...
                </Text>
              </View>
            ) : (
              <Text className="text-white font-semibold text-base">
                Join Group
              </Text>
            )}
          </Pressable>
        )}

        {/* BACK BUTTON */}
        {(status === "error" || status === "success") && (
          <Pressable
            onPress={goBack}
            className="mt-3 w-full py-3 rounded-xl items-center active:bg-gray-100"
          >
            <Text className="text-gray-500 text-sm font-medium">
              Go back
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
