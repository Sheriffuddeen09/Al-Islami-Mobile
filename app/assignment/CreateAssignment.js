
import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";

import api from "../Api/axios";
import QuestionBuilder from "./QuestionBuilder";
import CopyLinkModal from "./CopyLinkModal";

export default function CreateAssignment() {
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [questions, setQuestions] = useState([]);
  const [duration, setDuration] = useState("30");

  const [loading, setLoading] = useState(false);
  const [showQuestions, setShowQuestions] = useState(true);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [assignmentLink, setAssignmentLink] = useState("");

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [errors, setErrors] = useState({
    title: "",
    dueAt: "",
    questions: "",
  });

  const addQuestion = () => {
    if (questions.length >= 20) {
      Toast.show({
        type: "error",
        text1: "Question limit reached",
        text2: "You cannot add more than 20 questions.",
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

    setShowQuestions(true);
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === "ios");

    if (event.type === "dismissed") return;

    if (selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
      const day = String(selectedDate.getDate()).padStart(2, "0");

      setDueAt(`${year}-${month}-${day}`);

      if (errors.dueAt) {
        setErrors((prev) => ({ ...prev, dueAt: "" }));
      }
    }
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

    const durationValue = Number(duration);

    if (!Number.isFinite(durationValue) || durationValue < 5) {
      newErrors.questions =
        newErrors.questions || "Duration must be at least 5 minutes";
      hasError = true;
    }

    if (hasError) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    // Keep the selected date as a local calendar date.
    // This avoids shifting the due date because of timezone conversion.
    const formattedDueAt = `${dueAt} 23:59:00`;

    try {
      const res = await api.post("/api/assignments", {
        title: title.trim(),
        due_at: formattedDueAt,
        duration_minutes: durationValue,
        questions,
      });

      const accessToken = res.data.access_token;

      if (!accessToken) {
        throw new Error("Assignment was created but no access link was returned.");
      }

      // Replace this with your production domain when deploying.
      const baseUrl = process.env.EXPO_PUBLIC_WEB_URL || "http://127.0.0.1:8000";

      const link = `${baseUrl}/student/assignment/${accessToken}`;

      Toast.show({
        type: "success",
        text1: "Assignment created!",
        text2: "Your assignment is ready to share.",
      });

      // Reset form
      setTitle("");
      setDueAt("");
      setDuration("30");
      setQuestions([]);

      setErrors({
        title: "",
        dueAt: "",
        questions: "",
      });

      setShowQuestions(false);

      setAssignmentLink(link);
      setShowCopyModal(true);
    } catch (err) {
      console.error("Create assignment error:", err);

      Toast.show({
        type: "error",
        text1: "Failed to create assignment",
        text2:
          err.response?.data?.message ||
          err.message ||
          "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-gray-900">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View className="mb-6">
          <Text className="text-2xl font-bold text-white">
            Create New Assignment
          </Text>

          <Text className="text-sm text-gray-300 mt-1">
            Set questions, due date, and share securely with students
          </Text>
        </View>

        {/* Assignment Details */}
        <View className="bg-white rounded-xl p-4 mb-4">
          {/* Title */}
          <View className="mb-4">
            <Text className="text-sm font-semibold text-gray-600 mb-2">
              Assignment Title
            </Text>

            <TextInput
              value={title}
              onChangeText={(value) => {
                setTitle(value);

                if (errors.title) {
                  setErrors((prev) => ({ ...prev, title: "" }));
                }
              }}
              placeholder="e.g. Hadith – Fiqhu Test"
              placeholderTextColor="#9CA3AF"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
            />

            {!!errors.title && (
              <Text className="text-red-600 text-sm font-semibold mt-2">
                {errors.title}
              </Text>
            )}
          </View>

          {/* Due Date */}
          <View className="mb-4">
            <Text className="text-sm font-semibold text-gray-600 mb-2">
              Due Date (Expired)
            </Text>

            <TouchableOpacity
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.8}
              className="border border-gray-300 rounded-lg px-4 py-3"
            >
              <Text className={dueAt ? "text-gray-900" : "text-gray-400"}>
                {dueAt || "Select due date"}
              </Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={dueAt ? new Date(`${dueAt}T12:00:00`) : new Date()}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                minimumDate={new Date()}
                onChange={handleDateChange}
              />
            )}

            {!!errors.dueAt && (
              <Text className="text-red-600 text-sm font-semibold mt-2">
                {errors.dueAt}
              </Text>
            )}
          </View>

          {/* Duration */}
          <View>
            <Text className="text-sm font-semibold text-gray-600 mb-2">
              Duration (minutes)
            </Text>

            <TextInput
              value={duration}
              onChangeText={setDuration}
              keyboardType="numeric"
              placeholder="30"
              placeholderTextColor="#9CA3AF"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
            />
          </View>
        </View>

        {/* Questions */}
        <View className="bg-gray-800 rounded-xl border border-gray-700 p-3 mb-4">
          {showQuestions && (
            <>
              <View className="flex-row justify-between items-center mb-4">
                <Text className="font-semibold text-white text-lg">
                  Questions
                </Text>

                <Text
                  className={`text-sm font-semibold ${
                    questions.length < 20
                      ? "text-red-300"
                      : "text-green-300"
                  }`}
                >
                  {questions.length} / 20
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
                <Text className="text-red-400 font-bold text-sm mb-3">
                  {errors.questions}
                </Text>
              )}
            </>
          )}

          {/* Add Question */}
          <TouchableOpacity
            onPress={addQuestion}
            activeOpacity={0.8}
            className="mt-3 border border-blue-400 rounded-lg px-4 py-3 items-center"
          >
            <Text className="text-blue-300 font-semibold text-sm">
              + Add Question
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Publish Button */}
      <View className="bg-gray-900 border-t border-gray-700 px-4 py-4">
        <TouchableOpacity
          onPress={submit}
          disabled={loading}
          activeOpacity={0.8}
          className={`rounded-lg py-4 items-center justify-center ${
            loading ? "bg-gray-500" : "bg-blue-600"
          }`}
        >
          {loading ? (
            <View className="flex-row items-center">
              <ActivityIndicator color="#FFFFFF" />
              <Text className="text-white font-semibold ml-2">
                Publishing...
              </Text>
            </View>
          ) : (
            <Text className="text-white font-bold text-base">
              Publish Assignment
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Copy Link Modal */}
      {showCopyModal && (
        <CopyLinkModal
          link={assignmentLink}
          onClose={() => setShowCopyModal(false)}
        />
      )}
    </View>
  );
}
