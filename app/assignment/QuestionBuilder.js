
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useState } from "react";
import { ChevronDown, Check } from "lucide-react-native";

export default function QuestionBuilder({
  index,
  question,
  setQuestions,
  setErrors,
}) {
  const [showAnswers, setShowAnswers] = useState(false);

  // Update a specific field of the question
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

  const options = ["A", "B", "C", "D"];

  return (
    <View className="border border-gray-200 p-3 rounded-xl mt-4 bg-white">
      {/* Question Heading */}
      <Text className="font-bold text-gray-800 text-base mb-3">
        Question {index + 1}
      </Text>

      {/* Question Input */}
      <TextInput
        value={question.question}
        onChangeText={(value) => update("question", value)}
        placeholder="Enter question"
        placeholderTextColor="#9CA3AF"
        multiline
        textAlignVertical="top"
        className="w-full min-h-24 mt-1 p-3 border border-gray-300 rounded-lg text-gray-800 bg-white"
      />

      {/* Answer Options */}
      <View className="mt-3">
        <Text className="text-sm font-semibold text-gray-600 mb-2">
          Answer Options
        </Text>

        {options.map((opt) => (
          <View key={opt} className="flex-row items-center mb-2">
            <View className="w-9 h-11 bg-gray-100 rounded-l-lg items-center justify-center border border-gray-300">
              <Text className="font-bold text-gray-700">{opt}</Text>
            </View>

            <TextInput
              value={question[opt]}
              onChangeText={(value) => update(opt, value)}
              placeholder={`Enter option ${opt}`}
              placeholderTextColor="#9CA3AF"
              className="flex-1 h-11 px-3 border border-gray-300 rounded-r-lg text-gray-800 bg-white"
            />
          </View>
        ))}
      </View>

      {/* Correct Answer Selector */}
      <View className="mt-3">
        <Text className="text-sm font-semibold text-gray-600 mb-2">
          Correct Answer
        </Text>

        <TouchableOpacity
          onPress={() => setShowAnswers((prev) => !prev)}
          activeOpacity={0.8}
          className="flex-row items-center justify-between border border-gray-300 rounded-lg px-3 py-3 bg-white"
        >
          <Text
            className={
              question.answer
                ? "text-gray-800 font-semibold"
                : "text-gray-400"
            }
          >
            {question.answer
              ? `Option ${question.answer}`
              : "Select correct answer"}
          </Text>

          <ChevronDown size={20} color="#6B7280" />
        </TouchableOpacity>

        {showAnswers && (
          <View className="border border-gray-200 rounded-lg mt-2 overflow-hidden">
            {options.map((opt) => {
              const selected = question.answer === opt;

              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    update("answer", opt);
                    setShowAnswers(false);
                  }}
                  activeOpacity={0.7}
                  className={`flex-row items-center justify-between px-4 py-3 ${
                    selected ? "bg-blue-50" : "bg-white"
                  }`}
                >
                  <Text
                    className={`font-semibold ${
                      selected ? "text-blue-600" : "text-gray-700"
                    }`}
                  >
                    Option {opt}
                  </Text>

                  {selected && (
                    <Check size={18} color="#2563EB" />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}
