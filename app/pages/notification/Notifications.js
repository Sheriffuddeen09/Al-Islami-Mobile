
import React from "react";

import {
    View,
    Text,
    ScrollView,
    SafeAreaView,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import NotificationPage from "./NotificationPage";

export default function Notifications({
    handleMessageOpen,

    jobProfile,
    setJobProfile,
    fetchJobProfile,

    show,
    setShow,

    showSuccessModal,
    setShowSuccessModal,

    showAdvertisement,
    setShowAdvertisement,

    showJobCreate,
    setShowJobCreate,

    handleVideoClick,
    videoCount,

    notifications,
    setNotifications,

    loading,
    setLoading,

    handlePostCreated,
}) {

    return (
        <SafeAreaView className="flex-1 bg-gray-50">

            <View className="flex-1">

                {/* PAGE HEADER */}
                <View className="bg-white px-4 py-4 border-b border-gray-200">

                    <View className="flex-row items-center gap-3">

                        <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">

                            <Ionicons
                                name="notifications"
                                size={23}
                                color="#2563EB"
                            />

                        </View>

                        <View className="flex-1">

                            <Text className="text-xl font-bold text-gray-900">
                                Notifications
                            </Text>

                            <Text className="text-xs text-gray-500 mt-1">
                                Stay updated with your activities
                            </Text>

                        </View>

                    </View>

                </View>

                {/* NOTIFICATION CONTENT */}
                <View className="flex-1">

                    <NotificationPage
                        setNotifications={setNotifications}
                        notifications={notifications}
                        loading={loading}
                        setLoading={setLoading}
                        handleMessageOpen={handleMessageOpen}
                    />

                </View>

            </View>

        </SafeAreaView>
    );
}
