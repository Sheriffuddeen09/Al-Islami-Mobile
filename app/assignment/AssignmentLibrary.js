
import { useEffect, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
} from "react-native";

import { useRouter } from "expo-router";
import api from "../Api/axios";

export default function AssignmentLibrary() {
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);

    const router = useRouter();

    // =====================================
    // FETCH ASSIGNMENTS
    // =====================================

    useEffect(() => {
        let mounted = true;

        const fetchAssignments = async () => {
            try {
                const res = await api.get("/api/student/library");

                if (mounted) {
                    setAssignments(res.data);
                }
            } catch (error) {
                console.log("Fetch assignments error:", error);
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        fetchAssignments();

        return () => {
            mounted = false;
        };
    }, []);

    // =====================================
    // OPEN ASSIGNMENT
    // =====================================

    const continueAssignment = (accessToken) => {
        router.push(`/student/assignment/${accessToken}`);
    };

    // =====================================
    // FORMAT DATE
    // =====================================

    const formatDate = (date) => {
        if (!date) return "No due date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Invalid date";
        }

        return parsedDate.toLocaleString();
    };

    // =====================================
    // RENDER
    // =====================================

    return (
        <View className="flex-1 rounded-xl shadow bg-white">

            {/* HEADER */}
            <View className="bg-gray-900 p-4 rounded-xl mb-4">
                <Text className="font-bold text-white text-center text-lg">
                    Assignment Access ({assignments.length})
                </Text>
            </View>

            {/* LOADING */}
            {loading ? (
                <View className="py-10 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2563eb"
                    />

                    <Text className="text-gray-500 mt-3">
                        Loading assignments...
                    </Text>
                </View>
            ) : assignments.length === 0 ? (

                /* EMPTY STATE */
                <View className="py-10 items-center justify-center">
                    <Text className="text-gray-500 text-center">
                        No assignment available
                    </Text>
                </View>

            ) : (

                /* ASSIGNMENT LIST */
                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                >
                    {assignments.map((item) => (
                        <View
                            key={item.id}
                            className="border border-gray-200 rounded-lg p-4 mb-3 mx-2 bg-white"
                        >

                            {/* COURSE TITLE */}
                            <Text className="text-xs font-semibold uppercase text-gray-500 mb-1">
                                Course Title
                            </Text>

                            <Text className="text-black font-bold text-base mb-4">
                                {item.assignment?.title || "Untitled Assignment"}
                            </Text>

                            {/* DUE DATE */}
                            <Text className="text-xs font-semibold uppercase text-gray-500 mb-1">
                                Due Date
                            </Text>

                            <Text className="text-black font-medium mb-4">
                                {formatDate(item.assignment?.due_at)}
                            </Text>

                            {/* RESUME STATUS */}
                            <View className="flex-row items-center justify-between">
                                <Text className="text-xs font-semibold uppercase text-gray-500">
                                    Resume Status
                                </Text>

                                <TouchableOpacity
                                    onPress={() =>
                                        continueAssignment(
                                            item.assignment?.access_token
                                        )
                                    }
                                    disabled={!item.assignment?.access_token}
                                    activeOpacity={0.8}
                                    className={`px-4 py-2 rounded-lg ${
                                        item.assignment?.access_token
                                            ? "bg-blue-600"
                                            : "bg-gray-400"
                                    }`}
                                >
                                    <Text className="text-white text-sm font-semibold">
                                        Continue
                                    </Text>
                                </TouchableOpacity>
                            </View>

                        </View>
                    ))}
                </ScrollView>
            )}
        </View>
    );
}
