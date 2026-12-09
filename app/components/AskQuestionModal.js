
import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { X, Send, MessageCircle, ChevronDown } from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../Api/axios";

const AskQuestionModal = ({
  owner,
  categories = [],
  onClose,
}) => {
  const [category, setCategory] = useState(categories[0] || "");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCategories, setShowCategories] = useState(false);

  const formatCategory = (item) =>
    item
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  const handleSubmit = async () => {
    if (!category) {
      Toast.show({
        type: "error",
        text1: "Please select a question category.",
      });
      return;
    }

    if (!question.trim()) {
      Toast.show({
        type: "error",
        text1: "Please enter your question.",
      });
      return;
    }

    if (!owner?.id) {
      Toast.show({
        type: "error",
        text1: "Question owner not found.",
      });
      return;
    }

    setLoading(true);

    try {
      const response = await api.post(
        "/api/upgrade-questions",
        {
          owner_id: owner.id,
          category,
          question: question.trim(),
        },
        {
          withCredentials: true,
        }
      );

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Question submitted successfully.",
      });

      setQuestion("");
      onClose?.();
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to submit your question.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onClose?.();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/60 px-3 py-5"
      >
        <Pressable
          className="absolute inset-0"
          onPress={() => {
            if (!loading) onClose?.();
          }}
        />

        <View className="w-full max-w-lg max-h-[90%] self-center overflow-hidden rounded-2xl bg-white dark:bg-gray-900 shadow-2xl">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-gray-200 dark:border-gray-700 p-5">
            <View className="flex-row items-center flex-1 min-w-0">
              <View className="w-11 h-11 rounded-full bg-green-100 dark:bg-green-900/40 items-center justify-center mr-3">
                <MessageCircle
                  size={23}
                  color="#16a34a"
                />
              </View>

              <View className="flex-1">
                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                  Ask a Question
                </Text>

                <Text
                  numberOfLines={1}
                  className="text-sm text-gray-500"
                >
                  Ask {owner?.first_name || ""}{" "}
                  {owner?.last_name || ""}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                if (!loading) onClose?.();
              }}
              disabled={loading}
              className="p-2 rounded-full bg-gray-100 dark:bg-gray-800"
            >
              <X
                size={22}
                color="#9ca3af"
              />
            </Pressable>
          </View>

          {/* Scrollable Form */}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20 }}
          >
            {/* Category */}
            <View className="mb-5">
              <Text className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                Question Category
              </Text>

              <Pressable
                onPress={() =>
                  setShowCategories((prev) => !prev)
                }
                className="flex-row items-center justify-between rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-4"
              >
                <Text className="text-gray-900 dark:text-white flex-1">
                  {category
                    ? formatCategory(category)
                    : "Select a category"}
                </Text>

                <ChevronDown
                  size={19}
                  color="#9ca3af"
                />
              </Pressable>

              {showCategories && (
                <View className="mt-2 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-white dark:bg-gray-800">
                  <ScrollView
                    nestedScrollEnabled
                    style={{ maxHeight: 180 }}
                  >
                    {categories.map((item) => (
                      <Pressable
                        key={item}
                        onPress={() => {
                          setCategory(item);
                          setShowCategories(false);
                        }}
                        className={`p-4 border-b border-gray-100 dark:border-gray-700 ${
                          category === item
                            ? "bg-green-50 dark:bg-green-900/30"
                            : ""
                        }`}
                      >
                        <Text
                          className={`${
                            category === item
                              ? "text-green-700 dark:text-green-400 font-semibold"
                              : "text-gray-800 dark:text-gray-200"
                          }`}
                        >
                          {formatCategory(item)}
                        </Text>
                      </Pressable>
                    ))}

                    {categories.length === 0 && (
                      <Text className="p-4 text-gray-500">
                        No categories available.
                      </Text>
                    )}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Question */}
            <View className="mb-5">
              <Text className="text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                Your Question
              </Text>

              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder="Write your question here..."
                placeholderTextColor="#9ca3af"
                multiline
                textAlignVertical="top"
                maxLength={5000}
                editable={!loading}
                className="min-h-[150px] rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-gray-900 dark:text-white"
              />

              <Text className="text-right text-xs text-gray-500 mt-2">
                {question.length}/5000
              </Text>
            </View>

            {/* Pending message */}
            <View className="rounded-xl bg-green-50 dark:bg-green-900/20 p-4 mb-5">
              <Text className="text-sm text-green-700 dark:text-green-300 leading-5">
                Your question will be reviewed and answered by
                the Question Page owner before it is published.
              </Text>
            </View>

            {/* Submit */}
            <Pressable
              onPress={handleSubmit}
              disabled={
                loading ||
                !question.trim() ||
                !category
              }
              className={`w-full flex-row items-center justify-center rounded-xl py-4 ${
                loading || !question.trim() || !category
                  ? "bg-green-600/50"
                  : "bg-green-600"
              }`}
            >
              {loading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />
                  <Text className="text-white font-semibold ml-2">
                    Sending...
                  </Text>
                </>
              ) : (
                <>
                  <Send
                    size={18}
                    color="#ffffff"
                  />
                  <Text className="text-white font-semibold ml-2">
                    Submit Question
                  </Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default AskQuestionModal;
