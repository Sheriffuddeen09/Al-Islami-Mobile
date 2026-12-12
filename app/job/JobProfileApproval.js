
import { useCallback, useEffect, useState } from "react";

import {
    ActivityIndicator,
    Modal,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    Check,
    Eye,
    X
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../Api/axios";
import JobProfileDetailsModal from "./JobProfileDetailsModal";

export default function JobProfileApproval() {
    const [profiles, setProfiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [selectedProfile, setSelectedProfile] = useState(null);

    const [approveLoading, setApproveLoading] = useState(null);
    const [declineLoading, setDeclineLoading] = useState(null);

    const showSuccess = (message) => {
            Toast.show({
              type: "success",
              text1: message,
            });
          };

    const fetchProfiles = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const res = await api.get("/api/admin/job-pending");

            setProfiles(Array.isArray(res.data) ? res.data : []);
        } catch (error) {
            console.error("Fetch profiles error:", error);
            showSuccess.error("Unable to fetch profiles.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchProfiles();
    }, [fetchProfiles]);

    const removeProfile = (id) => {
        setProfiles((prev) =>
            prev.filter(
                (profile) => Number(profile.id) !== Number(id)
            )
        );

        if (Number(selectedProfile?.id) === Number(id)) {
            setSelectedProfile(null);
        }
    };

    const approveProfile = async (id) => {
        setApproveLoading(id);

        try {
            await api.post(`/api/admin/job-profiles/${id}/approve`);

            removeProfile(id);
            showSuccess.success("Profile approved.");
        } catch (error) {
            console.error("Approve profile error:", error);
            showSuccess.error("Unable to approve profile.");
        } finally {
            setApproveLoading(null);
        }
    };

    const declineProfile = async (id) => {
        setDeclineLoading(id);

        try {
            await api.post(`/api/admin/job-profiles/${id}/decline`);

            removeProfile(id);
            showSuccess.success("Profile declined.");
        } catch (error) {
            console.error("Decline profile error:", error);
            showSuccess.error("Unable to decline profile.");
        } finally {
            setDeclineLoading(null);
        }
    };

    const badgeStyle = (status) => {
        switch (status) {
            case "approved":
                return "bg-green-100 text-green-700";

            case "declined":
                return "bg-red-100 text-red-700";

            default:
                return "bg-yellow-100 text-yellow-700";
        }
    };

    const renderSkeleton = () => (
        <View className="gap-5">
            {[1, 2, 3, 4, 5, 6].map((item) => (
                <View
                    key={item}
                    className="bg-white rounded-2xl border border-gray-200 p-5"
                >
                    <View className="flex-row justify-between items-start">
                        <View className="flex-1 gap-3">
                            <View className="h-6 w-40 bg-gray-200 rounded" />
                            <View className="h-4 w-48 bg-gray-200 rounded" />
                        </View>

                        <View className="h-8 w-20 bg-gray-200 rounded-full" />
                    </View>

                    <View className="mt-5 gap-3">
                        <View className="h-4 w-28 bg-gray-200 rounded" />
                        <View className="h-4 w-44 bg-gray-200 rounded" />
                    </View>

                    <View className="flex-row gap-3 mt-6">
                        <View className="h-10 w-20 bg-gray-200 rounded-lg" />
                        <View className="h-10 w-24 bg-gray-200 rounded-lg" />
                        <View className="h-10 w-24 bg-gray-200 rounded-lg" />
                    </View>
                </View>
            ))}
        </View>
    );

    const renderProfile = (profile) => {
        const isApproving = approveLoading === profile.id;
        const isDeclining = declineLoading === profile.id;
        const isBusy = isApproving || isDeclining;

        const displayName =
            profile.type === "creator"
                ? profile.company_name
                : profile.full_name;

        return (
            <View
                key={profile.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5"
            >
                {/* Profile header */}
                <View className="flex-row justify-between items-start gap-3">
                    <View className="flex-1">
                        <Text className="text-lg font-bold text-gray-900">
                            {displayName || "Unnamed Profile"}
                        </Text>

                        <Text className="text-sm text-gray-500 mt-1">
                            {profile.user?.email || "No email provided"}
                        </Text>
                    </View>

                    <View
                        className={`px-3 py-2 rounded-xl ${badgeStyle(
                            profile.status
                        )}`}
                    >
                        <Text className="text-xs font-bold capitalize">
                            {profile.status || "pending"}
                        </Text>
                    </View>
                </View>

                {/* Profile information */}
                <View className="mt-5 gap-3">
                    <View className="flex-row">
                        <Text className="text-gray-700 font-semibold">
                            Type:{" "}
                        </Text>

                        <Text className="text-gray-600 capitalize flex-1">
                            {profile.type || "Not specified"}
                        </Text>
                    </View>

                    <View className="flex-row">
                        <Text className="text-gray-700 font-semibold">
                            Location:{" "}
                        </Text>

                        <Text className="text-gray-600 flex-1">
                            {profile.company_location ||
                                profile.location ||
                                "Not specified"}
                        </Text>
                    </View>
                </View>

                {/* Actions */}
                <View className="flex-row flex-wrap gap-2 mt-6">
                    <TouchableOpacity
                        onPress={() => setSelectedProfile(profile)}
                        activeOpacity={0.8}
                        className="flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600"
                    >
                        <Eye size={18} color="#FFFFFF" />

                        <Text className="text-white font-semibold text-sm">
                            View
                        </Text>
                    </TouchableOpacity>

                    {profile.status !== "approved" && (
                        <TouchableOpacity
                            disabled={isBusy}
                            onPress={() => approveProfile(profile.id)}
                            activeOpacity={0.8}
                            className={`flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-600 ${
                                isBusy ? "opacity-50" : ""
                            }`}
                        >
                            {isApproving ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            ) : (
                                <Check size={18} color="#FFFFFF" />
                            )}

                            <Text className="text-white font-semibold text-sm">
                                {isApproving ? "Approving" : "Approve"}
                            </Text>
                        </TouchableOpacity>
                    )}

                    {profile.status !== "declined" && (
                        <TouchableOpacity
                            disabled={isBusy}
                            onPress={() => declineProfile(profile.id)}
                            activeOpacity={0.8}
                            className={`flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-600 ${
                                isBusy ? "opacity-50" : ""
                            }`}
                        >
                            {isDeclining ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            ) : (
                                <X size={18} color="#FFFFFF" />
                            )}

                            <Text className="text-white font-semibold text-sm">
                                {isDeclining ? "Declining" : "Decline"}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        );
    };

    return (
        <View className="flex-1 bg-gray-50">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: 14,
                    paddingTop: 60,
                    paddingBottom: 40,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchProfiles(true)}
                    />
                }
            >
                {/* Heading */}
                <View className="mb-6">
                    <Text className="text-2xl font-bold text-gray-900">
                        Job Profile Approval
                    </Text>

                    <Text className="text-sm text-gray-500 mt-2">
                        Review and manage submitted job profiles.
                    </Text>
                </View>

                {/* Loading */}
                {loading ? (
                    renderSkeleton()
                ) : profiles.length === 0 ? (
                    /* Empty state */
                    <View className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 items-center">
                        <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center">
                            <Check size={30} color="#16A34A" />
                        </View>

                        <Text className="text-xl font-bold text-gray-800 mt-5 text-center">
                            No Pending Profiles
                        </Text>

                        <Text className="text-sm text-gray-500 mt-2 text-center leading-6">
                            There are currently no job profiles awaiting approval.
                        </Text>

                        <TouchableOpacity
                            onPress={() => fetchProfiles()}
                            className="bg-blue-600 rounded-xl px-5 py-3 mt-5"
                        >
                            <Text className="text-white font-semibold">
                                Refresh
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    /* Profiles */
                    <View className="gap-5">
                        {profiles.map(renderProfile)}
                    </View>
                )}
            </ScrollView>

            {/* Profile details modal */}
            <Modal
                visible={!!selectedProfile}
                animationType="slide"
                transparent
                onRequestClose={() => setSelectedProfile(null)}
            >
                <View className="flex-1 bg-black/60 justify-center p-3">
                    <View className="bg-white rounded-3xl overflow-hidden max-h-[90%]">
                        <View className="flex-row justify-between items-center px-5 py-4 bg-gray-800">
                            <Text className="text-white font-bold text-lg">
                                Profile Details
                            </Text>

                            <TouchableOpacity
                                onPress={() => setSelectedProfile(null)}
                                className="w-9 h-9 rounded-xl bg-white/20 items-center justify-center"
                            >
                                <X size={20} color="#FFFFFF" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView>
                            {selectedProfile && (
                                <JobProfileDetailsModal
                                    profile={selectedProfile}
                                    onClose={() =>
                                        setSelectedProfile(null)
                                    }
                                />
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
