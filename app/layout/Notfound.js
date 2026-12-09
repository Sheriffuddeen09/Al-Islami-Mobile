
import React, { useEffect } from "react";

import {
    View,
    Text,
    TouchableOpacity,
    StatusBar,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

export default function NotFound() {
    const navigation = useNavigation();

    // Redirect after 3 seconds
    useEffect(() => {
        const timer = setTimeout(() => {
            navigation.reset({
                index: 0,
                routes: [{ name: "Home" }],
            });
        }, 3000);

        return () => clearTimeout(timer);
    }, [navigation]);

    const goHome = () => {
        navigation.reset({
            index: 0,
            routes: [{ name: "Home" }],
        });
    };

    return (
        <View className="flex-1 items-center justify-center bg-blue-50 dark:bg-slate-950 px-6">

            <StatusBar
                barStyle="dark-content"
                backgroundColor="#eff6ff"
            />

            <View className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-8 shadow-xl items-center">

                {/* 404 ICON */}
                <View className="w-20 h-20 rounded-full bg-blue-100 dark:bg-blue-900/40 items-center justify-center mb-4">
                    <Ionicons
                        name="alert-circle-outline"
                        size={48}
                        color="#2563eb"
                    />
                </View>

                {/* ERROR CODE */}
                <Text className="text-6xl font-extrabold text-blue-600 mb-4">
                    404
                </Text>

                {/* TITLE */}
                <Text className="text-2xl font-bold text-gray-800 dark:text-white mb-2 text-center">
                    Page Not Available
                </Text>

                {/* DESCRIPTION */}
                <Text className="text-gray-600 dark:text-gray-400 mb-6 text-center leading-6">
                    Sorry, the page you’re looking for doesn’t exist.
                    You will be redirected to the homepage shortly.
                </Text>

                {/* HOME BUTTON */}
                <TouchableOpacity
                    onPress={goHome}
                    activeOpacity={0.8}
                    className="w-full flex-row items-center justify-center px-6 py-3 bg-blue-600 rounded-xl shadow"
                >
                    <Ionicons
                        name="home-outline"
                        size={20}
                        color="#ffffff"
                    />

                    <Text className="text-white font-semibold ml-2">
                        Go Back Home
                    </Text>
                </TouchableOpacity>

                {/* REDIRECT MESSAGE */}
                <Text className="text-xs text-gray-400 dark:text-gray-500 mt-5 text-center">
                    Redirecting you to the homepage in 3 seconds...
                </Text>

            </View>
        </View>
    );
}
