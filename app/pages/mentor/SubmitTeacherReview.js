
import React, { useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function SubmitTeacherReview({
    teacher,
    onClose,
    onSuccess,
    review,
    setReview,
    rating,
    setRating,
}) {
    const [loading, setLoading] = useState(false);

    const submitReview = async () => {
        if (!rating) {
            Alert.alert(
                "Rating Required",
                "Please select a star rating."
            );
            return;
        }

        try {
            setLoading(true);

            await api.post("/api/teacher/review", {
                teacher_id: teacher.teacher_id,
                rating,
                review,
            });

            Alert.alert(
                "Success",
                "Review submitted successfully."
            );

            onSuccess?.();
            onClose?.();

        } catch (err) {
            Alert.alert(
                "Error",
                err.response?.data?.message ||
                    "Unable to submit review."
            );
        } finally {
            setLoading(false);
        }
    };

    const ratingLabel = {
        1: "Poor",
        2: "Fair",
        3: "Good",
        4: "Very Good",
        5: "Excellent",
    };

    const firstName = teacher?.first_name || "";
    const lastName = teacher?.last_name || "";

    return (
        <View className="w-full bg-white rounded-2xl p-6">

            {/* HEADER */}
            <Text className="text-2xl font-bold text-center text-gray-900">
                Rate Your Teacher
            </Text>

            <Text className="text-center text-gray-500 mt-1">
                Your feedback helps other students.
            </Text>

            {/* TEACHER PROFILE */}
            <View className="flex-row items-center justify-center gap-4 mt-8">

                <View className="w-14 h-14 rounded-full bg-blue-600 items-center justify-center">
                    <Text className="text-white text-xl font-bold">
                        {firstName.charAt(0).toUpperCase() || "?"}
                    </Text>
                </View>

                <View className="flex-1">
                    <Text className="font-bold text-lg text-gray-900">
                        {firstName} {lastName}
                    </Text>

                    <Text className="text-gray-500 text-sm">
                        {teacher?.coursetitle_name || ""}
                    </Text>
                </View>

            </View>

            {/* STAR RATING */}
            <View className="flex-row justify-center items-center gap-3 mt-8">

                {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                        key={star}
                        activeOpacity={0.7}
                        onPress={() => setRating(star)}
                        disabled={loading}
                    >
                        <Ionicons
                            name={
                                star <= rating
                                    ? "star"
                                    : "star-outline"
                            }
                            size={38}
                            color={
                                star <= rating
                                    ? "#FACC15"
                                    : "#D1D5DB"
                            }
                        />
                    </TouchableOpacity>
                ))}

            </View>

            {/* RATING LABEL */}
            <Text className="text-center mt-3 font-semibold text-gray-600">
                {ratingLabel[rating] || "Select your rating"}
            </Text>

            {/* REVIEW INPUT */}
            <TextInput
                value={review}
                onChangeText={setReview}
                multiline
                numberOfLines={5}
                maxLength={1000}
                editable={!loading}
                textAlignVertical="top"
                placeholder="Tell other students about your learning experience..."
                placeholderTextColor="#9CA3AF"
                className="w-full min-h-32 border border-gray-300 rounded-xl text-sm text-black px-4 py-4 mt-6"
            />

            {/* CHARACTER COUNT */}
            <Text className="text-right text-xs text-gray-400 mt-2">
                {review?.length || 0}/1000
            </Text>

            {/* ACTION BUTTONS */}
            <View className="flex-row gap-3 mt-8">

                <TouchableOpacity
                    onPress={onClose}
                    disabled={loading}
                    className="flex-1 py-3 rounded-xl border border-gray-300 items-center justify-center"
                >
                    <Text className="font-semibold text-gray-800">
                        Cancel
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={submitReview}
                    disabled={loading}
                    className={`flex-1 py-3 rounded-xl bg-blue-600 items-center justify-center ${
                        loading ? "opacity-60" : ""
                    }`}
                >
                    {loading ? (
                        <View className="flex-row items-center gap-2">
                            <ActivityIndicator color="#FFFFFF" size="small" />

                            <Text className="text-white font-semibold">
                                Submitting
                            </Text>
                        </View>
                    ) : (
                        <Text className="text-white font-semibold">
                            Submit Review
                        </Text>
                    )}
                </TouchableOpacity>

            </View>

        </View>
    );
}
