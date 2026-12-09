
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  X,
  Plus,
  Trash2,
  CalendarDays,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../../Api/axios";

export default function CreatePollVotingModal({
  community,
  communityMessagesCache,
  activeCommunity,
  setCommunityMessages,
  onClose,
  onBack,
}) {
  const [question, setQuestion] = useState("");

  const [options, setOptions] = useState(["", ""]);

  const [multipleChoice, setMultipleChoice] = useState(false);

  const [expiresAt, setExpiresAt] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [loading, setLoading] = useState(false);

  const createPoll = async () => {
    if (!question.trim()) {
      Toast.show({
        type: "error",
        text1: "Enter a question.",
      });
      return;
    }

    const cleanedOptions = options
      .map((option) => option.trim())
      .filter(Boolean);

    if (cleanedOptions.length < 2) {
      Toast.show({
        type: "error",
        text1: "Add at least two options.",
      });
      return;
    }

    try {
      setLoading(true);

      const { data } = await api.post(
        "/api/community/poll/create",
        {
          community_id: community.id,
          question: question.trim(),
          options: cleanedOptions,
          multiple_choice: multipleChoice,
          expires_at: expiresAt || null,
        }
      );

      const newMessage = {
        ...data.message,
        poll: data.message.poll,
      };

      setCommunityMessages((prev) => {
        const updated = [...prev, newMessage];

        if (communityMessagesCache?.current && activeCommunity?.id) {
          communityMessagesCache.current[activeCommunity.id] = {
            ...communityMessagesCache.current[activeCommunity.id],
            messages: updated,
          };
        }

        return updated;
      });

      Toast.show({
        type: "success",
        text1: "Poll created.",
      });

      onClose?.();
      onBack?.();
    } catch (error) {
      console.error(
        "Create poll error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Failed to create poll.",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateOption = (index, value) => {
    setOptions((prev) =>
      prev.map((option, i) =>
        i === index ? value : option
      )
    );
  };

  const removeOption = (index) => {
    if (options.length <= 2) return;

    setOptions((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const addOption = () => {
    if (options.length >= 10) return;

    setOptions((prev) => [...prev, ""]);
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setShowDatePicker(false);
    }

    if (event?.type === "dismissed") return;

    if (selectedDate) {
      const year = selectedDate.getFullYear();
      const month = String(
        selectedDate.getMonth() + 1
      ).padStart(2, "0");
      const day = String(
        selectedDate.getDate()
      ).padStart(2, "0");

      setExpiresAt(`${year}-${month}-${day}`);
    }
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const dateValue = expiresAt
    ? new Date(`${expiresAt}T12:00:00`)
    : new Date();

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 justify-center px-4 py-6">
        <View className="bg-white w-full max-w-xl self-center rounded-2xl overflow-hidden max-h-[90%]">

          {/* HEADER */}
          <View className="flex-row justify-between items-center p-5 border-b border-gray-200">
            <Text className="font-bold text-xl text-gray-900">
              Create Poll Voting
            </Text>

            <Pressable
              onPress={onClose}
              disabled={loading}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={21} color="#374151" />
            </Pressable>
          </View>

          <ScrollView
            className="p-5"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* QUESTION */}
            <Text className="text-sm font-semibold text-gray-800 mb-2">
              Your question
            </Text>

            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder="Ask a question..."
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              editable={!loading}
              className="w-full border border-gray-300 rounded-xl p-3 text-gray-900 min-h-[100px]"
            />

            {/* OPTIONS */}
            <View className="mt-5">
              <Text className="text-sm font-semibold text-gray-800 mb-3">
                Poll options
              </Text>

              {options.map((option, index) => (
                <View
                  key={index}
                  className="flex-row items-center gap-2 mb-3"
                >
                  <TextInput
                    value={option}
                    onChangeText={(value) =>
                      updateOption(index, value)
                    }
                    placeholder={`Option ${index + 1}`}
                    placeholderTextColor="#9ca3af"
                    editable={!loading}
                    className="flex-1 border border-gray-300 rounded-xl p-3 text-gray-900"
                  />

                  {options.length > 2 && (
                    <Pressable
                      onPress={() => removeOption(index)}
                      disabled={loading}
                      className="w-10 h-10 items-center justify-center"
                    >
                      <Trash2 size={20} color="#ef4444" />
                    </Pressable>
                  )}
                </View>
              ))}

              <Pressable
                onPress={addOption}
                disabled={options.length >= 10 || loading}
                className="flex-row items-center gap-2 py-2"
              >
                <Plus size={19} color="#2563eb" />

                <Text className="text-blue-600 font-semibold">
                  Add option ({options.length}/10)
                </Text>
              </Pressable>
            </View>

            {/* MULTIPLE CHOICE */}
            <View className="flex-row items-center justify-between mt-5 py-3">
              <View className="flex-1 mr-3">
                <Text className="text-sm font-semibold text-gray-900">
                  Multiple Choices
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Allow voters to select more than one option.
                </Text>
              </View>

              <Switch
                value={multipleChoice}
                onValueChange={setMultipleChoice}
                disabled={loading}
                trackColor={{
                  false: "#d1d5db",
                  true: "#86efac",
                }}
                thumbColor={
                  multipleChoice ? "#16a34a" : "#f9fafb"
                }
              />
            </View>

            {/* EXPIRY DATE */}
            <View className="mt-4">
              <Text className="text-sm font-semibold text-gray-900 mb-2">
                Expires
              </Text>

              <Pressable
                onPress={openDatePicker}
                disabled={loading}
                className="flex-row items-center justify-between border border-gray-300 rounded-xl p-3"
              >
                <Text
                  className={
                    expiresAt
                      ? "text-gray-900"
                      : "text-gray-400"
                  }
                >
                  {expiresAt || "Choose expiration date"}
                </Text>

                <CalendarDays size={20} color="#6b7280" />
              </Pressable>

              {!!expiresAt && (
                <Pressable
                  onPress={() => setExpiresAt("")}
                  className="mt-2 self-start"
                >
                  <Text className="text-red-500 text-xs">
                    Remove expiration date
                  </Text>
                </Pressable>
              )}

              {showDatePicker && (
                <DateTimePicker
                  value={dateValue}
                  mode="date"
                  display={
                    Platform.OS === "ios"
                      ? "spinner"
                      : "default"
                  }
                  minimumDate={new Date()}
                  onChange={handleDateChange}
                />
              )}

              {Platform.OS === "ios" && showDatePicker && (
                <Pressable
                  onPress={() => setShowDatePicker(false)}
                  className="self-end mt-2 bg-green-600 px-4 py-2 rounded-lg"
                >
                  <Text className="text-white font-semibold">
                    Done
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CREATE BUTTON */}
            <Pressable
              onPress={createPoll}
              disabled={loading}
              className={`w-full rounded-xl py-4 items-center justify-center mt-6 mb-2 ${
                loading ? "bg-green-400" : "bg-green-600"
              }`}
            >
              {loading ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator color="white" />

                  <Text className="text-white font-semibold">
                    Creating...
                  </Text>
                </View>
              ) : (
                <Text className="text-white font-bold">
                  Create Poll
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
