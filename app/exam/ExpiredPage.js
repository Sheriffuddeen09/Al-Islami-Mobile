
import React, { useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";

export default function ExpiredPage() {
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
    <View className="flex-1 bg-gray-100 items-center justify-center px-4">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#f3f4f6"
      />

      <View className="bg-white rounded-2xl shadow-lg w-full max-w-md p-6 items-center">

        {/* Warning icon */}
        <View className="mb-5">
          <AlertTriangle
            size={58}
            color="#ef4444"
            strokeWidth={2}
          />
        </View>

        {/* Heading */}
        <Text className="text-xl font-bold text-gray-800 text-center">
          Examination Expired
        </Text>

        {/* Description */}
        <Text className="text-gray-600 mt-3 text-sm leading-6 text-center">
          Sorry, your Examination link has expired.
          {"\n"}
          Please contact your teacher to reset or assign a new one.
        </Text>

        {/* Dashboard button */}
        <Pressable
          onPress={goToDashboard}
          className="w-full bg-blue-600 active:bg-blue-700 py-3 rounded-xl mt-6 items-center"
        >
          <Text className="text-white font-bold text-base">
            Go to Dashboard
          </Text>
        </Pressable>

        {/* Redirect information */}
        <Text className="text-gray-400 text-xs mt-4 text-center">
          You will be redirected to your dashboard shortly.
        </Text>

      </View>
    </View>
  );
}
