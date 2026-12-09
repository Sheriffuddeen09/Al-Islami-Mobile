
import { useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  CheckCircle2,
  Clock,
  Users,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../../Api/axios";

export default function PollMessage({
  message,
  isAdmin,
  selectedOption,
  setSelectedOption,
  showVoters,
  setShowVoters,
  onPollUpdated,
}) {
  const [loading, setLoading] = useState(false);

  const [localPoll, setLocalPoll] = useState(
    message?.poll_data ?? message?.poll ?? null
  );

  const poll = localPoll;

  if (!poll) return null;

  const isExpired =
    poll.expires_at &&
    new Date(poll.expires_at).getTime() < Date.now();

  const alreadyVoted = poll.options?.some(
    (option) => option.user_voted
  );

  const disableVote =
    isAdmin ||
    loading ||
    alreadyVoted ||
    isExpired;

  const submitVote = async (optionId) => {
    if (disableVote) return;

    try {
      setLoading(true);

      const { data } = await api.post(
        "/api/community/poll/vote",
        {
          poll_id: poll.id,
          option_ids: [optionId],
        }
      );

      const updatedPoll = {
        ...poll,
        options: data.poll.options,
        total_votes: data.poll.total_votes,
      };

      setLocalPoll(updatedPoll);

      // Optional parent callback to synchronize message/cache state
      onPollUpdated?.(updatedPoll);

      Toast.show({
        type: "success",
        text1: "Vote submitted",
      });
    } catch (error) {
      console.error(
        "Poll voting error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to vote",
      });
    } finally {
      setLoading(false);
    }
  };

  const openVoters = (option) => {
    setSelectedOption?.(option);
    setShowVoters?.(true);
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
  };

  const formatTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View className="px-4 mt-3">

      {/* MULTIPLE CHOICE LABEL */}
      {poll.multiple_choice && (
        <View className="mb-4">
          <View className="self-start bg-blue-100 rounded-full px-3 py-1">
            <Text className="text-xs text-blue-700 font-semibold">
              Multiple Choice
            </Text>
          </View>
        </View>
      )}

      {/* POLL OPTIONS */}
      <View className="gap-3">
        {poll.options?.map((option) => (
          <View
            key={option.id}
            className="rounded-xl border border-gray-300 p-3 bg-white"
          >
            {/* ADMIN VIEW VOTERS */}
            {isAdmin && (
              <View className="flex-row justify-end mb-2">
                <Pressable
                  onPress={() => openVoters(option)}
                  className="flex-row items-center gap-1 px-2 py-1"
                >
                  <Users size={14} color="#1d4ed8" />

                  <Text className="text-xs text-blue-800 font-medium">
                    View Voters
                  </Text>
                </Pressable>
              </View>
            )}

            {/* OPTION BUTTON */}
            <Pressable
              disabled={disableVote}
              onPress={() => submitVote(option.id)}
              className={`w-full ${
                disableVote ? "opacity-90" : "opacity-100"
              }`}
            >
              {/* OPTION TEXT AND VOTE COUNT */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 mr-2">
                  {option.user_voted ? (
                    <CheckCircle2
                      size={22}
                      color="#16a34a"
                    />
                  ) : (
                    <View className="w-5 h-5 rounded-full border-2 border-gray-500" />
                  )}

                  <Text className="text-black font-medium flex-1">
                    {option.option}
                  </Text>
                </View>

                <Text className="text-black font-bold">
                  {option.votes ?? 0}
                </Text>
              </View>

              {/* PROGRESS BAR */}
              <View className="mt-3">
                <View className="h-2 rounded-full bg-gray-200 overflow-hidden">
                  <View
                    className="h-full bg-green-500 rounded-full"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, Number(option.percentage) || 0)
                      )}%`,
                    }}
                  />
                </View>

                <Text className="text-xs text-gray-500 mt-1 text-right">
                  {Number(option.percentage || 0).toFixed(1)}%
                </Text>
              </View>
            </Pressable>
          </View>
        ))}
      </View>

      {/* FOOTER */}
      <View className="mt-6 border-t border-gray-500 pt-4">

        <View className="flex-row justify-between items-center">
          <View className="flex-row items-center">
            <Text className="text-sm text-white">
              Total Votes
            </Text>

            <Text className="ml-2 font-bold text-white">
              {poll.total_votes ?? 0}
            </Text>
          </View>

          {poll.expires_at && (
            <View className="flex-row items-center gap-1">
              <Clock size={15} color="#d1d5db" />

              <View>
                <Text className="text-xs text-gray-300">
                  {formatDate(message.created_at)}
                </Text>

                <Text className="text-xs text-gray-300">
                  {formatTime(message.created_at)}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* POLL CLOSED */}
        {isExpired && (
          <View className="mt-4 bg-red-100 rounded-lg p-3 items-center">
            <Text className="text-red-600 font-semibold">
              Poll Closed
            </Text>
          </View>
        )}

        {/* ALREADY VOTED */}
        {!isExpired && alreadyVoted && (
          <View className="mt-4 bg-green-100 rounded-lg p-3 items-center">
            <Text className="text-green-700 font-semibold">
              ✓ You have already voted.
            </Text>
          </View>
        )}

        {/* VOTING INSTRUCTIONS */}
        {!alreadyVoted && !isExpired && !isAdmin && (
          <View className="mt-4 items-center">
            <Text className="text-xs text-gray-300">
              Tap any option to vote.
            </Text>
          </View>
        )}

        {/* LOADING */}
        {loading && (
          <View className="flex-row justify-center mt-4">
            <ActivityIndicator
              size="large"
              color="#16a34a"
            />
          </View>
        )}
      </View>
    </View>
  );
}
