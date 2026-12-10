
import React, { useEffect } from "react";
import {
    View,
    Text,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function Notification({ message, type, onClose }) {
    useEffect(() => {
        if (!message) return;

        const timer = setTimeout(() => {
            onClose?.();
        }, 4000);

        return () => clearTimeout(timer);
    }, [message, onClose]);

    if (!message) return null;

    const isError = type === "error";

    return (
        <View
            className={`absolute top-5 right-4 left-4 z-50 flex-row items-center gap-3 px-5 py-4 rounded-xl shadow-lg ${
                isError ? "bg-red-500" : "bg-green-600"
            }`}
        >
            <Ionicons
                name={
                    isError
                        ? "alert-circle"
                        : "checkmark-circle"
                }
                size={22}
                color="#ffffff"
            />

            <Text className="flex-1 text-white text-sm font-semibold">
                {message}
            </Text>
        </View>
    );
}
