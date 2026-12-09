
import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  FlatList,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from "react-native";

import { X, Eye, Trash2, Award, FileText } from "lucide-react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";
import Toast from "react-native-toast-message";
import ExamFetchPdf from "./ExamFetchPdf";

// Fetch a complete exam result for PDF generation or other uses.
export async function fetchExamResult(id) {
  const res = await api.get(`/api/exam-results-pdf/${id}`);
  return res.data;
}

// Grade helper
const getGrade = (score, total) => {
  const percentage = total > 0 ? (score / total) * 100 : 0;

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
    grade === "Excellent" ? "#16a34a" :
    grade === "Very Good" ? "#2563eb" :
    grade === "Good" ? "#ca8a04" :
    grade === "Pass" ? "#9333ea" : "#dc2626";

  return {
    percentage,
    grade,
    badgeCount,
    gradeColor,
  };
};

// Animated badge
function ResultBadge({ index }) {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.spring(scale, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }).start();
    }, index * 200);

    return () => clearTimeout(timer);
  }, [index, scale]);

  return (
    <Animated.View
      style={{
        transform: [{ scale }],
      }}
      className="bg-yellow-400 px-3 py-2 rounded-full shadow-sm"
    >
      <Text className="text-white font-bold text-xs">
        🏅 Badge
      </Text>
    </Animated.View>
  );
}

