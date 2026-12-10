
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    Modal,
    RefreshControl,
    Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import SubmitTeacherReview from "./SubmitTeacherReview";

export default function AcceptedTeacher() {
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const [selectedTeacher, setSelectedTeacher] = useState(null);

    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");

    const fetchTeachers = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const res = await api.get(
                "/api/student/accepted-teachers"
            );

            setTeachers(res.data.teachers || []);
        } catch (error) {
            Alert.alert(
                "Error",
                "Unable to load teachers."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchTeachers();
    }, [fetchTeachers]);

    const handleOpenReview = (teacher) => {
        setRating(0);
        setReview("");
        setSelectedTeacher(teacher);
    };

    const handleReviewSuccess = () => {
        setSelectedTeacher(null);
        setRating(0);
        setReview("");
        fetchTeachers();
    };

    const renderSkeleton = () => (
        <View className="gap-3">
            {[1, 2, 3, 4].map((item) => (
                <View
                    key={item}
                    className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-5"
                >
                    <View className="flex-row items-center gap-4">
                        <View className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700" />

                        <View className="flex-1 gap-3">
                            <View className="h-5 w-full rounded bg-gray-200 dark:bg-gray-700" />
                            <View className="h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
                            <View className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
                        </View>
                    </View>

                    <View className="h-4 w-full rounded bg-gray-200 dark:bg-gray-700 mt-5" />
                    <View className="h-4 w-4/5 rounded bg-gray-200 dark:bg-gray-700 mt-3" />
                </View>
            ))}
        </View>
    );

    const renderStars = (value) => {
        const safeRating = Math.max(
            0,
            Math.min(5, Number(value) || 0)
        );

        return (
            <View className="flex-row items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                        key={star}
                        name={
                            star <= safeRating
                                ? "star"
                                : "star-outline"
                        }
                        size={19}
                        color={
                            star <= safeRating
                                ? "#eab308"
                                : "#d1d5db"
                        }
                    />
                ))}
            </View>
        );
    };

    const renderTeacher = (teacher) => {
        const firstName = teacher.first_name || "";
        const lastName = teacher.last_name || "";

        return (
            <View
                key={`${teacher.type}-${teacher.teacher_id}`}
                className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 mb-3 overflow-hidden"
            >
                <View className="p-4">

                    {/* TEACHER PROFILE */}
                    <View className="flex-row items-center gap-4">

                        {teacher.logo ? (
                            <Image
                                source={{ uri: teacher.logo }}
                                className="w-20 h-20 rounded-full border-4 border-blue-100"
                                resizeMode="cover"
                            />
                        ) : (
                            <View className="w-20 h-20 rounded-full bg-blue-700 items-center justify-center">
                                <Text className="text-white text-3xl font-bold">
                                    {firstName.charAt(0).toUpperCase() || "T"}
                                </Text>
                            </View>
                        )}

                        <View className="flex-1">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                {firstName} {lastName}
                            </Text>

                            <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                                Professional Arabic Teacher
                            </Text>

                            <View className="flex-row flex-wrap gap-2 mt-3">

                                <View className="bg-blue-100 dark:bg-blue-950 rounded-full px-3 py-1">
                                    <Text className="text-blue-700 dark:text-blue-300 text-xs font-semibold">
                                        📖 {teacher.coursetitle_name || "Course"}
                                    </Text>
                                </View>

                                <View className="bg-green-100 dark:bg-green-950 rounded-full px-3 py-1">
                                    <Text className="text-green-700 dark:text-green-300 text-xs font-semibold">
                                        🎓 {teacher.experience || "Experience not specified"}
                                    </Text>
                                </View>

                            </View>
                        </View>
                    </View>

                    {/* LOCATION AND GENDER */}
                    <View className="flex-row flex-wrap gap-4 mt-5">

                        <View className="flex-row items-center gap-2">
                            <Ionicons
                                name="location-outline"
                                size={17}
                                color="#6b7280"
                            />

                            <Text className="text-sm text-gray-600 dark:text-gray-300">
                                {teacher.location || "Location not specified"}
                            </Text>
                        </View>

                        <View className="flex-row items-center gap-2">
                            <Ionicons
                                name="person-outline"
                                size={17}
                                color="#6b7280"
                            />

                            <Text className="text-sm text-gray-600 dark:text-gray-300 capitalize">
                                {teacher.gender || "Not specified"}
                            </Text>
                        </View>

                    </View>

                    {/* REVIEW STATUS */}
                    <View className="mt-5">

                        {teacher.review ? (
                            <View className="flex-row items-center justify-between">
                                {renderStars(teacher.review.rating)}

                                <View className="flex-row items-center gap-1">
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={17}
                                        color="#16a34a"
                                    />

                                    <Text className="text-green-600 font-semibold text-sm">
                                        Review Submitted
                                    </Text>
                                </View>
                            </View>
                        ) : (
                            <TouchableOpacity
                                onPress={() => handleOpenReview(teacher)}
                                activeOpacity={0.8}
                                className="bg-blue-700 rounded-xl py-3 px-5 flex-row items-center justify-center gap-2"
                            >
                                <Ionicons
                                    name="star"
                                    size={18}
                                    color="#ffffff"
                                />

                                <Text className="text-white font-bold">
                                    Leave Review
                                </Text>
                            </TouchableOpacity>
                        )}

                    </View>

                    {/* EXISTING REVIEW */}
                    {teacher.review && (
                        <View className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">

                            <Text className="font-semibold text-gray-800 dark:text-white mb-3">
                                Your Review
                            </Text>

                            <View className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                                <Text className="text-gray-700 dark:text-gray-300 leading-6">
                                    "{teacher.review.review}"
                                </Text>
                            </View>

                        </View>
                    )}

                </View>
            </View>
        );
    };

    return (
        <View className="flex-1 bg-gray-50 dark:bg-black">

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 35,
                }}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchTeachers(true)}
                        tintColor="#2563eb"
                    />
                }
            >

                {/* PAGE HEADER */}
                <View className="border-b-2 border-blue-900 pb-3 mb-6">
                    <Text className="text-xl font-bold text-gray-900 dark:text-white">
                        Rate Your Teachers
                    </Text>
                </View>

                {/* LOADING */}
                {loading ? (
                    renderSkeleton()
                ) : teachers.length === 0 ? (

                    /* EMPTY STATE */
                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-8 items-center justify-center">
                        <Ionicons
                            name="school-outline"
                            size={45}
                            color="#9ca3af"
                        />

                        <Text className="text-gray-700 dark:text-gray-200 text-center mt-4 font-semibold">
                            No accepted teachers yet.
                        </Text>

                        <Text className="text-gray-500 dark:text-gray-400 text-center text-sm mt-2">
                            Your accepted teachers will appear here.
                        </Text>
                    </View>

                ) : (

                    /* TEACHER LIST */
                    <View>
                        {teachers.map(renderTeacher)}
                    </View>
                )}

            </ScrollView>

            {/* SUBMIT REVIEW MODAL */}
            <Modal
                visible={!!selectedTeacher}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setSelectedTeacher(null)}
            >
                <View className="flex-1 bg-black/50 justify-center px-3 py-5">

                    {selectedTeacher && (
                        <SubmitTeacherReview
                            teacher={selectedTeacher}
                            onClose={() => {
                                setSelectedTeacher(null);
                                setRating(0);
                                setReview("");
                            }}
                            onSuccess={handleReviewSuccess}
                            rating={rating}
                            review={review}
                            setRating={setRating}
                            setReview={setReview}
                        />
                    )}

                </View>
            </Modal>

        </View>
    );
}
