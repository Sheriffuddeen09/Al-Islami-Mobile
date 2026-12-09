
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    ScrollView,
    StatusBar,
} from "react-native";

import { useRouter } from "expo-router";

import {
    ArrowRight,
    CheckCircle2,
    ShoppingBag,
    BookOpen,
} from "lucide-react-native";

import api from "../Api/axios";

export default function AdminChoice({
    setChoice,
    setCurrentUser,
    setIsLoading,
    setSelected,
    choice,
    isLoading,
    selected,
    currentUser,
}) {
    const router = useRouter();

    const [notification, setNotification] = useState(null);
    const [checkingAuth, setCheckingAuth] = useState(true);

    // -----------------------------------
    // CHECK AUTHENTICATION
    // -----------------------------------

    useEffect(() => {
        let mounted = true;

        const checkLogin = async () => {
            try {
                // Mobile authentication uses bearer tokens.
                const res = await api.get("/api/user");

                await api.get("/api/user-status");

                if (mounted && res.data) {
                    setCurrentUser(res.data);
                }
            } catch (err) {
                console.log(
                    "Authentication error:",
                    err.response?.data || err
                );

                if (mounted) {
                    router.replace("/login");
                }
            } finally {
                if (mounted) {
                    setCheckingAuth(false);
                }
            }
        };

        checkLogin();

        return () => {
            mounted = false;
        };
    }, []);

    // -----------------------------------
    // OPTIONS
    // -----------------------------------

    const options = [
        {
            id: "create_free_content",
            title: "Become an Online Seller",
            description:
                "Create and sell products, grow your business, and earn income through the platform.",
            icon: ShoppingBag,
            emoji: "🎁",
            bg: "bg-blue-100",
            selectedBg: "bg-blue-50",
            color: "#2563EB",
        },
        {
            id: "arabic_teacher",
            title: "Become an Arabic Teacher",
            description:
                "Teach Arabic to students worldwide and inspire learners every day.",
            icon: BookOpen,
            emoji: "📚",
            bg: "bg-yellow-100",
            selectedBg: "bg-yellow-50",
            color: "#CA8A04",
        },
    ];

    // -----------------------------------
    // NOTIFICATION
    // -----------------------------------

    useEffect(() => {
        if (!notification) return;

        const timer = setTimeout(() => {
            setNotification(null);
        }, 4000);

        return () => clearTimeout(timer);
    }, [notification]);

    // -----------------------------------
    // SELECT OPTION
    // -----------------------------------

    const handleSelect = (id) => {
        setSelected(id);
        setChoice(id);
    };

    // -----------------------------------
    // SUBMIT CHOICE
    // -----------------------------------

    const handleSubmit = async () => {
        if (!choice || isLoading) return;

        setIsLoading(true);

        try {
            const res = await api.post(
                "/api/admin/choose-choice",
                { choice }
            );

            setNotification({
                message: res.data.message || "Choice saved successfully.",
                type: "success",
            });

            // Navigate after notification
            setTimeout(() => {
                if (res.data.redirect) {
                    router.replace(res.data.redirect);
                }
            }, 1500);

        } catch (err) {
            console.log(
                "Error submitting choice:",
                err.response?.data || err
            );

            const message =
                err.response?.data?.message ||
                "Something went wrong. Please try again.";

            setNotification({
                message,
                type: "error",
            });

        } finally {
            setIsLoading(false);
        }
    };

    // -----------------------------------
    // AUTHENTICATION LOADING
    // -----------------------------------

    if (checkingAuth || !currentUser) {
        return (
            <View className="flex-1 bg-gray-50 justify-center items-center px-5">
                <StatusBar barStyle="dark-content" />

                <ActivityIndicator
                    size="large"
                    color="#2563EB"
                />

                <Text className="text-gray-600 text-base mt-4">
                    Checking authentication...
                </Text>
            </View>
        );
    }

    // -----------------------------------
    // MAIN UI
    // -----------------------------------

    return (
        <View className="flex-1 bg-gray-50">

            <StatusBar barStyle="dark-content" />

            <ScrollView
                contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: "center",
                    padding: 20,
                }}
                showsVerticalScrollIndicator={false}
            >
                <View className="w-full bg-white rounded-3xl p-5 shadow-xl border border-gray-100">

                    {/* HEADER */}
                    <View className="items-center mb-8">

                        <View className="w-16 h-16 bg-purple-100 rounded-full items-center justify-center mb-4">
                            <Text className="text-3xl">
                                🌟
                            </Text>
                        </View>

                        <Text className="text-2xl font-bold text-gray-800 text-center">
                            Choose How You Want to Contribute
                        </Text>

                        <Text className="text-gray-500 text-center mt-3 leading-6">
                            Select an option to begin setting up your admin journey.
                        </Text>

                    </View>

                    {/* OPTIONS */}
                    <View className="gap-5">

                        {options.map((opt) => {
                            const isSelected = selected === opt.id;
                            const Icon = opt.icon;

                            return (
                                <TouchableOpacity
                                    key={opt.id}
                                    onPress={() => handleSelect(opt.id)}
                                    activeOpacity={0.8}
                                    className={`border-2 rounded-2xl p-5 ${
                                        isSelected
                                            ? "border-purple-500 bg-purple-50 shadow-lg"
                                            : "border-gray-200 bg-white"
                                    }`}
                                >

                                    {/* SELECTION INDICATOR */}
                                    <View className="flex-row justify-between items-start">

                                        <View className={`w-16 h-16 rounded-full items-center justify-center ${opt.bg}`}>
                                            <Icon
                                                size={30}
                                                color={opt.color}
                                            />
                                        </View>

                                        {isSelected && (
                                            <CheckCircle2
                                                size={25}
                                                color="#9333EA"
                                            />
                                        )}

                                    </View>

                                    {/* TITLE */}
                                    <Text className="text-lg font-bold text-gray-800 mt-4">
                                        {opt.title}
                                    </Text>

                                    {/* DESCRIPTION */}
                                    <Text className="text-sm text-gray-500 leading-6 mt-2">
                                        {opt.description}
                                    </Text>

                                    {isSelected && (
                                        <View className="mt-4 flex-row items-center">
                                            <CheckCircle2
                                                size={16}
                                                color="#9333EA"
                                            />

                                            <Text className="text-purple-700 text-sm font-semibold ml-2">
                                                Selected
                                            </Text>
                                        </View>
                                    )}

                                </TouchableOpacity>
                            );
                        })}

                    </View>

                    {/* SUBMIT BUTTON */}
                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={!choice || isLoading}
                        activeOpacity={0.8}
                        className={`mt-8 py-4 px-6 rounded-full flex-row items-center justify-center ${
                            choice
                                ? "bg-purple-600"
                                : "bg-gray-300"
                        }`}
                    >

                        {isLoading ? (
                            <>
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />

                                <Text className="text-white font-bold ml-2">
                                    Saving...
                                </Text>
                            </>
                        ) : (
                            <>
                                <Text className={`font-bold text-base mr-2 ${
                                    choice
                                        ? "text-white"
                                        : "text-gray-600"
                                }`}>
                                    Continue
                                </Text>

                                <ArrowRight
                                    size={21}
                                    color={choice ? "#FFFFFF" : "#4B5563"}
                                />
                            </>
                        )}

                    </TouchableOpacity>

                </View>
            </ScrollView>

            {/* NOTIFICATION */}
            {notification && (
                <View className="absolute top-14 left-5 right-5 z-50">
                    <View
                        className={`rounded-xl p-4 shadow-xl flex-row items-center ${
                            notification.type === "error"
                                ? "bg-red-600"
                                : "bg-green-600"
                        }`}
                    >
                        <Text className="text-white font-semibold flex-1 leading-5">
                            {notification.message}
                        </Text>

                        <TouchableOpacity
                            onPress={() => setNotification(null)}
                            className="ml-3"
                        >
                            <Text className="text-white font-bold text-lg">
                                ×
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}

        </View>
    );
}
