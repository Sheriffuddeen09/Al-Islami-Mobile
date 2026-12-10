
import React, { useState } from "react";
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

export default function StudentFriendCard({
    loadingId,
    requestStatus,
    setLoadingId,
    student,
    setStudents,
    setRequestStatus,
    getInitial,
    getColor,
    fetchMyRequests,
}) {
    const navigation = useNavigation();
    const { user } = useAuth();

    const authReady = user !== null;

    const [removing, setRemoving] = useState(false);

    const sendLiveRequest = async (studentId) => {
        return api.post("/api/student-friend/request", {
            student_id: studentId,
        });
    };

    const handleRequest = async (studentId) => {
        if (loadingId !== null) return;

        if (!authReady) {
            Alert.alert("Please wait", "Your account is still loading.");
            return;
        }

        setLoadingId(studentId);

        try {
            await sendLiveRequest(studentId);

            setRequestStatus((previous) => ({
                ...previous,
                [studentId]: "pending",
            }));

            // Remove the student immediately from the suggestions.
            setStudents((previous) =>
                previous.filter((item) => item.id !== studentId)
            );

            await fetchMyRequests();

            Alert.alert("Success", "Friend request sent.");
        } catch (error) {
            Alert.alert(
                "Request failed",
                error.response?.data?.message || "Unable to send friend request."
            );
        } finally {
            setLoadingId(null);
        }
    };

    const removeTemporarily = async (studentId) => {
        if (removing) return;

        setRemoving(true);

        try {
            await api.post(`/api/student-request/hide/${studentId}`);

            setStudents((previous) =>
                previous.filter((item) => item.id !== studentId)
            );
        } catch (error) {
            console.error("Failed to hide student:", error);

            Alert.alert(
                "Error",
                error.response?.data?.message || "Unable to remove this suggestion."
            );
        } finally {
            setRemoving(false);
        }
    };

    const openProfile = () => {
        navigation.navigate("UserProfile", {
            userId: student.id,
        });
    };

    const currentStatus = requestStatus?.[student.id];
    const isLoading = loadingId === student.id;

    const buttonLabel =
        currentStatus === "pending"
            ? "Pending"
            : currentStatus === "accepted"
                ? "Accepted"
                : "Add Friend";

    return (
        <View className="w-full items-center">

            <View className="relative w-full max-w-[300px] overflow-hidden rounded-xl border border-gray-300 bg-white px-4 py-5 shadow-lg dark:border-gray-700 dark:bg-gray-900">

                {/* REMOVE SUGGESTION */}
                <TouchableOpacity
                    onPress={() => removeTemporarily(student.id)}
                    disabled={removing}
                    activeOpacity={0.7}
                    className="absolute right-3 top-3 z-10 h-9 w-9 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700"
                >
                    {removing ? (
                        <ActivityIndicator size="small" color="#6b7280" />
                    ) : (
                        <Ionicons
                            name="close"
                            size={23}
                            color="#374151"
                        />
                    )}
                </TouchableOpacity>

                {/* STUDENT PROFILE */}
                <TouchableOpacity
                    onPress={openProfile}
                    activeOpacity={0.8}
                    className="mt-5 items-center"
                >
                    <View
                        style={{
                            backgroundColor: getColor
                                ? getColor(student.first_name)
                                : "#3b82f6",
                        }}
                        className="h-28 w-28 items-center justify-center rounded-full"
                    >
                        <Text className="text-5xl font-bold text-white">
                            {getInitial
                                ? getInitial(student.first_name)
                                : student.first_name?.charAt(0)?.toUpperCase() || "?"}
                        </Text>
                    </View>

                    {(student.first_name || student.last_name) && (
                        <Text
                            numberOfLines={2}
                            className="mt-4 text-center text-lg font-bold text-gray-900 dark:text-white"
                        >
                            {student.first_name} {student.last_name}
                        </Text>
                    )}
                </TouchableOpacity>

                {/* FRIEND REQUEST BUTTON */}
                <TouchableOpacity
                    onPress={() => handleRequest(student.id)}
                    disabled={isLoading || !authReady}
                    activeOpacity={0.8}
                    className={`mt-5 w-full flex-row items-center justify-center rounded-lg py-3 ${
                        isLoading
                            ? "bg-gray-500"
                            : currentStatus === "accepted"
                                ? "bg-green-600"
                                : "bg-blue-700"
                    }`}
                >
                    {isLoading ? (
                        <ActivityIndicator
                            size="small"
                            color="#ffffff"
                        />
                    ) : (
                        <>
                            {currentStatus === "pending" && (
                                <Ionicons
                                    name="time-outline"
                                    size={17}
                                    color="#ffffff"
                                />
                            )}

                            {currentStatus === "accepted" && (
                                <Ionicons
                                    name="checkmark-circle-outline"
                                    size={17}
                                    color="#ffffff"
                                />
                            )}

                            {!currentStatus ||
                            currentStatus === "declined" ? (
                                <Ionicons
                                    name="person-add-outline"
                                    size={17}
                                    color="#ffffff"
                                />
                            ) : null}

                            <Text className="ml-2 text-sm font-semibold text-white">
                                {buttonLabel}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}
