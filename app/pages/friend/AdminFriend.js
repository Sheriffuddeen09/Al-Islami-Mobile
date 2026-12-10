
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import SidebarLeft from "./SidebarLeft";
import AdminFriendCard from "./AdminFriendCard";

export default function AdminFriend({
    admins = [],
    setAdmins,
    incomingRequests = [],
    setIncomingRequests,
    jobProfile,
    setJobProfile,
    show,
    setShow,
    fetchJobProfile,
    showSuccessModal,
    setShowSuccessModal,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    handleVideoClick,
    videoCount,
    loading,
    loadingAdminIncomingRequests,
    handlePostCreated,
}) {
    const navigation = useNavigation();

    const [requestStatus, setRequestStatus] = useState({});
    const [notification, setNotification] = useState(null);
    const [loadingId, setLoadingId] = useState(null);
    const [myRequests, setMyRequests] = useState([]);
    const [loadingAction, setLoadingAction] = useState(null);

    const [visibleMyRequests, setVisibleMyRequests] = useState(2);
    const [visibleIncomingRequests, setVisibleIncomingRequests] = useState(2);

    const [showSeeLess, setShowSeeLess] = useState(false);
    const [showIncomingSeeLess, setShowIncomingSeeLess] = useState(false);

    const [loadingMyRequests, setLoadingMyRequests] = useState(true);

    // Avatar colors
    const colors = [
        "bg-red-400",
        "bg-blue-400",
        "bg-green-400",
        "bg-purple-400",
        "bg-pink-400",
        "bg-yellow-400",
        "bg-orange-400",
        "bg-indigo-400",
        "bg-teal-400",
        "bg-cyan-400",
        "bg-emerald-400",
        "bg-lime-400",
        "bg-amber-400",
        "bg-rose-400",
        "bg-fuchsia-400",
        "bg-violet-400",
        "bg-sky-400",
        "bg-slate-400",
        "bg-gray-400",
        "bg-zinc-400",
        "bg-stone-400",
        "bg-neutral-400",
        "bg-red-500",
        "bg-blue-500",
    ];

    const colorValues = [
        "#f87171",
        "#60a5fa",
        "#4ade80",
        "#c084fc",
        "#f472b6",
        "#facc15",
        "#fb923c",
        "#818cf8",
        "#2dd4bf",
        "#22d3ee",
        "#34d399",
        "#a3e635",
        "#fbbf24",
        "#fb7185",
        "#e879f9",
        "#a78bfa",
        "#38bdf8",
        "#94a3b8",
        "#9ca3af",
        "#a1a1aa",
        "#a8a29e",
        "#a3a3a3",
        "#ef4444",
        "#3b82f6",
    ];

    const getColor = (name = "") => {
        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    };

    const getColorValue = (name = "") => {
        const index = name.charCodeAt(0) % colorValues.length;
        return colorValues[index];
    };

    const getInitial = (name) => {
        if (!name) return "?";
        return name.charAt(0).toUpperCase();
    };

    // Navigate to a user's profile
    const openProfile = (userId) => {
        if (!userId) return;

        navigation.navigate("UserProfile", {
            userId,
        });
    };

    // Respond to incoming friend requests
    const respond = async (id, action) => {
        if (loadingAction) return;

        setLoadingAction({ id, action });

        try {
            await api.post(`/api/admin-friend/respond/${id}`, {
                action,
            });

            // Remove request immediately
            setIncomingRequests((prev) =>
                prev.filter((request) => request.id !== id)
            );

            AlertMessage(
                "Success",
                `Request ${action}`
            );
        } catch (error) {
            console.error("Failed to respond:", error);

            AlertMessage(
                "Error",
                error.response?.data?.message ||
                    "Something went wrong!"
            );
        } finally {
            setLoadingAction(null);
        }
    };

    // Fetch your outgoing friend requests
    const fetchMyRequests = useCallback(async () => {
        setLoadingMyRequests(true);

        try {
            const res = await api.get("/api/admin-friend/my-requests");

            setMyRequests(res.data.requests || []);
        } catch (error) {
            console.error(
                "Error fetching pending requests:",
                error
            );
        } finally {
            setLoadingMyRequests(false);
        }
    }, []);

    useEffect(() => {
        fetchMyRequests();
    }, [fetchMyRequests]);

    // Reset outgoing request visibility
    useEffect(() => {
        setShowSeeLess(false);
        setVisibleMyRequests(2);
    }, [myRequests.length]);

    // Reset incoming request visibility
    useEffect(() => {
        setShowIncomingSeeLess(false);
        setVisibleIncomingRequests(2);
    }, [incomingRequests.length]);

    // Loading screen
    if (loading) {
        return (
            <View className="flex-1 bg-gray-50 dark:bg-gray-950 p-4 pt-10">
                <View className="animate-pulse">
                    {[1, 2, 3, 4].map((item) => (
                        <View
                            key={item}
                            className="bg-white dark:bg-gray-900 p-4 rounded-xl mb-4"
                        >
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center gap-3">
                                    <View className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700" />

                                    <View className="gap-3">
                                        <View className="h-4 w-36 rounded bg-gray-200 dark:bg-gray-700" />
                                        <View className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
                                    </View>
                                </View>

                                <View className="gap-2">
                                    <View className="h-9 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                                    <View className="h-9 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                                </View>
                            </View>
                        </View>
                    ))}
                </View>
            </View>
        );
    }

    // Outgoing request list
    const renderMyRequests = () => (
        <View className="w-full mt-2">
            {loadingMyRequests ? (
                <RequestSkeleton count={1} />
            ) : (
                <>
                    {myRequests
                        .slice(0, visibleMyRequests)
                        .map((req) => (
                            <View
                                key={req.id}
                                className="flex-row items-center justify-between flex-wrap bg-white dark:bg-gray-900 p-4 rounded-xl mb-4 border border-green-300"
                            >
                                <View className="flex-row items-center gap-3 flex-1">
                                    <View
                                        style={{
                                            backgroundColor: getColorValue(
                                                req.admin?.first_name
                                            ),
                                        }}
                                        className="w-16 h-16 rounded-full items-center justify-center"
                                    >
                                        <Text className="text-white text-3xl font-bold">
                                            {getInitial(
                                                req.admin?.first_name
                                            )}
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="font-semibold text-black dark:text-white">
                                            {req.admin?.first_name}{" "}
                                            {req.admin?.last_name}
                                        </Text>

                                        <View className="self-start mt-2 bg-gray-800 px-3 py-1 rounded-md">
                                            <Text className="text-white text-xs font-bold">
                                                Pending request
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                <TouchableOpacity
                                    onPress={() =>
                                        openProfile(req.admin?.id)
                                    }
                                    activeOpacity={0.8}
                                    className="px-4 py-3 mt-3 bg-blue-600 rounded-lg"
                                >
                                    <Text className="text-white font-semibold text-sm">
                                        View Profile
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        ))}

                    {myRequests.length > 2 && (
                        <TouchableOpacity
                            onPress={() => {
                                if (!showSeeLess) {
                                    const next = visibleMyRequests + 2;

                                    if (next >= myRequests.length) {
                                        setVisibleMyRequests(
                                            myRequests.length
                                        );
                                        setShowSeeLess(true);
                                    } else {
                                        setVisibleMyRequests(next);
                                    }
                                } else {
                                    setVisibleMyRequests(2);
                                    setShowSeeLess(false);
                                }
                            }}
                            className="self-end mt-2 mb-6 px-4 py-2"
                        >
                            <Text className="text-blue-700 dark:text-blue-400 font-bold text-sm">
                                {showSeeLess ? "See less" : "See more"}
                            </Text>
                        </TouchableOpacity>
                    )}
                </>
            )}
        </View>
    );

    // Incoming request list
    const renderIncomingRequests = () => (
        <View className="w-full mt-2">
            {loadingAdminIncomingRequests ? (
                <RequestSkeleton count={1} />
            ) : (
                <>
                    {incomingRequests
                        .slice(0, visibleIncomingRequests)
                        .map((req) => {
                            const isAccepting =
                                loadingAction?.id === req.id &&
                                loadingAction?.action === "accepted";

                            const isDeclining =
                                loadingAction?.id === req.id &&
                                loadingAction?.action === "declined";

                            return (
                                <View
                                    key={req.id}
                                    className="bg-white dark:bg-gray-900 p-4 rounded-xl mb-4 border border-green-300"
                                >
                                    <View className="flex-row items-center">
                                        <TouchableOpacity
                                            onPress={() =>
                                                openProfile(
                                                    req.requester?.id
                                                )
                                            }
                                            activeOpacity={0.8}
                                            className="flex-row items-center gap-3 flex-1"
                                        >
                                            <View
                                                style={{
                                                    backgroundColor:
                                                        getColorValue(
                                                            req.requester?.first_name
                                                        ),
                                                }}
                                                className="w-16 h-16 rounded-full items-center justify-center"
                                            >
                                                <Text className="text-white text-3xl font-bold">
                                                    {getInitial(
                                                        req.requester?.first_name
                                                    )}
                                                </Text>
                                            </View>

                                            <View className="flex-1">
                                                <Text className="font-semibold text-base text-black dark:text-white">
                                                    {req.requester?.first_name}{" "}
                                                    {req.requester?.last_name}
                                                </Text>

                                                <Text className="text-sm text-gray-500 mt-1">
                                                    sent you a request
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    </View>

                                    <View className="flex-row justify-end gap-2 mt-4">
                                        {/* Accept */}
                                        <TouchableOpacity
                                            onPress={() =>
                                                respond(req.id, "accepted")
                                            }
                                            disabled={
                                                !!loadingAction
                                            }
                                            activeOpacity={0.8}
                                            className="flex-row items-center justify-center px-4 py-3 bg-green-600 rounded-lg flex-1 disabled:opacity-50"
                                        >
                                            {isAccepting ? (
                                                <ActivityIndicator
                                                    size="small"
                                                    color="#ffffff"
                                                />
                                            ) : (
                                                <Text className="text-white font-semibold text-sm">
                                                    Accept
                                                </Text>
                                            )}
                                        </TouchableOpacity>

                                        {/* Decline */}
                                        <TouchableOpacity
                                            onPress={() =>
                                                respond(req.id, "declined")
                                            }
                                            disabled={
                                                !!loadingAction
                                            }
                                            activeOpacity={0.8}
                                            className="flex-row items-center justify-center px-4 py-3 bg-red-600 rounded-lg flex-1 disabled:opacity-50"
                                        >
                                            {isDeclining ? (
                                                <ActivityIndicator
                                                    size="small"
                                                    color="#ffffff"
                                                />
                                            ) : (
                                                <Text className="text-white font-semibold text-sm">
                                                    Decline
                                                </Text>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            );
                        })}

                    {incomingRequests.length > 2 && (
                        <TouchableOpacity
                            onPress={() => {
                                if (!showIncomingSeeLess) {
                                    const next =
                                        visibleIncomingRequests + 2;

                                    if (
                                        next >= incomingRequests.length
                                    ) {
                                        setVisibleIncomingRequests(
                                            incomingRequests.length
                                        );
                                        setShowIncomingSeeLess(true);
                                    } else {
                                        setVisibleIncomingRequests(next);
                                    }
                                } else {
                                    setVisibleIncomingRequests(2);
                                    setShowIncomingSeeLess(false);
                                }
                            }}
                            className="self-end mt-2 mb-6 px-4 py-2"
                        >
                            <Text className="text-blue-700 dark:text-blue-400 font-semibold">
                                {showIncomingSeeLess
                                    ? "See less"
                                    : "See more"}
                            </Text>
                        </TouchableOpacity>
                    )}
                </>
            )}
        </View>
    );

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            {/* Sidebar */}
            <SidebarLeft
                jobProfile={jobProfile}
                setJobProfile={setJobProfile}
                fetchJobProfile={fetchJobProfile}
                handlePostCreated={handlePostCreated}
                show={show}
                setShow={setShow}
                showSuccessModal={showSuccessModal}
                setShowSuccessModal={setShowSuccessModal}
                showAdvertisement={showAdvertisement}
                setShowAdvertisement={setShowAdvertisement}
                showJobCreate={showJobCreate}
                setShowJobCreate={setShowJobCreate}
                handleVideoClick={handleVideoClick}
                videoCount={videoCount}
            />

            {/* Main content */}
            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={loadingMyRequests}
                        onRefresh={fetchMyRequests}
                    />
                }
            >
                {/* Section headings */}
                {myRequests.length === 1 && (
                    <Text className="text-lg font-bold text-black dark:text-white border-b border-gray-300 dark:border-gray-700 pb-3 mb-3">
                        Pending Friend
                    </Text>
                )}

                {incomingRequests.length === 1 && (
                    <Text className="text-lg font-bold text-black dark:text-white border-b border-gray-300 dark:border-gray-700 pb-3 mb-3">
                        Friend Request
                    </Text>
                )}

                {/* Incoming requests */}
                {renderIncomingRequests()}

                {/* My outgoing requests */}
                {renderMyRequests()}

                {/* Suggested admins */}
                <View className="mt-5 mb-4 border-b-2 border-blue-800 pb-3">
                    <Text className="text-lg font-bold text-black dark:text-white">
                        Friend You May Know
                    </Text>
                </View>

                {admins.length > 0 ? (
                    <View className="flex-row flex-wrap justify-between">
                        {admins.map((admin) => (
                            <View
                                key={admin.id}
                                className="w-full mb-4"
                            >
                                <AdminFriendCard
                                    admin={admin}
                                    getColor={getColor}
                                    getInitial={getInitial}
                                    loadingId={loadingId}
                                    notification={notification}
                                    setLoadingId={setLoadingId}
                                    setRequestStatus={setRequestStatus}
                                    requestStatus={requestStatus}
                                    setAdmins={setAdmins}
                                    fetchMyRequests={fetchMyRequests}
                                />
                            </View>
                        ))}
                    </View>
                ) : (
                    <View className="items-center py-10">
                        <Ionicons
                            name="people-outline"
                            size={42}
                            color="#9ca3af"
                        />

                        <Text className="text-lg font-bold text-gray-500 dark:text-gray-400 mt-3 text-center">
                            No Friend Available
                        </Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

// Native replacement for toast notifications
function AlertMessage(title, message) {
    Alert.alert(title, message);
}

// Loading skeleton
const RequestSkeleton = ({ count = 1 }) => {
    return (
        <View>
            {Array.from({ length: count }).map((_, index) => (
                <View
                    key={index}
                    className="flex-row items-center gap-3 p-4 mb-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                >
                    <View className="w-14 h-14 rounded-full bg-gray-200 dark:bg-gray-700" />

                    <View className="flex-1 gap-2">
                        <View className="h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
                        <View className="h-3 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
                    </View>

                    <View className="w-16 h-8 rounded-md bg-gray-200 dark:bg-gray-700" />
                </View>
            ))}
        </View>
    );
};