export default function ExamResults() {
  const { user } = useAuth();

  const [results, setResults] = useState([]);
  const [preview, setPreview] = useState(null);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchResults = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const res = await api.get("/api/exam-results");

      setResults(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch exam results error:", err);

      setResults([]);

      Toast.show({
        type: "error",
        text1: "Failed to load exam results",
        text2:
          err.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const openPreview = async (id) => {
    try {
      setLoadingPreview(true);

      const res = await api.get(`/api/exam-results/${id}`);

      setPreview(res.data);
    } catch (err) {
      console.error("Exam preview error:", err);

      Toast.show({
        type: "error",
        text1: "Failed to load preview",
        text2:
          err.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setLoadingPreview(false);
    }
  };

  const closePreview = () => {
    setPreview(null);
  };

  const renderResult = ({ item }) => {
    const percentage =
      Number(item.total) > 0
        ? (Number(item.score) / Number(item.total)) * 100
        : 0;

    const displayName =
      user?.role === "student"
        ? item.teacher
        : item.student;

    return (
      <View className="bg-white rounded-xl border border-gray-200 p-4 mb-3 shadow-sm">

        {/* Person and course */}
        <View className="flex-row items-start">
          <View className="w-11 h-11 rounded-xl bg-blue-100 items-center justify-center">
            <FileText size={22} color="#2563eb" />
          </View>

          <View className="flex-1 ml-3">
            <Text className="text-gray-900 font-bold text-base">
              {item.exam_title || "Examination"}
            </Text>

            <Text className="text-gray-500 text-sm mt-1">
              {user?.role === "student" ? "Teacher: " : "Student: "}
              {displayName || "Unknown"}
            </Text>
          </View>
        </View>

        {/* Score details */}
        <View className="flex-row flex-wrap mt-4 pt-3 border-t border-gray-100">

          <View className="w-1/2 mb-3">
            <Text className="text-xs text-gray-500">
              Score
            </Text>

            <Text className="text-gray-900 font-bold text-base mt-1">
              {item.score}
            </Text>
          </View>

          <View className="w-1/2 mb-3">
            <Text className="text-xs text-gray-500">
              Total Score
            </Text>

            <Text className="text-gray-900 font-bold text-base mt-1">
              {item.total}
            </Text>
          </View>

          <View className="w-full">
            <Text className="text-xs text-gray-500">
              Ratio
            </Text>

            <Text className="text-green-700 font-bold text-base mt-1">
              {percentage.toFixed(2)}%
            </Text>
          </View>
        </View>

        {/* Preview */}
        <Pressable
          onPress={() => openPreview(item.id)}
          className="mt-2 bg-blue-600 active:bg-blue-700 rounded-lg py-3 flex-row items-center justify-center"
        >
          <Eye size={17} color="#ffffff" />

          <Text className="text-white font-semibold text-sm ml-2">
            Preview
            {user?.role === "student" ? " & Download" : ""}
          </Text>
        </Pressable>

        {/* Original Remove placeholder */}
        <View className="mt-3">
          <View className="bg-red-50 border border-red-100 rounded-lg py-2 items-center">
            <Text className="text-red-600 text-xs font-semibold">
              Available for removal after 30 days
            </Text>
          </View>
        </View>

      </View>
    );
  };

  const score = Number(preview?.score) || 0;
  const total = Number(preview?.total_questions) || 0;

  const {
    percentage,
    grade,
    badgeCount,
    gradeColor,
  } = getGrade(score, total);

  const questions = preview?.exam?.questions || [];
  const answers = preview?.answers || [];

  return (
    <View className="flex-1 bg-gray-100 rounded-xl">

      {/* Header */}
      <View className="bg-gray-900 p-4 rounded-xl mb-4">
        <View className="flex-row items-center justify-center">
          <Award size={22} color="#ffffff" />

          <Text className="font-bold text-white text-lg ml-2">
            Exam Results ({results.length})
          </Text>
        </View>
      </View>

      {/* Results list */}
      {loading ? (
        <View className="flex-1 items-center justify-center py-16">
          <ActivityIndicator size="large" color="#2563eb" />

          <Text className="text-gray-500 mt-3">
            Loading exam results...
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderResult}
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingBottom: 30,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchResults(true)}
              colors={["#2563eb"]}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16">
              <FileText size={48} color="#9ca3af" />

              <Text className="text-gray-500 font-semibold text-base mt-4">
                No Exam Result Available
              </Text>

              <Text className="text-gray-400 text-sm mt-1 text-center">
                Your examination results will appear here.
              </Text>
            </View>
          }
        />
      )}

      {/* Preview modal */}
      <Modal
        visible={!!preview}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 bg-black/60 justify-center">

          <View className="flex-1 bg-white mt-8 rounded-t-2xl overflow-hidden">

            {/* Modal header */}
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200">
              <Text className="text-gray-900 font-bold text-lg">
                Exam Result Preview
              </Text>

              <Pressable
                onPress={closePreview}
                className="w-9 h-9 bg-gray-100 rounded-full items-center justify-center"
              >
                <X size={21} color="#374151" />
              </Pressable>
            </View>

            {preview && (
              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  padding: 16,
                  paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={false}
              >

                {/* Grade and PDF */}
                <View className="flex-row items-center justify-between mb-4">
                  <View className="flex-1 mr-2">
                    <Text
                      style={{ color: gradeColor }}
                      className="text-2xl font-bold"
                    >
                      {grade} Result 🎉
                    </Text>
                  </View>

                  {user?.role === "student" && (
                    <ExamFetchPdf result={preview} />
                  )}
                </View>

                {/* Student */}
                <Text className="text-gray-900 text-lg font-bold text-center mb-5">
                  {preview.student?.first_name || ""}
                  {" • "}
                  {preview.student?.last_name || ""}
                </Text>

                {/* Score card */}
                <View className="bg-white border border-gray-200 shadow-sm rounded-xl p-5 mb-6">

                  <Text className="text-sm text-black font-bold text-center">
                    Earn: {badgeCount} 🏅
                  </Text>

                  <View className="flex-row justify-between items-center mt-4">
                    <View className="flex-1">
                      <Text className="text-gray-500 text-xs">
                        Score
                      </Text>

                      <Text className="text-xl text-black font-bold mt-1">
                        {score} / {total}
                      </Text>
                    </View>

                    <View className="flex-1 items-end">
                      <Text className="text-gray-500 text-xs">
                        Percentage
                      </Text>

                      <Text className="text-green-600 font-bold text-lg mt-1">
                        {percentage.toFixed(1)}%
                      </Text>
                    </View>
                  </View>

                  <View className="border-t border-gray-100 mt-4 pt-3">
                    <Text className="text-sm text-gray-700 font-semibold">
                      Teacher:{" "}
                      {preview.exam?.teacher?.first_name || ""}
                      {" "}
                      {preview.exam?.teacher?.last_name || ""}
                    </Text>
                  </View>
                </View>

                {/* Badge animation */}
                {badgeCount > 0 && (
                  <View className="flex-row flex-wrap justify-center gap-2 mb-8">
                    {Array.from({ length: badgeCount }).map((_, index) => (
                      <ResultBadge key={index} index={index} />
                    ))}
                  </View>
                )}

                {/* Questions */}
                <Text className="text-gray-900 text-lg font-bold mb-4">
                  Questions & Answers
                </Text>

                {questions.map((q, index) => {
                  const answer = answers.find(
                    (a) =>
                      Number(a.question_id) === Number(q.id)
                  );

                  const correct =
                    q.correct_answer?.toUpperCase();

                  const chosen =
                    answer?.selected_answer?.toUpperCase();

                  return (
                    <View
                      key={q.id}
                      className="border border-gray-200 rounded-xl p-4 mb-4"
                    >
                      <Text className="font-bold text-gray-900 mb-3">
                        {index + 1}. {q.question}
                      </Text>

                      {["A", "B", "C", "D"].map((opt) => {
                        const isCorrect = correct === opt;
                        const isChosen = chosen === opt;

                        let background = "bg-white";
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
                            key={opt}
                            className={`${background} rounded-lg px-3 py-2 mb-2`}
                          >
                            <Text className={`${textColor} text-sm ${
                              isCorrect || isChosen ? "font-bold" : ""
                            }`}>
                              {opt}. {q[`option_${opt.toLowerCase()}`]}
                              {isCorrect ? " ✅" : ""}
                              {isChosen && !isCorrect ? " ❌" : ""}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}

                {questions.length === 0 && (
                  <Text className="text-gray-500 text-center py-6">
                    No questions available.
                  </Text>
                )}

              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Preview loading overlay */}
      <Modal
        visible={loadingPreview}
        transparent
        animationType="fade"
      >
        <View className="flex-1 bg-black/40 items-center justify-center">
          <View className="bg-white rounded-xl px-6 py-5 items-center">
            <ActivityIndicator size="large" color="#2563eb" />

            <Text className="text-gray-700 mt-3 font-medium">
              Loading preview...
            </Text>
          </View>
        </View>
      </Modal>

    </View>
  );
}
