
import React, { useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import { useAuth } from "../../../layout/AuthProvider";

export function CommentReportModal({ comment, onClose }) {

    const [reason, setReason] = useState("");
    const [details, setDetails] = useState("");
    const [loading, setLoading] = useState(false);

    const { user } = useAuth();

    const reasons = [
        "Spam or misleading",
        "Harassment or hate",
        "Sexual content",
        "Violence",
        "Other",
    ];

    const submitReport = async () => {

        if (!reason) {
            Alert.alert("Required", "Please select a reason for reporting.");
            return;
        }

        const reportedUserId = comment?.user?.id;
        const targetId = comment?.id;

        if (!reportedUserId || !targetId) {
            Alert.alert("Error", "Invalid report target.");
            return;
        }

        setLoading(true);

        try {

            const res = await api.post("/api/comment/report", {
                comment_id: targetId,
                reported_user_id: reportedUserId,
                reason,
                details,
            });

            Alert.alert(
                "Report submitted",
                res.data.message || "Report submitted successfully",
                [
                    {
                        text: "OK",
                        onPress: () => onClose?.(),
                    },
                ]
            );

        } catch (err) {

            console.error("Comment report error:", err);

            Alert.alert(
                "Report failed",
                err.response?.data?.message ||
                err.message ||
                "Something went wrong."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible={true}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >

            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >

                <View className="flex-1 bg-black/50 justify-center items-center px-5">

                    <View className="bg-white dark:bg-gray-900 w-full max-w-md rounded-2xl p-5">

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >

                            {/* HEADER */}
                            <View className="flex-row items-center justify-between mb-5">

                                <View className="flex-row items-center gap-2">

                                    <Ionicons
                                        name="flag"
                                        size={23}
                                        color="#EF4444"
                                    />

                                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                        Report comment
                                    </Text>

                                </View>

                                <TouchableOpacity
                                    onPress={onClose}
                                    disabled={loading}
                                    className="p-1"
                                >
                                    <Ionicons
                                        name="close"
                                        size={25}
                                        color="#9CA3AF"
                                    />
                                </TouchableOpacity>

                            </View>

                            <Text className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                                Why are you reporting this comment?
                            </Text>

                            {/* REPORT REASONS */}
                            <View className="gap-3">

                                {reasons.map((item) => {

                                    const selected = reason === item;

                                    return (
                                        <TouchableOpacity
                                            key={item}
                                            activeOpacity={0.7}
                                            disabled={loading}
                                            onPress={() => setReason(item)}
                                            className="flex-row items-center py-2"
                                        >

                                            <View
                                                className={`w-5 h-5 rounded-full border-2 items-center justify-center mr-3 ${
                                                    selected
                                                        ? "border-red-500"
                                                        : "border-gray-400"
                                                }`}
                                            >

                                                {selected && (
                                                    <View className="w-2.5 h-2.5 rounded-full bg-red-500" />
                                                )}

                                            </View>

                                            <Text className="text-sm text-gray-800 dark:text-gray-200 flex-1">
                                                {item}
                                            </Text>

                                        </TouchableOpacity>
                                    );
                                })}

                            </View>

                            {/* ADDITIONAL DETAILS */}
                            <View className="mt-5">

                                <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                                    Additional details
                                    <Text className="font-normal text-gray-400">
                                        {" "} (Optional)
                                    </Text>
                                </Text>

                                <TextInput
                                    value={details}
                                    onChangeText={setDetails}
                                    placeholder="Explain the issue..."
                                    placeholderTextColor="#9CA3AF"
                                    multiline
                                    textAlignVertical="top"
                                    editable={!loading}
                                    className="border border-gray-300 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-800 min-h-[110px]"
                                    maxLength={1000}
                                />

                                <Text className="text-right text-xs text-gray-400 mt-1">
                                    {details.length}/1000
                                </Text>

                            </View>

                            {/* ACTION BUTTONS */}
                            <View className="flex-row justify-end gap-3 mt-6">

                                <TouchableOpacity
                                    onPress={onClose}
                                    disabled={loading}
                                    className="bg-gray-600 px-5 py-3 rounded-lg"
                                >
                                    <Text className="text-white font-semibold">
                                        Cancel
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={submitReport}
                                    disabled={!reason || loading}
                                    className={`px-5 py-3 rounded-lg flex-row items-center justify-center ${
                                        !reason || loading
                                            ? "bg-red-300"
                                            : "bg-red-500"
                                    }`}
                                >

                                    {loading ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                    ) : (
                                        <Text className="text-white font-semibold">
                                            Report
                                        </Text>
                                    )}

                                </TouchableOpacity>

                            </View>

                        </ScrollView>

                    </View>

                </View>

            </KeyboardAvoidingView>

        </Modal>
    );
}
