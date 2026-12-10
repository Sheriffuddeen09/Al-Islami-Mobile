
import React from "react";

import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

export default function AdminFriendCard({
    loadingId,
    requestStatus,
    setLoadingId,
    admin,
    setAdmins,
    setRequestStatus,
    getInitial,
    getColor,
    fetchMyRequests,
}) {
    const navigation = useNavigation();
    const { user } = useAuth();

    const authReady = user !== null;

    const sendLiveRequest = async (adminId) => {
        return api.post("/api/admin-friend/request", {
            admin_id: adminId,
        });
    };

    // Send friend request
    const handleRequest = async (adminId) => {
        if (loadingId !== null) return;
        if (!authReady) {
            Alert.alert(
                "Please wait",
                "Your account is still loading."
            );
            return;
        }

        setLoadingId(adminId);

        try {
            await sendLiveRequest(adminId);

            // Update this card's request status
            setRequestStatus((prev) => ({
                ...prev,
                [adminId]: "pending",
            }));

            // Remove admin from suggestions
            setAdmins((prev) =>
                prev.filter((item) => item.id !== adminId)
            );

            // Refresh pending requests
            await fetchMyRequests();

            Alert.alert("Success", "Friend request sent");
        } catch (error) {
            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Failed to send friend request"
            );
        } finally {
            setLoadingId(null);
        }
    };

    // Hide suggestion temporarily
    const removeTemporarily = async (adminId) => {
        try {
            await api.post(`/api/admin-request/hide/${adminId}`);

            setAdmins((prev) =>
                prev.filter((item) => item.id !== adminId)
            );

            Alert.alert("Success", "Friend suggestion removed");
        } catch (error) {
            console.error("REMOVE ADMIN SUGGESTION ERROR:", error);

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Could not remove this suggestion"
            );
        }
    };

    // Open admin profile
    const openProfile = () => {
        navigation.navigate("UserProfile", {
            userId: admin.id,
        });
    };

    const currentStatus = requestStatus?.[admin.id];

    const buttonLabel =
        currentStatus === "pending"
            ? "Pending"
            : currentStatus === "accepted"
            ? "Accepted"
            : "Add Friend";

    return (
        <View className="w-full items-center px-2 py-2">
            <View className="w-72 h-72 bg-white dark:bg-gray-900 rounded-xl overflow-hidden border border-gray-300 dark:border-gray-700 shadow-lg px-4 py-3 items-center justify-center relative">

                {/* Remove suggestion button */}
                <TouchableOpacity
                    onPress={() => removeTemporarily(admin.id)}
                    activeOpacity={0.7}
                    className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
                >
                    <Ionicons
                        name="close"
                        size={22}
                        color="#6b7280"
                    />
                </TouchableOpacity>

                {/* Profile details */}
                <TouchableOpacity
                    onPress={openProfile}
                    activeOpacity={0.8}
                    className="items-center w-full"
                >
                    <View
                        style={{
                            backgroundColor:
                                typeof getColor === "function"
                                    ? getAvatarColor(getColor, admin.first_name)
                                    : "#3b82f6",
                        }}
                        className="w-28 h-28 rounded-full items-center justify-center mb-3"
                    >
                        <Text className="text-white text-5xl font-bold">
                            {getInitial(admin.first_name)}
                        </Text>
                    </View>

                    {(admin.first_name || admin.last_name) && (
                        <Text
                            numberOfLines={1}
                            className="font-semibold text-lg text-black dark:text-white text-center mb-3"
                        >
                            {admin.first_name} {admin.last_name}
                        </Text>
                    )}
                </TouchableOpacity>

                {/* Add Friend button */}
                <TouchableOpacity
                    onPress={() => handleRequest(admin.id)}
                    disabled={
                        loadingId === admin.id ||
                        currentStatus === "pending" ||
                        currentStatus === "accepted"
                    }
                    activeOpacity={0.8}
                    className={`w-full rounded-lg px-4 py-3 mt-2 items-center justify-center ${
                        currentStatus === "accepted"
                            ? "bg-green-600"
                            : currentStatus === "pending"
                            ? "bg-gray-500"
                            : "bg-blue-700"
                    } disabled:opacity-70`}
                >
                    {loadingId === admin.id ? (
                        <ActivityIndicator
                            size="small"
                            color="#ffffff"
                        />
                    ) : (
                        <View className="flex-row items-center justify-center gap-2">
                            {currentStatus === "accepted" ? (
                                <Ionicons
                                    name="checkmark-circle"
                                    size={17}
                                    color="#ffffff"
                                />
                            ) : currentStatus === "pending" ? (
                                <Ionicons
                                    name="time-outline"
                                    size={17}
                                    color="#ffffff"
                                />
                            ) : (
                                <Ionicons
                                    name="person-add-outline"
                                    size={17}
                                    color="#ffffff"
                                />
                            )}

                            <Text className="text-white font-semibold text-sm">
                                {buttonLabel}
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

// Convert the original Tailwind color class to a native color.
function getAvatarColor(getColor, name) {
    const className = getColor(name || "");

    const colors = {
        "bg-red-400": "#f87171",
        "bg-blue-400": "#60a5fa",
        "bg-green-400": "#4ade80",
        "bg-purple-400": "#c084fc",
        "bg-pink-400": "#f472b6",
        "bg-yellow-400": "#facc15",
        "bg-orange-400": "#fb923c",
        "bg-indigo-400": "#818cf8",
        "bg-teal-400": "#2dd4bf",
        "bg-cyan-400": "#22d3ee",
        "bg-emerald-400": "#34d399",
        "bg-lime-400": "#a3e635",
        "bg-amber-400": "#fbbf24",
        "bg-rose-400": "#fb7185",
        "bg-fuchsia-400": "#e879f9",
        "bg-violet-400": "#a78bfa",
        "bg-sky-400": "#38bdf8",
        "bg-slate-400": "#94a3b8",
        "bg-gray-400": "#9ca3af",
        "bg-zinc-400": "#a1a1aa",
        "bg-stone-400": "#a8a29e",
        "bg-neutral-400": "#a3a3a3",
        "bg-red-500": "#ef4444",
        "bg-blue-500": "#3b82f6",
    };

    return colors[className] || "#3b82f6";
}
