
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    SafeAreaView,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";

export default function ReportComment() {

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchReports = useCallback(async (showLoader = true) => {

        if (showLoader) {
            setLoading(true);
        }

        try {

            const res = await api.get("/api/comment/reports");

            setReports(
                Array.isArray(res.data)
                    ? res.data
                    : res.data?.reports || []
            );

        } catch (err) {

            console.error("Failed to load comment reports:", err);

            if (showLoader) {
                setReports([]);
            }

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchReports(false);
    };

    const formatDate = (date) => {

        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleString();
    };

    const getUserName = (user) => {

        if (!user) return "—";

        return `${user.first_name || ""} ${user.last_name || ""}`.trim() || "—";
    };

    /* ================= LOADING ================= */

    if (loading) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950">

                <View className="flex-1 justify-center items-center">

                    <ActivityIndicator
                        size="large"
                        color="#2563EB"
                    />

                    <Text className="text-gray-500 dark:text-gray-400 mt-3">
                        Loading comment reports...
                    </Text>

                </View>

            </SafeAreaView>
        );
    }

    /* ================= MAIN CONTENT ================= */

    return (
        <SafeAreaView className="flex-1 bg-gray-50 dark:bg-gray-950">

            <View className="flex-1">

                {/* HEADER */}
                <View className="px-4 py-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">

                    <View className="flex-row items-center justify-between">

                        <View className="flex-row items-center gap-3">

                            <View className="w-11 h-11 rounded-full bg-blue-100 dark:bg-blue-900 items-center justify-center">

                                <Ionicons
                                    name="chatbox-ellipses"
                                    size={23}
                                    color="#2563EB"
                                />

                            </View>

                            <View>

                                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                                    Comment Reports
                                </Text>

                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {reports.length} report{reports.length !== 1 ? "s" : ""}
                                </Text>

                            </View>

                        </View>

                        <TouchableOpacity
                            onPress={onRefresh}
                            disabled={refreshing}
                            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
                        >

                            {refreshing ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#2563EB"
                                />
                            ) : (
                                <Ionicons
                                    name="refresh"
                                    size={21}
                                    color="#2563EB"
                                />
                            )}

                        </TouchableOpacity>

                    </View>

                </View>

                {/* REPORT LIST */}
                <ScrollView
                    className="flex-1"
                    contentContainerStyle={{
                        padding: 16,
                        flexGrow: 1,
                    }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={["#2563EB"]}
                            tintColor="#2563EB"
                        />
                    }
                >

                    {/* EMPTY STATE */}
                    {reports.length === 0 ? (

                        <View className="flex-1 justify-center items-center py-16">

                            <View className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-800 items-center justify-center mb-4">

                                <Ionicons
                                    name="chatbox-ellipses-outline"
                                    size={38}
                                    color="#9CA3AF"
                                />

                            </View>

                            <Text className="text-lg font-semibold text-gray-800 dark:text-white">
                                No reports found
                            </Text>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
                                There are currently no reported comments or replies.
                            </Text>

                            <TouchableOpacity
                                onPress={() => fetchReports()}
                                className="bg-blue-600 px-5 py-3 rounded-lg mt-5"
                            >

                                <Text className="text-white font-semibold">
                                    Refresh
                                </Text>

                            </TouchableOpacity>

                        </View>

                    ) : (

                        <View className="gap-4">

                            {reports.map((r) => (

                                <View
                                    key={r.id}
                                    className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 shadow-sm"
                                >

                                    {/* REPORT HEADER */}
                                    <View className="flex-row justify-between items-center mb-4">

                                        <View className="flex-row items-center gap-2 flex-1">

                                            <View className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-950 items-center justify-center">

                                                <Ionicons
                                                    name="flag"
                                                    size={17}
                                                    color="#EF4444"
                                                />

                                            </View>

                                            <View className="flex-1">

                                                <Text className="text-sm font-bold text-blue-600 dark:text-blue-400">
                                                    {r.reason || "Unknown reason"}
                                                </Text>

                                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Report #{r.id}
                                                </Text>

                                            </View>

                                        </View>

                                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                                            {r.created_at
                                                ? new Date(r.created_at).toLocaleDateString()
                                                : "N/A"}
                                        </Text>

                                    </View>

                                    {/* REPORTER */}
                                    <View className="mb-3">

                                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                            REPORTER
                                        </Text>

                                        <Text className="text-sm text-gray-900 dark:text-gray-200">
                                            {getUserName(r.reporter)}
                                        </Text>

                                    </View>

                                    {/* REPORTED USER */}
                                    <View className="mb-3">

                                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                            REPORTED USER
                                        </Text>

                                        <Text className="text-sm text-gray-900 dark:text-gray-200">
                                            {getUserName(r.reported_user)}
                                        </Text>

                                    </View>

                                    {/* CHAT ID */}
                                    <View className="mb-3">

                                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                            CHAT ID
                                        </Text>

                                        <Text className="text-sm text-gray-900 dark:text-gray-200">
                                            {r.chat_id || "N/A"}
                                        </Text>

                                    </View>

                                    {/* REASON */}
                                    <View className="mb-3">

                                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
                                            REASON
                                        </Text>

                                        <Text className="text-sm font-medium text-blue-600 dark:text-blue-400">
                                            {r.reason || "N/A"}
                                        </Text>

                                    </View>

                                    {/* DESCRIPTION */}
                                    <View className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">

                                        <Text className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                                            DESCRIPTION
                                        </Text>

                                        <Text className="text-sm text-gray-800 dark:text-gray-200 leading-5">
                                            {r.details || "No additional details provided."}
                                        </Text>

                                    </View>

                                    {/* FULL DATE */}
                                    <View className="flex-row items-center mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">

                                        <Ionicons
                                            name="time-outline"
                                            size={15}
                                            color="#9CA3AF"
                                        />

                                        <Text className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                                            {formatDate(r.created_at)}
                                        </Text>

                                    </View>

                                </View>

                            ))}

                        </View>

                    )}

                </ScrollView>

            </View>

        </SafeAreaView>
    );
}
