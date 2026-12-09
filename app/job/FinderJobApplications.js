
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";

import {
  Briefcase,
  CalendarDays,
  MapPin,
  Building2,
  Clock3,
  ChevronRight,
  FileText,
  RefreshCw,
  Search,
  AlertCircle,
  Trash2,
} from "lucide-react-native";

import { useRouter } from "expo-router";

import api from "../Api/axios";
import Toast from "react-native-toast-message";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

export default function FinderJobApplications() {
  const router = useRouter();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);

  const fetchApplications = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      setError("");

      const response = await api.get("/api/my-job-applications");

      setApplications(
        response.data?.applications?.data || []
      );
    } catch (err) {
      console.error(
        "Applications error:",
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
          "Unable to load your applications."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const currencySymbol = (currency) => {
    switch (currency) {
      case "NGN":
        return "₦";
      case "USD":
        return "$";
      case "EUR":
        return "€";
      default:
        return currency || "";
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "accepted":
        return {
          backgroundColor: "#dcfce7",
          color: "#15803d",
          borderColor: "#bbf7d0",
        };

      case "rejected":
        return {
          backgroundColor: "#fee2e2",
          color: "#b91c1c",
          borderColor: "#fecaca",
        };

      case "withdrawn":
        return {
          backgroundColor: "#ffedd5",
          color: "#c2410c",
          borderColor: "#fed7aa",
        };

      case "expired":
        return {
          backgroundColor: "#f3f4f6",
          color: "#4b5563",
          borderColor: "#e5e7eb",
        };

      case "deleted":
        return {
          backgroundColor: "#fef2f2",
          color: "#dc2626",
          borderColor: "#fecaca",
        };

      default:
        return {
          backgroundColor: "#dbeafe",
          color: "#1d4ed8",
          borderColor: "#bfdbfe",
        };
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "accepted":
        return "✓";
      case "rejected":
        return "✕";
      case "withdrawn":
        return "↩";
      case "expired":
        return "⌛";
      case "shortlisted":
        return "⚠";
      default:
        return "•";
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTimeAgo = (date) => {
    if (!date) return "";

    const created = new Date(date);

    if (Number.isNaN(created.getTime())) return "";

    const seconds = Math.floor(
      (Date.now() - created.getTime()) / 1000
    );

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);

    if (days < 30) return `${days}d ago`;

    return formatDate(date);
  };

  const removeMyApplication = (applicationId) => {
    Alert.alert(
      "Remove application",
      "Are you sure you want to remove this application from your list?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => confirmRemove(applicationId),
        },
      ]
    );
  };

  const confirmRemove = async (applicationId) => {
    try {
      setRemovingId(applicationId);

      await api.delete(
        `/api/my-applications/${applicationId}/remove`
      );

      setApplications((prev) =>
        prev.filter(
          (application) => application.id !== applicationId
        )
      );

      Toast.show({
        type: "success",
        text1: "Application removed successfully.",
      });
    } catch (err) {
      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Unable to remove application.",
      });
    } finally {
      setRemovingId(null);
    }
  };

  const filteredApplications = applications.filter(
    (application) => {
      const job = application.job;
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        job?.title?.toLowerCase().includes(searchValue) ||
        job?.company?.name?.toLowerCase().includes(searchValue) ||
        job?.location?.toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "all" ||
        application.status === statusFilter;

      return matchesSearch && matchesStatus;
    }
  );

  const statusOptions = [
    { label: "All Applications", value: "all" },
    { label: "Pending", value: "pending" },
    { label: "Accepted", value: "accepted" },
    { label: "Rejected", value: "rejected" },
    { label: "Withdrawn", value: "withdrawn" },
    { label: "Expired", value: "expired" },
    { label: "Deleted", value: "deleted" },
  ];

  const renderApplication = ({ item: application }) => {
    const job = application.job;

    const logo = job?.company?.logo
      ? job.company.logo.startsWith("http")
        ? job.company.logo
        : `${API_URL}/storage/${job.company.logo}`
      : null;

    const statusStyle = getStatusStyle(application.status);

    const canRemove = [
      "accepted",
      "rejected",
      "reviewed",
      "shortlisted",
    ].includes(application.status);

    return (
      <View className="border border-gray-200 dark:border-gray-700 rounded-2xl mb-5 overflow-hidden bg-white dark:bg-gray-900">
        <View className="p-4">
          {/* COMPANY AND STATUS */}
          <View className="flex-row items-start gap-3">
            <View className="w-14 h-14 rounded-2xl bg-blue-50 border border-gray-200 items-center justify-center overflow-hidden">
              {logo ? (
                <Image
                  source={{ uri: logo }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <Building2 size={24} color="#2563eb" />
              )}
            </View>

            <View className="flex-1 min-w-0">
              <Text
                className="font-bold text-base text-gray-900 dark:text-white"
                numberOfLines={2}
              >
                {job?.title || "Job unavailable"}
              </Text>

              <Text
                className="text-sm text-gray-500 mt-1"
                numberOfLines={1}
              >
                {job?.company?.name || "Company unavailable"}
              </Text>

              {!!job?.company?.company_type && (
                <Text
                  className="text-xs text-gray-500 mt-1"
                  numberOfLines={1}
                >
                  {job.company.company_type}
                </Text>
              )}
            </View>
          </View>

          {/* STATUS AND REMOVE */}
          <View className="flex-row items-center flex-wrap gap-2 mt-4">
            <View
              style={{
                backgroundColor: statusStyle.backgroundColor,
                borderColor: statusStyle.borderColor,
              }}
              className="border rounded-full px-3 py-2 flex-row items-center gap-2"
            >
              <Text style={{ color: statusStyle.color }}>
                {getStatusIcon(application.status)}
              </Text>

              <Text
                style={{ color: statusStyle.color }}
                className="text-xs font-bold"
              >
                {application.status_label || application.status}
              </Text>
            </View>

            {canRemove && (
              <Pressable
                onPress={() =>
                  removeMyApplication(application.id)
                }
                disabled={removingId === application.id}
                className="flex-row items-center gap-1.5 rounded-full bg-red-100 px-3 py-2"
              >
                {removingId === application.id ? (
                  <ActivityIndicator size="small" color="#b91c1c" />
                ) : (
                  <Trash2 size={15} color="#b91c1c" />
                )}

                <Text className="text-xs font-semibold text-red-700">
                  {removingId === application.id
                    ? "Removing"
                    : "Remove"}
                </Text>
              </Pressable>
            )}
          </View>

          {/* JOB DETAILS */}
          {job ? (
            <View className="flex-row flex-wrap mt-4">
              <DetailItem
                icon={<MapPin size={16} color="#6b7280" />}
                label="Location"
                value={job.location || "Not specified"}
              />

              <DetailItem
                icon={<Briefcase size={16} color="#6b7280" />}
                label="Job Type"
                value={job.job_type || "Not specified"}
              />

              <DetailItem
                label="Payment"
                value={`${currencySymbol(job.currency)} ${Number(
                  job.payment || 0
                ).toLocaleString()}`}
              />

              <DetailItem
                icon={<Clock3 size={16} color="#6b7280" />}
                label="Applied"
                value={formatTimeAgo(application.created_at)}
              />
            </View>
          ) : (
            <View className="mt-4 rounded-xl bg-red-50 border border-red-100 p-4">
              <Text className="text-red-700 text-sm">
                This job post has been deleted by the poster.
              </Text>
            </View>
          )}

          {/* FOOTER */}
          <View className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700 gap-4">
            <View className="flex-row items-center gap-2">
              <CalendarDays size={16} color="#6b7280" />

              <Text className="text-sm text-gray-600 dark:text-gray-300">
                Applied {formatDate(application.created_at)}
              </Text>
            </View>

            {job && (
              <Pressable
                onPress={() =>
                  router.push(`/job-finder/${job.id}`)
                }
                className="flex-row items-center justify-center gap-2 bg-blue-600 py-3 rounded-xl"
              >
                <Text className="text-white font-bold">
                  View Job
                </Text>

                <ChevronRight size={18} color="white" />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  };

  // LOADING
  if (loading) {
    return (
      <View className="flex-1 bg-white dark:bg-gray-950 px-4 pt-8">
        <View className="h-8 w-64 rounded-xl bg-gray-200 mb-8" />

        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="h-56 bg-gray-100 dark:bg-gray-800 rounded-3xl mb-4"
          />
        ))}

        <ActivityIndicator
          size="large"
          color="#2563eb"
          className="mt-3"
        />
      </View>
    );
  }

  // ERROR
  if (error) {
    return (
      <View className="flex-1 bg-white dark:bg-gray-950 px-4 pt-8">
        <View className="rounded-3xl border border-red-200 bg-red-50 p-6 items-center">
          <AlertCircle size={40} color="#ef4444" />

          <Text className="text-xl font-bold text-red-700 text-center mt-4">
            Unable to load applications
          </Text>

          <Text className="text-red-600 text-center mt-2">
            {error}
          </Text>

          <Pressable
            onPress={() => fetchApplications()}
            className="mt-5 bg-red-600 px-6 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">
              Try Again
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <FlatList
        data={filteredApplications}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderApplication}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 40,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchApplications(false)}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
        ListHeaderComponent={
          <View>
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-7">
              <View className="flex-row items-center flex-1 gap-3">
                <View className="w-12 h-12 rounded-2xl bg-blue-100 items-center justify-center">
                  <Briefcase size={24} color="#2563eb" />
                </View>

                <View className="flex-1">
                  <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                    My Applications
                  </Text>

                  <Text className="text-xs text-gray-500 mt-1">
                    Track all the jobs you have applied for.
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => fetchApplications(false)}
                disabled={refreshing}
                className="flex-row items-center gap-2 border border-gray-300 dark:border-gray-700 px-3 py-2.5 rounded-xl"
              >
                {refreshing ? (
                  <ActivityIndicator size="small" color="#16a34a" />
                ) : (
                  <RefreshCw size={16} color="#16a34a" />
                )}

                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  Refresh
                </Text>
              </Pressable>
            </View>

            {/* SEARCH */}
            <View className="border border-gray-200 dark:border-gray-700 rounded-3xl p-4 mb-6">
              <View className="flex-row items-center border border-gray-300 dark:border-gray-600 rounded-xl px-3">
                <Search size={19} color="#9ca3af" />

                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search your applications"
                  placeholderTextColor="#9ca3af"
                  className="flex-1 py-3 px-3 text-gray-900 dark:text-white"
                />
              </View>

              {/* STATUS FILTER */}
              <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-4 mb-2">
                Filter by status
              </Text>

              <FlatList
                horizontal
                data={statusOptions}
                keyExtractor={(item) => item.value}
                showsHorizontalScrollIndicator={false}
                renderItem={({ item }) => {
                  const selected = statusFilter === item.value;

                  return (
                    <Pressable
                      onPress={() => setStatusFilter(item.value)}
                      className={`mr-2 px-4 py-2.5 rounded-full border ${
                        selected
                          ? "bg-blue-600 border-blue-600"
                          : "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selected
                            ? "text-white"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>

            {/* COUNT */}
            <Text className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Showing{" "}
              <Text className="font-bold text-gray-900 dark:text-white">
                {filteredApplications.length}
              </Text>{" "}
              application
              {filteredApplications.length !== 1 ? "s" : ""}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View className="border border-gray-200 dark:border-gray-700 rounded-3xl p-8 items-center mt-2">
            <View className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 items-center justify-center mb-5">
              <FileText size={28} color="#9ca3af" />
            </View>

            <Text className="text-xl font-bold text-gray-900 dark:text-white text-center">
              No applications found
            </Text>

            <Text className="text-gray-500 text-center mt-2">
              You haven't submitted any applications matching your search.
            </Text>
          </View>
        }
      />
    </View>
  );
}

function DetailItem({ icon, label, value }) {
  return (
    <View className="w-1/2 p-2">
      <View className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 min-h-24">
        <View className="flex-row items-center gap-2">
          {icon}

          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {label}
          </Text>
        </View>

        <Text
          className="font-bold text-sm text-gray-900 dark:text-white mt-2"
          numberOfLines={2}
        >
          {value || "Not specified"}
        </Text>
      </View>
    </View>
  );
}
