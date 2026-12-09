
import { useEffect, useState, useRef } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Modal,
    Animated,
    StatusBar,
} from "react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";
import Toast from "react-native-toast-message";

import AssignmentFetchPdf from "./AssignmentFetchPdf";

// =====================================
// FETCH ASSIGNMENT RESULT
// =====================================

export async function fetchAssignmentResult(id) {
    const res = await api.get(
        `/api/assignment-results-pdf/${id}`
    );

    return res.data;
}

// =====================================
// ANIMATED BADGE
// =====================================

function AnimatedBadge({ index }) {
    const scale = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.spring(scale, {
            toValue: 1,
            delay: index * 200,
            friction: 5,
            tension: 100,
            useNativeDriver: true,
        }).start();
    }, []);

    return (
        <Animated.View
            style={{
                transform: [{ scale }],
            }}
        >
            <View className="bg-yellow-400 px-4 py-2 rounded-full shadow">
                <Text className="text-white font-semibold">
                    🏅 Badge
                </Text>
            </View>
        </Animated.View>
    );
}

// =====================================
// MAIN COMPONENT
// =====================================

export default function AssignmentResults() {
    const [results, setResults] = useState([]);
    const [preview, setPreview] = useState(null);

    const [loadingPreview, setLoadingPreview] = useState(false);
    const [loading, setLoading] = useState(false);

    const { user } = useAuth();

    // =====================================
    // FETCH RESULTS
    // =====================================

    const fetchResults = async () => {
        setLoading(true);

        try {
            const res = await api.get("/api/assignment-results");

            setResults(
                Array.isArray(res.data) ? res.data : []
            );

        } catch (err) {
            console.log("Fetch assignment results error:", err);

            setResults([]);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchResults();
    }, []);

    // =====================================
    // OPEN PREVIEW
    // =====================================

    const openPreview = async (id) => {
        setLoadingPreview(true);

        try {
            const res = await api.get(
                `/api/assignment-results/${id}`
            );

            setPreview(res.data);

        } catch (error) {
            console.log("Preview error:", error);

            Toast.show({
                type: "error",
                text1: "Preview failed",
                text2: "Failed to load assignment result.",
            });

        } finally {
            setLoadingPreview(false);
        }
    };

    // =====================================
    // CLOSE PREVIEW
    // =====================================

    const closePreview = () => {
        setPreview(null);
    };

    // =====================================
    // GRADE CALCULATION
    // =====================================

    const percentage =
        preview && Number(preview.total_questions) > 0
            ? (Number(preview.score) /
                Number(preview.total_questions)) * 100
            : 0;

    const grade =
        percentage >= 75 ? "Excellent" :
        percentage >= 65 ? "Very Good" :
        percentage >= 50 ? "Good" :
        percentage >= 40 ? "Pass" : "Fail";

    const badgeCount =
        grade === "Excellent" ? 5 :
        grade === "Very Good" ? 3 :
        grade === "Good" ? 2 :
        grade === "Pass" ? 1 : 0;

    const gradeColor =
        grade === "Excellent" ? "text-green-600" :
        grade === "Very Good" ? "text-blue-600" :
        grade === "Good" ? "text-yellow-600" :
        grade === "Pass" ? "text-purple-600" :
        "text-red-600";

    const gradeBackground =
        grade === "Excellent" ? "bg-green-100" :
        grade === "Very Good" ? "bg-blue-100" :
        grade === "Good" ? "bg-yellow-100" :
        grade === "Pass" ? "bg-purple-100" :
        "bg-red-100";

    // =====================================
    // FORMAT PERCENTAGE
    // =====================================

    const getPercentage = (score, total) => {
        if (!Number(total)) return "0.00";

        return (
            (Number(score) / Number(total)) * 100
        ).toFixed(2);
    };

    // =====================================
    // LOADING SCREEN
    // =====================================

    if (loading) {
        return (
            <View className="flex-1 bg-white items-center justify-center">

                <ActivityIndicator
                    size="large"
                    color="#3b82f6"
                />

                <Text className="text-gray-500 mt-3 font-medium">
                    Loading assignment results...
                </Text>

            </View>
        );
    }

    // =====================================
    // MAIN UI
    // =====================================

    return (
        <View className="flex-1 bg-gray-50 rounded-xl">

            <StatusBar
                backgroundColor="#111827"
                barStyle="light-content"
            />

            {/* HEADER */}

            <View className="bg-gray-900 p-4 rounded-xl mb-4">

                <Text className="font-bold text-white text-center text-lg">
                    Assignment Results ({results.length})
                </Text>

            </View>

            {/* REFRESH */}

            <View className="flex-row justify-end px-3 mb-3">

                <TouchableOpacity
                    onPress={fetchResults}
                    disabled={loading}
                    className="bg-blue-600 px-4 py-2 rounded-lg"
                >
                    <Text className="text-white text-sm font-semibold">
                        Refresh Results
                    </Text>
                </TouchableOpacity>

            </View>

            {/* RESULTS LIST */}

            {results.length === 0 ? (

                <View className="items-center justify-center py-12">

                    <Text className="text-gray-500 text-base">
                        No Result available
                    </Text>

                </View>

            ) : (

                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 10,
                        paddingBottom: 30,
                    }}
                >

                    {results.map((r) => (

                        <View
                            key={r.id}
                            className="bg-white border border-gray-200 rounded-xl p-4 mb-3 shadow-sm"
                        >

                            {/* TEACHER / STUDENT */}

                            <Text className="text-xs text-gray-500 font-semibold uppercase mb-1">
                                {user?.role === "student"
                                    ? "Teacher Name"
                                    : "Student Name"}
                            </Text>

                            <Text className="text-black font-bold text-base mb-3">
                                {user?.role === "student"
                                    ? r.teacher
                                    : r.student}
                            </Text>

                            {/* COURSE TITLE */}

                            <Text className="text-xs text-gray-500 font-semibold uppercase mb-1">
                                Course Title
                            </Text>

                            <Text className="text-black font-semibold mb-3">
                                {r.assignment_title}
                            </Text>

                            {/* SCORES */}

                            <View className="flex-row justify-between mb-3">

                                <View className="flex-1">
                                    <Text className="text-xs text-gray-500">
                                        Score
                                    </Text>

                                    <Text className="text-black font-bold text-lg">
                                        {r.score}
                                    </Text>
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs text-gray-500">
                                        Total Score
                                    </Text>

                                    <Text className="text-black font-bold text-lg">
                                        {r.total}
                                    </Text>
                                </View>

                                <View className="flex-1">
                                    <Text className="text-xs text-gray-500">
                                        Ratio
                                    </Text>

                                    <Text className="text-green-600 font-bold text-lg">
                                        {getPercentage(r.score, r.total)}%
                                    </Text>
                                </View>

                            </View>

                            {/* ACTIONS */}

                            <View className="flex-row items-center justify-between mt-2">

                                <TouchableOpacity
                                    onPress={() => openPreview(r.id)}
                                    activeOpacity={0.8}
                                    className="bg-blue-600 px-4 py-3 rounded-lg flex-1 mr-2 items-center"
                                >
                                    <Text className="text-white text-sm font-semibold">
                                        Preview {user?.role === "student" ? "& Download" : ""}
                                    </Text>
                                </TouchableOpacity>

                                {/* REMOVE / RETENTION */}

                                <View className="bg-red-600 px-3 py-3 rounded-lg">
                                    <Text className="text-white text-xs font-semibold">
                                        After 30 days
                                    </Text>
                                </View>

                            </View>

                        </View>

                    ))}

                </ScrollView>
            )}

            {/* =====================================
                PREVIEW MODAL
            ===================================== */}

            <Modal
                visible={!!preview}
                transparent={true}
                animationType="slide"
                onRequestClose={closePreview}
                statusBarTranslucent
            >

                <View className="flex-1 bg-black/60 justify-center">

                    <View className="bg-white flex-1 mt-12 rounded-t-2xl overflow-hidden">

                        {/* MODAL HEADER */}

                        <View className="bg-gray-900 px-4 py-4 flex-row items-center justify-between">

                            <Text className="text-white font-bold text-lg">
                                Assignment Preview
                            </Text>

                            <TouchableOpacity
                                onPress={closePreview}
                                className="bg-gray-700 w-9 h-9 rounded-full items-center justify-center"
                            >
                                <Text className="text-white text-lg font-bold">
                                    ✕
                                </Text>
                            </TouchableOpacity>

                        </View>

                        {preview && (

                            <ScrollView
                                className="flex-1"
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    padding: 16,
                                    paddingBottom: 40,
                                }}
                            >

                                {/* GRADE HEADER */}

                                <View className="mt-3 mb-6">

                                    <View className="flex-row items-center justify-between flex-wrap">

                                        <Text className={`text-2xl font-bold ${gradeColor}`}>
                                            {grade} Result 🎉
                                        </Text>

                                        {user?.role === "student" && (
                                            <AssignmentFetchPdf
                                                result={preview}
                                            />
                                        )}

                                    </View>

                                    <Text className="text-gray-900 text-lg font-bold mt-3">
                                        {preview.student?.first_name}
                                        {" • "}
                                        {preview.student?.last_name}
                                    </Text>

                                </View>

                                {/* SCORE CARD */}

                                <View className="bg-white shadow-sm border border-gray-100 rounded-xl p-5 mb-6">

                                    <Text className="text-sm mt-2 text-black font-bold text-center">
                                        Earn: {badgeCount} 🏅
                                    </Text>

                                    <View className="flex-row justify-between items-center mt-4">

                                        <View className="flex-1">
                                            <Text className="text-xs text-gray-500">
                                                Score
                                            </Text>

                                            <Text className="text-xl text-black font-bold">
                                                {preview.score} / {preview.total_questions}
                                            </Text>
                                        </View>

                                        <View className="flex-1 items-end">
                                            <Text className="text-xs text-gray-500">
                                                Percentage
                                            </Text>

                                            <Text className="text-green-600 font-bold text-lg">
                                                {percentage.toFixed(1)}%
                                            </Text>
                                        </View>

                                    </View>

                                    <View className="mt-4 border-t border-gray-100 pt-3">

                                        <Text className="text-sm text-black font-semibold">
                                            Teacher:{" "}
                                            {preview.assignment?.teacher?.first_name}{" "}
                                            {preview.assignment?.teacher?.last_name}
                                        </Text>

                                    </View>

                                </View>

                                {/* GRADE BADGES */}

                                <View className="flex-row flex-wrap justify-center gap-3 mb-8">

                                    {Array.from({
                                        length: badgeCount,
                                    }).map((_, index) => (

                                        <AnimatedBadge
                                            key={`${grade}-${index}`}
                                            index={index}
                                        />

                                    ))}

                                </View>

                                {/* QUESTIONS HEADER */}

                                <Text className="text-gray-900 font-bold text-lg mb-4">
                                    Questions & Answers
                                </Text>

                                {/* QUESTIONS */}

                                <View className="gap-4">

                                    {preview.assignment?.questions?.map(
                                        (q, index) => {

                                            const answer =
                                                preview.answers?.find(
                                                    (a) =>
                                                        Number(a.question_id) ===
                                                        Number(q.id)
                                                );

                                            const correct =
                                                q.correct_answer?.toUpperCase();

                                            const chosen =
                                                answer?.selected_answer?.toUpperCase();

                                            return (

                                                <View
                                                    key={q.id}
                                                    className="border border-gray-200 rounded-xl p-4 bg-white"
                                                >

                                                    {/* QUESTION */}

                                                    <Text className="font-bold text-black mb-3 text-base">
                                                        {index + 1}. {q.question}
                                                    </Text>

                                                    {/* OPTIONS */}

                                                    {["A", "B", "C", "D"].map(
                                                        (opt) => {

                                                            const isCorrect =
                                                                correct === opt;

                                                            const isChosen =
                                                                chosen === opt;

                                                            let optionStyle =
                                                                "bg-gray-50 text-gray-700";

                                                            if (isCorrect) {
                                                                optionStyle =
                                                                    "bg-green-100 text-green-700 font-semibold";
                                                            } else if (isChosen) {
                                                                optionStyle =
                                                                    "bg-red-100 text-red-700 font-semibold";
                                                            }

                                                            return (

                                                                <View
                                                                    key={opt}
                                                                    className={`px-3 py-2 rounded-lg mb-2 ${optionStyle.split(" ")[0]}`}
                                                                >

                                                                    <Text
                                                                        className={`text-sm ${
                                                                            isCorrect
                                                                                ? "text-green-700 font-bold"
                                                                                : isChosen
                                                                                ? "text-red-700 font-bold"
                                                                                : "text-gray-700"
                                                                        }`}
                                                                    >
                                                                        {opt}.{" "}
                                                                        {q[
                                                                            `option_${opt.toLowerCase()}`
                                                                        ]}

                                                                        {isCorrect && " ✅"}

                                                                        {isChosen && !isCorrect && " ❌"}
                                                                    </Text>

                                                                </View>

                                                            );
                                                        }
                                                    )}

                                                    {/* CORRECT ANSWER */}

                                                    {answer &&
                                                        chosen !== correct && (

                                                            <View className="bg-green-50 p-3 rounded-lg mt-2">

                                                                <Text className="text-green-700 font-bold text-sm">
                                                                    Correct Answer: {correct}
                                                                </Text>

                                                            </View>

                                                        )}

                                                </View>

                                            );
                                        }
                                    )}

                                </View>

                            </ScrollView>

                        )}

                    </View>

                </View>

            </Modal>

            {/* =====================================
                PREVIEW LOADING
            ===================================== */}

            <Modal
                visible={loadingPreview}
                transparent={true}
                animationType="fade"
            >

                <View className="flex-1 bg-black/40 items-center justify-center">

                    <View className="bg-white px-8 py-6 rounded-xl items-center">

                        <ActivityIndicator
                            size="large"
                            color="#2563eb"
                        />

                        <Text className="text-gray-700 font-medium mt-3">
                            Loading preview...
                        </Text>

                    </View>

                </View>

            </Modal>

        </View>
    );
}
