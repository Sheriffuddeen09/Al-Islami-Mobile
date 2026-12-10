
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
} from "react-native";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import MentorCard from "./MentorCard";

export default function GetMentor({
    teachers = [],
    setTeachers,
    requestStatus = {},
    setRequestStatus,
    loading,
    coursetitles = [],
    setBadges,
    badges,
}) {
    const { user } = useAuth();
    const authReady = user !== null;

    const [notification, setNotification] = useState(null);
    const [selectedTeacher, setSelectedTeacher] = useState(null);
    const [loadingId, setLoadingId] = useState(null);
    const [selectedCoursetitles, setSelectedCoursetitles] = useState(null);

    const [teacherReviews, setTeacherReviews] = useState([]);
    const [averageRating, setAverageRating] = useState(0);
    const [reviewCount, setReviewCount] = useState(0);
    const [reviewLoading, setReviewLoading] = useState(false);

    // Fetch selected teacher reviews
    useEffect(() => {
        if (!selectedTeacher) {
            setTeacherReviews([]);
            setAverageRating(0);
            setReviewCount(0);
            return;
        }

        let cancelled = false;

        const fetchReviews = async () => {
            try {
                setReviewLoading(true);

                const res = await api.get("/api/teacher/reviews", {
                    params: {
                        teacher_id: selectedTeacher.id,
                    },
                });

                if (cancelled) return;

                setTeacherReviews(res.data.reviews || []);
                setAverageRating(res.data.average_rating || 0);
                setReviewCount(res.data.review_count || 0);
            } catch (error) {
                console.log(error);

                if (!cancelled) {
                    setTeacherReviews([]);
                    setAverageRating(0);
                    setReviewCount(0);
                }
            } finally {
                if (!cancelled) {
                    setReviewLoading(false);
                }
            }
        };

        fetchReviews();

        return () => {
            cancelled = true;
        };
    }, [selectedTeacher]);

    // Send live class request
    const sendLiveRequest = async (teacherId) => {
        try {
            await api.post("/api/live-class/request", {
                teacher_id: teacherId,
            });

            setTeachers((prev) =>
                prev.filter((teacher) => teacher.id !== teacherId)
            );

            setRequestStatus((prev) => ({
                ...prev,
                [teacherId]: "pending",
            }));

            setNotification({
                type: "success",
                message: "Live class request sent successfully.",
            });

        } catch (error) {
            console.error(error);

            setNotification({
                type: "error",
                message:
                    error.response?.data?.message ||
                    "Unable to send live class request.",
            });

            throw error;
        }
    };

    // Fetch existing request statuses
    useEffect(() => {
        const fetchRequestStatus = async () => {
            try {
                const res = await api.get("/api/live-class/my-requests");

                const statusObj = {};

                (res.data.requests || []).forEach((request) => {
                    statusObj[request.teacher_id] = request.status;
                });

                setRequestStatus(statusObj);
            } catch (error) {
                console.error(error);
            }
        };

        fetchRequestStatus();
    }, [setRequestStatus]);

    // Clear notification
    useEffect(() => {
        if (!notification) return;

        const timer = setTimeout(() => {
            setNotification(null);
        }, 3000);

        return () => clearTimeout(timer);
    }, [notification]);

    // Filter teachers by course and request status
    const filteredCourse = teachers.filter((teacher) => {
        const matchesCourse = selectedCoursetitles
            ? Number(teacher.coursetitle_id) ===
              Number(selectedCoursetitles)
            : true;

        const status = requestStatus[teacher.id];

        return (
            matchesCourse &&
            status !== "pending" &&
            status !== "accepted"
        );
    });

    const selectCourse = (courseId) => {
        setSelectedCoursetitles(courseId);
    };

    // Skeleton loader
    const SkeletonCard = () => (
        <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-4 mb-4">
            <View className="items-center">
                <View className="w-24 h-24 rounded-full bg-gray-200 dark:bg-gray-700 mb-4" />

                <View className="h-4 w-40 rounded bg-gray-200 dark:bg-gray-700 mb-3" />

                <View className="h-3 w-28 rounded bg-gray-200 dark:bg-gray-700 mb-3" />

                <View className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700 mb-2" />

                <View className="h-3 w-4/5 rounded bg-gray-200 dark:bg-gray-700 mb-4" />

                <View className="flex-row gap-2">
                    <View className="h-9 w-24 rounded-lg bg-gray-200 dark:bg-gray-700" />
                    <View className="h-9 w-24 rounded-lg bg-gray-200 dark:bg-gray-700" />
                </View>
            </View>
        </View>
    );

    if (loading) {
        return (
            <View className="flex-1 bg-gray-50 dark:bg-black px-4 pt-6">
                {[...Array(5)].map((_, index) => (
                    <SkeletonCard key={index} />
                ))}
            </View>
        );
    }

    return (
        <View className="flex-1 bg-gray-50 dark:bg-black">

            {/* COURSE FILTERS */}
            <View className="pt-3 pb-2">
                <Text className="text-xs font-bold text-blue-800 dark:text-blue-400 px-4 mb-3">
                    FILTER TEACHER COURSE
                </Text>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 12,
                        gap: 8,
                    }}
                >
                    <TouchableOpacity
                        onPress={() => selectCourse(null)}
                        className={`px-4 py-3 rounded-xl ${
                            !selectedCoursetitles
                                ? "bg-blue-600"
                                : "bg-gray-200 dark:bg-gray-800"
                        }`}
                    >
                        <Text
                            className={`font-semibold ${
                                !selectedCoursetitles
                                    ? "text-white"
                                    : "text-gray-800 dark:text-gray-200"
                            }`}
                        >
                            All Teacher
                        </Text>
                    </TouchableOpacity>

                    {coursetitles.map((course) => {
                        const selected =
                            Number(selectedCoursetitles) ===
                            Number(course.id);

                        return (
                            <TouchableOpacity
                                key={course.id}
                                onPress={() => selectCourse(course.id)}
                                className={`px-4 py-3 rounded-xl ${
                                    selected
                                        ? "bg-blue-600"
                                        : "bg-gray-200 dark:bg-gray-800"
                                }`}
                            >
                                <Text
                                    className={`font-semibold ${
                                        selected
                                            ? "text-white"
                                            : "text-gray-800 dark:text-gray-200"
                                    }`}
                                >
                                    {course.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* NOTIFICATION */}
            {notification && (
                <View
                    className={`mx-4 mt-2 p-3 rounded-xl ${
                        notification.type === "success"
                            ? "bg-green-100"
                            : "bg-red-100"
                    }`}
                >
                    <Text
                        className={`text-sm font-medium ${
                            notification.type === "success"
                                ? "text-green-800"
                                : "text-red-700"
                        }`}
                    >
                        {notification.message}
                    </Text>
                </View>
            )}

            {/* MAIN CONTENT */}
            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 35,
                }}
                showsVerticalScrollIndicator={false}
            >
                {filteredCourse.length > 0 ? (
                    <View className="flex-row flex-wrap justify-between">
                        {filteredCourse.map((teacher) => (
                            <View
                                key={teacher.id}
                                className="w-full mb-4"
                            >
                                <MentorCard
                                    t={teacher}
                                    selectedTeacher={selectedTeacher}
                                    loadingId={loadingId}
                                    notification={notification}
                                    filteredCourse={filteredCourse}
                                    setRequestStatus={setRequestStatus}
                                    requestStatus={requestStatus}
                                    setSelectedTeacher={setSelectedTeacher}
                                    setLoadingId={setLoadingId}
                                    setNotification={setNotification}
                                    sendLiveRequest={sendLiveRequest}
                                    user={user}
                                    authReady={authReady}
                                    teacherReviews={teacherReviews}
                                    reviewCount={reviewCount}
                                    reviewLoading={reviewLoading}
                                    averageRating={averageRating}
                                    badges={badges}
                                    setBadges={setBadges}
                                />
                            </View>
                        ))}
                    </View>
                ) : (
                    <View className="flex-1 items-center justify-center py-16">
                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center">
                            No Teacher Course available
                        </Text>
                    </View>
                )}
            </ScrollView>

        </View>
    );
}
