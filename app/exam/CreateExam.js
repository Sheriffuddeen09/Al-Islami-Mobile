
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { Plus, Calendar, ChevronDown } from "lucide-react-native";

import api from "../Api/axios";
import QuestionBuilder from "./ExamQuestionBuilder";
import CopyLinkModal from "./CopyLinkExamModal";

export default function CreateExam() {
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [questions, setQuestions] = useState([]);
  const [duration, setDuration] = useState("30");
  const [loading, setLoading] = useState(false);

  const [showExamQuestions, setShowExamQuestions] = useState(true);
  const [showExamCopyModal, setShowExamCopyModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [examLink, setExamLink] = useState("");

  const [errors, setErrors] = useState({
    title: "",
    dueAt: "",
    questions: "",
  });

  // Format date as YYYY-MM-DD using local date components.
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const addQuestion = () => {
    if (questions.length >= 50) {
      Toast.show({
        type: "error",
        text1: "Question limit reached",
        text2: "You cannot add more than 50 questions.",
      });
      return;
    }

    setQuestions((prev) => [
      ...prev,
      {
        question: "",
        A: "",
        B: "",
        C: "",
        D: "",
        answer: "",
      },
    ]);

    setShowExamQuestions(true);
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event.type === "dismissed" || !selectedDate) {
      return;
    }

    setDueAt(formatDate(selectedDate));

    setErrors((prev) => ({
      ...prev,
      dueAt: "",
    }));
  };

  const submit = async () => {
    const newErrors = {
      title: "",
      dueAt: "",
      questions: "",
    };

    let hasError = false;

    if (!title.trim()) {
      newErrors.title = "Please input exam title";
      hasError = true;
    }

    if (!dueAt) {
      newErrors.dueAt = "Please select due date";
      hasError = true;
    }

    if (questions.length === 0) {
      newErrors.questions = "Please add at least one question";
      hasError = true;
    }

    const invalidQuestionIndex = questions.findIndex(
      (q) =>
        !q.question?.trim() ||
        !q.A?.trim() ||
        !q.B?.trim() ||
        !q.C?.trim() ||
        !q.D?.trim() ||
        !q.answer
    );

    if (invalidQuestionIndex !== -1) {
      newErrors.questions = `Please complete question ${
        invalidQuestionIndex + 1
      }`;
      hasError = true;
    }

    const numericDuration = Number(duration);

    if (!duration || !Number.isFinite(numericDuration) || numericDuration < 5) {
      Toast.show({
        type: "error",
        text1: "Invalid exam duration",
        text2: "Duration must be at least 5 minutes.",
      });
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    // Configure this as your actual public website URL.
    const webUrl = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/+$/, "");

    if (!webUrl) {
      Toast.show({
        type: "error",
        text1: "Website URL is not configured",
        text2: "Please set EXPO_PUBLIC_WEB_URL in your environment.",
      });
      return;
    }

    setErrors({
      title: "",
      dueAt: "",
      questions: "",
    });

    setLoading(true);

    // Preserve the original backend date format.
    const formattedDueAt = new Date(
      `${dueAt}T00:00:00.000Z`
    )
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");

    try {
      const res = await api.post("/api/exams", {
        title: title.trim(),
        due_at: formattedDueAt,
        duration_minutes: numericDuration,
        questions,
      });

      const token = res.data?.access_token;

      if (!token) {
        throw new Error("Exam was created, but no access token was returned.");
      }

      const link = `${webUrl}/student/exams/${token}`;

      setExamLink(link);

      // Copy the examination link automatically.
      try {
        await Clipboard.setStringAsync(link);

        Toast.show({
          type: "success",
          text1: "Exam created successfully 🎉",
          text2: "Examination link copied.",
        });
      } catch (clipboardError) {
        Toast.show({
          type: "success",
          text1: "Exam created successfully 🎉",
          text2: "You can copy the link from the next screen.",
        });
      }

      // Reset the form.
      setTitle("");
      setDueAt("");
      setDuration("30");
      setQuestions([]);

      setErrors({
        title: "",
        dueAt: "",
        questions: "",
      });

      setShowExamQuestions(false);
      setShowExamCopyModal(true);
    } catch (err) {
      console.error("Create exam error:", err);

      Toast.show({
        type: "error",
        text1: "Failed to create exam",
        text2:
          err.response?.data?.message ||
          err.message ||
          "Something went wrong.",
      });
    } finally {
      setLoading(false);
    }
  };

  const selectedDate = dueAt
    ? new Date(`${dueAt}T12:00:00`)
    : new Date();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-blue-900"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingVertical: 24,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-white">
            Create New Exam
          </Text>

          <Text className="text-sm text-white mt-1">
            Set Exam questions, due date, and share securely with students
          </Text>
        </View>

        {/* Exam details */}
        <View className="bg-white rounded-xl p-4 mb-3 border border-gray-200">

          {/* Title */}
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-600 mb-2">
              Exam Title
            </Text>

            <TextInput
              value={title}
              onChangeText={(value) => {
                setTitle(value);

                if (errors.title) {
                  setErrors((prev) => ({
                    ...prev,
                    title: "",
                  }));
                }
              }}
              placeholder="e.g. Hadith – Fiqhu Test"
              placeholderTextColor="#9ca3af"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
            />

            {!!errors.title && (
              <Text className="text-red-600 font-semibold text-xs mt-2">
                {errors.title}
              </Text>
            )}
          </View>

          {/* Due date */}
          <View className="mb-4">
            <Text className="text-sm font-medium text-gray-600 mb-2">
              Due Date (Expired)
            </Text>

            <Pressable
              onPress={() => setShowDatePicker(true)}
              className="flex-row items-center justify-between border border-gray-300 rounded-lg px-4 py-3"
            >
              <Text
                className={
                  dueAt
                    ? "text-gray-900"
                    : "text-gray-400"
                }
              >
                {dueAt || "Select examination due date"}
              </Text>

              <Calendar size={20} color="#64748b" />
            </Pressable>

            {showDatePicker && (
              <View className="mt-3">
                <DateTimePicker
                  value={selectedDate}
                  mode="date"
                  display={
                    Platform.OS === "ios" ? "spinner" : "default"
                  }
                  minimumDate={new Date()}
                  onChange={handleDateChange}
                />

                {Platform.OS === "ios" && (
                  <Pressable
                    onPress={() => setShowDatePicker(false)}
                    className="bg-blue-600 rounded-lg py-2 mt-2 items-center"
                  >
                    <Text className="text-white font-semibold">
                      Done
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {!!errors.dueAt && (
              <Text className="text-red-600 font-semibold text-xs mt-2">
                {errors.dueAt}
              </Text>
            )}
          </View>

          {/* Duration */}
          <View>
            <Text className="text-sm font-medium text-gray-600 mb-2">
              Duration (minutes)
            </Text>

            <TextInput
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
              placeholder="30"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900"
            />
          </View>
        </View>

        {/* Questions */}
        <View className="bg-blue-800 rounded-xl border border-blue-700 p-3 mb-4">

          {showExamQuestions && (
            <>
              <View className="flex-row justify-between items-center mb-3">
                <Text className="font-semibold text-white text-lg">
                  Questions
                </Text>

                <Text
                  className={`text-sm font-semibold ${
                    questions.length < 50
                      ? "text-red-300"
                      : "text-green-300"
                  }`}
                >
                  {questions.length} / 50
                </Text>
              </View>

              {questions.map((question, index) => (
                <View key={index} className="mb-4">
                  <QuestionBuilder
                    index={index}
                    question={question}
                    setQuestions={setQuestions}
                    setErrors={setErrors}
                  />
                </View>
              ))}

              {!!errors.questions && (
                <Text className="text-red-300 font-bold text-sm mb-3">
                  {errors.questions}
                </Text>
              )}
            </>
          )}

          <Pressable
            onPress={addQuestion}
            className="mt-3 flex-row items-center justify-center gap-2 px-4 py-3 rounded-lg border border-white"
          >
            <Plus size={18} color="#ffffff" />

            <Text className="text-white text-sm font-semibold">
              Add Question
            </Text>
          </Pressable>
        </View>

        {/* Publish */}
        <View className="border-t border-blue-700 mt-2 py-4 items-end">
          <Pressable
            onPress={submit}
            disabled={loading}
            className={`px-6 py-3 rounded-lg flex-row items-center justify-center ${
              loading ? "bg-gray-400" : "bg-blue-600"
            }`}
          >
            {loading ? (
              <>
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />
                <Text className="text-white font-semibold ml-2">
                  Publishing...
                </Text>
              </>
            ) : (
              <Text className="text-white font-semibold">
                Publish Exam
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Copy exam link */}
      {showExamCopyModal && (
        <CopyLinkModal
          link={examLink}
          onClose={() => setShowExamCopyModal(false)}
        />
      )}
    </KeyboardAvoidingView>
  );
}
