import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Alert,
  RefreshControl,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import {
  Copy,
  Eye,
  Trash2,
  Lock,
  Unlock,
  X,
  Calendar,
  Clock,
  CheckCircle,
} from "lucide-react-native";
import api from "../Api/axios";

export default function TeacherAssignmentPreview() {
  const [assignments, setAssignments] = useState([]);

  const [preview, setPreview] = useState(null);

  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loading, setLoading] = useState(true);

  const [deleteLoading, setDeleteLoading] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [blockLoadingId, setBlockLoadingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const [refreshing, setRefreshing] = useState(false);

  // --------------------------------------------------
  // FETCH ASSIGNMENTS
  // --------------------------------------------------

  const fetchAssignments = async (showLoader = true) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      const res = await api.get("/api/assignments");

      setAssignments(
        Array.isArray(res.data) ? res.data : []
      );
    } catch (err) {
      console.error(
        "Fetch assignments error:",
        err.response?.data || err
      );

      setAssignments([]);

      Toast.show({
        type: "error",
        text1: "Failed to load assignments",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAssignments();

    return () => {};
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAssignments(false);
  };

  // --------------------------------------------------
  // DATE FORMAT
  // --------------------------------------------------

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // --------------------------------------------------
  // ASSIGNMENT LINK
  // --------------------------------------------------

  const getAssignmentLink = (assignment) => {
    const baseUrl = process.env.EXPO_PUBLIC_WEB_URL;

    if (!baseUrl) {
      throw new Error(
        "EXPO_PUBLIC_WEB_URL is not configured."
      );
    }

    return `${baseUrl.replace(/\/$/, "")}/student/assignment/${assignment.access_token}`;
  };

  // --------------------------------------------------
  // COPY ASSIGNMENT LINK
  // --------------------------------------------------

  const copyAssignmentLink = async (assignment) => {
    try {
      const link = getAssignmentLink(assignment);

      await Clipboard.setStringAsync(link);

      setCopiedId(assignment.id);

      Toast.show({
        type: "success",
        text1: "Link copied",
        text2: "Assignment link copied successfully.",
      });

      setTimeout(() => {
        setCopiedId((current) =>
          current === assignment.id ? null : current
        );
      }, 2000);
    } catch (error) {
      console.error("Copy link error:", error);

      Toast.show({
        type: "error",
        text1: "Copy failed",
        text2: error.message || "Unable to copy assignment link.",
      });
    }
  };

  // --------------------------------------------------
  // OPEN PREVIEW
  // --------------------------------------------------

  const openPreview = async (id) => {
    setLoadingPreview(true);

    try {
      const res = await api.get(
        `/api/teacher/assignments/${id}`
      );

      setPreview(res.data);
    } catch (error) {
      console.error(
        "Preview error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Failed to load preview",
      });
    } finally {
      setLoadingPreview(false);
    }
  };

  // --------------------------------------------------
  // BLOCK / UNBLOCK
  // --------------------------------------------------

  const toggleBlock = async (assignment) => {
    if (blockLoadingId !== null) return;

    setBlockLoadingId(assignment.id);

    try {
      await api.post(
        assignment.is_blocked
          ? `/api/assignments/${assignment.id}/unblock`
          : `/api/assignments/${assignment.id}/block`
      );

      setAssignments((prev) =>
        prev.map((item) =>
          item.id === assignment.id
            ? {
                ...item,
                is_blocked: !assignment.is_blocked,
              }
            : item
        )
      );

      Toast.show({
        type: "success",
        text1: assignment.is_blocked
          ? "Assignment unblocked"
          : "Assignment blocked",
      });
    } catch (error) {
      console.error(
        "Block assignment error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Action failed",
        text2:
          error.response?.data?.message ||
          "Unable to update assignment.",
      });
    } finally {
      setBlockLoadingId(null);
    }
  };

  // --------------------------------------------------
  // DELETE ASSIGNMENT
  // --------------------------------------------------

  const deleteAssignment = async (id) => {
    setDeleteLoading(id);

    try {
      await api.delete(
        `/api/teacher/assignments/${id}`
      );

      setAssignments((prev) =>
        prev.filter((item) => item.id !== id)
      );

      setDeleteId(null);

      Toast.show({
        type: "success",
        text1: "Assignment deleted",
      });
    } catch (error) {
      console.error(
        "Delete assignment error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Delete failed",
        text2:
          error.response?.data?.message ||
          "Unable to delete assignment.",
      });
    } finally {
      setDeleteLoading(null);
    }
  };

  const confirmDelete = (id) => {
    Alert.alert(
      "Delete Assignment",
      "Are you sure you want to permanently delete this assignment?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteAssignment(id),
        },
      ]
    );
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />

        <Text className="text-gray-600 mt-3">
          Loading assignments...
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <View className="flex-1 bg-gray-100">

      {/* HEADER */}

      <View className="bg-gray-900 px-4 py-4">
        <Text className="text-white font-bold text-xl text-center">
          Assignments ({assignments.length})
        </Text>

        <Text className="text-gray-300 text-xs text-center mt-1">
          Manage, preview and share your assignments
        </Text>
      </View>

      {/* ASSIGNMENT LIST */}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 14,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >

        {assignments.length === 0 ? (
          <View className="bg-white rounded-xl p-8 items-center mt-5">
            <Calendar size={40} color="#9CA3AF" />

            <Text className="text-gray-700 font-semibold mt-3">
              No assignments available
            </Text>

            <Text className="text-gray-400 text-sm mt-1 text-center">
              Your created assignments will appear here.
            </Text>
          </View>
        ) : (
          assignments.map((assignment) => (
            <View
              key={assignment.id}
              className="bg-white rounded-xl border border-gray-200 p-4 mb-4 shadow-sm"
            >

              {/* TITLE */}

              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-3">
                  <Text className="text-gray-900 font-bold text-base capitalize">
                    {assignment.title}
                  </Text>

                  <Text className="text-gray-400 text-xs mt-1">
                    Assignment #{assignment.id}
                  </Text>
                </View>

                <View
                  className={`px-3 py-1 rounded-full ${
                    assignment.is_blocked
                      ? "bg-red-100"
                      : "bg-green-100"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      assignment.is_blocked
                        ? "text-red-700"
                        : "text-green-700"
                    }`}
                  >
                    {assignment.is_blocked
                      ? "Blocked"
                      : "Active"}
                  </Text>
                </View>
              </View>

              {/* DATES */}

              <View className="border-t border-gray-100 mt-4 pt-3">

                <View className="flex-row items-center mb-3">
                  <Calendar size={16} color="#16A34A" />

                  <View className="ml-3 flex-1">
                    <Text className="text-gray-400 text-xs">
                      Created Date
                    </Text>

                    <Text className="text-gray-800 text-sm font-medium">
                      {formatDate(assignment.created_at)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center mb-3">
                  <Clock size={16} color="#DC2626" />

                  <View className="ml-3 flex-1">
                    <Text className="text-gray-400 text-xs">
                      Expire Date
                    </Text>

                    <Text className="text-gray-800 text-sm font-medium">
                      {formatDate(assignment.due_at)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center">
                  <Calendar size={16} color="#EA580C" />

                  <View className="ml-3 flex-1">
                    <Text className="text-gray-400 text-xs">
                      Rescheduled Date
                    </Text>

                    <Text
                      className={`text-sm font-semibold ${
                        assignment.is_rescheduled
                          ? "text-orange-600"
                          : "text-gray-500"
                      }`}
                    >
                      {assignment.is_rescheduled
                        ? "Rescheduled"
                        : "Not rescheduled"}
                    </Text>
                  </View>
                </View>

              </View>

              {/* ACTION BUTTONS */}

              <View className="border-t border-gray-100 mt-4 pt-4">

                <View className="flex-row flex-wrap">

                  {/* COPY LINK */}

                  <TouchableOpacity
                    onPress={() =>
                      copyAssignmentLink(assignment)
                    }
                    activeOpacity={0.8}
                    className="bg-green-600 rounded-lg px-3 py-3 flex-row items-center mr-2 mb-2"
                  >
                    <Copy size={16} color="#FFFFFF" />

                    <Text className="text-white font-semibold text-xs ml-2">
                      {copiedId === assignment.id
                        ? "Copied"
                        : "Copy Link"}
                    </Text>
                  </TouchableOpacity>

                  {/* PREVIEW */}

                  <TouchableOpacity
                    onPress={() =>
                      openPreview(assignment.id)
                    }
                    activeOpacity={0.8}
                    className="bg-blue-600 rounded-lg px-3 py-3 flex-row items-center mr-2 mb-2"
                  >
                    <Eye size={16} color="#FFFFFF" />

                    <Text className="text-white font-semibold text-xs ml-2">
                      Preview
                    </Text>
                  </TouchableOpacity>

                </View>

                <View className="flex-row flex-wrap">

                  {/* BLOCK / UNBLOCK */}

                  <TouchableOpacity
                    onPress={() =>
                      toggleBlock(assignment)
                    }
                    disabled={
                      blockLoadingId === assignment.id
                    }
                    activeOpacity={0.8}
                    className={`rounded-lg px-3 py-3 flex-row items-center mr-2 mb-2 ${
                      assignment.is_blocked
                        ? "bg-green-600"
                        : "bg-orange-600"
                    }`}
                  >
                    {blockLoadingId === assignment.id ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : assignment.is_blocked ? (
                      <Unlock size={16} color="#FFFFFF" />
                    ) : (
                      <Lock size={16} color="#FFFFFF" />
                    )}

                    <Text className="text-white font-semibold text-xs ml-2">
                      {assignment.is_blocked
                        ? "Unblock"
                        : "Block"}
                    </Text>
                  </TouchableOpacity>

                  {/* DELETE */}

                  <TouchableOpacity
                    onPress={() =>
                      confirmDelete(assignment.id)
                    }
                    disabled={
                      deleteLoading === assignment.id
                    }
                    activeOpacity={0.8}
                    className="bg-red-600 rounded-lg px-3 py-3 flex-row items-center mb-2"
                  >
                    {deleteLoading === assignment.id ? (
                      <ActivityIndicator
                        size="small"
                        color="#FFFFFF"
                      />
                    ) : (
                      <Trash2 size={16} color="#FFFFFF" />
                    )}

                    <Text className="text-white font-semibold text-xs ml-2">
                      Delete
                    </Text>
                  </TouchableOpacity>

                </View>

              </View>
            </View>
          ))
        )}

      </ScrollView>

      {/* ========================================= */}
      {/* PREVIEW MODAL */}
      {/* ========================================= */}

      <Modal
        visible={!!preview}
        transparent
        animationType="slide"
        onRequestClose={() => setPreview(null)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black/60 justify-center px-3 py-8">

          <View className="bg-white rounded-2xl flex-1 overflow-hidden">

            {/* MODAL HEADER */}

            <View className="bg-gray-900 px-4 py-4 flex-row justify-between items-center">
              <View className="flex-1 mr-3">
                <Text className="text-white font-bold text-lg">
                  Assignment Preview
                </Text>

                <Text className="text-gray-300 text-xs mt-1">
                  {preview?.title}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setPreview(null)}
                className="bg-gray-700 rounded-full p-2"
              >
                <X size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {preview && (
              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  padding: 16,
                  paddingBottom: 35,
                }}
              >

                {/* ASSIGNMENT INFORMATION */}

                <View className="bg-gray-50 rounded-xl p-4 mb-5">

                  <Text className="text-gray-900 font-bold text-lg">
                    {preview.title}
                  </Text>

                  <Text className="text-gray-600 text-sm mt-3">
                    Expired Date: {formatDate(preview.due_at)}
                  </Text>

                  <Text className="text-gray-600 text-sm mt-2">
                    Duration: {preview.duration_minutes} minutes
                  </Text>

                </View>

                {/* QUESTIONS */}

                <Text className="text-gray-900 font-bold text-base mb-3">
                  Questions ({preview.questions?.length || 0})
                </Text>

                {(preview.questions || []).map(
                  (question, index) => (
                    <View
                      key={question.id}
                      className="border border-gray-200 rounded-xl p-4 mb-4"
                    >

                      <Text className="text-gray-900 font-bold mb-3 leading-6">
                        {index + 1}. {question.question}
                      </Text>

                      {["a", "b", "c", "d"].map((opt) => {
                        const isCorrect =
                          question.correct_answer?.toUpperCase() ===
                          opt.toUpperCase();

                        return (
                          <View
                            key={opt}
                            className={`flex-row items-center rounded-lg border px-3 py-3 mb-2 ${
                              isCorrect
                                ? "bg-green-50 border-green-300"
                                : "bg-white border-gray-200"
                            }`}
                          >
                            <Text
                              className={`flex-1 text-sm ${
                                isCorrect
                                  ? "text-green-700 font-bold"
                                  : "text-gray-700"
                              }`}
                            >
                              {opt.toUpperCase()}.{" "}
                              {question[`option_${opt}`]}
                            </Text>

                            {isCorrect && (
                              <CheckCircle
                                size={18}
                                color="#15803D"
                              />
                            )}
                          </View>
                        );
                      })}

                    </View>
                  )
                )}

                {/* CLOSE */}

                <TouchableOpacity
                  onPress={() => setPreview(null)}
                  className="bg-gray-900 rounded-xl py-4 items-center mt-2"
                >
                  <Text className="text-white font-bold">
                    Close Preview
                  </Text>
                </TouchableOpacity>

              </ScrollView>
            )}

          </View>
        </View>
      </Modal>

      {/* ========================================= */}
      {/* PREVIEW LOADING */}
      {/* ========================================= */}

      <Modal
        visible={loadingPreview}
        transparent
        animationType="fade"
      >
        <View className="flex-1 bg-black/40 items-center justify-center">
          <View className="bg-white rounded-xl px-6 py-5 items-center">
            <ActivityIndicator
              size="large"
              color="#2563EB"
            />

            <Text className="text-gray-700 mt-3 font-medium">
              Loading preview...
            </Text>
          </View>
        </View>
      </Modal>

    </View>
  );
}
