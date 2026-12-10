
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ScrollView,
    ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

export default function TeacherReviews({ reviewPending }) {
    const { user } = useAuth();

    const [loading, setLoading] = useState(false);
    const [reviews, setReviews] = useState([]);
    const [teacher, setTeacher] = useState(null);
    const [averageRating, setAverageRating] = useState(0);
    const [reviewCount, setReviewCount] = useState(0);

    const teacherId = user?.id;

    const fetchReviews = useCallback(async () => {
        if (!teacherId) return;

        try {
            setLoading(true);

            const res = await api.get(
                `/api/teacher/reviews/${teacherId}`,
                {
                    params: {
                        teacher_id: teacherId,
                    },
                }
            );

            setTeacher(res.data.teacher);
            setReviews(res.data.reviews || []);
            setAverageRating(
                Number(res.data.average_rating) || 0
            );
            setReviewCount(
                Number(res.data.review_count) || 0
            );

        } catch (err) {
            console.log(
                "Failed to fetch teacher reviews:",
                err
            );
        } finally {
            setLoading(false);
        }
    }, [teacherId]);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    // Render stars
    const renderStars = (rating, size = 20) => {
        const roundedRating = Math.max(
            0,
            Math.min(5, Math.round(Number(rating) || 0))
        );

        return (
            <View className="flex-row items-center">
                {[1, 2, 3, 4, 5].map(star => (
                    <Ionicons
                        key={star}
                        name={
                            star <= roundedRating
                                ? "star"
                                : "star-outline"
                        }
                        size={size}
                        color={
                            star <= roundedRating
                                ? "#FACC15"
                                : "#D1D5DB"
                        }
                    />
                ))}
            </View>
        );
    };

    // Loading skeleton
    if (loading) {
        return (
            <ScrollView
                className="flex-1 bg-gray-50"
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 30,
                }}
            >
                {[...Array(4)].map((_, index) => (
                    <View
                        key={index}
                        className="bg-white rounded-2xl border border-gray-200 p-5 mb-3"
                    >
                        <View className="gap-3">
                            <View className="h-6 w-full rounded bg-gray-300" />

                            <View className="h-4 w-1/2 rounded bg-gray-200" />

                            <View className="h-4 w-2/3 rounded bg-gray-200" />

                            <View className="h-4 w-full rounded bg-gray-200" />

                            <View className="h-4 w-4/5 rounded bg-gray-200" />
                        </View>
                    </View>
                ))}
            </ScrollView>
        );
    }

    return (
        <ScrollView
            className="flex-1 bg-gray-50"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
                padding: 12,
                paddingBottom: 40,
            }}
        >

            {/* REVIEW SUMMARY */}
            <View className="bg-white rounded-2xl shadow-lg p-6">

                <Text className="text-2xl font-bold text-gray-900">
                    Student Reviews ({reviewPending ?? 0})
                </Text>

                <Text className="mt-2 text-gray-600 text-base">
                    {teacher?.name || user?.name || "Teacher"}
                </Text>

                {/* AVERAGE RATING */}
                <View className="flex-row flex-wrap items-center gap-3 mt-5">

                    {renderStars(averageRating, 24)}

                    <Text className="font-bold text-xl text-gray-900">
                        {averageRating.toFixed(1)}
                    </Text>

                    <Text className="text-gray-600">
                        ({reviewCount} Reviews)
                    </Text>

                </View>

            </View>

            {/* REVIEWS */}
            <View className="mt-7">

                {reviews.length === 0 ? (

                    // EMPTY STATE
                    <View className="bg-white rounded-2xl shadow p-10 items-center">

                        <Ionicons
                            name="star"
                            size={65}
                            color="#FACC15"
                        />

                        <Text className="font-bold text-2xl mt-5 text-gray-900">
                            No Reviews Yet
                        </Text>

                        <Text className="mt-2 text-gray-600 text-center">
                            Students haven't reviewed you yet.
                        </Text>

                    </View>

                ) : (

                    reviews.map(review => {

                        const fullName = [
                            review.first_name,
                            review.last_name,
                        ]
                            .filter(Boolean)
                            .join(" ");

                        const avatar =
                            review.avatar ||
                            review.first_name?.charAt(0)?.toUpperCase() ||
                            "?";

                        return (
                            <View
                                key={review.id}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-5"
                            >

                                {/* STUDENT INFORMATION */}
                                <View className="flex-row items-start">

                                    {/* AVATAR */}
                                    <View className="w-14 h-14 rounded-full bg-blue-600 items-center justify-center">

                                        <Text className="text-white font-bold text-xl">
                                            {avatar}
                                        </Text>

                                    </View>

                                    {/* REVIEW HEADER */}
                                    <View className="flex-1 ml-4">

                                        <View className="flex-row justify-between items-start">

                                            <View className="flex-1 mr-2">

                                                <Text className="font-bold text-lg text-gray-900">
                                                    {fullName || "Anonymous Student"}
                                                </Text>

                                                <View className="mt-2">
                                                    {renderStars(review.rating, 18)}
                                                </View>

                                            </View>

                                            <Text className="text-xs text-gray-500 text-right">
                                                {review.created_at || ""}
                                            </Text>

                                        </View>

                                    </View>

                                </View>

                                {/* REVIEW MESSAGE */}
                                <Text className="mt-5 text-gray-700 leading-7 text-sm">
                                    {review.review || "No written review."}
                                </Text>

                            </View>
                        );
                    })

                )}

            </View>

        </ScrollView>
    );
}
