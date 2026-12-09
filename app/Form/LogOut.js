
import React, { useState } from "react";
import {
    TouchableOpacity,
    Text,
    ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LogOut } from "lucide-react-native";

import api from "../Api/axios";

export default function LogoutButton() {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const router = useRouter();

    const handleLogout = async () => {
        if (isLoggingOut) return;

        try {
            setIsLoggingOut(true);

            await api.post("/api/logout");

            // Remove authentication token
            await AsyncStorage.removeItem("token");

            // Remove Authorization header
            if (api.defaults?.headers?.common) {
                delete api.defaults.headers.common.Authorization;
            }

            // Navigate to login
            router.replace("/login");

        } catch (err) {
            console.error(
                "Logout failed:",
                err.response?.data || err.message
            );

            // Clear local authentication even if the server is unavailable
            await AsyncStorage.removeItem("token");

            if (api.defaults?.headers?.common) {
                delete api.defaults.headers.common.Authorization;
            }

            router.replace("/login");

        } finally {
            setIsLoggingOut(false);
        }
    };

    return (
        <TouchableOpacity
            onPress={handleLogout}
            disabled={isLoggingOut}
            activeOpacity={0.7}
            className="flex-row items-center justify-center gap-2 p-2 rounded-lg"
        >
            {isLoggingOut ? (
                <>
                    <ActivityIndicator
                        size="small"
                        color="#2563EB"
                    />

                    <Text className="text-xs text-blue-600 font-bold">
                        Logging out...
                    </Text>
                </>
            ) : (
                <>
                    <LogOut
                        size={20}
                        color="#374151"
                    />

                    <Text className="text-sm font-bold text-gray-700">
                        Logout
                    </Text>
                </>
            )}
        </TouchableOpacity>
    );
}
