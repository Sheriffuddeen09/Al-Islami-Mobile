
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
} from "react-native";
import { Redirect } from "expo-router";
import api from "../app/Api/axios";
import { useAppState } from "../app/context/AppStateProviderWrapper";

function DiamondLoader({ progress, themeVariables }) {
  const bgColor = themeVariables?.["--bg-color"] || "#ffffff";
  const textColor = themeVariables?.["--text-color"] || "#171717";

  return (
    <View
      className="flex-1 items-center justify-center px-4"
      style={{ backgroundColor: bgColor }}
    >
      <View className="w-44 items-center">
        <Text className="text-5xl mb-3">💎</Text>

        <Text
          className="text-4xl font-bold italic mb-3"
          style={{ color: textColor }}
        >
          An-Nuvia
        </Text>

        <View className="w-full h-2 rounded-full overflow-hidden bg-blue-100/20 border border-blue-400/40">
          <View
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              backgroundColor: "#3B82F6",
            }}
          />
        </View>
      </View>
    </View>
  );
}

export default function ProtectedRoute({
  allowedRoles,
  children,
}) {
  const { themeVariables } = useAppState();

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!loading) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95;
        }

        return Math.min(prev + 2, 95);
      });
    }, 100);

    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    let mounted = true;
    let finishTimeout;

    const checkUser = async () => {
      try {
        await api.get("/sanctum/csrf-cookie");

        const response = await api.get("/api/user-status", {
          withCredentials: true,
        });

        if (
          mounted &&
          response.data?.status === "logged_in" &&
          response.data?.user
        ) {
          setUser(response.data.user);
        } else if (mounted) {
          setUser(null);
        }
      } catch (error) {
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setProgress(100);

          finishTimeout = setTimeout(() => {
            if (mounted) {
              setLoading(false);
            }
          }, 250);
        }
      }
    };

    checkUser();

    return () => {
      mounted = false;
      if (finishTimeout) clearTimeout(finishTimeout);
    };
  }, []);

  if (loading) {
    return (
      <DiamondLoader
        progress={progress}
        themeVariables={themeVariables}
      />
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  let roles = [];

  if (Array.isArray(allowedRoles)) {
    roles = allowedRoles;
  } else if (
    typeof allowedRoles === "string" &&
    allowedRoles.trim() !== ""
  ) {
    roles = [allowedRoles];
  }

  if (
    roles.length > 0 &&
    !roles.includes(user?.role)
  ) {
    return <Redirect href="/" />;
  }

  return children;
}
