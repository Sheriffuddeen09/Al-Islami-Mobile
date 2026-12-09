
import React, { useState, useEffect } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from "react-native";

import {
    X,
    FileText,
    CheckCircle,
    AlertCircle,
} from "lucide-react-native";

import api from "../Api/axios";


export default function ReportForm({ video, handleReport }) {

    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("");
    const [loading, setLoading] = useState(false);

    const [closeAfterSuccess, setCloseAfterSuccess] = useState(false);

    const videoId = video?.id || null;
    const reportedUserId = video?.user_id;


    // --------------------------------
    // AUTO CLOSE AFTER SUCCESS
    // --------------------------------

    useEffect(() => {

        if (!closeAfterSuccess) return;

        const timer = setTimeout(() => {
            setMessage("");
            handleReport?.();
            setCloseAfterSuccess(false);
        }, 2000);

        return () => clearTimeout(timer);

    }, [closeAfterSuccess, handleReport]);


    // --------------------------------
    // SUBMIT REPORT
    // --------------------------------

    const handleSubmit = async () => {

        if (loading) return;

        if (!category.trim() || !description.trim()) {

            setMessage("Please complete all fields.");
            setMessageType("error");

            return;
        }

        if (!videoId || !reportedUserId) {

            setMessage("Video information is missing.");
            setMessageType("error");

            return;
        }

        setLoading(true);
        setMessage("");
        setMessageType("");

        try {

            const res = await api.post("/api/reports", {

                video_id: videoId,
                reported_user_id: reportedUserId,
                category: category.trim(),
                description: description.trim(),

            });

            setMessage(
                res.data?.message || "Report submitted successfully."
            );

            setMessageType("success");

            setCategory("");
            setDescription("");

            setCloseAfterSuccess(true);

        } catch (err) {

            console.error(
                "REPORT SUBMISSION ERROR:",
                err.response?.data || err.message
            );

            setMessage(
                err.response?.data?.message ||
                "Failed to submit report. Please try again."
            );

            setMessageType("error");

        } finally {

            setLoading(false);

        }

    };


    // --------------------------------
    // UI
    // --------------------------------

    return (

        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="flex-1 justify-center"
        >

            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: "center",
                    padding: 16,
                }}
                showsVerticalScrollIndicator={false}
            >

                <View className="mx-auto w-full max-w-xl rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">

                    {/* HEADER */}

                    <View className="mb-7 flex-row items-center justify-between">

                        <View className="flex-1 flex-row items-center">

                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-blue-100">

                                <FileText
                                    size={22}
                                    color="#2563eb"
                                />

                            </View>

                            <Text className="ml-3 flex-1 text-xl font-bold text-gray-800">
                                Report a Video
                            </Text>

                        </View>


                        {/* CLOSE BUTTON */}

                        <TouchableOpacity
                            onPress={handleReport}
                            disabled={loading}
                            activeOpacity={0.7}
                            className="ml-3 h-9 w-9 items-center justify-center rounded-full bg-gray-100"
                        >

                            <X
                                size={21}
                                color="#111827"
                            />

                        </TouchableOpacity>

                    </View>


                    {/* CATEGORY */}

                    <View className="mb-5">

                        <Text className="mb-2 text-sm font-semibold text-gray-700">
                            Category
                        </Text>

                        <TextInput
                            value={category}
                            onChangeText={setCategory}
                            placeholder="Enter report category"
                            placeholderTextColor="#9ca3af"
                            editable={!loading}
                            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900"
                        />

                    </View>


                    {/* DESCRIPTION */}

                    <View className="mb-6">

                        <Text className="mb-2 text-sm font-semibold text-gray-700">
                            Description
                        </Text>

                        <TextInput
                            value={description}
                            onChangeText={setDescription}
                            placeholder="Describe the issue"
                            placeholderTextColor="#9ca3af"
                            multiline
                            textAlignVertical="top"
                            editable={!loading}
                            className="min-h-36 rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-900"
                        />

                    </View>


                    {/* MESSAGE */}

                    {message ? (

                        <View
                            className={`mb-5 flex-row items-start rounded-xl p-3 ${
                                messageType === "success"
                                    ? "bg-green-50"
                                    : "bg-red-50"
                            }`}
                        >

                            {messageType === "success" ? (

                                <CheckCircle
                                    size={19}
                                    color="#16a34a"
                                />

                            ) : (

                                <AlertCircle
                                    size={19}
                                    color="#dc2626"
                                />

                            )}

                            <Text
                                className={`ml-2 flex-1 text-sm font-medium ${
                                    messageType === "success"
                                        ? "text-green-700"
                                        : "text-red-600"
                                }`}
                            >
                                {message}
                            </Text>

                        </View>

                    ) : null}


                    {/* SUBMIT BUTTON */}

                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={loading || closeAfterSuccess}
                        activeOpacity={0.8}
                        className={`min-h-12 flex-row items-center justify-center rounded-xl py-3 ${
                            loading || closeAfterSuccess
                                ? "bg-blue-400"
                                : "bg-blue-600"
                        }`}
                    >

                        {loading ? (

                            <>
                                <ActivityIndicator
                                    size="small"
                                    color="#ffffff"
                                />

                                <Text className="ml-2 font-bold text-white">
                                    Submitting...
                                </Text>
                            </>

                        ) : (

                            <Text className="font-bold text-white">
                                Submit Report
                            </Text>

                        )}

                    </TouchableOpacity>


                    {/* SUCCESS NOTE */}

                    {messageType === "success" ? (

                        <Text className="mt-3 text-center text-xs text-gray-500">
                            This form will close automatically.
                        </Text>

                    ) : null}

                </View>

            </ScrollView>

        </KeyboardAvoidingView>

    );

}
