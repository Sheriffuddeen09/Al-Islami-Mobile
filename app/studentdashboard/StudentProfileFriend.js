
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

export default function StudentProfileFriend({
  setMessages,
  setActiveChat,
  togglePopup,
  id,
  route,
}) {
  const profileId = id ?? route?.params?.id;
  const { user } = useAuth();

  const [acceptedStudents, setAcceptedStudents] = useState([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(4);
  const [btnLoading, setBtnLoading] = useState(false);
  const [loadingMessageId, setLoadingMessageId] = useState(null);
  const [showAllStudentsModal, setShowAllStudentsModal] = useState(false);

  // Fetch accepted friends
  const fetchAccepted = useCallback(async () => {
    if (!profileId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const res = await api.get(
        `/api/student/profile/accepted/${profileId}`
      );

      setAcceptedStudents(res.data.acceptedStudents || []);
      setIsOwner(res.data.isOwner);
    } catch (error) {
      console.error("Failed to fetch accepted students:", error);
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    fetchAccepted();
  }, [fetchAccepted]);

  // Send friend request
  const sendFriendRequest = async (studentId) => {
    if (btnLoading) return;

    setBtnLoading(true);

    try {
      await api.post("/api/student-friend/request", {
        student_id: studentId,
      });

      setAcceptedStudents((prev) =>
        prev.map((student) =>
          student.id === studentId
            ? { ...student, status: "pending" }
            : student
        )
      );

      Alert.alert("Success", "Friend request sent.");
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Request failed."
      );
    } finally {
      setBtnLoading(false);
    }
  };

  // Open chat
  const openChat = async (studentId) => {
    if (loadingMessageId) return;

    setLoadingMessageId(studentId);

    try {
      const { data } = await api.get(
        `/api/chat/user/${studentId}`
      );

      setActiveChat(data.chat);
      setMessages(data.messages);

      setShowAllStudentsModal(false);

      if (togglePopup) {
        togglePopup();
      }
    } catch (error) {
      console.error("Failed to open chat:", error);
      Alert.alert("Error", "Failed to open chat.");
    } finally {
      setLoadingMessageId(null);
    }
  };

  const showMore = () => {
    setVisibleCount((prev) =>
      Math.min(prev + 4, acceptedStudents.length)
    );
  };

  const showLess = () => {
    setVisibleCount(4);
  };

  const getInitial = (student) => {
    return student?.first_name?.charAt(0)?.toUpperCase() || "?";
  };

  if (loading) {
    return <Loader />;
  }

  // Student card
  const StudentCard = ({ student, large = false }) => {
    const status = student.status ?? "none";
    const isOwnerUser = user?.id === student.id;
    const isMessageLoading = loadingMessageId === student.id;

    return (
      <View
        className={`bg-white border-2 border-blue-500 rounded-xl items-center justify-center p-3 mb-3 ${
          large ? "w-full" : "flex-1"
        }`}
      >
        {/* Avatar */}
        <View
          className={`rounded-full bg-purple-600 items-center justify-center ${
            large ? "w-24 h-24" : "w-16 h-16"
          }`}
        >
          <Text
            className={`text-white font-bold ${
              large ? "text-4xl" : "text-3xl"
            }`}
          >
            {getInitial(student)}
          </Text>
        </View>

        {/* Name */}
        <Text
          className="mt-3 font-semibold text-gray-800 text-center"
          numberOfLines={1}
        >
          {isOwnerUser
            ? "You"
            : `${student.first_name || ""} ${student.last_name?.[0] || ""}`}
        </Text>

        {/* Owner */}
        {isOwnerUser ? (
          <View className="mt-3 px-5 py-2 rounded-lg bg-gray-100">
            <Text className="text-gray-500 text-sm">
              None
            </Text>
          </View>
        ) : status === "accepted" ? (
          <Pressable
            onPress={() => openChat(student.id)}
            disabled={isMessageLoading}
            className="mt-3 px-4 py-3 rounded-lg bg-blue-800 flex-row items-center justify-center"
          >
            {isMessageLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-white text-sm font-semibold">
                💬 Message
              </Text>
            )}
          </Pressable>
        ) : status === "pending" ? (
          <View className="mt-3 px-5 py-2 rounded-lg bg-gray-400">
            <Text className="text-white text-sm">
              Pending
            </Text>
          </View>
        ) : (
          <Pressable
            onPress={() => sendFriendRequest(student.id)}
            disabled={btnLoading}
            className="mt-3 px-4 py-2 rounded-lg bg-blue-800 flex-row items-center justify-center"
          >
            {btnLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text className="text-white text-sm font-semibold">
                ➕ Add Friend
              </Text>
            )}
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <View className="w-full">
      {/* FRIENDS HEADER */}
      {acceptedStudents.length >= 1 && (
        <View className="px-4 py-3 mb-2">
          <Text className="text-gray-800 dark:text-white text-lg font-semibold border-b-2 border-blue-400 pb-2">
            Friend's ({acceptedStudents.length})
          </Text>
        </View>
      )}

      {/* NO FRIENDS */}
      {acceptedStudents.length === 0 ? (
        <View className="bg-white rounded-xl mx-4 p-6 items-center">
          <Text className="text-gray-500 text-base font-medium">
            No friend added yet.
          </Text>
        </View>
      ) : (
        <View className="px-3">
          <View className="flex-row flex-wrap justify-center">
            {acceptedStudents.slice(0, 2).map((student) => (
              <View
                key={student.id}
                className="w-1/2 px-2"
              >
                <StudentCard student={student} />
              </View>
            ))}
          </View>
        </View>
      )}

      {/* SEE MORE / LESS */}
      <View className="items-center mt-5 mb-4">
        {visibleCount < acceptedStudents.length ? (
          <Pressable
            onPress={() => setShowAllStudentsModal(true)}
            className="px-6 py-3 bg-gray-200 rounded-full"
          >
            <Text className="text-gray-800 text-sm font-semibold">
              See more
            </Text>
          </Pressable>
        ) : acceptedStudents.length > 4 ? (
          <Pressable
            onPress={showLess}
            className="px-6 py-3 bg-gray-200 rounded-full"
          >
            <Text className="text-gray-800 text-sm font-semibold">
              Show less
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* ALL FRIENDS MODAL */}
      <Modal
        visible={showAllStudentsModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowAllStudentsModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center p-3">
          <View className="bg-white rounded-2xl overflow-hidden max-h-[90%]">
            {/* MODAL HEADER */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4">
              <View>
                <Text className="text-gray-900 text-xl font-bold">
                  Friend's
                </Text>

                <Text className="text-gray-500 text-sm">
                  {acceptedStudents.length} friends
                </Text>
              </View>

              <Pressable
                onPress={() => setShowAllStudentsModal(false)}
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
              >
                <Text className="text-gray-700 text-xl">
                  ✕
                </Text>
              </Pressable>
            </View>

            {/* MODAL BODY */}
            <ScrollView
              className="p-3"
              showsVerticalScrollIndicator={false}
            >
              <View className="flex-row flex-wrap">
                {acceptedStudents.map((student) => (
                  <View
                    key={student.id}
                    className="w-1/2 px-2"
                  >
                    <StudentCard
                      student={student}
                      large
                    />
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// LOADING COMPONENT
function Loader() {
  return (
    <View className="w-full p-4">
      <View className="bg-gray-500 border border-white/10 rounded-3xl p-5">
        <View className="flex-row items-center gap-3 mb-6">
          <View className="w-12 h-12 rounded-2xl bg-white/20" />
          <View className="h-5 w-40 rounded bg-white/20" />
        </View>

        <View className="flex-row flex-wrap">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <View
              key={item}
              className="w-1/2 px-2 mb-4"
            >
              <View className="items-center bg-gray-600 rounded-xl p-4">
                <View className="w-16 h-16 rounded-full bg-white/10" />
                <View className="h-3 w-24 rounded bg-white/10 mt-3" />
                <View className="h-8 w-24 rounded bg-white/10 mt-3" />
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
