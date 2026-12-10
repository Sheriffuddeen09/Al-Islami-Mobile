
import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import StudentFriendCard from "./StudentFriendCard";
import SidebarLeft from "./SidebarLeft";

export default function StudentFriend({
    students = [],
    setStudents,
    setIncomingRequests,
    incomingRequests = [],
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
    videoCount,
    handleVideoClick,
    loading,
    loadingStudentIncomingRequests,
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

    // Fetch outgoing friend requests.
    const fetchMyRequests = useCallback(async () => {
        setLoadingMyRequests(true);

        try {
            const res = await api.get("/api/student-friend/my-requests");
            setMyRequests(res.data.requests || []);
        } catch (error) {
            console.error("Error fetching pending requests:", error);
        } finally {
            setLoadingMyRequests(false);
        }
    }, []);

    useEffect(() => {
        fetchMyRequests();
    }, [fetchMyRequests]);

    useEffect(() => {
        setShowSeeLess(false);
        setVisibleMyRequests(2);
    }, [myRequests.length]);

    useEffect(() => {
        setShowIncomingSeeLess(false);
        setVisibleIncomingRequests(2);
    }, [incomingRequests.length]);

    // Respond to incoming requests.
    const respond = async (id, action) => {
        if (loadingAction) return;

        setLoadingAction({ id, action });

        try {
            await api.post(`/api/student-friend/respond/${id}`, {
                action,
            });

            setIncomingRequests((previous) =>
                previous.filter((request) => request.id !== id)
            );

            Alert.alert(
                "Success",
                action === "accepted"
                    ? "Friend request accepted."
                    : "Friend request declined."
            );
        } catch (error) {
            console.error("Failed to respond:", error);
            Alert.alert("Error", "Something went wrong. Please try again.");
        } finally {
            setLoadingAction(null);
        }
    };

    // Navigate to a student's profile.
    const openProfile = (userId) => {
        if (!userId) return;

        navigation.navigate("UserProfile", {
            userId,
        });
    };

    // Avatar colors.
    const avatarColors = [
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
        const index = name
            ? name.charCodeAt(0) % avatarColors.length
            : 0;

        return avatarColors[index];
    };

    const getInitial = (name) => {
        if (!name) return "?";
        return name.charAt(0).toUpperCase();
    };

    // See More / See Less controls.
    const toggleMyRequests = () => {
        if (!showSeeLess) {
            const next = visibleMyRequests + 2;

            if (next >= myRequests.length) {
                setVisibleMyRequests(myRequests.length);
                setShowSeeLess(true);
            } else {
                setVisibleMyRequests(next);
            }
        } else {
            setVisibleMyRequests(2);
            setShowSeeLess(false);
        }
    };

    const toggleIncomingRequests = () => {
        if (!showIncomingSeeLess) {
            const next = visibleIncomingRequests + 2;

            if (next >= incomingRequests.length) {
                setVisibleIncomingRequests(incomingRequests.length);
                setShowIncomingSeeLess(true);
            } else {
                setVisibleIncomingRequests(next);
            }
        } else {
            setVisibleIncomingRequests(2);
            setShowIncomingSeeLess(false);
        }
    };

    // Loading skeleton.
    if (loading) {
        return (
            <View className="flex-1 bg-gray-100 px-4 py-5 dark:bg-gray-950">
                <View className="animate-pulse">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <View
                            key={index}
                            className="mb-4 rounded-xl bg-white p-4 dark:bg-gray-900"
                        >
                            <View className="flex-row flex-wrap items-center">
                                <View className="h-20 w-20 rounded-full bg-gray-200 dark:bg-gray-700" />

                                <View className="ml-4 flex-1">
                                    <View className="mb-3 h-4 w-40 rounded bg-gray-200 dark:bg-gray-700" />
                                    <View className="h-3 w-24 rounded bg-gray-200 dark:bg-gray-700" />
                                </View>
                            </View>

                            <View className="mt-4 flex-row gap-2">
                                <View className="h-10 flex-1 rounded-lg bg-gray-200 dark:bg-gray-700" />
                                <View className="h-10 flex-1 rounded-lg bg-gray-200 dark:bg-gray-700" />
                                <View className="h-10 flex-1 rounded-lg bg-gray-200 dark:bg-gray-700" />
                            </View>
                        </View>
                    ))}
                </View>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-gray-100 dark:bg-gray-950">

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* SIDEBAR */}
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

                <View className="px-4 pt-4">

                    {/* INCOMING REQUESTS */}
                    {incomingRequests.length > 0 && (
                        <View className="mb-5">
                            <Text className="mb-3 border-b border-gray-300 pb-2 text-lg font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                                Friend Requests
                            </Text>

                            {loadingStudentIncomingRequests ? (
                                <RequestSkeleton count={1} />
                            ) : (
                                <>
                                    {incomingRequests
                                        .slice(0, visibleIncomingRequests)
                                        .map((request) => {
                                            const requester = request.requester;
                                            const accepting =
                                                loadingAction?.id === request.id &&
                                                loadingAction?.action === "accepted";

                                            const declining =
                                                loadingAction?.id === request.id &&
                                                loadingAction?.action === "declined";

                                            return (
                                                <View
                                                    key={request.id}
                                                    className="mb-3 rounded-xl border border-green-200 bg-white p-3 dark:border-green-900 dark:bg-gray-900"
                                                >
                                                    <View className="flex-row items-center">
                                                        <TouchableOpacity
                                                            onPress={() =>
                                                                openProfile(requester?.id)
                                                            }
                                                            className="flex-row flex-1 items-center"
                                                        >
                                                            <View
                                                                style={{
                                                                    backgroundColor: getColor(
                                                                        requester?.first_name
                                                                    ),
                                                                }}
                                                                className="h-16 w-16 items-center justify-center rounded-full"
                                                            >
                                                                <Text className="text-2xl font-bold text-white">
                                                                    {getInitial(
                                                                        requester?.first_name
                                                                    )}
                                                                </Text>
                                                            </View>

                                                            <View className="ml-3 flex-1">
                                                                <Text className="text-base font-bold text-gray-900 dark:text-white">
                                                                    {requester?.first_name}{" "}
                                                                    {requester?.last_name}
                                                                </Text>

                                                                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                                                    Sent you a request
                                                                </Text>
                                                            </View>
                                                        </TouchableOpacity>
                                                    </View>

                                                    <View className="mt-3 flex-row gap-2">
                                                        <TouchableOpacity
                                                            onPress={() =>
                                                                respond(request.id, "accepted")
                                                            }
                                                            disabled={!!loadingAction}
                                                            className="flex-1 flex-row items-center justify-center rounded-lg bg-green-600 py-3"
                                                        >
                                                            {accepting ? (
                                                                <ActivityIndicator
                                                                    size="small"
                                                                    color="#ffffff"
                                                                />
                                                            ) : (
                                                                <Text className="font-semibold text-white">
                                                                    Accept
                                                                </Text>
                                                            )}
                                                        </TouchableOpacity>

                                                        <TouchableOpacity
                                                            onPress={() =>
                                                                respond(request.id, "declined")
                                                            }
                                                            disabled={!!loadingAction}
                                                            className="flex-1 flex-row items-center justify-center rounded-lg bg-red-600 py-3"
                                                        >
                                                            {declining ? (
                                                                <ActivityIndicator
                                                                    size="small"
                                                                    color="#ffffff"
                                                                />
                                                            ) : (
                                                                <Text className="font-semibold text-white">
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
                                            onPress={toggleIncomingRequests}
                                            className="mb-4 self-end px-3 py-2"
                                        >
                                            <Text className="font-bold text-blue-600">
                                                {showIncomingSeeLess
                                                    ? "See Less"
                                                    : "See More"}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </>
                            )}
                        </View>
                    )}

                    {/* OUTGOING REQUESTS */}
                    {myRequests.length > 0 && (
                        <View className="mb-5">
                            <Text className="mb-3 border-b border-gray-300 pb-2 text-lg font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                                Pending Friend Requests
                            </Text>

                            {loadingMyRequests ? (
                                <RequestSkeleton count={1} />
                            ) : (
                                <>
                                    {myRequests
                                        .slice(0, visibleMyRequests)
                                        .map((request) => (
                                            <View
                                                key={request.id}
                                                className="mb-3 flex-row items-center rounded-xl border border-green-200 bg-white p-3 dark:border-green-900 dark:bg-gray-900"
                                            >
                                                <View
                                                    style={{
                                                        backgroundColor: getColor(
                                                            request.student?.first_name
                                                        ),
                                                    }}
                                                    className="h-16 w-16 items-center justify-center rounded-full"
                                                >
                                                    <Text className="text-2xl font-bold text-white">
                                                        {getInitial(
                                                            request.student?.first_name
                                                        )}
                                                    </Text>
                                                </View>

                                                <View className="ml-3 flex-1">
                                                    <Text className="font-bold text-gray-900 dark:text-white">
                                                        {request.student?.first_name}{" "}
                                                        {request.student?.last_name}
                                                    </Text>

                                                    <View className="mt-2 self-start rounded-md bg-gray-800 px-3 py-1">
                                                        <Text className="text-xs font-bold text-white">
                                                            Pending request
                                                        </Text>
                                                    </View>
                                                </View>

                                                <TouchableOpacity
                                                    onPress={() =>
                                                        openProfile(request.student?.id)
                                                    }
                                                    className="rounded-lg bg-blue-600 px-3 py-2"
                                                >
                                                    <Text className="text-xs font-semibold text-white">
                                                        View Profile
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                        ))}

                                    {myRequests.length > 2 && (
                                        <TouchableOpacity
                                            onPress={toggleMyRequests}
                                            className="mb-4 self-end px-3 py-2"
                                        >
                                            <Text className="font-bold text-blue-600">
                                                {showSeeLess
                                                    ? "See Less"
                                                    : "See More"}
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </>
                            )}
                        </View>
                    )}

                    {/* SUGGESTED STUDENTS */}
                    <View className="mb-4 flex-row items-center justify-between border-b-2 border-blue-800 pb-2">
                        <Text className="text-lg font-bold text-gray-900 dark:text-white">
                            Friends You May Know
                        </Text>
                    </View>

                    {students.length > 0 ? (
                        <View className="flex-row flex-wrap justify-between">
                            {students.map((student) => (
                                <View
                                    key={student.id}
                                    className="mb-3 w-full"
                                >
                                    <StudentFriendCard
                                        student={student}
                                        loadingId={loadingId}
                                        notification={notification}
                                        setLoadingId={setLoadingId}
                                        setRequestStatus={setRequestStatus}
                                        requestStatus={requestStatus}
                                        setStudents={setStudents}
                                        getColor={getColor}
                                        getInitial={getInitial}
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

                            <Text className="mt-3 text-center text-base font-semibold text-gray-600 dark:text-gray-300">
                                No Friend Available
                            </Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

// Reusable loading skeleton.
const RequestSkeleton = ({ count = 1 }) => {
    return (
        <View>
            {Array.from({ length: count }).map((_, index) => (
                <View
                    key={index}
                    className="mb-3 flex-row items-center rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900"
                >
                    <View className="h-14 w-14 rounded-full bg-gray-200 dark:bg-gray-700" />

                    <View className="ml-3 flex-1">
                        <View className="mb-2 h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
                        <View className="h-3 w-3/4 rounded bg-gray-200 dark:bg-gray-700" />
                    </View>

                    <View className="h-9 w-16 rounded-lg bg-gray-200 dark:bg-gray-700" />
                </View>
            ))}
        </View>
    );
};
