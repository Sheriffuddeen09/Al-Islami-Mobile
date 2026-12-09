
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    BackHandler,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../Api/axios";

export default function GoLiveModal({
    showLiveModal,
    setShowLiveModal,
    setLiveData,
    setLivePost,
    setIsLive,
}) {
    const [liveDescription, setLiveDescription] = useState("");
    const [startingLive, setStartingLive] = useState(false);

    // Close modal using Android back button.
    useEffect(() => {
        if (!showLiveModal) return;

        const backHandler = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                if (!startingLive) {
                    setShowLiveModal(false);
                }

                return true;
            }
        );

        return () => backHandler.remove();
    }, [showLiveModal, startingLive, setShowLiveModal]);

    // Start live stream.
    const startLive = async () => {
        if (startingLive || !liveDescription.trim()) return;

        setStartingLive(true);

        try {
            const response = await api.post("/api/live/start", {
                content: liveDescription.trim(),
            });

            setLiveData(response.data.live);
            setLivePost(response.data.post);
            setIsLive(true);

            setLiveDescription("");
            setShowLiveModal(false);

        } catch (error) {
            console.error("Start live error:", error);

            Alert.alert(
                "Unable to Start Live",
                error.response?.data?.message ||
                    "Unable to start live video. Please try again."
            );
        } finally {
            setStartingLive(false);
        }
    };

    const isDark = false;

    return (
        <Modal
            visible={showLiveModal}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => {
                if (!startingLive) {
                    setShowLiveModal(false);
                }
            }}
        >
            <StatusBar
                backgroundColor="rgba(0,0,0,0.65)"
                barStyle="light-content"
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 justify-center items-center bg-black/65 px-4 py-6"
            >
                <View
                    className="w-full max-w-lg rounded-3xl overflow-hidden"
                    style={{
                        backgroundColor: "#ffffff",
                        maxHeight: "90%",
                    }}
                >
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {/* HEADER */}
                        <View className="relative overflow-hidden">
                            <View className="absolute inset-0 bg-red-500/10" />

                            <View className="p-5 pb-4">
                                <View className="flex-row items-center justify-between">
                                    <View className="flex-row items-center flex-1">
                                        <View className="w-12 h-12 rounded-2xl bg-red-600 items-center justify-center shadow-lg">
                                            <Ionicons
                                                name="radio"
                                                size={24}
                                                color="#ffffff"
                                            />
                                        </View>

                                        <View className="ml-3 flex-1">
                                            <View className="flex-row items-center flex-wrap gap-2">
                                                <Text className="text-lg font-bold text-gray-900">
                                                    Go Live
                                                </Text>

                                                <View className="flex-row items-center rounded-full bg-red-500/10 px-2 py-1">
                                                    <View className="w-2 h-2 rounded-full bg-red-500 mr-1.5" />

                                                    <Text className="text-[10px] font-bold uppercase tracking-wide text-red-500">
                                                        LIVE
                                                    </Text>
                                                </View>
                                            </View>

                                            <Text className="text-xs text-gray-500 mt-1">
                                                Share what is happening with your audience
                                            </Text>
                                        </View>
                                    </View>

                                    <TouchableOpacity
                                        onPress={() => {
                                            if (!startingLive) {
                                                setShowLiveModal(false);
                                            }
                                        }}
                                        disabled={startingLive}
                                        className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center ml-2"
                                    >
                                        <Ionicons
                                            name="close"
                                            size={22}
                                            color="#374151"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* BODY */}
                        <View className="px-5 pb-5 mt-2">
                            {/* INFORMATION */}
                            <View className="mb-5 flex-row items-start rounded-2xl border border-red-500/10 bg-red-500/5 p-3">
                                <View className="mt-0.5 w-9 h-9 rounded-xl bg-red-500/10 items-center justify-center">
                                    <MaterialCommunityIcons
                                        name="video-outline"
                                        size={20}
                                        color="#ef4444"
                                    />
                                </View>

                                <View className="flex-1 ml-3">
                                    <Text className="text-sm font-bold text-gray-900">
                                        You're about to go live
                                    </Text>

                                    <Text className="mt-1 text-xs leading-5 text-gray-600">
                                        Add a short description so people know
                                        what your live stream is about.
                                    </Text>
                                </View>
                            </View>

                            {/* DESCRIPTION LABEL */}
                            <View className="mb-2 flex-row items-center justify-between">
                                <Text className="text-sm font-semibold text-gray-900">
                                    Live description
                                </Text>

                                <Text
                                    className={`text-xs ${
                                        liveDescription.length >= 650
                                            ? "text-red-500"
                                            : "text-gray-400"
                                    }`}
                                >
                                    {liveDescription.length}/700
                                </Text>
                            </View>

                            {/* DESCRIPTION INPUT */}
                            <TextInput
                                value={liveDescription}
                                onChangeText={(value) =>
                                    setLiveDescription(value.slice(0, 700))
                                }
                                maxLength={700}
                                multiline
                                textAlignVertical="top"
                                editable={!startingLive}
                                placeholder="What do you want to talk about?"
                                placeholderTextColor="#9ca3af"
                                className="w-full min-h-[130px] rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-900"
                                style={{
                                    lineHeight: 24,
                                }}
                            />

                            {/* GUIDELINES */}
                            <View className="mt-4 flex-row items-start">
                                <Ionicons
                                    name="shield-checkmark-outline"
                                    size={17}
                                    color="#6b7280"
                                />

                                <Text className="ml-2 flex-1 text-[11px] leading-5 text-gray-500">
                                    Make sure your live stream follows our
                                    community guidelines.
                                </Text>
                            </View>

                            {/* START LIVE */}
                            <TouchableOpacity
                                onPress={startLive}
                                disabled={
                                    startingLive ||
                                    !liveDescription.trim()
                                }
                                activeOpacity={0.85}
                                className={`mt-5 w-full flex-row items-center justify-center rounded-2xl bg-red-600 py-4 ${
                                    startingLive ||
                                    !liveDescription.trim()
                                        ? "opacity-60"
                                        : ""
                                }`}
                            >
                                {startingLive ? (
                                    <>
                                        <ActivityIndicator
                                            size="small"
                                            color="#ffffff"
                                        />

                                        <Text className="ml-2 text-sm font-bold text-white">
                                            Starting Live
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <Ionicons
                                            name="radio"
                                            size={20}
                                            color="#ffffff"
                                        />

                                        <Text className="ml-2 text-sm font-bold text-white">
                                            Start Live
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            {/* CANCEL */}
                            <TouchableOpacity
                                onPress={() => setShowLiveModal(false)}
                                disabled={startingLive}
                                className="mt-3 w-full rounded-xl py-3 items-center justify-center"
                                style={{
                                    opacity: startingLive ? 0.3 : 0.7,
                                }}
                            >
                                <Text className="text-xs font-semibold text-gray-600">
                                    Cancel
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
