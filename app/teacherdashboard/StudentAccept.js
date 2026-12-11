
import React, { useEffect, useState, useCallback } from "react";

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { X, MessageCircle, Trash2 } from "lucide-react-native";

import api from "../Api/axios";

export default function StudentAccept({ handleVisible }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingRemoveId, setLoadingRemoveId] = useState(null);

  // ---------------------------------------
  // FETCH REQUESTS
  // ---------------------------------------

  const fetchRequests = useCallback(async () => {
    try {
      const res = await api.get(
        "/api/live-class/teacher-requests-summary"
      );

      setRequests(res.data.data?.all || []);
    } catch (error) {
      console.error("Fetch student requests error:", error);

      Alert.alert(
        "Error",
        "Failed to load student requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // ---------------------------------------
  // REMOVE REQUEST
  // ---------------------------------------

  const handleRemove = async (id) => {
    if (loadingRemoveId !== null) return;

    setLoadingRemoveId(id);

    try {
      await api.delete(
        `/api/live-class/clear-by-teacher/${id}`
      );

      setRequests((previous) =>
        previous.filter((request) => request.id !== id)
      );

      Alert.alert(
        "Success",
        "Request removed successfully."
      );
    } catch (error) {
      console.error("Remove request error:", error);

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Failed to remove request."
      );
    } finally {
      setLoadingRemoveId(null);
    }
  };

  // ---------------------------------------
  // DATE FORMAT
  // ---------------------------------------

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
    }

    return parsedDate.toLocaleString();
  };

  // ---------------------------------------
  // LOADING
  // ---------------------------------------

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <ActivityIndicator size="large" color="#2563eb" />

        <Text className="mt-3 text-sm text-gray-500">
          Loading student requests...
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 p-3 sm:p-5">

      {/* HEADER */}
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-gray-900">
          Student Requests
        </Text>

        <Text className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-700">
          {requests.length}
        </Text>
      </View>

      {/* EMPTY STATE */}
      {requests.length === 0 ? (
        <View className="items-center justify-center rounded-xl bg-gray-100 py-10">
          <MessageCircle size={35} color="#9ca3af" />

          <Text className="mt-3 text-base font-semibold text-gray-500">
            No requests found
          </Text>
        </View>
      ) : (
        <ScrollView
          className="max-h-60"
          showsVerticalScrollIndicator
          nestedScrollEnabled
          contentContainerStyle={{
            paddingBottom: 10,
          }}
        >
          {requests.map((req) => {
            const student = req.student || {};
            const isRemoving = loadingRemoveId === req.id;

            return (
              <View
                key={req.id}
                className="mb-3 flex-row flex-wrap items-center justify-between rounded-xl border border-gray-200 bg-white p-3"
              >
                {/* STUDENT DETAILS */}
                <View className="mb-2 mr-2 flex-1">

                  <Text className="mb-1 font-bold text-gray-900">
                    {student.first_name || ""}{" "}
                    {student.last_name || ""}
                  </Text>

                  <View className="mb-2 flex-row items-center">
                    <Text className="text-sm font-bold text-gray-700">
                      Status:{" "}
                    </Text>

                    <Text
                      className={`text-sm font-bold ${
                        req.status === "accepted"
                          ? "text-green-600"
                          : req.status === "declined"
                          ? "text-red-600"
                          : "text-orange-600"
                      }`}
                    >
                      {req.status}
                    </Text>
                  </View>

                  <Text className="text-xs font-semibold text-gray-700">
                    Requested at: {formatDate(req.created_at)}
                  </Text>
                </View>

                {/* ACTION BUTTONS */}
                <View className="flex-row items-center gap-2">

                  {/* START CHAT */}
                  {req.status === "accepted" && (
                    <Pressable
                      onPress={() => handleVisible?.(8)}
                      className="flex-row items-center rounded-lg bg-blue-600 px-3 py-3 active:bg-blue-700"
                    >
                      <MessageCircle
                        size={16}
                        color="#ffffff"
                      />

                      <Text className="ml-2 text-xs font-semibold text-white">
                        Start Chat
                      </Text>
                    </Pressable>
                  )}

                  {/* REMOVE REQUEST */}
                  {(req.status === "accepted" ||
                    req.status === "declined") && (
                    <Pressable
                      onPress={() => handleRemove(req.id)}
                      disabled={isRemoving}
                      className="h-10 w-10 items-center justify-center rounded-lg bg-gray-900 active:bg-gray-700"
                    >
                      {isRemoving ? (
                        <ActivityIndicator
                          size="small"
                          color="#ffffff"
                        />
                      ) : (
                        <X
                          size={22}
                          color="#ffffff"
                        />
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
