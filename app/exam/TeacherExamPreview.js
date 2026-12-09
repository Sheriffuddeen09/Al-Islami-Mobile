
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
  Alert,
} from "react-native";

import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

import api from "../Api/axios";
import CopyLinkModal from "./CopyLinkExamModal";

const WEB_URL =
  process.env.EXPO_PUBLIC_WEB_URL || "https://your-domain.com";

export default function TeacherExamPreview() {
  const [exam, setExams] = useState([]);
  const [preview, setPreview] = useState(null);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [examLink, setExamLink] = useState("");
  const [showCopyModal, setShowCopyModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [blockLoadingId, setBlockLoadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const notifySuccess = (message) => {
    Toast.show({
      type: "success",
      text1: message,
    });
  };

  const notifyError = (message) => {
    Toast.show({
      type: "error",
      text1: message,
    });
  };

  const formatDate = (date) => {
    if (!date) return "----------";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "----------";

    return parsed.toLocaleString();
  };

  // ------------------ FETCH EXAMS ------------------

  const fetchExams = async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/exams");
      setExams(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setExams([]);

      notifyError(
        err.response?.data?.message || "Failed to load exams"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  // ------------------ COPY EXAM LINK ------------------

  const copyExamLink = async (examItem) => {
    try {
      const link = `${WEB_URL}/student/exams/${examItem.access_token}`;

      await Clipboard.setStringAsync(link);

      setCopiedId(examItem.id);

      notifySuccess("Link copied");

      setTimeout(() => {
        setCopiedId((current) =>
          current === examItem.id ? null : current
        );
      }, 5000);
    } catch (err) {
      notifyError("Unable to copy link");
    }
  };

  // ------------------ OPEN PREVIEW ------------------

  const openPreview = async (id) => {
    setLoadingPreview(true);

    try {
      const res = await api.get(`/api/teacher/exams/${id}`);

      setPreview(res.data);
      setShowPreviewModal(true);

      const link = `${WEB_URL}/student/exams/${res.data.access_token}`;

      setExamLink(link);
    } catch (err) {
      notifyError("Failed to load preview");
    } finally {
      setLoadingPreview(false);
    }
  };

  // ------------------ DELETE EXAM ------------------

  const deleteExam = async (id) => {
    setDeleteLoading(id);

    try {
      await api.delete(`/api/teacher/exams/${id}`);

      notifySuccess("Exam deleted");

      setExams((prev) =>
        prev.filter((item) => item.id !== id)
      );

      setDeleteId(null);
    } catch (err) {
      notifyError(
        err.response?.data?.message || "Delete failed"
      );
    } finally {
      setDeleteLoading(null);
    }
  };

  const confirmDelete = (id) => {
    Alert.alert(
      "Delete Exam",
      "Are you sure you want to delete this examination?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteExam(id),
        },
      ]
    );
  };

  // ------------------ BLOCK / UNBLOCK ------------------

  const toggleBlock = async (examItem) => {
    setBlockLoadingId(examItem.id);

    try {
      await api.post(
        examItem.is_blocked
          ? `/api/exams/${examItem.id}/unblock`
          : `/api/exams/${examItem.id}/block`
      );

      notifySuccess(
        examItem.is_blocked ? "Exam unblocked" : "Exam blocked"
      );

      setExams((prev) =>
        prev.map((item) =>
          item.id === examItem.id
            ? {
                ...item,
                is_blocked: !examItem.is_blocked,
              }
            : item
        )
      );
    } catch (err) {
      notifyError(
        err.response?.data?.message || "Action failed"
      );
    } finally {
      setBlockLoadingId(null);
    }
  };

  // ------------------ LOADING ------------------

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-100">
        <ActivityIndicator size="large" color="#2563eb" />
        <Text className="text-gray-500 mt-3">
          Loading exams...
        </Text>
      </View>
    );
  }

  // ------------------ MAIN SCREEN ------------------

  return (
    <View className="flex-1 bg-gray-100">
      {/* HEADER */}

      <View className="bg-gray-900 p-4 rounded-b-xl">
        <Text className="text-white text-center text-lg font-bold">
          Exams ({exam.length})
        </Text>
      </View>

      {/* EXAM LIST */}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        {exam.length === 0 ? (
          <View className="bg-white rounded-xl p-8 items-center mt-4">
            <Text className="text-gray-500 text-center">
              No exams available
            </Text>
          </View>
        ) : (
          exam.map((item) => (
            <View
              key={item.id}
              className="bg-white rounded-xl p-4 mb-4 shadow-sm border border-gray-200"
            >
              {/* TITLE */}

              <Text className="text-gray-900 font-bold text-lg capitalize">
                {item.title}
              </Text>

              {/* CREATED DATE */}

              <View className="mt-4">
                <Text className="text-gray-400 text-xs">
                  Created Date
                </Text>

                <Text className="text-gray-800 text-sm font-semibold mt-1">
                  {formatDate(item.created_at)}
                </Text>
              </View>

              {/* EXPIRY DATE */}

              <View className="mt-3">
                <Text className="text-gray-400 text-xs">
                  Expire Date
                </Text>

                <Text className="text-red-700 text-sm font-semibold mt-1">
                  {formatDate(item.due_at)}
                </Text>
              </View>

              {/* RESCHEDULED */}

              <View className="mt-3">
                <Text className="text-gray-400 text-xs">
                  Rescheduled Date
                </Text>

                {item.is_rescheduled ? (
                  <View className="self-start bg-orange-100 px-3 py-1 rounded-lg mt-1">
                    <Text className="text-orange-700 text-xs font-bold">
                      Rescheduled
                    </Text>
                  </View>
                ) : (
                  <Text className="text-gray-500 mt-1">
                    ----------
                  </Text>
                )}
              </View>

              {/* ACTION BUTTONS */}

              <View className="flex-row flex-wrap gap-2 mt-5">
                {/* COPY LINK */}

                <Pressable
                  onPress={() => copyExamLink(item)}
                  className="flex-1 min-w-[42%] bg-green-600 rounded-lg py-3 items-center"
                >
                  <Text className="text-white text-sm font-bold">
                    {copiedId === item.id
                      ? "Copied ✓"
                      : "Copy Link"}
                  </Text>
                </Pressable>

                {/* PREVIEW */}

                <Pressable
                  onPress={() => openPreview(item.id)}
                  className="flex-1 min-w-[42%] bg-blue-600 rounded-lg py-3 items-center"
                >
                  <Text className="text-white text-sm font-bold">
                    Preview
                  </Text>
                </Pressable>

                {/* BLOCK / UNBLOCK */}

                <Pressable
                  onPress={() => toggleBlock(item)}
                  disabled={blockLoadingId === item.id}
                  className={`flex-1 min-w-[42%] rounded-lg py-3 items-center ${
                    item.is_blocked
                      ? "bg-green-600"
                      : "bg-red-600"
                  }`}
                >
                  {blockLoadingId === item.id ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-white text-sm font-bold">
                      {item.is_blocked ? "Unblock" : "Block"}
                    </Text>
                  )}
                </Pressable>

                {/* DELETE */}

                <Pressable
                  onPress={() => confirmDelete(item.id)}
                  disabled={deleteLoading === item.id}
                  className="flex-1 min-w-[42%] bg-gray-800 rounded-lg py-3 items-center"
                >
                  {deleteLoading === item.id ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-white text-sm font-bold">
                      Delete
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* PREVIEW MODAL */}

      <Modal
        visible={showPreviewModal}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setShowPreviewModal(false);
          setPreview(null);
        }}
      >
        <View className="flex-1 bg-black/60 justify-center px-3 py-8">
          <View className="bg-white rounded-2xl flex-1 overflow-hidden">
            {/* MODAL HEADER */}

            <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
              <Text className="text-gray-900 text-lg font-bold flex-1 mr-3">
                Exam Preview
              </Text>

              <Pressable
                onPress={() => {
                  setShowPreviewModal(false);
                  setPreview(null);
                }}
                className="bg-gray-100 rounded-full w-9 h-9 items-center justify-center"
              >
                <Text className="text-gray-700 text-lg">
                  ✕
                </Text>
              </Pressable>
            </View>

            {preview && (
              <ScrollView
                className="flex-1 p-4"
                showsVerticalScrollIndicator={false}
              >
                <Text className="text-gray-900 text-xl font-bold">
                  {preview.title}
                </Text>

                <Text className="text-gray-600 text-sm mt-2">
                  Deadline: {formatDate(preview.due_at)}
                </Text>

                <Text className="text-gray-500 text-sm mt-2 mb-5">
                  Duration: {preview.duration_minutes} minutes
                </Text>

                <View className="h-px bg-gray-200 mb-5" />

                {(preview.questions || []).map((question, index) => (
                  <View
                    key={question.id}
                    className="border-b border-gray-200 pb-4 mb-4"
                  >
                    <Text className="text-gray-900 font-bold leading-6 mb-3">
                      {index + 1}. {question.question}
                    </Text>

                    {["a", "b", "c", "d"].map((option) => {
                      const correct =
                        question.correct_answer?.toUpperCase() ===
                        option.toUpperCase();

                      return (
                        <Text
                          key={option}
                          className={`text-sm leading-6 mb-1 ${
                            correct
                              ? "text-green-600 font-bold"
                              : "text-gray-700"
                          }`}
                        >
                          {option.toUpperCase()}.{" "}
                          {question[`option_${option}`]}
                          {correct ? " ✓" : ""}
                        </Text>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* LOADING PREVIEW */}

      <Modal
        visible={loadingPreview}
        transparent
        animationType="fade"
      >
        <View className="flex-1 bg-black/40 items-center justify-center">
          <View className="bg-white rounded-xl px-6 py-5 items-center">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="text-gray-700 mt-3">
              Loading preview...
            </Text>
          </View>
        </View>
      </Modal>

      {/* COPY LINK MODAL */}

      {showCopyModal && (
        <CopyLinkModal
          link={examLink}
          onClose={() => setShowCopyModal(false)}
        />
      )}
    </View>
  );
}
