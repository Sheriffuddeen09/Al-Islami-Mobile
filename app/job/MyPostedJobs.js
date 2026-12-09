
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Modal,
    Alert,
    RefreshControl,
    StatusBar,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../Api/axios";

export default function MyPostedJobs({
    isOpen,
    onClose,
}) {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteJob, setDeleteJob] = useState(null);

    const fetchMyPostedJobs = async () => {
        try {
            setLoading(true);

            const response = await api.get(
                "/api/my-posted-jobs"
            );

            setJobs(
                response.data?.jobs?.data || []
            );
        } catch (error) {
            console.error(
                "Fetch posted jobs error:",
                error
            );

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Unable to load your posted jobs."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchMyPostedJobs();
        }
    }, [isOpen]);

    const handleDelete = async () => {
        if (!deleteJob) return;

        try {
            setDeletingId(deleteJob.id);

            await api.delete(
                `/api/my-posted-jobs/${deleteJob.id}`
            );

            setJobs((prev) =>
                prev.filter(
                    (job) => job.id !== deleteJob.id
                )
            );

            setDeleteJob(null);

            Alert.alert(
                "Success",
                "Job deleted successfully."
            );
        } catch (error) {
            console.error(
                "Delete job error:",
                error
            );

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Unable to delete job."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const formatDate = (date) => {
        if (!date) return "N/A";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "N/A";
        }

        return parsedDate.toLocaleDateString(
            "en-US",
            {
                year: "numeric",
                month: "short",
                day: "numeric",
            }
        );
    };

    const formatPayment = (job) => {
        if (
            job.payment === null ||
            job.payment === undefined
        ) {
            return "Negotiable";
        }

        return `${job.currency || ""} ${Number(
            job.payment
        ).toLocaleString()}`.trim();
    };

    const renderInfoCard = (
        icon,
        label,
        value
    ) => (
        <View className="flex-1 min-w-[45%] rounded-xl bg-gray-100 dark:bg-gray-800/70 p-3">
            <View className="flex-row items-center gap-2">
                {icon}

                <Text className="text-gray-500 dark:text-gray-400 text-xs">
                    {label}
                </Text>
            </View>

            <Text
                className="text-gray-900 dark:text-white font-semibold mt-2"
                numberOfLines={2}
            >
                {value}
            </Text>
        </View>
    );

    if (!isOpen) return null;

    return (
        <>
            <Modal
                visible={isOpen}
                transparent
                animationType="fade"
                onRequestClose={onClose}
                statusBarTranslucent
            >
                <StatusBar
                    backgroundColor="#00000099"
                    barStyle="light-content"
                />

                <View className="flex-1 bg-black/60 justify-center px-3 py-6">
                    <View className="flex-1 max-h-[92%] rounded-3xl overflow-hidden bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800">

                        {/* Header */}
                        <View className="flex-row items-center justify-between px-5 py-5 border-b border-gray-200 dark:border-gray-800">
                            <View className="flex-row items-center flex-1 gap-3">
                                <View className="w-11 h-11 rounded-2xl bg-blue-100 items-center justify-center">
                                    <MaterialCommunityIcons
                                        name="briefcase-outline"
                                        size={24}
                                        color="#2563eb"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xl font-bold text-gray-900 dark:text-white">
                                        My Posted Jobs
                                    </Text>

                                    <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        Manage the jobs you have posted
                                    </Text>
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={onClose}
                                className="w-10 h-10 rounded-xl items-center justify-center bg-gray-100 dark:bg-gray-800"
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Content */}
                        <ScrollView
                            className="flex-1"
                            contentContainerStyle={{
                                padding: 16,
                                paddingBottom: 35,
                            }}
                            showsVerticalScrollIndicator={false}
                            refreshControl={
                                <RefreshControl
                                    refreshing={loading}
                                    onRefresh={fetchMyPostedJobs}
                                />
                            }
                        >
                            {/* Loading */}
                            {loading && jobs.length === 0 && (
                                <View className="gap-4">
                                    {[1, 2, 3].map((item) => (
                                        <View
                                            key={item}
                                            className="rounded-2xl border border-gray-200 dark:border-gray-800 p-5"
                                        >
                                            <View className="h-5 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />

                                            <View className="h-4 w-1/3 rounded bg-gray-200 dark:bg-gray-800 mt-4" />

                                            <View className="flex-row flex-wrap gap-3 mt-6">
                                                {[1, 2, 3, 4].map((i) => (
                                                    <View
                                                        key={i}
                                                        className="h-16 flex-1 min-w-[40%] rounded-xl bg-gray-200 dark:bg-gray-800"
                                                    />
                                                ))}
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}

                            {/* Empty */}
                            {!loading && jobs.length === 0 && (
                                <View className="py-16 items-center">
                                    <View className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 items-center justify-center mb-5">
                                        <MaterialCommunityIcons
                                            name="briefcase-outline"
                                            size={32}
                                            color="#9ca3af"
                                        />
                                    </View>

                                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                        No Posted Jobs
                                    </Text>

                                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                                        You haven't posted any jobs yet.
                                    </Text>

                                    <TouchableOpacity
                                        onPress={fetchMyPostedJobs}
                                        className="mt-5 bg-blue-600 rounded-xl px-5 py-3"
                                    >
                                        <Text className="text-white font-semibold">
                                            Refresh
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Jobs */}
                            {!loading && jobs.length > 0 && (
                                <View className="gap-4">
                                    {jobs.map((job) => (
                                        <View
                                            key={job.id}
                                            className="rounded-2xl border border-gray-200 dark:border-gray-800 p-4"
                                        >
                                            {/* Job heading */}
                                            <View className="flex-row items-start justify-between gap-3">
                                                <View className="flex-1">
                                                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                                        {job.title}
                                                    </Text>

                                                    <View className="flex-row flex-wrap items-center gap-2 mt-3">
                                                        {job.category?.name && (
                                                            <View className="px-3 py-1 rounded-full bg-blue-100">
                                                                <Text className="text-xs font-semibold text-blue-700">
                                                                    {job.category.name}
                                                                </Text>
                                                            </View>
                                                        )}

                                                        {job.job_type && (
                                                            <View className="px-3 py-1 rounded-full border border-gray-300 dark:border-gray-700">
                                                                <Text className="text-xs text-gray-600 dark:text-gray-300">
                                                                    {job.job_type}
                                                                </Text>
                                                            </View>
                                                        )}
                                                    </View>
                                                </View>

                                                {/* Delete */}
                                                <TouchableOpacity
                                                    onPress={() =>
                                                        setDeleteJob(job)
                                                    }
                                                    disabled={
                                                        deletingId === job.id
                                                    }
                                                    className="flex-row items-center gap-2 bg-red-50 dark:bg-red-950/40 px-3 py-2.5 rounded-xl"
                                                >
                                                    {deletingId === job.id ? (
                                                        <ActivityIndicator
                                                            size="small"
                                                            color="#dc2626"
                                                        />
                                                    ) : (
                                                        <Ionicons
                                                            name="trash-outline"
                                                            size={17}
                                                            color="#dc2626"
                                                        />
                                                    )}

                                                    <Text className="text-red-600 font-semibold text-sm">
                                                        Delete
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>

                                            {/* Information */}
                                            <View className="flex-row flex-wrap gap-3 mt-5">
                                                {renderInfoCard(
                                                    <Ionicons
                                                        name="cash-outline"
                                                        size={16}
                                                        color="#6b7280"
                                                    />,
                                                    "Payment",
                                                    formatPayment(job)
                                                )}

                                                {renderInfoCard(
                                                    <Ionicons
                                                        name="location-outline"
                                                        size={16}
                                                        color="#6b7280"
                                                    />,
                                                    "Location",
                                                    job.location ||
                                                        "Not specified"
                                                )}

                                                {renderInfoCard(
                                                    <Ionicons
                                                        name="people-outline"
                                                        size={16}
                                                        color="#6b7280"
                                                    />,
                                                    "Applicants",
                                                    String(
                                                        job.applications_count ??
                                                            job.application_count ??
                                                            0
                                                    )
                                                )}

                                                {renderInfoCard(
                                                    <Ionicons
                                                        name="calendar-outline"
                                                        size={16}
                                                        color="#6b7280"
                                                    />,
                                                    "Expires",
                                                    formatDate(
                                                        job.expire_date
                                                    )
                                                )}
                                            </View>

                                            {/* Footer */}
                                            <View className="flex-row flex-wrap items-center gap-x-5 gap-y-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                                                <View className="flex-row items-center gap-1.5">
                                                    <Ionicons
                                                        name="time-outline"
                                                        size={15}
                                                        color="#9ca3af"
                                                    />

                                                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                                                        Posted{" "}
                                                        {formatDate(
                                                            job.created_at
                                                        )}
                                                    </Text>
                                                </View>

                                                <View className="flex-row items-center gap-1.5">
                                                    <Ionicons
                                                        name="eye-outline"
                                                        size={15}
                                                        color="#9ca3af"
                                                    />

                                                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                                                        {job.views || 0} views
                                                    </Text>
                                                </View>
                                            </View>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal
                visible={!!deleteJob}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    if (!deletingId) {
                        setDeleteJob(null);
                    }
                }}
                statusBarTranslucent
            >
                <View className="flex-1 bg-black/60 justify-center px-5">
                    <View className="rounded-3xl p-6 bg-white dark:bg-gray-950 border border-gray-200 dark:border-gray-800">

                        <View className="w-12 h-12 rounded-2xl bg-red-100 items-center justify-center mb-5">
                            <Ionicons
                                name="warning-outline"
                                size={25}
                                color="#dc2626"
                            />
                        </View>

                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                            Delete this job?
                        </Text>

                        <Text className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-400">
                            Are you sure you want to delete{" "}
                            <Text className="font-bold text-gray-900 dark:text-white">
                                {deleteJob?.title}
                            </Text>
                            ?
                            {"\n\n"}
                            Applicants will still be able to see their application history, but the job will no longer be available.
                        </Text>

                        <View className="flex-row gap-3 mt-7">
                            <TouchableOpacity
                                onPress={() =>
                                    setDeleteJob(null)
                                }
                                disabled={!!deletingId}
                                className="flex-1 border border-gray-300 dark:border-gray-700 rounded-xl py-3 items-center"
                            >
                                <Text className="font-semibold text-gray-700 dark:text-gray-200">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={handleDelete}
                                disabled={
                                    deletingId === deleteJob?.id
                                }
                                className="flex-1 bg-red-600 rounded-xl py-3 flex-row items-center justify-center gap-2"
                            >
                                {deletingId === deleteJob?.id ? (
                                    <>
                                        <ActivityIndicator
                                            size="small"
                                            color="#ffffff"
                                        />

                                        <Text className="text-white font-semibold">
                                            Deleting
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <Ionicons
                                            name="trash-outline"
                                            size={18}
                                            color="#ffffff"
                                        />

                                        <Text className="text-white font-semibold">
                                            Delete Job
                                        </Text>
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </>
    );
}
