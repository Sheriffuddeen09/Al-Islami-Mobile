
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";

export default function StudentAdded({
    togglePopup,
    setActiveChat,
    setMessages,
}) {
    const route = useRoute();
    const id = route.params?.id;

    const [status, setStatus] = useState("none");
    const [loading, setLoading] = useState(true);
    const [btnLoading, setBtnLoading] = useState(false);
    const [student, setStudent] = useState(null);
    const [loadingMessages, setLoadingMessages] = useState(false);

    useEffect(() => {
        let mounted = true;

        const fetchStudent = async () => {
            if (!id) {
                setStudent(null);
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const res = await api.get(`/api/student/profile/${id}`);

                if (!mounted) return;

                setStudent(res.data.student);
                setStatus(res.data.status || "none");
            } catch (error) {
                if (mounted) {
                    Alert.alert("Error", "Failed to load student profile.");
                }
            } finally {
                if (mounted) setLoading(false);
            }
        };

        fetchStudent();

        return () => {
            mounted = false;
        };
    }, [id]);

    const sendFriendRequest = async () => {
        if (!student?.id || btnLoading) return;

        setBtnLoading(true);

        try {
            await api.post("/api/student-friend/request", {
                student_id: student.id,
            });

            setStatus("pending");

            Alert.alert("Success", "Friend request sent.");
        } catch (error) {
            Alert.alert(
                "Request failed",
                error.response?.data?.message || "Unable to send friend request."
            );
        } finally {
            setBtnLoading(false);
        }
    };

    const openChat = async () => {
        if (!student?.id || loadingMessages) return;

        setLoadingMessages(true);

        try {
            const { data } = await api.get(
                `/api/chat/user/${student.id}`
            );

            setActiveChat(data.chat);
            setMessages(data.messages);

            togglePopup?.();
        } catch (error) {
            Alert.alert("Error", "Failed to open chat.");
            console.error("Open student chat error:", error);
        } finally {
            setLoadingMessages(false);
        }
    };

    if (loading) {
        return (
            <View className="h-12 w-32 items-center justify-center rounded-lg bg-gray-200 dark:bg-gray-700">
                <ActivityIndicator size="small" color="#6b7280" />
            </View>
        );
    }

    if (!student) {
        return (
            <View className="items-center justify-center py-5">
                <Text className="text-center text-gray-600 dark:text-gray-300">
                    Student not found
                </Text>
            </View>
        );
    }

    return (
        <View className="flex-row items-center">

            {/* ACCEPTED - MESSAGE BUTTON */}
            {status === "accepted" && (
                <TouchableOpacity
                    onPress={openChat}
                    disabled={loadingMessages}
                    activeOpacity={0.8}
                    className="flex-row items-center justify-center rounded-xl bg-green-600 px-3 py-3"
                >
                    {loadingMessages ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                        <>
                            <Ionicons
                                name="chatbubble-outline"
                                size={16}
                                color="#ffffff"
                            />

                            <Text className="ml-2 text-sm font-semibold text-white">
                                Message
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            )}

            {/* PENDING */}
            {status === "pending" && (
                <View className="flex-row items-center justify-center rounded-xl bg-gray-200 px-3 py-3 dark:bg-gray-700">
                    <Ionicons
                        name="time-outline"
                        size={16}
                        color="#6b7280"
                    />

                    <Text className="ml-2 text-sm font-semibold text-gray-600 dark:text-gray-200">
                        Pending
                    </Text>
                </View>
            )}

            {/* NONE - ADD FRIEND */}
            {status === "none" && (
                <TouchableOpacity
                    onPress={sendFriendRequest}
                    disabled={btnLoading}
                    activeOpacity={0.8}
                    className={`flex-row items-center justify-center rounded-xl px-3 py-3 ${
                        btnLoading ? "bg-blue-400" : "bg-blue-600"
                    }`}
                >
                    {btnLoading ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                        <>
                            <Ionicons
                                name="add"
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="ml-1 text-sm font-semibold text-white">
                                Add Friend
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            )}
        </View>
    );
}
