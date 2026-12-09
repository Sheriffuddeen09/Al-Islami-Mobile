
import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Animated,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import api from "../Api/axios";
import ExamFetchPdf from "./ExamFetchPdf";
import { useAuth } from "../layout/AuthProvider";

export default function StudentExamResult() {
  const { resultId } = useLocalSearchParams();
  const router = useRouter();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const { user } = useAuth();

  useEffect(() => {
    let mounted = true;

    const fetchResult = async () => {
      try {
        const res = await api.get(
          `/api/exam-results/${resultId}`
        );

        if (mounted) {
          setResult(res.data);
        }
      } catch (error) {
        Toast.show({
          type: "error",
          text1:
            error.response?.data?.message ||
            "Unable to load exam result",
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (resultId) fetchResult();

    return () => {
      mounted = false;
    };
  }, [resultId]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-3">
          Loading exam result...
        </Text>
      </View>
    );
  }

  if (!result) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100 px-5">
        <Text className="text-gray-700 text-lg font-semibold">
          Exam result not found.
        </Text>

        <Pressable
          onPress={() => router.replace("/student/dashboard")}
          className="bg-gray-900 px-5 py-3 rounded-xl mt-4"
        >
          <Text className="text-white font-semibold">
            Back to Dashboard
          </Text>
        </Pressable>
      </View>
    );
  }

  const score = Number(result.score) || 0;
  const totalQuestions = Number(result.total_questions) || 0;

  const percentage =
    totalQuestions > 0
      ? (score / totalQuestions) * 100
      : 0;

  const grade =
    percentage >= 75
      ? "Excellent"
      : percentage >= 65
      ? "Very Good"
      : percentage >= 50
      ? "Good"
      : percentage >= 40
      ? "Pass"
      : "Fail";

  const badgeCount =
    grade === "Excellent"
      ? 5
      : grade === "Very Good"
      ? 3
      : grade === "Good"
      ? 2
      : grade === "Pass"
      ? 1
      : 0;

  const gradeColor =
    grade === "Excellent"
      ? "#16a34a"
      : grade === "Very Good"
      ? "#2563eb"
      : grade === "Good"
      ? "#ca8a04"
      : grade === "Pass"
      ? "#9333ea"
      : "#dc2626";

  const student = result.student || {};
  const teacher = result.exam?.teacher || {};
  const questions = result.exam?.questions || [];
  const answers = result.answers || [];

  return (
    <ScrollView
      className="flex-1 bg-gray-100"
      contentContainerStyle={{
        padding: 16,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* DASHBOARD BUTTON */}

      <Pressable
        onPress={() => router.replace("/student/dashboard")}
        className="self-start bg-gray-900 px-5 py-3 rounded-xl mb-5"
      >
        <Text className="text-white text-sm font-semibold">
          Dashboard
        </Text>
      </Pressable>

      {/* HEADER */}

      <View className="items-center mb-7">
        <Text
          style={{ color: gradeColor }}
          className="text-2xl font-bold text-center"
        >
          {grade} Result 🎉
        </Text>

        <Text className="text-gray-900 text-lg font-bold mt-3">
          {student.first_name || ""} • {student.last_name || ""}
        </Text>

        {user?.role === "student" && (
          <View className="mt-4">
            <ExamFetchPdf result={result} />
          </View>
        )}
      </View>

      {/* SCORE CARD */}

      <View className="bg-white rounded-2xl p-5 shadow-sm mb-6">
        <Text className="text-center text-gray-900 font-bold text-sm mb-5">
          Earn: {badgeCount} 🏅
        </Text>

        <View className="flex-row justify-between items-center flex-wrap gap-y-3">
          <View>
            <Text className="text-gray-500 text-xs">
              Your Score
            </Text>

            <Text className="text-2xl text-gray-900 font-bold mt-1">
              {score} / {totalQuestions}
            </Text>
          </View>

          <View>
            <Text className="text-gray-500 text-xs">
              Percentage
            </Text>

            <Text className="text-xl text-green-600 font-bold mt-1">
              {percentage.toFixed(1)}%
            </Text>
          </View>
        </View>

        <View className="h-px bg-gray-200 my-5" />

        <Text className="text-sm text-gray-700 font-semibold">
          Teacher: {teacher.first_name || ""}{" "}
          {teacher.last_name || ""}
        </Text>
      </View>

      {/* BADGES */}

      {badgeCount > 0 && (
        <View className="flex-row flex-wrap justify-center gap-3 mb-8">
          {Array.from({ length: badgeCount }).map((_, index) => (
            <AnimatedBadge
              key={index}
              index={index}
            />
          ))}
        </View>
      )}

      {/* QUESTIONS AND ANSWERS */}

      <View>
        <Text className="text-gray-900 text-lg font-bold mb-4">
          Questions & Answers
        </Text>

        {questions.map((question, index) => {
          const answer = answers.find(
            (item) =>
              Number(item.question_id) === Number(question.id)
          );

          const correct =
            question.correct_answer?.toUpperCase();

          const chosen =
            answer?.selected_answer?.toUpperCase();

          return (
            <View
              key={question.id}
              className="bg-white border border-gray-200 rounded-xl p-4 mb-4"
            >
              <Text className="text-gray-900 font-bold text-base mb-4 leading-6">
                {index + 1}. {question.question}
              </Text>

              {["A", "B", "C", "D"].map((option) => {
                const isCorrect = correct === option;
                const isChosen = chosen === option;

                let background = "bg-transparent";
                let textColor = "text-gray-700";

                if (isCorrect) {
                  background = "bg-green-100";
                  textColor = "text-green-700";
                } else if (isChosen) {
                  background = "bg-red-100";
                  textColor = "text-red-700";
                }

                return (
                  <View
                    key={option}
                    className={`px-3 py-3 rounded-lg mb-2 ${background}`}
                  >
                    <Text
                      className={`${textColor} ${
                        isCorrect || isChosen
                          ? "font-semibold"
                          : ""
                      }`}
                    >
                      {option}.{" "}
                      {question[
                        `option_${option.toLowerCase()}`
                      ]}

                      {isCorrect ? "  ✅" : ""}
                      {isChosen && !isCorrect ? "  ❌" : ""}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

// ------------------ ANIMATED BADGE ------------------

function AnimatedBadge({ index }) {
  const scale = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        delay: index * 200,
        friction: 5,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(rotate, {
        toValue: 1,
        duration: 600,
        delay: index * 200,
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => animation.stop();
  }, []);

  const rotation = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["-180deg", "0deg"],
  });

  return (
    <Animated.View
      style={{
        transform: [
          { scale },
          { rotate: rotation },
        ],
      }}
      className="bg-yellow-400 px-4 py-3 rounded-full shadow-sm"
    >
      <Text className="text-white font-bold">
        🏅 Badge
      </Text>
    </Animated.View>
  );
}
