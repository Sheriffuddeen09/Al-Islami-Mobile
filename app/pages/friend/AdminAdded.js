
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";

import { useRoute } from "expo-router/react-navigation";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function AdminAdded({
    togglePopup,
    setActiveChat,
    setMessages,
}) {
    const route = useRoute();
    const id = route.params?.id;

    const [status, setStatus] = useState("none");
    const [loading, setLoading] = useState(true);
    const [btnLoading, setBtnLoading] = useState(false);
    const [admin, setAdmin] = useState(null);
    const [loadingMessages, setLoadingMessages] = useState(false);

    // Fetch admin profile and friend status
    useEffect(() => {
        let cancelled = false;

        const fetchAdmin = async () => {
            try {
                const res = await api.get(`/api/admin/profile/${id}`);

                if (cancelled) return;

                setAdmin(res.data.admin);
                setStatus(res.data.status || "none");
            } catch (error) {
                if (!cancelled) {
                    Alert.alert("Error", "Failed to load profile");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        if (id) {
            fetchAdmin();
        } else {
            setLoading(false);
        }

        return () => {
            cancelled = true;
        };
    }, [id]);

    // Send friend request
    const sendFriendRequest = async () => {
        if (!admin?.id || btnLoading) return;

        setBtnLoading(true);

        try {
            await api.post("/api/admin-friend/request", {
                admin_id: admin.id,
            });

            setStatus("pending");

            Alert.alert(
                "Success",
                "Friend request sent"
            );
        } catch (error) {
            Alert.alert(
                "Error",
                error.response?.data?.message || "Request failed"
            );
        } finally {
            setBtnLoading(false);
        }
    };

    // Open chat
    const openChat = async () => {
        if (!admin?.id || loadingMessages) return;

        setLoadingMessages(true);

        try {
            const { data } = await api.get(
                `/api/chat/user/${admin.id}`
            );

            setActiveChat?.(data.chat);
            setMessages?.(data.messages);

            togglePopup?.();
        } catch (error) {
            Alert.alert(
                "Error",
                "Failed to open chat"
            );

            console.error("OPEN ADMIN CHAT ERROR:", error);
        } finally {
            setLoadingMessages(false);
        }
    };

    // Loading
    if (loading) {
        return (
            <View className="h-10 w-32 rounded-lg bg-gray-300 dark:bg-gray-700 animate-pulse" />
        );
    }

    // Admin not found
    if (!admin) {
        return (
            <View className="mt-10 items-center">
                <Text className="text-gray-600 dark:text-gray-300 text-sm">
                    Admin not found
                </Text>
            </View>
        );
    }

    return (
        <View>
            {/* Accepted - Message button */}
            {status === "accepted" && (
                <TouchableOpacity
                    onPress={openChat}
                    disabled={loadingMessages}
                    activeOpacity={0.8}
                    className="flex-row items-center justify-center gap-2 px-3 py-3 rounded-xl bg-green-600 disabled:opacity-50"
                >
                    {loadingMessages ? (
                        <ActivityIndicator
                            size="small"
                            color="#ffffff"
                        />
                    ) : (
                        <>
                            <Ionicons
                                name="chatbubble-outline"
                                size={17}
                                color="#ffffff"
                            />

                            <Text className="text-white font-semibold text-sm">
                                Message
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            )}

            {/* Pending */}
            {status === "pending" && (
                <TouchableOpacity
                    disabled
                    activeOpacity={1}
                    className="flex-row items-center justify-center gap-2 px-3 py-3 rounded-xl bg-gray-200 dark:bg-gray-700"
                >
                    <Ionicons
                        name="time-outline"
                        size={17}
                        color="#6b7280"
                    />

                    <Text className="text-gray-600 dark:text-gray-300 font-semibold text-sm">
                        Pending
                    </Text>
                </TouchableOpacity>
            )}

            {/* No request - Add Friend */}
            {status === "none" && (
                <TouchableOpacity
                    onPress={sendFriendRequest}
                    disabled={btnLoading}
                    activeOpacity={0.8}
                    className="flex-row items-center justify-center gap-2 px-3 py-3 rounded-xl bg-blue-600 disabled:opacity-50"
                >
                    {btnLoading ? (
                        <ActivityIndicator
                            size="small"
                            color="#ffffff"
                        />
                    ) : (
                        <>
                            <Ionicons
                                name="add"
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="text-white font-semibold text-sm">
                                Add Friend
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            )}
        </View>
    );
}
