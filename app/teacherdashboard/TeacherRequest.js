
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";

import api, { respondToRequest } from "../Api/axios";

export default function TeacherLiveRequests({
  proposalCounts = 0,
  setMessages,
  setActiveChat,
  togglePopup,
  fetchRequests,
  requests = [],
  loadingRequests = false,
  requestsError = false,
}) {
  const [loadingAction, setLoadingAction] = useState(null);
  const [deleteLoadingId, setDeleteLoadingId] = useState(null);
  const [loadingMessageId, setLoadingMessageId] = useState(null);

  // Clear completed request from teacher history
  const clearByTeacher = async (id) => {
    if (deleteLoadingId !== null || loadingAction !== null) return;

    setDeleteLoadingId(id);

    try {
      await api.delete(
        `/api/live-class/request/${id}/clear-teacher`
      );

      await fetchRequests();

      Alert.alert(
        "Success",
        "Request history removed successfully"
      );
    } catch (err) {
      console.error("Failed to remove request:", err);

      Alert.alert("Error", "Failed to remove request");
    } finally {
      setDeleteLoadingId(null);
    }
  };

  // Accept or decline request
  const handleResponse = async (id, action) => {
    if (loadingAction !== null || deleteLoadingId !== null) return;

    setLoadingAction({ id, action });

    try {
      await respondToRequest(id, action);

      await fetchRequests();

      if (action === "accepted") {
        Alert.alert(
          "Success",
          "Request accepted! You can start the live class now."
        );
      } else {
        Alert.alert(
          "Success",
          "Student request declined successfully"
        );
      }
    } catch (err) {
      console.error("Failed to respond to request:", err);

      Alert.alert("Error", "Something went wrong!");
    } finally {
      setLoadingAction(null);
    }
  };

  // Open private chat with student
  const handleMessage = async (req) => {
    if (loadingMessageId !== null) return;

    const studentId = req.student?.id;

    if (!studentId) {
      Alert.alert(
        "Error",
        "Student information is unavailable"
      );
      return;
    }

    setLoadingMessageId(req.id);

    try {
      const { data } = await api.get(
        `/api/chat/user/${studentId}`
      );

      setActiveChat(data.chat);
      setMessages(data.messages);

      togglePopup();
    } catch (err) {
      console.error("Failed to open chat:", err);

      Alert.alert("Error", "Failed to open chat");
    } finally {
      setLoadingMessageId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const RequestSkeleton = () => (
    <View className="border border-gray-200 p-4 rounded-xl mb-3">
      <View className="h-5 bg-gray-200 rounded w-40 mb-3" />
      <View className="h-3 bg-gray-200 rounded w-52 mb-4" />

      <View className="flex-row gap-2">
        <View className="h-9 w-20 bg-gray-200 rounded-lg" />
        <View className="h-9 w-20 bg-gray-200 rounded-lg" />
      </View>
    </View>
  );

  const getStatusStyle = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "accepted":
        return "bg-green-100 text-green-800";
      case "declined":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-white rounded-xl"
      contentContainerStyle={{ padding: 16 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Heading */}
      <View className="border-b-2 border-blue-800 pb-3 mb-5">
        <Text className="font-bold text-lg text-black">
          Student Requests ({proposalCounts} pending)
        </Text>
      </View>

      {/* Initial loading */}
      {loadingRequests && (
        <View>
          {[1, 2, 3].map((item) => (
            <RequestSkeleton key={item} />
          ))}
        </View>
      )}

      {/* Error state */}
      {!loadingRequests && requestsError && (
        <View className="items-center py-8">
          <Text className="text-red-500 mb-4 text-center">
            Failed to load student requests.
          </Text>

          <Pressable
            onPress={fetchRequests}
            className="px-5 py-3 bg-blue-800 rounded-lg"
          >
            <Text className="text-white font-semibold">
              Try Again
            </Text>
          </Pressable>
        </View>
      )}

      {/* Empty state */}
      {!loadingRequests &&
        !requestsError &&
        requests.length === 0 && (
          <View className="items-center py-10">
            <Text className="text-4xl mb-3">📭</Text>

            <Text className="text-gray-600 font-semibold">
              No student requests yet
            </Text>

            <Text className="text-gray-400 text-sm mt-1 text-center">
              New live class requests will appear here.
            </Text>
          </View>
        )}

      {/* Request list */}
      {!loadingRequests &&
        !requestsError &&
        requests.map((req) => {
          const isAccepting =
            loadingAction?.id === req.id &&
            loadingAction?.action === "accepted";

          const isDeclining =
            loadingAction?.id === req.id &&
            loadingAction?.action === "declined";

          const isDeleting = deleteLoadingId === req.id;

          const isMessaging = loadingMessageId === req.id;

          const studentName = [
            req.student?.first_name,
            req.student?.last_name,
          ]
            .filter(Boolean)
            .join(" ") || "Unknown student";

          return (
            <View
              key={req.id}
              className="border border-gray-200 p-4 rounded-xl mb-3"
            >
              {/* Student details */}
              <Text className="font-bold text-lg text-black">
                {studentName}
              </Text>

              <Text className="text-sm text-gray-600 font-semibold mt-2">
                Requested {formatDate(req.created_at)}
              </Text>

              {/* Status */}
              <View
                className={`self-start mt-3 px-3 py-1 rounded-full ${getStatusStyle(
                  req.status
                )}`}
              >
                <Text className="text-xs font-semibold">
                  {req.status}
                </Text>
              </View>

              {/* Actions */}
              <View className="flex-row flex-wrap items-center gap-2 mt-4">
                {/* Accept and decline */}
                {req.status === "pending" && (
                  <>
                    <Pressable
                      onPress={() =>
                        handleResponse(req.id, "accepted")
                      }
                      disabled={
                        loadingAction !== null ||
                        deleteLoadingId !== null
                      }
                      className={`px-4 py-3 rounded-lg flex-row items-center justify-center ${
                        loadingAction !== null ||
                        deleteLoadingId !== null
                          ? "bg-green-400"
                          : "bg-green-600"
                      }`}
                    >
                      {isAccepting ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />
                      ) : (
                        <Text className="text-white font-semibold text-sm">
                          Accept
                        </Text>
                      )}
                    </Pressable>

                    <Pressable
                      onPress={() =>
                        handleResponse(req.id, "declined")
                      }
                      disabled={
                        loadingAction !== null ||
                        deleteLoadingId !== null
                      }
                      className={`px-4 py-3 rounded-lg flex-row items-center justify-center ${
                        loadingAction !== null ||
                        deleteLoadingId !== null
                          ? "bg-red-400"
                          : "bg-red-600"
                      }`}
                    >
                      {isDeclining ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />
                      ) : (
                        <Text className="text-white font-semibold text-sm">
                          Decline
                        </Text>
                      )}
                    </Pressable>
                  </>
                )}

                {/* Message after acceptance */}
                {req.status === "accepted" && (
                  <Pressable
                    onPress={() => handleMessage(req)}
                    disabled={isMessaging}
                    className="px-4 py-3 rounded-lg bg-blue-800 flex-row items-center justify-center"
                  >
                    {isMessaging ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : (
                      <Text className="text-white font-semibold text-sm">
                        💬 Message
                      </Text>
                    )}
                  </Pressable>
                )}

                {/* Clear completed request */}
                {req.status !== "pending" && (
                  <Pressable
                    onPress={() => clearByTeacher(req.id)}
                    disabled={
                      deleteLoadingId !== null ||
                      loadingAction !== null
                    }
                    className="p-3 rounded-lg bg-gray-100"
                  >
                    {isDeleting ? (
                      <ActivityIndicator
                        size="small"
                        color="#1e40af"
                      />
                    ) : (
                      <Text className="text-red-600 text-lg font-bold">
                        ✕
                      </Text>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
    </ScrollView>
  );
}
