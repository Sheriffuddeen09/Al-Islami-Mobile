
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from "react-native";

import {
    FileText,
    User,
    Users,
    Video,
    Calendar,
    AlertCircle,
    RefreshCw,
} from "lucide-react-native";

import api from "../Api/axios";

export default function ReportList() {

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");


    // --------------------------------
    // FETCH REPORTS
    // --------------------------------

    const fetchReports = useCallback(async (isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            setError("");

            const res = await api.get("/api/reports");

            setReports(Array.isArray(res.data) ? res.data : []);

        } catch (err) {

            console.error(
                "FETCH REPORTS ERROR:",
                err.response?.data || err.message
            );

            setError("Failed to load reports");

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    useEffect(() => {
        fetchReports();
    }, [fetchReports]);


    const onRefresh = () => {
        fetchReports(true);
    };


    // --------------------------------
    // FORMAT DATE
    // --------------------------------

    const formatDate = (date) => {

        if (!date) return "Unknown date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Unknown date";
        }

        return parsedDate.toLocaleString();

    };


    // --------------------------------
    // USER NAME
    // --------------------------------

    const getUserName = (user) => {

        if (!user) return "—";

        const name = [
            user.first_name,
            user.last_name,
        ].filter(Boolean).join(" ");

        return name || "—";

    };


    // --------------------------------
    // REPORT CARD
    // --------------------------------

    const renderReport = (r) => (

        <View
            key={r.id}
            className="mb-4 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
        >

            {/* CARD HEADER */}

            <View className="flex-row items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-4">

                <View className="flex-1 flex-row items-center">

                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-100">

                        <FileText
                            size={20}
                            color="#2563eb"
                        />

                    </View>

                    <View className="ml-3 flex-1">

                        <Text className="text-xs text-gray-500">
                            Report Category
                        </Text>

                        <Text
                            className="mt-1 text-base font-bold text-blue-600"
                            numberOfLines={2}
                        >
                            {r.category || "Uncategorized"}
                        </Text>

                    </View>

                </View>

                <View className="ml-2 items-end">

                    <Calendar
                        size={15}
                        color="#9ca3af"
                    />

                    <Text className="mt-1 text-xs text-gray-400">
                        {formatDate(r.created_at)}
                    </Text>

                </View>

            </View>


            {/* CARD BODY */}

            <View className="p-4">

                {/* REPORTER */}

                <View className="mb-4 flex-row items-start">

                    <User
                        size={17}
                        color="#6b7280"
                    />

                    <View className="ml-3 flex-1">

                        <Text className="text-xs font-medium text-gray-500">
                            Reporter
                        </Text>

                        <Text className="mt-1 text-sm font-semibold text-gray-800">
                            {getUserName(r.reporter)}
                        </Text>

                    </View>

                </View>


                {/* REPORTED USER */}

                <View className="mb-4 flex-row items-start">

                    <Users
                        size={17}
                        color="#6b7280"
                    />

                    <View className="ml-3 flex-1">

                        <Text className="text-xs font-medium text-gray-500">
                            Reported User
                        </Text>

                        <Text className="mt-1 text-sm font-semibold text-gray-800">
                            {getUserName(r.reported_user)}
                        </Text>

                    </View>

                </View>


                {/* VIDEO */}

                <View className="mb-4 flex-row items-start">

                    <Video
                        size={17}
                        color="#6b7280"
                    />

                    <View className="ml-3 flex-1">

                        <Text className="text-xs font-medium text-gray-500">
                            Video
                        </Text>

                        <Text className="mt-1 text-sm font-semibold text-gray-800">
                            {r.video?.video_id || r.video_id || "N/A"}
                        </Text>

                    </View>

                </View>


                {/* DESCRIPTION */}

                <View className="rounded-xl bg-gray-50 p-3">

                    <Text className="mb-2 text-xs font-semibold text-gray-500">
                        Description
                    </Text>

                    <Text className="text-sm leading-6 text-gray-700">
                        {r.description || "No description provided."}
                    </Text>

                </View>


                {/* REPORT ID */}

                <View className="mt-3 flex-row items-center justify-between">

                    <Text className="text-xs text-gray-400">
                        Report ID: #{r.id}
                    </Text>

                    <View className="rounded-full bg-red-50 px-3 py-1">

                        <Text className="text-xs font-semibold text-red-600">
                            Reported
                        </Text>

                    </View>

                </View>

            </View>

        </View>

    );


    // --------------------------------
    // LOADING
    // --------------------------------

    if (loading) {

        return (
            <View className="flex-1 items-center justify-center bg-gray-50">

                <ActivityIndicator
                    size="large"
                    color="#2563eb"
                />

                <Text className="mt-3 text-sm text-gray-500">
                    Loading reports...
                </Text>

            </View>
        );

    }


    // --------------------------------
    // ERROR
    // --------------------------------

    if (error && !reports.length) {

        return (
            <View className="flex-1 items-center justify-center bg-gray-50 px-6">

                <AlertCircle
                    size={45}
                    color="#dc2626"
                />

                <Text className="mt-4 text-center text-base font-semibold text-red-600">
                    {error}
                </Text>

                <TouchableOpacity
                    onPress={() => fetchReports()}
                    className="mt-5 flex-row items-center rounded-xl bg-blue-600 px-5 py-3"
                    activeOpacity={0.8}
                >

                    <RefreshCw
                        size={17}
                        color="#ffffff"
                    />

                    <Text className="ml-2 font-semibold text-white">
                        Try Again
                    </Text>

                </TouchableOpacity>

            </View>
        );

    }


    // --------------------------------
    // MAIN UI
    // --------------------------------

    return (

        <View className="flex-1 bg-gray-50">

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 24,
                    paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#2563eb"]}
                        tintColor="#2563eb"
                    />
                }
            >

                {/* PAGE HEADER */}

                <View className="mb-7 mt-5">

                    <View className="flex-row items-center justify-center">

                        <View className="h-11 w-11 items-center justify-center rounded-xl bg-blue-100">

                            <FileText
                                size={23}
                                color="#2563eb"
                            />

                        </View>

                        <Text className="ml-3 text-2xl font-bold text-gray-800">
                            Reported Content
                        </Text>

                    </View>

                    <Text className="mt-2 text-center text-sm text-gray-500">
                        Review reports submitted by users
                    </Text>

                    <View className="mt-5 flex-row items-center justify-between rounded-xl border border-gray-200 bg-white p-4">

                        <View>

                            <Text className="text-sm text-gray-500">
                                Total Reports
                            </Text>

                            <Text className="mt-1 text-2xl font-bold text-gray-800">
                                {reports.length}
                            </Text>

                        </View>

                        <View className="h-11 w-11 items-center justify-center rounded-xl bg-blue-50">

                            <FileText
                                size={23}
                                color="#2563eb"
                            />

                        </View>

                    </View>

                </View>


                {/* ERROR WITH EXISTING DATA */}

                {error ? (

                    <View className="mb-4 rounded-xl bg-red-50 p-3">

                        <Text className="text-sm text-red-600">
                            {error}. Pull down to try again.
                        </Text>

                    </View>

                ) : null}


                {/* EMPTY STATE */}

                {!reports.length ? (

                    <View className="items-center justify-center rounded-2xl border border-gray-200 bg-white px-5 py-12">

                        <FileText
                            size={45}
                            color="#9ca3af"
                        />

                        <Text className="mt-4 text-lg font-bold text-gray-700">
                            No reports found
                        </Text>

                        <Text className="mt-2 text-center text-sm text-gray-500">
                            There are currently no reported videos.
                        </Text>

                        <TouchableOpacity
                            onPress={onRefresh}
                            disabled={refreshing}
                            className="mt-5 rounded-xl bg-blue-600 px-5 py-3"
                        >

                            <Text className="font-semibold text-white">
                                Refresh Reports
                            </Text>

                        </TouchableOpacity>

                    </View>

                ) : (

                    reports.map(renderReport)

                )}

            </ScrollView>

        </View>

    );

}
