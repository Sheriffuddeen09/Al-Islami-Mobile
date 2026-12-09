
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
} from "react-native";
import { ChevronDown, Check } from "lucide-react-native";

export default function ExamQuestionBuilder({
  index,
  question,
  setQuestions,
  setErrors,
}) {
  const [showAnswers, setShowAnswers] = useState(false);

  const update = (field, value) => {
    setQuestions((prev) => {
      const copy = [...prev];

      copy[index] = {
        ...copy[index],
        [field]: value,
      };

      return copy;
    });

    setErrors((prev) => ({
      ...prev,
      questions: "",
    }));
  };

  const selectAnswer = (answer) => {
    update("answer", answer);
    setShowAnswers(false);
  };

  const options = ["A", "B", "C", "D"];

  return (
    <View className="border border-gray-200 p-3 rounded-xl mt-4 bg-white">

      {/* Question heading */}
      <Text className="font-bold text-gray-900 text-base mb-3">
        Question {index + 1}
      </Text>

      {/* Question text */}
      <Text className="text-sm font-medium text-gray-600 mb-1">
        Question
      </Text>

      <TextInput
        value={question.question || ""}
        onChangeText={(value) => update("question", value)}
        placeholder="Enter your question..."
        placeholderTextColor="#9ca3af"
        multiline
        textAlignVertical="top"
        className="w-full min-h-24 mt-1 p-3 border border-gray-300 rounded-lg text-gray-900"
      />

      {/* Answer options */}
      <View className="mt-4">
        <Text className="text-sm font-semibold text-gray-700 mb-2">
          Answer Options
        </Text>

        {options.map((opt) => (
          <View key={opt} className="mb-3">
            <Text className="text-xs font-semibold text-gray-500 mb-1">
              OPTION {opt}
            </Text>

            <TextInput
              value={question[opt] || ""}
              onChangeText={(value) => update(opt, value)}
              placeholder={`Enter option ${opt}`}
              placeholderTextColor="#9ca3af"
              className="w-full p-3 border border-gray-300 rounded-lg text-gray-900"
            />
          </View>
        ))}
      </View>

      {/* Correct answer */}
      <View className="mt-2">
        <Text className="text-sm font-semibold text-gray-700 mb-2">
          Correct Answer
        </Text>

        <Pressable
          onPress={() => setShowAnswers((prev) => !prev)}
          className="flex-row items-center justify-between border border-gray-300 rounded-lg p-3"
        >
          <Text
            className={
              question.answer
                ? "text-gray-900 font-semibold"
                : "text-gray-400"
            }
          >
            {question.answer
              ? `Option ${question.answer}`
              : "Select Correct Answer"}
          </Text>

          <ChevronDown size={20} color="#64748b" />
        </Pressable>

        {showAnswers && (
          <View className="border border-gray-200 rounded-lg mt-2 overflow-hidden">
            {options.map((opt) => {
              const selected = question.answer === opt;

              return (
                <Pressable
                  key={opt}
                  onPress={() => selectAnswer(opt)}
                  className={`flex-row items-center justify-between p-3 ${
                    selected ? "bg-blue-50" : "bg-white"
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      selected ? "text-blue-700" : "text-gray-700"
                    }`}
                  >
                    Option {opt}
                  </Text>

                  {selected && (
                    <Check size={18} color="#2563eb" />
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}
