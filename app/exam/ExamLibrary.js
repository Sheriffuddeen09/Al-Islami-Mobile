
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { useRouter } from "expo-router";
import { BookOpen, CalendarDays, ArrowRight, ClipboardList } from "lucide-react-native";

import api from "../Api/axios";

export default function ExamLibrary() {
  const router = useRouter();

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchExams = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const res = await api.get("/api/student/library/exam");

      setExams(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch exam library error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load your examinations."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const openExam = (item) => {
    const token = item?.exam?.access_token;

    if (!token) return;

    router.push(`/student/exams/${token}`);
  };

  const renderExam = ({ item }) => {
    const exam = item.exam;

    if (!exam) return null;

    return (
      <View className="bg-white border border-gray-200 rounded-xl p-4 mb-3 shadow-sm">

        <View className="flex-row items-start">
          <View className="w-11 h-11 bg-blue-100 rounded-xl items-center justify-center">
            <BookOpen size={22} color="#2563eb" />
          </View>

          <View className="flex-1 ml-3">
            <Text className="text-gray-900 font-bold text-base">
              {exam.title || "Untitled Examination"}
            </Text>

            <View className="flex-row items-center mt-2">
              <CalendarDays size={15} color="#6b7280" />

              <Text className="text-gray-500 text-xs ml-2">
                Due:{" "}
                {exam.due_at
                  ? new Date(exam.due_at).toLocaleString()
                  : "Not specified"}
              </Text>
            </View>
          </View>
        </View>

        <View className="border-t border-gray-100 mt-4 pt-3">
          <Pressable
            onPress={() => openExam(item)}
            className="bg-blue-600 active:bg-blue-700 rounded-lg py-3 px-4 flex-row items-center justify-center"
          >
            <Text className="text-white font-semibold text-sm mr-2">
              Continue Examination
            </Text>

            <ArrowRight size={17} color="#ffffff" />
          </Pressable>
        </View>

      </View>
    );
  };

  return (
    <View className="flex-1 bg-gray-100 rounded-xl shadow">

      {/* Header */}
      <View className="bg-gray-900 p-4 rounded-xl mb-4">
        <View className="flex-row items-center justify-center">
          <ClipboardList size={22} color="#ffffff" />

          <Text className="font-bold text-white text-lg ml-2">
            Examination Access ({exams.length})
          </Text>
        </View>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color="#2563eb" />

          <Text className="text-gray-500 mt-3">
            Loading examinations...
          </Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-5 py-12">
          <Text className="text-red-600 text-center mb-4">
            {error}
          </Text>

          <Pressable
            onPress={() => fetchExams()}
            className="bg-blue-600 px-6 py-3 rounded-lg"
          >
            <Text className="text-white font-semibold">
              Try Again
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={exams}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderExam}
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingBottom: 30,
            flexGrow: 1,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchExams(true)}
              colors={["#2563eb"]}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16">
              <BookOpen size={48} color="#9ca3af" />

              <Text className="text-gray-500 font-semibold mt-4 text-base">
                No Examination Available
              </Text>

              <Text className="text-gray-400 text-sm mt-1 text-center">
                Your available examinations will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}
