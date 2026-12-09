
import React, {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Modal,
  RefreshControl,
} from "react-native";

import { useRouter } from "expo-router";

import {
  MessageCircle,
  CheckCircle,
  XCircle,
  Clock,
  Send,
  ExternalLink,
  User,
  RefreshCw,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../Api/axios";

const MyQuestionPage = () => {
  const router = useRouter();

  const [questionsByStatus, setQuestionsByStatus] = useState({
    pending: [],
    approved: [],
    rejected: [],
  });

  const [loadedStatuses, setLoadedStatuses] = useState({
    pending: false,
    approved: false,
    rejected: false,
  });

  const [activeTab, setActiveTab] = useState("pending");
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);

  const questions = (questionsByStatus[activeTab] || []).filter(
    (question) =>
      String(question.status || "").toLowerCase() === activeTab
  );

  const fetchQuestions = useCallback(
    async (status, force = false) => {
      if (!force && loadedStatuses[status]) return;

      setLoading(true);

      try {
        const response = await api.get(
          "/api/my-question-page/questions",
          {
            params: { status },
            withCredentials: true,
          }
        );

        const fetchedQuestions = response.data.data || [];

        const filteredQuestions = fetchedQuestions.filter(
          (question) =>
            String(question.status || "").toLowerCase() === status
        );

        setQuestionsByStatus((prev) => ({
          ...prev,
          [status]: filteredQuestions,
        }));

        setLoadedStatuses((prev) => ({
          ...prev,
          [status]: true,
        }));
      } catch (error) {
        Toast.show({
          type: "error",
          text1:
            error.response?.data?.message ||
            "Unable to load questions.",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [loadedStatuses]
  );

  useEffect(() => {
    if (!loadedStatuses[activeTab]) {
      fetchQuestions(activeTab);
    }
  }, [activeTab, loadedStatuses, fetchQuestions]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchQuestions(activeTab, true);
  };

  const handleAnswerChange = (id, value) => {
    setAnswers((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handleApprove = async (question) => {
    const answer = answers[question.id]?.trim();

    if (!answer) {
      Toast.show({
        type: "error",
        text1: "Please provide an answer before approving.",
      });
      return;
    }

    setProcessingId(question.id);

    try {
      const response = await api.post(
        `/api/my-question-page/questions/${question.id}/approve`,
        { answer },
        { withCredentials: true }
      );

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Question published successfully.",
      });

      const approvedQuestion = {
        ...question,
        answer,
        status: "approved",
        post_id:
          response.data.question?.post_id ??
          response.data.post_id ??
          question.post_id,
      };

      setQuestionsByStatus((prev) => ({
        ...prev,

        pending: prev.pending.filter(
          (item) => item.id !== question.id
        ),

        rejected: prev.rejected.filter(
          (item) => item.id !== question.id
        ),

        approved: loadedStatuses.approved
          ? [
              approvedQuestion,
              ...prev.approved.filter(
                (item) => item.id !== question.id
              ),
            ]
          : prev.approved,
      }));

      setAnswers((prev) => {
        const updated = { ...prev };
        delete updated[question.id];
        return updated;
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to approve question.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const openRejectModal = (question) => {
    setSelectedQuestion(question);
    setShowRejectModal(true);
  };

  const closeRejectModal = () => {
    if (processingId !== null) return;

    setShowRejectModal(false);
    setSelectedQuestion(null);
  };

  const handleReject = async () => {
    if (!selectedQuestion) return;

    const question = selectedQuestion;
    setProcessingId(question.id);

    try {
      const response = await api.post(
        `/api/my-question-page/questions/${question.id}/reject`,
        {},
        { withCredentials: true }
      );

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Question rejected successfully.",
      });

      const rejectedQuestion = {
        ...question,
        status: "rejected",
        post_id: null,
      };

      setQuestionsByStatus((prev) => ({
        ...prev,

        pending: prev.pending.filter(
          (item) => item.id !== question.id
        ),

        approved: prev.approved.filter(
          (item) => item.id !== question.id
        ),

        rejected: loadedStatuses.rejected
          ? [
              rejectedQuestion,
              ...prev.rejected.filter(
                (item) => item.id !== question.id
              ),
            ]
          : prev.rejected,
      }));

      setAnswers((prev) => {
        const updated = { ...prev };
        delete updated[question.id];
        return updated;
      });

      setShowRejectModal(false);
      setSelectedQuestion(null);
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to reject question.",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const formatCategory = (category) =>
    category
      ?.replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()) ||
    "General";

  const tabs = [
    {
      id: "pending",
      label: "Pending",
      Icon: Clock,
      color: "#f97316",
    },
    {
      id: "approved",
      label: "Approved",
      Icon: CheckCircle,
      color: "#16a34a",
    },
    {
      id: "rejected",
      label: "Rejected",
      Icon: XCircle,
      color: "#ef4444",
    },
  ];

  const statusColor = (status) => {
    if (status === "approved") return "#16a34a";
    if (status === "rejected") return "#ef4444";
    return "#f97316";
  };

  const formatDate = (date) => {
    if (!date) return "";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "";

    return parsed.toLocaleDateString();
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingTop: 20,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#16a34a"
          />
        }
      >
        <View className="w-full max-w-4xl self-center">
          {/* HEADER */}
          <View className="flex-row items-center justify-between gap-3 border-b-2 border-blue-500 pb-3 mb-6">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                My Question Page
              </Text>

              <Text className="text-sm mt-1 text-gray-500 dark:text-gray-400">
                Manage questions submitted to your profile.
              </Text>
            </View>

            <Pressable
              onPress={handleRefresh}
              disabled={loading}
              className="p-3 rounded-xl border border-gray-200 dark:border-gray-700"
            >
              <RefreshCw
                size={19}
                color="#6b7280"
              />
            </Pressable>
          </View>

          {/* TABS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6"
            contentContainerStyle={{ gap: 8 }}
          >
            {tabs.map(({ id, label, Icon }) => {
              const selected = activeTab === id;
              const count = questionsByStatus[id].filter(
                (question) =>
                  String(question.status || "").toLowerCase() === id
              ).length;

              return (
                <Pressable
                  key={id}
                  onPress={() => setActiveTab(id)}
                  className={`flex-row items-center px-4 py-3 rounded-xl ${
                    selected
                      ? "bg-green-600"
                      : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700"
                  }`}
                >
                  <Icon
                    size={17}
                    color={selected ? "#ffffff" : "#6b7280"}
                  />

                  <Text
                    className={`ml-2 text-sm font-semibold ${
                      selected
                        ? "text-white"
                        : "text-gray-600 dark:text-gray-300"
                    }`}
                  >
                    {label}
                  </Text>

                  {loadedStatuses[id] && (
                    <Text
                      className={`ml-1 text-xs ${
                        selected
                          ? "text-white"
                          : "text-gray-500"
                      }`}
                    >
                      ({count})
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* LOADING */}
          {loading ? (
            <View className="items-center justify-center py-16">
              <ActivityIndicator
                size="large"
                color="#16a34a"
              />
            </View>
          ) : questions.length === 0 ? (
            /* EMPTY STATE */
            <View className="rounded-2xl p-10 items-center border border-blue-200 dark:border-gray-700">
              <MessageCircle
                size={45}
                color="#9ca3af"
              />

              <Text className="font-bold text-lg mt-4 text-gray-900 dark:text-white">
                No {activeTab} questions
              </Text>

              <Text className="text-sm mt-2 text-center text-gray-500 dark:text-gray-400">
                Questions submitted to your page will appear here.
              </Text>
            </View>
          ) : (
            /* QUESTION LIST */
            <View>
              {questions.map((question) => {
                const isProcessing =
                  processingId === question.id;

                return (
                  <View
                    key={question.id}
                    className="rounded-2xl border border-blue-200 dark:border-gray-700 mb-5 overflow-hidden bg-white dark:bg-gray-900"
                  >
                    <View className="p-4">
                      {/* QUESTION HEADER */}
                      <View className="flex-row items-center justify-between gap-3 mb-4">
                        <View className="px-3 py-2 rounded-full bg-green-100 dark:bg-green-900/30">
                          <Text className="text-xs font-semibold text-green-700 dark:text-green-300">
                            {formatCategory(question.category)}
                          </Text>
                        </View>

                        <Text
                          className="text-xs font-bold"
                          style={{
                            color: statusColor(question.status),
                          }}
                        >
                          {(question.status || "").toUpperCase()}
                        </Text>
                      </View>

                      {/* ASKED BY */}
                      <View className="flex-row flex-wrap items-center mb-4">
                        <User
                          size={16}
                          color="#9ca3af"
                        />

                        <Text className="text-sm ml-2 text-gray-600 dark:text-gray-300">
                          Asked by{" "}
                          <Text className="font-bold text-gray-900 dark:text-white">
                            {question.asker
                              ? `${question.asker.first_name || ""} ${question.asker.last_name || ""}`.trim()
                              : "Deleted User"}
                          </Text>
                        </Text>

                        <Text className="text-xs text-gray-500 ml-2">
                          {formatDate(question.created_at)}
                        </Text>
                      </View>

                      {/* QUESTION */}
                      <View className="rounded-xl p-4 bg-gray-50 dark:bg-gray-800">
                        <Text className="font-bold mb-2 text-gray-900 dark:text-white">
                          Question
                        </Text>

                        <Text className="text-gray-800 dark:text-gray-200 leading-6">
                          {question.question}
                        </Text>
                      </View>

                      {/* APPROVED ANSWER */}
                      {question.status === "approved" && (
                        <View className="mt-4 rounded-xl p-4 bg-green-50 dark:bg-green-900/20">
                          <Text className="font-bold text-green-700 dark:text-green-300 mb-2">
                            Your Answer
                          </Text>

                          <Text className="text-gray-800 dark:text-gray-200 leading-6">
                            {question.answer}
                          </Text>

                          {question.post_id && (
                            <Pressable
                              onPress={() =>
                                router.push(`/post/${question.post_id}`)
                              }
                              className="flex-row items-center mt-4"
                            >
                              <Text className="text-green-600 font-semibold text-sm mr-2">
                                View Published Post
                              </Text>

                              <ExternalLink
                                size={16}
                                color="#16a34a"
                              />
                            </Pressable>
                          )}
                        </View>
                      )}

                      {/* REJECTED MESSAGE */}
                      {question.status === "rejected" && (
                        <View className="mt-4 rounded-xl p-4 bg-red-50 dark:bg-red-900/20">
                          <Text className="text-sm text-red-600 dark:text-red-300">
                            This question was rejected and was not published.
                          </Text>
                        </View>
                      )}

                      {/* PENDING ANSWER FORM */}
                      {question.status === "pending" && (
                        <View className="mt-5">
                          <Text className="font-semibold text-sm mb-2 text-gray-800 dark:text-gray-200">
                            Your Answer
                          </Text>

                          <TextInput
                            value={answers[question.id] || ""}
                            onChangeText={(value) =>
                              handleAnswerChange(question.id, value)
                            }
                            placeholder="Write your answer..."
                            placeholderTextColor="#9ca3af"
                            multiline
                            textAlignVertical="top"
                            maxLength={10000}
                            editable={!isProcessing}
                            className="w-full min-h-[130px] text-gray-900 dark:text-white bg-white dark:bg-gray-800 rounded-xl border border-gray-300 dark:border-gray-700 p-4"
                          />

                          <Text className="text-right text-xs text-gray-500 mt-1">
                            {(answers[question.id] || "").length}/10000
                          </Text>

                          <View className="flex-col gap-3 mt-4">
                            {/* APPROVE */}
                            <Pressable
                              onPress={() => handleApprove(question)}
                              disabled={isProcessing}
                              className="flex-row items-center justify-center gap-2 bg-green-600 py-3 rounded-xl"
                              style={{
                                opacity: isProcessing ? 0.5 : 1,
                              }}
                            >
                              {isProcessing ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#ffffff"
                                />
                              ) : (
                                <Send
                                  size={18}
                                  color="#ffffff"
                                />
                              )}

                              <Text className="text-white font-semibold">
                                Approve & Publish
                              </Text>
                            </Pressable>

                            {/* REJECT */}
                            <Pressable
                              onPress={() => openRejectModal(question)}
                              disabled={isProcessing}
                              className="flex-row items-center justify-center gap-2 border border-red-300 dark:border-red-800 py-3 px-5 rounded-xl"
                              style={{
                                opacity: isProcessing ? 0.5 : 1,
                              }}
                            >
                              <XCircle
                                size={18}
                                color="#dc2626"
                              />

                              <Text className="text-red-600 font-semibold">
                                Reject
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      {/* REJECT CONFIRMATION MODAL */}
      <Modal
        visible={showRejectModal && !!selectedQuestion}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeRejectModal}
      >
        <View className="flex-1 justify-center bg-black/60 px-4">
          <Pressable
            className="absolute inset-0"
            onPress={closeRejectModal}
          />

          <View className="w-full max-w-md self-center rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 overflow-hidden">
            {/* MODAL HEADER */}
            <View className="p-5 border-b border-gray-200 dark:border-gray-700 flex-row items-center">
              <View className="w-11 h-11 rounded-full bg-red-100 dark:bg-red-900/30 items-center justify-center mr-3">
                <XCircle
                  size={23}
                  color="#dc2626"
                />
              </View>

              <View className="flex-1">
                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                  Reject Question
                </Text>

                <Text className="text-sm text-gray-500">
                  Confirm that you want to reject this question.
                </Text>
              </View>
            </View>

            {/* MODAL BODY */}
            <View className="p-5">
              <View className="rounded-xl bg-gray-100 dark:bg-gray-800 p-4 mb-5">
                <Text className="text-xs font-bold text-gray-500 mb-2">
                  QUESTION
                </Text>

                <Text className="text-sm text-gray-800 dark:text-gray-200 leading-5">
                  {selectedQuestion?.question}
                </Text>
              </View>

              <Text className="text-sm text-gray-600 dark:text-gray-300 leading-5">
                This question will be moved to your Rejected questions. It will not be published as a post.
              </Text>

              {/* MODAL BUTTONS */}
              <View className="flex-row gap-3 mt-6">
                <Pressable
                  onPress={closeRejectModal}
                  disabled={processingId === selectedQuestion?.id}
                  className="flex-1 py-3 rounded-xl border border-gray-300 dark:border-gray-600 items-center"
                >
                  <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleReject}
                  disabled={processingId === selectedQuestion?.id}
                  className="flex-1 py-3 rounded-xl bg-red-600 flex-row items-center justify-center gap-2"
                  style={{
                    opacity:
                      processingId === selectedQuestion?.id ? 0.5 : 1,
                  }}
                >
                  {processingId === selectedQuestion?.id ? (
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />
                  ) : (
                    <XCircle
                      size={18}
                      color="#ffffff"
                    />
                  )}

                  <Text className="text-white font-semibold">
                    Confirm Reject
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default MyQuestionPage;
