
import React, { useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";

export default function AssignmentBlocked() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/student/dashboard");
    }, 6000);

    return () => clearTimeout(timer);
  }, [router]);

  const goToDashboard = () => {
    router.replace("/student/dashboard");
  };

  return (
    <View className="flex-1 bg-gray-100 items-center justify-center px-5">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#f3f4f6"
      />

      <View className="w-full max-w-md bg-white p-6 rounded-2xl shadow-md items-center">

        <View className="mb-4">
          <AlertTriangle
            size={56}
            color="#ef4444"
            strokeWidth={2}
          />
        </View>

        <Text className="text-xl font-bold text-red-600 text-center">
          Examination Blocked
        </Text>

        <Text className="mt-3 text-gray-600 text-center leading-6">
          Sorry, this Examination link has been blocked.
          {"\n"}
          Please contact your teacher to unblock it or reshare another link.
        </Text>

        <Pressable
          onPress={goToDashboard}
          className="mt-6 w-full bg-blue-600 active:bg-blue-700 py-3 rounded-xl items-center"
        >
          <Text className="text-white font-semibold text-base">
            Go to Dashboard
          </Text>
        </Pressable>

      </View>
    </View>
  );
}
