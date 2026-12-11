
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import {
  MessageCircle,
  RefreshCw,
  Trash2,
  CalendarDays,
  User,
  GraduationCap,
  Clock,
} from "lucide-react-native";

import api from "../Api/axios";

export default function StudentRequest({
  setMessages,
  setActiveChat,
  togglePopup,
  fetchMyRequests,
  myRequests = [],
  loading = false,
}) {
  const [actionLoading, setActionLoading] = useState({});
  const [deleteLoading, setDeleteLoading] = useState({});
  const [loadingMessageId, setLoadingMessageId] = useState(null);

  const requests = Array.isArray(myRequests) ? myRequests : [];

  // Remove request history
  const clearStudentRequest = async (id) => {
    if (deleteLoading[id]) return;

    setDeleteLoading((prev) => ({
      ...prev,
      [id]: true,
    }));

    try {
      await api.delete(
        `/api/live-class/request/${id}/clear-student`
      );

      await fetchMyRequests?.();

      Alert.alert(
        "Success",
        "History request removed successfully."
      );
    } catch (error) {
      console.error("Failed to remove request:", error);

      Alert.alert(
        "Error",
        "Failed to remove request."
      );
    } finally {
      setDeleteLoading((prev) => ({
        ...prev,
        [id]: false,
      }));
    }
  };

  // Resend declined request
  const handleResend = async (requestId, teacherId) => {
    if (actionLoading[requestId]) return;

    setActionLoading((prev) => ({
      ...prev,
      [requestId]: true,
    }));

    try {
      await api.post("/api/live-class/request", {
        teacher_id: teacherId,
      });

      await fetchMyRequests?.();

      Alert.alert(
        "Success",
        "Request resent successfully!"
      );
    } catch (error) {
      console.error(error);

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Failed to resend request."
      );
    } finally {
      setActionLoading((prev) => ({
        ...prev,
        [requestId]: false,
      }));
    }
  };

  // Open teacher chat
  const openTeacherChat = async (req) => {
    if (!req.teacher_id) {
      Alert.alert(
        "Unavailable",
        "Teacher information is unavailable."
      );
      return;
    }

    if (loadingMessageId !== null) return;

    setLoadingMessageId(req.id);

    try {
      const { data } = await api.get(
        `/api/chat/user/${req.teacher_id}`
      );

      setActiveChat(data.chat);
      setMessages(data.messages);

      if (togglePopup) {
        togglePopup();
      }
    } catch (error) {
      console.error("Failed to open chat:", error);

      Alert.alert(
        "Error",
        "Failed to open chat."
      );
    } finally {
      setLoadingMessageId(null);
    }
  };

  // Parse teacher information safely
  const getTeacherInfo = (teacher) => {
    try {
      return typeof teacher?.teacher_info === "string"
        ? JSON.parse(teacher.teacher_info)
        : teacher?.teacher_info || {};
    } catch {
      return {};
    }
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleDateString();
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "accepted":
        return {
          background: "bg-green-100",
          text: "text-green-800",
          label: "Accepted",
        };

      case "declined":
        return {
          background: "bg-red-100",
          text: "text-red-800",
          label: "Declined",
        };

      default:
        return {
          background: "bg-blue-100",
          text: "text-blue-800",
          label: "Pending",
        };
    }
  };

  const showRemoveColumn = requests.some((req) =>
    ["accepted", "declined"].includes(req.status)
  );

  if (loading) {
    return (
      <View className="flex-1 p-4">
        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="bg-white rounded-2xl border border-gray-200 p-5 mb-3"
          >
            <View className="h-5 w-3/4 bg-gray-200 rounded mb-3" />
            <View className="h-4 w-1/2 bg-gray-200 rounded mb-3" />
            <View className="h-4 w-2/3 bg-gray-200 rounded mb-3" />
            <View className="h-10 w-full bg-gray-200 rounded-lg" />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View className="flex-1 w-full px-3 py-4">
      {/* HEADER */}
      <View className="mb-5 border-b-2 border-blue-500 pb-3">
        <Text className="text-gray-900 dark:text-white text-xl font-bold">
          Live Class Requests
        </Text>

        <Text className="text-gray-500 text-sm mt-1">
          {requests.length} request{requests.length !== 1 ? "s" : ""}
        </Text>
      </View>

      {/* EMPTY STATE */}
      {requests.length === 0 ? (
        <View className="bg-white rounded-2xl p-8 items-center border border-gray-200">
          <View className="w-16 h-16 bg-gray-100 rounded-full items-center justify-center mb-3">
            <GraduationCap size={30} color="#6B7280" />
          </View>

          <Text className="text-gray-700 font-semibold text-base">
            No Teacher Request Sent
          </Text>

          <Text className="text-gray-400 text-sm mt-2 text-center">
            Your live class requests will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
        >
          {requests.map((req) => {
            const teacherInfo = getTeacherInfo(req.teacher);
            const statusStyle = getStatusStyle(req.status);

            const teacherName = req.teacher
              ? `${req.teacher.first_name || ""} ${
                  req.teacher.last_name || ""
                }`.trim()
              : "Teacher unavailable";

            const canRemove =
              req.status === "declined" ||
              (req.status === "accepted" && req.has_review);

            return (
              <View
                key={req.id}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 mb-4"
              >
                {/* TEACHER NAME AND STATUS */}
                <View className="flex-row justify-between items-start">
                  <View className="flex-row items-center flex-1 mr-2">
                    <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                      <User size={22} color="#1D4ED8" />
                    </View>

                    <View className="ml-3 flex-1">
                      <Text className="text-gray-900 font-bold text-base">
                        {teacherName}
                      </Text>

                      <Text className="text-gray-500 text-xs mt-1">
                        Teacher ID: {req.teacher_id || "N/A"}
                      </Text>
                    </View>
                  </View>

                  <View
                    className={`${statusStyle.background} rounded-full px-3 py-1`}
                  >
                    <Text
                      className={`${statusStyle.text} text-xs font-bold`}
                    >
                      {statusStyle.label}
                    </Text>
                  </View>
                </View>

                {/* TEACHER INFORMATION */}
                <View className="mt-4 bg-gray-50 rounded-xl p-3">
                  <View className="flex-row items-center mb-3">
                    <GraduationCap size={17} color="#2563EB" />

                    <Text className="text-gray-600 text-sm ml-2 flex-1">
                      Course:{" "}
                      <Text className="text-gray-900 font-semibold">
                        {teacherInfo.coursetitle || "N/A"}
                      </Text>
                    </Text>
                  </View>

                  <View className="flex-row items-center mb-3">
                    <Clock size={17} color="#2563EB" />

                    <Text className="text-gray-600 text-sm ml-2 flex-1">
                      Experience:{" "}
                      <Text className="text-gray-900 font-semibold">
                        {teacherInfo.experience || "N/A"}
                      </Text>
                    </Text>
                  </View>

                  <View className="flex-row items-center">
                    <CalendarDays size={17} color="#2563EB" />

                    <Text className="text-gray-600 text-sm ml-2 flex-1">
                      Date Sent:{" "}
                      <Text className="text-gray-900 font-semibold">
                        {formatDate(req.created_at)}
                      </Text>
                    </Text>
                  </View>
                </View>

                {/* ACTIONS */}
                <View className="mt-4 flex-row flex-wrap items-center gap-2">
                  {req.status === "accepted" && (
                    <Pressable
                      onPress={() => openTeacherChat(req)}
                      disabled={loadingMessageId === req.id}
                      className="flex-row items-center justify-center bg-blue-800 rounded-lg px-4 py-3"
                    >
                      {loadingMessageId === req.id ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />
                      ) : (
                        <>
                          <MessageCircle
                            size={17}
                            color="#FFFFFF"
                          />

                          <Text className="text-white font-semibold text-sm ml-2">
                            Message
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}

                  {req.status === "declined" && (
                    <Pressable
                      onPress={() =>
                        handleResend(req.id, req.teacher_id)
                      }
                      disabled={actionLoading[req.id]}
                      className="flex-row items-center justify-center bg-orange-500 rounded-lg px-4 py-3"
                    >
                      {actionLoading[req.id] ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />
                      ) : (
                        <>
                          <RefreshCw
                            size={16}
                            color="#FFFFFF"
                          />

                          <Text className="text-white font-semibold text-sm ml-2">
                            Resend
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}

                  {req.status === "pending" && (
                    <View className="bg-gray-100 rounded-lg px-4 py-3">
                      <Text className="text-gray-500 text-sm italic">
                        Pending
                      </Text>
                    </View>
                  )}

                  {/* REMOVE HISTORY */}
                  {canRemove && (
                    <Pressable
                      onPress={() => clearStudentRequest(req.id)}
                      disabled={deleteLoading[req.id]}
                      className="flex-row items-center justify-center border border-red-200 bg-red-50 rounded-lg px-4 py-3"
                    >
                      {deleteLoading[req.id] ? (
                        <ActivityIndicator
                          size="small"
                          color="#DC2626"
                        />
                      ) : (
                        <>
                          <Trash2
                            size={17}
                            color="#DC2626"
                          />

                          <Text className="text-red-600 text-sm font-semibold ml-2">
                            Remove
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
