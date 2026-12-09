
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    Image,
    ActivityIndicator,
    RefreshControl,
    TouchableOpacity,
} from "react-native";

import {
    useLocalSearchParams,
    useRouter,
} from "expo-router";

import {
    MessageCircle,
    Calendar,
    FileText,
    AlertCircle,
    ArrowLeft,
    Image as ImageIcon,
} from "lucide-react-native";

import api from "../Api/axios";

const CommentReportUser = () => {
    const { commentId } = useLocalSearchParams();
    const router = useRouter();

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // -----------------------------------
    // FETCH REPORT
    // -----------------------------------

    const fetchReport = useCallback(async (isRefresh = false) => {
        if (!commentId) {
            setReport(null);
            setLoading(false);
            return;
        }

        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const { data } = await api.get(
                `/api/comment/report/${commentId}`
            );

            setReport(data);

        } catch (error) {
            console.error(
                "Failed to fetch comment report:",
                error.response?.data || error.message
            );

            setReport(null);

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [commentId]);

    useEffect(() => {
        fetchReport();
    }, [fetchReport]);

    // -----------------------------------
    // FORMAT DATE
    // -----------------------------------

    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleString();
    };

    // -----------------------------------
    // IMAGE URL
    // -----------------------------------

    const getCommentImageUrl = (image) => {
        if (!image) return null;

        // Keep absolute image URLs unchanged.
        if (
            image.startsWith("http://") ||
            image.startsWith("https://")
        ) {
            return image;
        }

        // Replace this with your computer's LAN IP
        // when testing on a physical phone.
        const baseURL =
            api.defaults.baseURL || "http://localhost:8000";

        return `${baseURL.replace(/\/$/, "")}/storage/${image.replace(/^\//, "")}`;
    };

    const commentImage = getCommentImageUrl(
        report?.comment?.image
    );

    // -----------------------------------
    // LOADING
    // -----------------------------------

    if (loading) {
        return (
            <View className="flex-1 bg-gray-50 items-center justify-center">

                <ActivityIndicator
                    size="large"
                    color="#2563EB"
                />

                <Text className="text-gray-500 mt-4 text-sm">
                    Loading comment report...
                </Text>

            </View>
        );
    }

    // -----------------------------------
    // REPORT NOT FOUND
    // -----------------------------------

    if (!report) {
        return (
            <View className="flex-1 bg-gray-50 items-center justify-center px-6">

                <View className="w-20 h-20 rounded-full bg-red-100 items-center justify-center mb-5">
                    <AlertCircle
                        size={38}
                        color="#DC2626"
                    />
                </View>

                <Text className="text-xl font-bold text-gray-800">
                    Report Not Found
                </Text>

                <Text className="text-gray-500 text-center mt-2 leading-6">
                    The requested comment report could not be found.
                </Text>

                <TouchableOpacity
                    onPress={() => router.back()}
                    className="mt-6 bg-blue-600 px-6 py-3 rounded-xl flex-row items-center"
                >
                    <ArrowLeft
                        size={18}
                        color="#FFFFFF"
                    />

                    <Text className="text-white font-bold ml-2">
                        Go Back
                    </Text>
                </TouchableOpacity>

            </View>
        );
    }

    // -----------------------------------
    // REPORTER DETAILS
    // -----------------------------------

    const reporterName =
        report.reporter?.name || "Unknown Reporter";

    const reporterEmail =
        report.reporter?.email || "No email available";

    const reporterInitial =
        reporterName.charAt(0).toUpperCase() || "?";

    // -----------------------------------
    // MAIN UI
    // -----------------------------------

    return (
        <View className="flex-1 bg-gray-50">

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 50,
                    paddingBottom: 40,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchReport(true)}
                        colors={["#2563EB"]}
                    />
                }
            >

                <View className="max-w-3xl self-center w-full">

                    {/* BACK BUTTON */}

                    <TouchableOpacity
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                        className="flex-row items-center mb-5"
                    >
                        <ArrowLeft
                            size={21}
                            color="#374151"
                        />

                        <Text className="text-gray-700 font-semibold ml-2">
                            Back to Reports
                        </Text>
                    </TouchableOpacity>

                    {/* MAIN CARD */}

                    <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">

                        {/* HEADER */}

                        <View className="bg-red-500 px-6 py-6">

                            <View className="flex-row items-center">

                                <MessageCircle
                                    size={25}
                                    color="#FFFFFF"
                                />

                                <Text className="text-2xl font-bold text-white ml-2">
                                    Comment / Reply Report
                                </Text>

                            </View>

                            <Text className="text-red-100 text-sm mt-2">
                                Report details and comment information
                            </Text>

                        </View>

                        <View className="p-5 gap-7">

                            {/* REPORTER SECTION */}

                            <View className="flex-row items-center justify-between flex-wrap gap-4">

                                <View className="flex-row items-center flex-1">

                                    {/* AVATAR */}

                                    <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">

                                        <Text className="text-red-600 font-bold text-xl">
                                            {reporterInitial}
                                        </Text>

                                    </View>

                                    <View className="ml-3 flex-1">

                                        <Text className="text-lg font-semibold text-gray-800">
                                            {reporterName}
                                        </Text>

                                        <Text className="text-sm text-gray-500 mt-1">
                                            {reporterEmail}
                                        </Text>

                                    </View>

                                </View>

                                {/* DATE */}

                                <View className="bg-gray-100 px-3 py-2 rounded-full flex-row items-center">

                                    <Calendar
                                        size={14}
                                        color="#6B7280"
                                    />

                                    <Text className="text-gray-500 text-xs ml-2">
                                        {formatDate(report.created_at)}
                                    </Text>

                                </View>

                            </View>

                            <View className="h-px bg-gray-200" />

                            {/* REASON */}

                            <View>

                                <View className="flex-row items-center mb-3">

                                    <AlertCircle
                                        size={17}
                                        color="#6B7280"
                                    />

                                    <Text className="text-sm font-medium text-gray-500 ml-2">
                                        Reason
                                    </Text>

                                </View>

                                <View className="self-start bg-red-100 px-4 py-2 rounded-full">

                                    <Text className="text-red-600 font-medium text-sm">
                                        {report.reason || "No reason provided"}
                                    </Text>

                                </View>

                            </View>

                            {/* DETAILS */}

                            <View>

                                <View className="flex-row items-center mb-3">

                                    <FileText
                                        size={17}
                                        color="#6B7280"
                                    />

                                    <Text className="text-sm font-medium text-gray-500 ml-2">
                                        Details
                                    </Text>

                                </View>

                                <View className="bg-gray-50 border border-gray-200 rounded-xl p-4">

                                    <Text className="text-gray-700 text-sm leading-7">
                                        {report.details || "No details provided"}
                                    </Text>

                                </View>

                            </View>

                            <View className="h-px bg-gray-200" />

                            {/* COMMENT INFORMATION */}

                            <View className="gap-5">

                                {/* COMMENT ID */}

                                <View>

                                    <Text className="text-sm font-medium text-gray-500 mb-2">
                                        Comment ID
                                    </Text>

                                    <Text className="text-xl font-semibold text-gray-800">
                                        {report.comment?.id || "N/A"}
                                    </Text>

                                </View>

                                {/* COMMENT CONTENT */}

                                <View>

                                    <View className="flex-row items-center mb-3">

                                        <MessageCircle
                                            size={17}
                                            color="#6B7280"
                                        />

                                        <Text className="text-sm font-medium text-gray-500 ml-2">
                                            Comment Content
                                        </Text>

                                    </View>

                                    <View className="bg-gray-50 border border-gray-200 rounded-xl p-4">

                                        <Text className="text-gray-700 text-sm leading-7">
                                            {report.comment?.body || "No content available"}
                                        </Text>

                                    </View>

                                </View>

                                {/* COMMENT IMAGE */}

                                {commentImage && (
                                    <View>

                                        <View className="flex-row items-center mb-3">

                                            <ImageIcon
                                                size={17}
                                                color="#6B7280"
                                            />

                                            <Text className="text-sm font-medium text-gray-500 ml-2">
                                                Comment Media
                                            </Text>

                                        </View>

                                        <Image
                                            source={{
                                                uri: commentImage,
                                            }}
                                            resizeMode="cover"
                                            className="w-full h-72 rounded-xl border border-gray-200"
                                        />

                                    </View>
                                )}

                            </View>

                        </View>

                    </View>

                    {/* BACK BUTTON */}

                    <TouchableOpacity
                        onPress={() => router.back()}
                        activeOpacity={0.8}
                        className="bg-blue-600 rounded-xl py-4 mt-6 flex-row items-center justify-center"
                    >

                        <ArrowLeft
                            size={19}
                            color="#FFFFFF"
                        />

                        <Text className="text-white font-bold ml-2">
                            Back to Reports
                        </Text>

                    </TouchableOpacity>

                </View>

            </ScrollView>

        </View>
    );
};

export default CommentReportUser;
