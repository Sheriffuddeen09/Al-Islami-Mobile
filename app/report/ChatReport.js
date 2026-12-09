
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from "react-native";

import { useRouter } from "expo-router";

import {
    User,
    Users,
    MessageSquare,
    Calendar,
    FileText,
    Eye,
    AlertCircle,
} from "lucide-react-native";

import api from "../../Api/axios";

export default function ChatReport() {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [notification, setNotification] = useState(null);

    const router = useRouter();

    // -----------------------------------
    // FETCH REPORTS
    // -----------------------------------

    const fetchReports = async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const res = await api.get("/api/chat/report");

            setReports(
                Array.isArray(res.data) ? res.data : []
            );

        } catch (err) {
            console.log(
                "Failed to load reports:",
                err.response?.data || err
            );

            setNotification("Failed to load reports.");

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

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
    // VIEW REPORT DETAILS
    // -----------------------------------

    const handleViewReport = (id) => {
        router.push({
            pathname: "/chat/chatreportid",
            params: {
                id: String(id),
            },
        });
    };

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
    // LOADING
    // -----------------------------------

    if (loading) {
        return (
            <View className="flex-1 bg-gray-50 items-center justify-center">

                <ActivityIndicator
                    size="large"
                    color="#2563EB"
                />

                <Text className="text-gray-600 mt-4 text-sm">
                    Loading reports...
                </Text>

            </View>
        );
    }

    // -----------------------------------
    // EMPTY STATE
    // -----------------------------------

    if (!reports.length) {
        return (
            <View className="flex-1 bg-gray-50">

                <View className="flex-1 items-center justify-center px-6">

                    <View className="w-20 h-20 rounded-full bg-blue-100 items-center justify-center mb-5">
                        <FileText
                            size={36}
                            color="#2563EB"
                        />
                    </View>

                    <Text className="text-xl font-bold text-gray-800">
                        No Reports Found
                    </Text>

                    <Text className="text-gray-500 text-center mt-2 leading-6">
                        There are currently no reported chats or users to review.
                    </Text>

                    <TouchableOpacity
                        onPress={() => fetchReports(true)}
                        className="mt-6 bg-blue-600 px-6 py-3 rounded-xl"
                    >
                        <Text className="text-white font-semibold">
                            Refresh
                        </Text>
                    </TouchableOpacity>

                </View>

            </View>
        );
    }

    // -----------------------------------
    // MAIN UI
    // -----------------------------------

    return (
        <View className="flex-1 bg-gray-50">

            {/* NOTIFICATION */}
            {notification && (
                <View className="absolute top-12 left-5 right-5 z-50 bg-red-600 rounded-xl p-4 shadow-lg flex-row items-center">

                    <AlertCircle
                        size={20}
                        color="#FFFFFF"
                    />

                    <Text className="text-white font-semibold ml-3 flex-1">
                        {notification}
                    </Text>

                    <TouchableOpacity
                        onPress={() => setNotification(null)}
                    >
                        <Text className="text-white font-bold text-lg">
                            ×
                        </Text>
                    </TouchableOpacity>

                </View>
            )}

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchReports(true)}
                        colors={["#2563EB"]}
                    />
                }
            >

                {/* HEADER */}
                <View className="mt-8 mb-7">

                    <Text className="text-2xl font-bold text-gray-800 text-center">
                        Reported Content
                    </Text>

                    <Text className="text-gray-500 text-center mt-2">
                        Review reports submitted by users.
                    </Text>

                    <View className="mt-5 bg-blue-50 rounded-xl p-4 flex-row items-center">

                        <FileText
                            size={25}
                            color="#2563EB"
                        />

                        <View className="ml-3">

                            <Text className="text-gray-500 text-xs">
                                Total Reports
                            </Text>

                            <Text className="text-xl font-bold text-blue-700">
                                {reports.length}
                            </Text>

                        </View>

                    </View>

                </View>

                {/* REPORT CARDS */}
                <View className="gap-5">

                    {reports.map((r) => {

                        const reporter = r.reporter
                            ? `${r.reporter.first_name || ""} ${r.reporter.last_name || ""}`.trim()
                            : "—";

                        const reportedUser = r.reported_user
                            ? `${r.reported_user.first_name || ""} ${r.reported_user.last_name || ""}`.trim()
                            : "—";

                        return (
                            <View
                                key={r.id}
                                className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100"
                            >

                                {/* TOP SECTION */}
                                <View className="flex-row justify-between items-center mb-5">

                                    <View className="bg-blue-50 px-3 py-2 rounded-lg flex-row items-center">

                                        <AlertCircle
                                            size={15}
                                            color="#2563EB"
                                        />

                                        <Text className="text-blue-700 font-bold text-sm ml-2">
                                            {r.reason || "N/A"}
                                        </Text>

                                    </View>

                                    <Text className="text-gray-400 text-xs">
                                        {r.created_at
                                            ? new Date(r.created_at).toLocaleDateString()
                                            : "N/A"}
                                    </Text>

                                </View>

                                {/* REPORTER */}
                                <View className="flex-row items-start mb-4">

                                    <View className="w-9 h-9 bg-gray-100 rounded-full items-center justify-center">
                                        <User
                                            size={18}
                                            color="#6B7280"
                                        />
                                    </View>

                                    <View className="ml-3 flex-1">

                                        <Text className="text-gray-400 text-xs">
                                            Reporter
                                        </Text>

                                        <Text className="text-gray-800 text-sm font-semibold mt-1">
                                            {reporter}
                                        </Text>

                                    </View>

                                </View>

                                {/* REPORTED USER */}
                                <View className="flex-row items-start mb-4">

                                    <View className="w-9 h-9 bg-red-50 rounded-full items-center justify-center">
                                        <Users
                                            size={18}
                                            color="#DC2626"
                                        />
                                    </View>

                                    <View className="ml-3 flex-1">

                                        <Text className="text-gray-400 text-xs">
                                            Reported User
                                        </Text>

                                        <Text className="text-gray-800 text-sm font-semibold mt-1">
                                            {reportedUser}
                                        </Text>

                                    </View>

                                </View>

                                {/* CHAT ID */}
                                <View className="flex-row items-center mb-4">

                                    <MessageSquare
                                        size={18}
                                        color="#6B7280"
                                    />

                                    <View className="ml-3">

                                        <Text className="text-gray-400 text-xs">
                                            Chat ID
                                        </Text>

                                        <Text className="text-gray-800 text-sm font-medium mt-1">
                                            {r.chat_id || "N/A"}
                                        </Text>

                                    </View>

                                </View>

                                {/* REASON */}
                                <View className="mb-4">

                                    <Text className="text-gray-400 text-xs mb-1">
                                        Reason
                                    </Text>

                                    <Text className="text-gray-800 text-sm font-medium">
                                        {r.reason || "N/A"}
                                    </Text>

                                </View>

                                {/* DESCRIPTION */}
                                <View className="bg-gray-50 rounded-xl p-3 mb-4">

                                    <View className="flex-row items-center mb-2">

                                        <FileText
                                            size={16}
                                            color="#6B7280"
                                        />

                                        <Text className="text-gray-500 text-xs font-semibold ml-2">
                                            Description
                                        </Text>

                                    </View>

                                    <Text className="text-gray-700 text-sm leading-6">
                                        {r.details || "No description provided."}
                                    </Text>

                                </View>

                                {/* DATE */}
                                <View className="flex-row items-center mb-5">

                                    <Calendar
                                        size={16}
                                        color="#9CA3AF"
                                    />

                                    <Text className="text-gray-500 text-xs ml-2">
                                        {formatDate(r.created_at)}
                                    </Text>

                                </View>

                                {/* VIEW BUTTON */}
                                <TouchableOpacity
                                    onPress={() => handleViewReport(r.id)}
                                    activeOpacity={0.8}
                                    className="bg-blue-600 rounded-xl py-3.5 flex-row items-center justify-center"
                                >

                                    <Eye
                                        size={19}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-bold ml-2">
                                        View Report Details
                                    </Text>

                                </TouchableOpacity>

                            </View>
                        );
                    })}

                </View>

            </ScrollView>

        </View>
    );
}
