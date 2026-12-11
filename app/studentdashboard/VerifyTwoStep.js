
import React, { useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";

import { ShieldCheck, LockKeyhole } from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../Api/axios";

export default function VerifyTwoStep({
  route,
  navigation,
}) {
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  // Get user ID passed from the login screen
  const user_id = route?.params?.user_id;

  const verifyPin = async () => {
    if (pin.length !== 6 || loading) return;

    if (!user_id) {
      Alert.alert(
        "Verification Error",
        "User information is missing. Please log in again."
      );
      return;
    }

    try {
      setLoading(true);

      const res = await api.post(
        "/api/verify-two-step",
        {
          user_id,
          pin,
        }
      );

      // Save authentication token
      await AsyncStorage.setItem(
        "token",
        res.data.token
      );

      // Save user if returned by backend
      if (res.data.user) {
        await AsyncStorage.setItem(
          "user",
          JSON.stringify(res.data.user)
        );
      }

      // Navigate to the destination returned by backend
      const redirect = res.data.redirect;

      if (navigation?.reset) {
        // Replace the verification/login history
        // with the authenticated destination.
        const destination =
          redirect === "/student/dashboard"
            ? "StudentDashboard"
            : redirect === "/admin/dashboard"
            ? "AdminDashboard"
            : redirect;

        navigation.reset({
          index: 0,
          routes: [
            {
              name: destination,
            },
          ],
        });
      } else {
        Alert.alert(
          "Verified",
          "PIN verified successfully."
        );
      }
    } catch (err) {
      console.error("Two-step verification failed:", err);

      Alert.alert(
        "Verification Failed",
        err.response?.data?.message || "Invalid PIN"
      );

      setPin("");
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = loading || pin.length !== 6;

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-100 dark:bg-gray-950"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="bg-white dark:bg-gray-900 p-6 rounded-3xl shadow-lg w-full max-w-sm self-center">

          {/* ICON */}
          <View className="items-center mb-5">
            <View className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/30 items-center justify-center">
              <ShieldCheck
                size={42}
                color="#2563EB"
              />
            </View>
          </View>

          {/* TITLE */}
          <Text className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-2">
            Verify PIN
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-7">
            Enter your 6-digit security PIN to complete your login.
          </Text>

          {/* PIN INPUT */}
          <View className="relative justify-center">
            <TextInput
              value={pin}
              onChangeText={(value) =>
                setPin(
                  value.replace(/\D/g, "").slice(0, 6)
                )
              }
              placeholder="Enter 6-digit PIN"
              placeholderTextColor="#9CA3AF"
              secureTextEntry
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
              textContentType="oneTimeCode"
              className="w-full border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-center text-lg tracking-[10px] text-gray-900 dark:text-white"
            />
          </View>

          <View className="flex-row items-center justify-center mt-3">
            <LockKeyhole
              size={14}
              color="#9CA3AF"
            />

            <Text className="text-xs text-gray-400 ml-2">
              Your PIN is securely protected
            </Text>
          </View>

          {/* VERIFY BUTTON */}
          <Pressable
            onPress={verifyPin}
            disabled={isDisabled}
            className={`w-full mt-7 flex-row items-center justify-center rounded-xl p-4 ${
              isDisabled
                ? "bg-gray-400"
                : "bg-black dark:bg-blue-600"
            }`}
          >
            {loading ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />

                <Text className="text-white font-semibold ml-2">
                  Verifying
                </Text>
              </>
            ) : (
              <Text className="text-white font-semibold">
                Verify
              </Text>
            )}
          </Pressable>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
