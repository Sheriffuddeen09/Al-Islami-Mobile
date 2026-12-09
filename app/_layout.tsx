
import React from "react";
import { Platform } from "react-native";

import { useColorScheme } from "@/hooks/use-color-scheme";

import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Toast from "react-native-toast-message";
import { toastConfig } from "../components/notifications/AppToast";

import "react-native-reanimated";
import "../global.css";

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider
      value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
    >
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="(tabs)"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="modal"
          options={{
            presentation: "modal",
            title: "Modal",
          }}
        />
      </Stack>

      <StatusBar style="auto" />

      {/* Facebook-style global notifications */}
      <Toast
        config={toastConfig}
        position="top"
        topOffset={Platform.OS === "ios" ? 55 : 40}
        visibilityTime={3500}
      />
    </ThemeProvider>
  );
}
