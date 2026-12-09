import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import { CheckCircle, XCircle, Award, ArrowLeft } from "lucide-react-native";

import api from "../Api/axios";
import AssignmentFetchPdf from "./AssignmentFetchPdf";
import { useAuth } from "../layout/AuthProvider";

export default function StudentAssignmentResult() {
  const { resultId } = useLocalSearchParams();
  const router = useRouter();

  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  const badgeAnimations = useRef(
    Array.from({ length: 5 }, () => ({
      scale: new Animated.Value(0),
      rotate: new Animated.Value(0),
    }))
  ).current;

  // --------------------------------------------------
  // FETCH RESULT
  // --------------------------------------------------

  useEffect(() => {
    if (!resultId) {
      setLoading(false);
      return;
    }

    let active = true;

    const fetchResult = async () => {
      try {
        const res = await api.get(
          `/api/assignment-results/${resultId}`
        );

        if (active) {
          setResult(res.data);
        }
      } catch (error) {
        console.error(
          "Failed to fetch assignment result:",
          error.response?.data || error
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchResult();

    return () => {
      active = false;
    };
  }, [resultId]);

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />

        <Text className="text-gray-600 mt-3">
          Loading assignment result...
        </Text>
      </View>
    );
  }

  if (!result) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center px-6">
        <Text className="text-gray-800 font-bold text-lg text-center">
          Unable to load assignment result
        </Text>

        <TouchableOpacity
          onPress={() => router.replace("/student/dashboard")}
          className="bg-blue-600 rounded-lg px-5 py-3 mt-5"
        >
          <Text className="text-white font-semibold">
            Back to Dashboard
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --------------------------------------------------
  // GRADE CALCULATION
  // --------------------------------------------------

  const totalQuestions = Number(result.total_questions) || 0;
  const score = Number(result.score) || 0;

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
      ? "text-green-600"
      : grade === "Very Good"
      ? "text-blue-600"
      : grade === "Good"
      ? "text-yellow-600"
      : grade === "Pass"
      ? "text-purple-600"
      : "text-red-600";

  const gradeBackground =
    grade === "Excellent"
      ? "bg-green-50"
      : grade === "Very Good"
      ? "bg-blue-50"
      : grade === "Good"
      ? "bg-yellow-50"
      : grade === "Pass"
      ? "bg-purple-50"
      : "bg-red-50";

  // --------------------------------------------------
  // BADGE ANIMATION
  // --------------------------------------------------

  useEffect(() => {
    if (!badgeCount) return;

    const animations = badgeAnimations
      .slice(0, badgeCount)
      .map((badge, index) => {
        return Animated.sequence([
          Animated.delay(index * 200),
          Animated.parallel([
            Animated.spring(badge.scale, {
              toValue: 1,
              friction: 5,
              tension: 80,
              useNativeDriver: true,
            }),
            Animated.timing(badge.rotate, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
        ]);
      });

    Animated.parallel(animations).start();

    return () => {
      animations.forEach((animation) => animation.stop());
    };
  }, [badgeCount]);

  // --------------------------------------------------
  // QUESTIONS
  // --------------------------------------------------

  const questions = result.assignment?.questions || [];
  const answers = result.answers || [];

  const getStudentAnswer = (questionId) => {
    return answers.find(
      (answer) =>
        Number(answer.question_id) === Number(questionId)
    );
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View className="flex-1 bg-gray-100">
      {/* HEADER */}
      <View className="bg-gray-900 px-4 py-3 flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => router.replace("/student/dashboard")}
          className="flex-row items-center"
        >
          <ArrowLeft size={20} color="#FFFFFF" />

          <Text className="text-white font-semibold ml-2">
            Dashboard
          </Text>
        </TouchableOpacity>

        <Text className="text-white font-bold text-base">
          Assignment Result
        </Text>

        <View className="w-8" />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
      >
        {/* RESULT HEADER */}
        <View className="items-center mt-3 mb-6">
          <Text
            className={`text-2xl font-bold text-center ${gradeColor}`}
          >
            {grade} Result 🎉
          </Text>

          <Text className="text-gray-900 text-lg font-bold mt-3 text-center">
            {result.student?.first_name} • {result.student?.last_name}
          </Text>

          {user?.role === "student" && (
            <View className="mt-4">
              <AssignmentFetchPdf result={result} />
            </View>
          )}
        </View>

        {/* SCORE CARD */}
        <View className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <View className="items-center mb-5">
            <Text className="text-sm text-gray-700 font-bold">
              Earn: {badgeCount} 🏅
            </Text>
          </View>

          <View className="flex-row justify-between items-center flex-wrap">
            <View className="mb-3">
              <Text className="text-xs text-gray-500 mb-1">
                Your Score
              </Text>

              <Text className="text-xl text-gray-900 font-bold">
                {score} / {totalQuestions}
              </Text>
            </View>

            <View className="mb-3">
              <Text className="text-xs text-gray-500 mb-1">
                Percentage
              </Text>

              <Text className="text-xl text-green-600 font-bold">
                {percentage.toFixed(1)}%
              </Text>
            </View>
          </View>

          <View className="border-t border-gray-100 pt-4 mt-2">
            <Text className="text-sm text-gray-700 text-center">
              <Text className="font-bold">Teacher: </Text>
              {result.assignment?.teacher?.first_name}{" "}
              {result.assignment?.teacher?.last_name}
            </Text>
          </View>
        </View>

        {/* BADGE ANIMATION */}
        {badgeCount > 0 && (
          <View className="flex-row flex-wrap justify-center mb-8">
            {Array.from({ length: badgeCount }).map((_, index) => {
              const badge = badgeAnimations[index];

              const rotate = badge.rotate.interpolate({
                inputRange: [0, 1],
                outputRange: ["-180deg", "0deg"],
              });

              return (
                <Animated.View
                  key={index}
                  style={{
                    transform: [
                      { scale: badge.scale },
                      { rotate },
                    ],
                  }}
                  className="bg-yellow-400 px-4 py-3 rounded-full m-1 flex-row items-center shadow-sm"
                >
                  <Award size={17} color="#FFFFFF" />

                  <Text className="text-white font-bold ml-2">
                    Badge
                  </Text>
                </Animated.View>
              );
            })}
          </View>
        )}

        {/* QUESTIONS AND ANSWERS */}
        <View>
          <Text className="text-gray-900 text-lg font-bold mb-4">
            Questions & Answers
          </Text>

          {questions.map((question, index) => {
            const answer = getStudentAnswer(question.id);

            const correct = question.correct_answer?.toUpperCase();
            const chosen = answer?.selected_answer?.toUpperCase();

            return (
              <View
                key={question.id}
                className="bg-white border border-gray-200 rounded-xl p-4 mb-5"
              >
                {/* QUESTION */}
                <Text className="font-bold text-gray-900 mb-4 text-base leading-6">
                  {index + 1}. {question.question}
                </Text>

                {/* OPTIONS */}
                {["A", "B", "C", "D"].map((opt) => {
                  const isCorrect = correct === opt;
                  const isChosen = chosen === opt;

                  const isWrongChoice = isChosen && !isCorrect;

                  let containerStyle = "bg-white border-gray-200";
                  let textStyle = "text-gray-700";
                  let Icon = null;
                  let iconColor = "";

                  if (isCorrect) {
                    containerStyle = "bg-green-50 border-green-300";
                    textStyle = "text-green-700 font-semibold";
                    Icon = CheckCircle;
                    iconColor = "#15803D";
                  } else if (isWrongChoice) {
                    containerStyle = "bg-red-50 border-red-300";
                    textStyle = "text-red-700 font-semibold";
                    Icon = XCircle;
                    iconColor = "#DC2626";
                  }

                  return (
                    <View
                      key={opt}
                      className={`flex-row items-center border rounded-lg px-3 py-3 mb-2 ${containerStyle}`}
                    >
                      <Text className={`font-bold mr-2 ${textStyle}`}>
                        {opt}.
                      </Text>

                      <Text className={`flex-1 text-sm leading-5 ${textStyle}`}>
                        {question[`option_${opt.toLowerCase()}`]}
                      </Text>

                      {Icon && (
                        <Icon
                          size={19}
                          color={iconColor}
                        />
                      )}
                    </View>
                  );
                })}

                {/* STUDENT ANSWER SUMMARY */}
                <View className="mt-3 border-t border-gray-100 pt-3">
                  <Text className="text-sm text-gray-600">
                    Your answer:{" "}
                    <Text
                      className={`font-bold ${
                        chosen === correct
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {chosen || "Not answered"}
                    </Text>
                  </Text>

                  <Text className="text-sm text-gray-600 mt-1">
                    Correct answer:{" "}
                    <Text className="text-green-700 font-bold">
                      {correct || "Not available"}
                    </Text>
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* BACK TO DASHBOARD */}
        <TouchableOpacity
          onPress={() => router.replace("/student/dashboard")}
          activeOpacity={0.8}
          className="bg-blue-600 rounded-xl py-4 items-center mt-2"
        >
          <Text className="text-white font-bold text-base">
            Back to Dashboard
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
