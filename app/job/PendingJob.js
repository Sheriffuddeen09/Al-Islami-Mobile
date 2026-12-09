
import React, {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Modal,
    RefreshControl,
    StatusBar,
    Keyboard,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../Api/axios";
import JobPostDetailsModal from "./JobPostDetailsModal";

export default function PendingJobs() {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    const searchTimeout = useRef(null);
    const initialLoad = useRef(true);

    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const perPage = 10;
    const [total, setTotal] = useState(0);

    const [selectedJob, setSelectedJob] = useState(null);
    const [showDetails, setShowDetails] = useState(false);

    const [approveLoading, setApproveLoading] = useState({});
    const [showDeclineModal, setShowDeclineModal] = useState(false);
    const [declineJobId, setDeclineJobId] = useState(null);
    const [declineReason, setDeclineReason] = useState("");
    const [declineLoading, setDeclineLoading] = useState({});

    // Native notification helper
    const [notification, setNotification] = useState(null);

    const notifySuccess = (message) => {
        setNotification({
            message: message || "Operation successful.",
            type: "success",
        });
    };

    const notifyError = (message) => {
        setNotification({
            message: message || "Something went wrong.",
            type: "error",
        });
    };

    useEffect(() => {
        if (!notification) return;

        const timer = setTimeout(() => {
            setNotification(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [notification]);

    // Search debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const isEmpty = useMemo(() => {
        return !loading && jobs.length === 0;
    }, [loading, jobs]);

    const fetchPendingJobs = async (
        currentPage = page,
        keyword = debouncedSearch,
        showLoader = true
    ) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            setError("");

            const res = await api.get("/api/admin/jobs", {
                params: {
                    page: currentPage,
                    per_page: perPage,
                    search: keyword,
                },
            });

            const response = res.data.jobs;

            setJobs(response.data || []);
            setPage(response.current_page || 1);
            setLastPage(response.last_page || 1);
            setTotal(response.total || 0);
        } catch (err) {
            console.log(err);

            const message =
                err.response?.data?.message ||
                "Unable to load pending jobs.";

            setError(message);
            notifyError(message);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    // Initial load
    useEffect(() => {
        fetchPendingJobs(1, "", true);
    }, []);

    // Search changes
    useEffect(() => {
        if (initialLoad.current) {
            initialLoad.current = false;
            return;
        }

        setPage(1);
        fetchPendingJobs(1, debouncedSearch, true);
    }, [debouncedSearch]);

    // Pagination changes
    useEffect(() => {
        if (page === 1) return;

        fetchPendingJobs(page, debouncedSearch, true);
    }, [page]);

    const refreshCurrentPage = async () => {
        setRefreshing(true);

        await fetchPendingJobs(
            page,
            debouncedSearch,
            false
        );

        notifySuccess("Jobs refreshed.");
    };

    // Approve job
    const approveJob = async (jobId) => {
        try {
            setApproveLoading((prev) => ({
                ...prev,
                [jobId]: true,
            }));

            const res = await api.put(
                `/api/admin/jobs/${jobId}/approve`
            );

            notifySuccess(res.data.message);

            setJobs((prev) =>
                prev.filter((job) => job.id !== jobId)
            );

            setTotal((prev) => Math.max(prev - 1, 0));

            if (jobs.length === 1 && page > 1) {
                setPage((prev) => prev - 1);
            }

            if (selectedJob?.id === jobId) {
                closeJob();
            }
        } catch (err) {
            notifyError(
                err.response?.data?.message ||
                "Unable to approve job."
            );
        } finally {
            setApproveLoading((prev) => ({
                ...prev,
                [jobId]: false,
            }));
        }
    };

    // Decline job
    const declineJob = async () => {
        if (!declineJobId) return;

        if (!declineReason.trim()) {
            notifyError(
                "Please enter a reason for declining this job."
            );
            return;
        }

        const currentDeclineId = declineJobId;

        try {
            setDeclineLoading((prev) => ({
                ...prev,
                [currentDeclineId]: true,
            }));

            const res = await api.put(
                `/api/admin/jobs/${currentDeclineId}/decline`,
                {
                    reason: declineReason.trim(),
                }
            );

            notifySuccess(res.data.message);

            setJobs((prev) =>
                prev.filter(
                    (job) => job.id !== currentDeclineId
                )
            );

            setTotal((prev) => Math.max(prev - 1, 0));

            if (jobs.length === 1 && page > 1) {
                setPage((prev) => prev - 1);
            }

            setShowDeclineModal(false);
            setDeclineJobId(null);
            setDeclineReason("");

            if (selectedJob?.id === currentDeclineId) {
                closeJob();
            }
        } catch (err) {
            notifyError(
                err.response?.data?.message ||
                "Unable to decline job."
            );
        } finally {
            setDeclineLoading((prev) => ({
                ...prev,
                [currentDeclineId]: false,
            }));
        }
    };

    const openJob = (job) => {
        setSelectedJob(job);
        setShowDetails(true);
    };

    const closeJob = () => {
        setSelectedJob(null);
        setShowDetails(false);
    };

    const previousPage = () => {
        if (page > 1) {
            setPage((prev) => prev - 1);
        }
    };

    const nextPage = () => {
        if (page < lastPage) {
            setPage((prev) => prev + 1);
        }
    };

    const goToPage = (pageNumber) => {
        if (
            pageNumber >= 1 &&
            pageNumber <= lastPage &&
            pageNumber !== page
        ) {
            setPage(pageNumber);
        }
    };

    const pageNumbers = useMemo(() => {
        const pages = [];

        let start = Math.max(page - 2, 1);
        let end = Math.min(start + 4, lastPage);

        if (end - start < 4) {
            start = Math.max(end - 4, 1);
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        return pages;
    }, [page, lastPage]);

    const openDeclineModal = (jobId) => {
        setDeclineJobId(jobId);
        setDeclineReason("");
        setShowDeclineModal(true);
    };

    const closeDeclineModal = () => {
        if (declineLoading[declineJobId]) return;

        setShowDeclineModal(false);
        setDeclineJobId(null);
        setDeclineReason("");
    };

    const formatExpiry = (date) => {
        if (!date) return "N/A";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) {
            return "N/A";
        }

        return parsed.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const renderInfoRow = (
        icon,
        text,
        color = "#6b7280"
    ) => (
        <View className="flex-row items-center gap-3">
            {icon}

            <Text className="text-sm text-gray-700 dark:text-gray-300 flex-1">
                {text}
            </Text>
        </View>
    );

    const SkeletonCard = () => (
        <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5">
            <View className="h-6 w-3/4 rounded-lg bg-gray-200 dark:bg-gray-800" />

            <View className="h-4 w-1/2 rounded-lg bg-gray-200 dark:bg-gray-800 mt-4" />

            <View className="gap-4 mt-7">
                {[1, 2, 3, 4, 5].map((item) => (
                    <View
                        key={item}
                        className="h-4 rounded-lg bg-gray-200 dark:bg-gray-800"
                    />
                ))}
            </View>

            <View className="flex-row gap-3 mt-7">
                {[1, 2, 3].map((item) => (
                    <View
                        key={item}
                        className="flex-1 h-11 rounded-xl bg-gray-200 dark:bg-gray-800"
                    />
                ))}
            </View>
        </View>
    );

    return (
        <View className="flex-1 bg-gray-100 dark:bg-black">
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#f3f4f6"
            />

            {/* Notification */}
            {notification && (
                <View
                    className={`absolute top-12 left-4 right-4 z-[200] rounded-xl px-4 py-3 flex-row items-center gap-3 shadow-lg ${
                        notification.type === "success"
                            ? "bg-green-600"
                            : "bg-red-600"
                    }`}
                >
                    <Ionicons
                        name={
                            notification.type === "success"
                                ? "checkmark-circle"
                                : "alert-circle"
                        }
                        size={22}
                        color="#ffffff"
                    />

                    <Text className="text-white font-medium flex-1">
                        {notification.message}
                    </Text>

                    <TouchableOpacity
                        onPress={() => setNotification(null)}
                    >
                        <Ionicons
                            name="close"
                            size={20}
                            color="#ffffff"
                        />
                    </TouchableOpacity>
                </View>
            )}

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingTop: 55,
                    paddingBottom: 40,
                }}
                keyboardShouldPersistTaps="handled"
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refreshCurrentPage}
                    />
                }
            >
                {/* Header */}
                <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5 mb-5">
                    <View className="gap-5">
                        <View>
                            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                                Pending Job Approvals
                            </Text>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                Review and approve newly submitted job postings.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={refreshCurrentPage}
                            disabled={refreshing}
                            className="flex-row items-center justify-center gap-2 bg-blue-600 rounded-xl px-5 py-3"
                        >
                            {refreshing ? (
                                <ActivityIndicator
                                    color="#ffffff"
                                    size="small"
                                />
                            ) : (
                                <Ionicons
                                    name="refresh"
                                    size={20}
                                    color="#ffffff"
                                />
                            )}

                            <Text className="text-white font-semibold">
                                Refresh
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Search */}
                <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 mb-5">
                    <View className="flex-row items-center border border-gray-300 dark:border-gray-700 rounded-xl px-3">
                        <Ionicons
                            name="search"
                            size={20}
                            color="#9ca3af"
                        />

                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Search title, employer, category or location..."
                            placeholderTextColor="#9ca3af"
                            returnKeyType="search"
                            onSubmitEditing={Keyboard.dismiss}
                            className="flex-1 py-3 px-3 text-gray-900 dark:text-white"
                        />

                        {search.length > 0 && (
                            <TouchableOpacity
                                onPress={() => setSearch("")}
                            >
                                <Ionicons
                                    name="close-circle"
                                    size={20}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {/* Error */}
                {!!error && (
                    <View className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 flex-row items-center gap-3">
                        <Ionicons
                            name="alert-circle"
                            size={23}
                            color="#dc2626"
                        />

                        <Text className="text-red-700 flex-1">
                            {error}
                        </Text>

                        <TouchableOpacity
                            onPress={() =>
                                fetchPendingJobs(
                                    page,
                                    debouncedSearch
                                )
                            }
                        >
                            <Text className="text-red-700 font-bold">
                                Retry
                            </Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Loading */}
                {loading && (
                    <View className="gap-5">
                        {[1, 2, 3].map((item) => (
                            <SkeletonCard key={item} />
                        ))}
                    </View>
                )}

                {/* Empty */}
                {isEmpty && (
                    <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 py-16 px-5 items-center">
                        <MaterialCommunityIcons
                            name="briefcase-outline"
                            size={65}
                            color="#d1d5db"
                        />

                        <Text className="text-xl font-bold text-gray-900 dark:text-white mt-5">
                            No Pending Jobs
                        </Text>

                        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                            There are currently no jobs awaiting approval.
                        </Text>
                    </View>
                )}

                {/* Job Cards */}
                {!loading && !isEmpty && (
                    <>
                        <View className="gap-5">
                            {jobs.map((job) => (
                                <View
                                    key={job.id}
                                    className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden"
                                >
                                    {/* Job heading */}
                                    <View className="border-b border-gray-200 dark:border-gray-800 p-4">
                                        <View className="flex-row items-start justify-between gap-3">
                                            <View className="flex-1">
                                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                                    {job.title}
                                                </Text>

                                                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                                    {job.user?.first_name}{" "}
                                                    {job.user?.last_name}
                                                </Text>
                                            </View>

                                            <View className="bg-yellow-100 px-3 py-1 rounded-full">
                                                <Text className="text-xs font-bold text-yellow-700">
                                                    Pending
                                                </Text>
                                            </View>
                                        </View>
                                    </View>

                                    <View className="p-4 gap-4">
                                        {renderInfoRow(
                                            <Ionicons
                                                name="business-outline"
                                                size={19}
                                                color="#2563eb"
                                            />,
                                            job.category?.name ||
                                                "Uncategorized"
                                        )}

                                        {!!job.location &&
                                            renderInfoRow(
                                                <Ionicons
                                                    name="location-outline"
                                                    size={19}
                                                    color="#ef4444"
                                                />,
                                                job.location
                                            )}

                                        {renderInfoRow(
                                            <Ionicons
                                                name="briefcase-outline"
                                                size={19}
                                                color="#16a34a"
                                            />,
                                            job.job_type || "Not specified"
                                        )}

                                        {renderInfoRow(
                                            <Ionicons
                                                name="wallet-outline"
                                                size={19}
                                                color="#6366f1"
                                            />,
                                            `${job.currency || ""} ${Number(
                                                job.payment || 0
                                            ).toLocaleString()}`
                                        )}

                                        {renderInfoRow(
                                            <Ionicons
                                                name="people-outline"
                                                size={19}
                                                color="#9333ea"
                                            />,
                                            `${job.employee_needed || 0} Position(s)`
                                        )}

                                        {renderInfoRow(
                                            <Ionicons
                                                name="calendar-outline"
                                                size={19}
                                                color="#ea580c"
                                            />,
                                            `Expires ${formatExpiry(
                                                job.expire_date
                                            )}`
                                        )}

                                        <Text
                                            numberOfLines={3}
                                            className="text-sm text-gray-600 dark:text-gray-400 leading-6"
                                        >
                                            {job.description}
                                        </Text>

                                        {/* Actions */}
                                        <View className="flex-row gap-2 pt-3">
                                            <TouchableOpacity
                                                onPress={() =>
                                                    openJob(job)
                                                }
                                                className="flex-1 flex-row items-center justify-center gap-1 border border-gray-300 dark:border-gray-700 rounded-xl py-3"
                                            >
                                                <Ionicons
                                                    name="eye-outline"
                                                    size={18}
                                                    color="#6b7280"
                                                />

                                                <Text className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                                    View
                                                </Text>
                                            </TouchableOpacity>

                                            <TouchableOpacity
                                                onPress={() =>
                                                    approveJob(job.id)
                                                }
                                                disabled={
                                                    approveLoading[job.id]
                                                }
                                                className="flex-1 flex-row items-center justify-center gap-1 bg-green-600 rounded-xl py-3"
                                            >
                                                {approveLoading[job.id] ? (
                                                    <ActivityIndicator
                                                        size="small"
                                                        color="#ffffff"
                                                    />
                                                ) : (
                                                    <Ionicons
                                                        name="checkmark-circle-outline"
                                                        size={18}
                                                        color="#ffffff"
                                                    />
                                                )}

                                                <Text className="text-xs font-semibold text-white">
                                                    Approve
                                                </Text>
                                            </TouchableOpacity>

                                            <TouchableOpacity
                                                onPress={() =>
                                                    openDeclineModal(job.id)
                                                }
                                                disabled={
                                                    declineLoading[job.id]
                                                }
                                                className="flex-1 flex-row items-center justify-center gap-1 bg-red-600 rounded-xl py-3"
                                            >
                                                {declineLoading[job.id] ? (
                                                    <ActivityIndicator
                                                        size="small"
                                                        color="#ffffff"
                                                    />
                                                ) : (
                                                    <Ionicons
                                                        name="close-circle-outline"
                                                        size={18}
                                                        color="#ffffff"
                                                    />
                                                )}

                                                <Text className="text-xs font-semibold text-white">
                                                    Decline
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            ))}
                        </View>

                        {/* Pagination */}
                        <View className="mt-8">
                            <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-4">
                                Showing{" "}
                                <Text className="font-bold text-gray-900 dark:text-white">
                                    {jobs.length}
                                </Text>{" "}
                                of{" "}
                                <Text className="font-bold text-gray-900 dark:text-white">
                                    {total}
                                </Text>{" "}
                                pending jobs
                            </Text>

                            <View className="flex-row items-center justify-center flex-wrap gap-2">
                                <TouchableOpacity
                                    onPress={previousPage}
                                    disabled={page === 1}
                                    className={`px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 ${
                                        page === 1
                                            ? "opacity-40"
                                            : ""
                                    }`}
                                >
                                    <Ionicons
                                        name="chevron-back"
                                        size={18}
                                        color="#6b7280"
                                    />
                                </TouchableOpacity>

                                {pageNumbers.map((number) => (
                                    <TouchableOpacity
                                        key={number}
                                        onPress={() =>
                                            goToPage(number)
                                        }
                                        className={`w-10 h-10 rounded-xl items-center justify-center ${
                                            page === number
                                                ? "bg-blue-600"
                                                : "border border-gray-300 dark:border-gray-700"
                                        }`}
                                    >
                                        <Text
                                            className={`font-semibold ${
                                                page === number
                                                    ? "text-white"
                                                    : "text-gray-700 dark:text-gray-300"
                                            }`}
                                        >
                                            {number}
                                        </Text>
                                    </TouchableOpacity>
                                ))}

                                <TouchableOpacity
                                    onPress={nextPage}
                                    disabled={page === lastPage}
                                    className={`px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-700 ${
                                        page === lastPage
                                            ? "opacity-40"
                                            : ""
                                    }`}
                                >
                                    <Ionicons
                                        name="chevron-forward"
                                        size={18}
                                        color="#6b7280"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>
                    </>
                )}
            </ScrollView>

            {/* Job Details */}
            {showDetails && selectedJob && (
                <JobPostDetailsModal
                    job={selectedJob}
                    onClose={closeJob}
                    onApprove={() =>
                        approveJob(selectedJob.id)
                    }
                    onDecline={() =>
                        openDeclineModal(selectedJob.id)
                    }
                    approveLoading={
                        approveLoading[selectedJob.id]
                    }
                    declineLoading={
                        declineLoading[selectedJob.id]
                    }
                />
            )}

            {/* Decline Modal */}
            <Modal
                visible={showDeclineModal}
                transparent
                animationType="fade"
                onRequestClose={closeDeclineModal}
                statusBarTranslucent
            >
                <View className="flex-1 bg-black/60 justify-center px-4">
                    <View className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">

                        {/* Header */}
                        <View className="flex-row items-center justify-between border-b border-gray-200 dark:border-gray-800 px-5 py-5">
                            <View className="flex-1">
                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                    Decline Job
                                </Text>

                                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Please provide a reason for declining this job.
                                </Text>
                            </View>

                            <TouchableOpacity
                                disabled={
                                    declineLoading[declineJobId]
                                }
                                onPress={closeDeclineModal}
                                className="p-2"
                            >
                                <Ionicons
                                    name="close"
                                    size={22}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* Body */}
                        <View className="px-5 py-5">
                            <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                                Reason for declining
                            </Text>

                            <TextInput
                                value={declineReason}
                                onChangeText={setDeclineReason}
                                placeholder="Enter the reason why this job is being declined..."
                                placeholderTextColor="#9ca3af"
                                multiline
                                numberOfLines={6}
                                maxLength={2000}
                                editable={
                                    !declineLoading[declineJobId]
                                }
                                textAlignVertical="top"
                                className="min-h-[140px] border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white"
                            />

                            <View className="flex-row justify-between mt-2">
                                <Text className="text-xs text-gray-500 dark:text-gray-400 flex-1 mr-2">
                                    This reason will be sent to the job creator by email.
                                </Text>

                                <Text className="text-xs text-gray-500">
                                    {declineReason.length}/2000
                                </Text>
                            </View>
                        </View>

                        {/* Footer */}
                        <View className="flex-row gap-3 border-t border-gray-200 dark:border-gray-800 px-5 py-5">
                            <TouchableOpacity
                                onPress={closeDeclineModal}
                                disabled={
                                    declineLoading[declineJobId]
                                }
                                className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 py-3 items-center"
                            >
                                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={declineJob}
                                disabled={
                                    !!declineLoading[declineJobId] ||
                                    !declineReason.trim()
                                }
                                className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl py-3 ${
                                    !declineReason.trim()
                                        ? "bg-red-400"
                                        : "bg-red-600"
                                }`}
                            >
                                {declineLoading[declineJobId] ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />
                                ) : (
                                    <Ionicons
                                        name="close-circle-outline"
                                        size={18}
                                        color="#ffffff"
                                    />
                                )}

                                <Text className="text-sm font-semibold text-white">
                                    {declineLoading[declineJobId]
                                        ? "Declining..."
                                        : "Confirm Decline"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
