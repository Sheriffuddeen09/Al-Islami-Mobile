
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  StatusBar,
  BackHandler,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import Toast from "react-native-toast-message";

import api from "../Api/axios";
import useExamTimer from "./useExamTimer";

export default function StudentExam() {
  const { token } = useLocalSearchParams();
  const router = useRouter();

  const [exam, setExam] = useState({ questions: [] });
  const [status, setStatus] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [resumeData, setResumeData] = useState(null);

  const [showResume, setShowResume] = useState(false);
  const [showReschedule, setShowReschedule] = useState(false);

  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [rescheduleCount, setRescheduleCount] = useState(0);
  const [restartLocked, setRestartLocked] = useState(false);
  const [started, setStarted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [saving, setSaving] = useState(false);
  const [navLoading, setNavLoading] = useState(null);

  const [starting, setStarting] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const [startedAt, setStartedAt] = useState(null);

  const [newDate, setNewDate] = useState("");
  const [loadingReschedule, setLoadingReschedule] = useState(false);

  const timeInitialized = useRef(false);
  const initialTime = useRef(null);

  const { timeLeft, setTimeLeft } = useExamTimer(
    started ? Number(exam?.duration_minutes || 0) * 60 : null
  );

  const questions = exam?.questions || [];
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];

  const answeredCount = Object.keys(answers).filter(
    (key) => answers[key]
  ).length;

  const progressPercent =
    totalQuestions > 0
      ? (answeredCount / totalQuestions) * 100
      : 0;

  const formatTime = (seconds) => {
    const safeSeconds = Math.max(0, Number(seconds) || 0);
    const minutes = Math.floor(safeSeconds / 60);
    const remainingSeconds = safeSeconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const showSuccess = (message) => {
    Toast.show({
      type: "success",
      text1: message,
    });
  };

  const showError = (message) => {
    Toast.show({
      type: "error",
      text1: message,
    });
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
      return String(date);
    }

    return parsed.toLocaleString("en-GB", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  // ------------------ LOAD EXAM ------------------

  useEffect(() => {
    if (!token) return;

    let mounted = true;

    const loadExam = async () => {
      try {
        const res = await api.get(`/api/student/exams/${token}`);

        if (!mounted) return;

        const data = res.data;

        setStatus(data.status);
        setExam(data.exam || { questions: [] });

        setLocked(data.locked ?? false);
        setRescheduleCount(data.reschedule_count ?? 0);

        if (data.status === "expired_not_started") {
          showError("Exam has expired");
          router.replace("/expire");
          return;
        }

        if (data.status === "submitted") {
          showError("Already submitted");

          router.replace(
            `/student/exams/result/${data.result_id}`
          );

          return;
        }

        if (data.status === "in_progress") {
          setResumeData(data);
          setShowResume(true);
        }
      } catch (err) {
        if (!mounted) return;

        if (err.response?.status === 403) {
          router.replace("/block");
        } else {
          showError("Assignment not found");
          router.replace("/expire");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadExam();

    return () => {
      mounted = false;
    };
  }, [token, router]);

  // ------------------ INITIALIZE TIMER ------------------

  useEffect(() => {
    if (!exam || !status || timeInitialized.current) return;

    if (status === "new") {
      initialTime.current =
        Number(exam.duration_minutes || 0) * 60;

      setTimeLeft(initialTime.current);
    }

    if (status === "in_progress" && resumeData) {
      initialTime.current = Number(
        resumeData.remaining_seconds || 0
      );

      setAnswers(resumeData.answers || {});
      setCurrentIndex(resumeData.current_index || 0);
      setTimeLeft(initialTime.current);
      setRestartLocked(true);
    }

    timeInitialized.current = true;
  }, [exam, status, resumeData, setTimeLeft]);

  // ------------------ SUBMIT ------------------

  const submit = async (source = "manual") => {
    if (submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await api.post(
        `/api/student/exam/${token}/submit`,
        {
          answers,
          source,
        }
      );

      showSuccess("Exam submitted");

      router.replace(
        `/student/exams/result/${res.data.result_id}`
      );
    } catch (err) {
      submittingRef.current = false;

      showError(
        err.response?.data?.message || "Exam submission failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------ SAVE PROGRESS ------------------

  const saveProgress = useCallback(async () => {
    if (!exam?.id || saving) return;

    setSaving(true);

    try {
      await api.post("/api/exams/save-progress", {
        exam_id: exam.id,
        answers,
        current_index: currentIndex,
      });
    } catch (err) {
      console.error(
        "Failed to save progress:",
        err.response?.data || err
      );
    } finally {
      setSaving(false);
    }
  }, [exam?.id, answers, currentIndex, saving]);

  useEffect(() => {
    if (status !== "in_progress" || !exam?.id) return;

    const interval = setInterval(() => {
      saveProgress();
    }, 15000);

    return () => clearInterval(interval);
  }, [status, exam?.id, saveProgress]);

  // ------------------ QUESTION NAVIGATION ------------------

  const goNext = async () => {
    if (navLoading || !currentQuestion) return;

    if (!answers[currentQuestion.id]) {
      showError("Please select an answer before continuing!");
      return;
    }

    setNavLoading("next");

    try {
      await saveProgress();

      setCurrentIndex((index) =>
        Math.min(index + 1, totalQuestions - 1)
      );
    } finally {
      setNavLoading(null);
    }
  };

  const goPrev = async () => {
    if (navLoading || currentIndex === 0) return;

    setNavLoading("prev");

    try {
      await saveProgress();

      setCurrentIndex((index) => Math.max(index - 1, 0));
    } finally {
      setNavLoading(null);
    }
  };

  // ------------------ START EXAM ------------------

  const startExam = async () => {
    setStarting(true);

    try {
      await api.post(`/api/student/exams/${token}/start`);

      setStarted(true);
      setStatus("in_progress");

      const duration =
        Number(exam.duration_minutes || 0) * 60;

      setTimeLeft(duration);
      setRestartLocked(false);

      showSuccess("Exam started");
    } catch (err) {
      showError(
        err.response?.data?.message || "Unable to start exam"
      );
    } finally {
      setStarting(false);
    }
  };

  // ------------------ RESUME EXAM ------------------

  const resumeExam = async () => {
    setResuming(true);

    try {
      const res = await api.get(
        `/api/student/exams/${token}/resume`
      );

      setAnswers(res.data.answers || {});
      setCurrentIndex(res.data.current_index || 0);
      setStartedAt(res.data.started_at);

      setTimeLeft(
        res.data.remaining_seconds ||
          Number(exam.duration_minutes || 0) * 60
      );

      setStarted(true);
      setStatus("in_progress");
      setShowResume(false);
      setRestartLocked(true);

      showSuccess("Exam resumed");
    } catch (err) {
      showError(
        err.response?.data?.message || "Unable to resume exam"
      );
    } finally {
      setResuming(false);
    }
  };

  // ------------------ RESTART EXAM ------------------

  const restartExam = async () => {
    if (restartLocked) return;

    setRestarting(true);

    try {
      await api.post(
        `/api/student/exams/${token}/restart`,
        {
          Exam_id: exam.id,
        }
      );

      setAnswers({});
      setCurrentIndex(0);

      setTimeLeft(
        Number(exam.duration_minutes || 0) * 60
      );

      setRestartLocked(true);
      setShowResume(false);
      setStarted(true);
      setStatus("in_progress");

      showSuccess("Exam restarted");
    } catch (err) {
      showError(
        err.response?.data?.message || "Restart failed"
      );
    } finally {
      setRestarting(false);
    }
  };

  // ------------------ EXTEND / RESCHEDULE ------------------

  const extend = async () => {
    if (!newDate) {
      showError("Please select a new deadline");
      return;
    }

    setLoadingReschedule(true);

    try {
      const res = await api.post(
        "/api/student/exams/reschedule",
        {
          exam_id: exam.id,
          new_due_at: newDate,
        }
      );

      showSuccess("Exam rescheduled");

      setLocked(true);
      setShowReschedule(false);
      setNewDate("");

      setExam((prev) => ({
        ...prev,
        due_at: res.data.new_due_at,
        extended: true,
      }));
    } catch (err) {
      showError(
        err.response?.data?.message || "Reschedule failed"
      );
    } finally {
      setLoadingReschedule(false);
    }
  };

  // ------------------ RESTART RESTRICTION ------------------

  const disableRestartAfter =
    resumeData?.created_at
      ? Date.now() -
          new Date(resumeData.created_at).getTime() >
        5 * 60 * 1000
      : false;

  const restartDisabled =
    restartLocked || disableRestartAfter;

  // ------------------ LOADING ------------------

  if (loading) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center">
        <StatusBar barStyle="dark-content" />

        <ActivityIndicator size="large" color="#2563eb" />

        <Text className="text-gray-600 mt-3">
          Loading examination...
        </Text>
      </View>
    );
  }

  // ------------------ MAIN SCREEN ------------------

  return (
    <View className="flex-1 bg-gray-100">
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#f3f4f6"
      />

      {/* TOP NAVIGATION */}

      <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-gray-200">
        <Text className="text-lg font-bold text-gray-900">
          An-Nuvia
        </Text>

        <Pressable
          onPress={() =>
            router.replace("/student/dashboard")
          }
          className="bg-gray-800 px-4 py-2 rounded-lg"
        >
          <Text className="text-white font-semibold text-sm">
            Dashboard
          </Text>
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="bg-white rounded-2xl p-5 shadow-sm">

          {/* TIMER */}

          {status === "in_progress" && (
            <View className="mb-5 bg-blue-50 rounded-xl p-4">
              <Text className="text-gray-600 text-sm">
                Time remaining
              </Text>

              <Text
                className={`text-3xl font-bold mt-1 ${
                  Number(timeLeft) <= 60
                    ? "text-red-600"
                    : "text-blue-700"
                }`}
              >
                {formatTime(timeLeft)}
              </Text>

              {exam.extended && (
                <Text className="text-orange-600 text-xs mt-3">
                  Deadline rescheduled: {formatDate(exam.due_at)}
                </Text>
              )}
            </View>
          )}

          {/* STARTED AT */}

          {startedAt && status === "in_progress" && (
            <Text className="text-gray-500 text-sm mb-3">
              Started at: {formatDate(startedAt)}
            </Text>
          )}

          {/* EXTENSION BADGE */}

          {exam.extended && (
            <View className="self-start mb-4 bg-yellow-100 px-3 py-2 rounded-full">
              <Text className="text-yellow-800 text-xs font-semibold">
                Extended ({rescheduleCount})
              </Text>
            </View>
          )}

          {/* NEW EXAM */}

          {status === "new" && (
            <View>
              <Text className="text-xl font-bold text-gray-800 mb-4">
                Examination
              </Text>

              <Text className="text-gray-700 mb-5">
                Deadline: {formatDate(exam.due_at)}
              </Text>

              <Pressable
                onPress={startExam}
                disabled={starting}
                className="bg-blue-600 py-3 rounded-xl items-center mb-3"
              >
                {starting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-bold">
                    Start Exam
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() =>
                  setShowReschedule((prev) => !prev)
                }
                disabled={locked}
                className={`border border-gray-300 py-3 rounded-xl items-center ${
                  locked ? "opacity-50" : ""
                }`}
              >
                <Text className="text-gray-800 font-semibold">
                  Reschedule
                </Text>
              </Pressable>

              {/* RESCHEDULE FORM */}

              {showReschedule && !locked && (
                <View className="mt-4 bg-gray-50 rounded-xl p-4">
                  <Text className="text-gray-700 font-semibold mb-2">
                    New deadline
                  </Text>

                  <TextInput
                    value={newDate}
                    onChangeText={setNewDate}
                    placeholder="YYYY-MM-DD"
                    className="border border-gray-300 rounded-lg px-3 py-3 bg-white text-gray-900"
                    placeholderTextColor="#9ca3af"
                    autoCapitalize="none"
                  />

                  <Text className="text-gray-400 text-xs mt-2">
                    Enter the date in YYYY-MM-DD format.
                  </Text>

                  <Pressable
                    onPress={extend}
                    disabled={
                      !newDate || loadingReschedule
                    }
                    className="bg-green-600 py-3 rounded-lg items-center mt-3"
                  >
                    {loadingReschedule ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="text-white font-bold">
                        Confirm
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setShowReschedule(false);
                      setNewDate("");
                    }}
                    className="bg-gray-200 py-3 rounded-lg items-center mt-2"
                  >
                    <Text className="text-gray-800 font-semibold">
                      Cancel
                    </Text>
                  </Pressable>
                </View>
              )}

              {locked && (
                <Text className="text-red-600 text-sm mt-3">
                  Extension limit reached
                </Text>
              )}
            </View>
          )}

          {/* RESUME MODAL */}

          <Modal
            visible={showResume}
            transparent
            animationType="fade"
            onRequestClose={() => {}}
          >
            <View className="flex-1 bg-black/60 justify-center items-center px-5">
              <View className="bg-white rounded-2xl p-6 w-full max-w-sm">
                <Text className="text-gray-900 text-center font-bold text-xl">
                  Resume Exam?
                </Text>

                <Text className="text-gray-500 text-center text-sm mt-2">
                  You have an examination in progress.
                </Text>

                <View className="flex-row gap-3 mt-6">
                  <Pressable
                    disabled={restartDisabled || restarting}
                    onPress={restartExam}
                    className={`flex-1 bg-gray-900 rounded-lg py-3 items-center ${
                      restartDisabled ? "opacity-40" : ""
                    }`}
                  >
                    {restarting ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Restart
                      </Text>
                    )}
                  </Pressable>

                  <Pressable
                    disabled={resuming}
                    onPress={resumeExam}
                    className="flex-1 bg-blue-600 rounded-lg py-3 items-center"
                  >
                    {resuming ? (
                      <ActivityIndicator color="#ffffff" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Continue
                      </Text>
                    )}
                  </Pressable>
                </View>

                {restartDisabled && (
                  <Text className="text-red-500 text-center text-xs mt-4">
                    Restart disabled after 5 minutes or resume.
                  </Text>
                )}
              </View>
            </View>
          </Modal>

          {/* EXAM QUESTIONS */}

          {status === "in_progress" && (
            <View className="mt-2">

              {!currentQuestion ? (
                <Text className="text-gray-600 text-center py-8">
                  No examination questions are available.
                </Text>
              ) : (
                <>
                  {/* PROGRESS */}

                  <View className="h-2 bg-gray-200 rounded-full overflow-hidden mb-3">
                    <View
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${progressPercent}%`,
                      }}
                    />
                  </View>

                  <Text className="text-gray-800 font-bold">
                    ANSWER {answeredCount} OF {totalQuestions}
                  </Text>

                  <Text className="text-gray-400 text-xs mt-1">
                    Question {currentIndex + 1} of {totalQuestions}
                  </Text>

                  {/* QUESTION */}

                  <Text className="text-gray-800 font-semibold text-base leading-6 mt-5">
                    {currentQuestion.question}
                  </Text>

                  {/* OPTIONS */}

                  <View className="mt-5 gap-3">
                    {["A", "B", "C", "D"].map((opt) => {
                      const selected =
                        answers[currentQuestion.id] === opt;

                      return (
                        <Pressable
                          key={opt}
                          onPress={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: opt,
                            }))
                          }
                          className={`flex-row items-center border rounded-xl p-4 ${
                            selected
                              ? "border-blue-600 bg-blue-50"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <View
                            className={`w-7 h-7 rounded-full border-2 items-center justify-center mr-3 ${
                              selected
                                ? "border-blue-600 bg-blue-600"
                                : "border-gray-400"
                            }`}
                          >
                            {selected && (
                              <View className="w-2.5 h-2.5 rounded-full bg-white" />
                            )}
                          </View>

                          <Text
                            className={`font-bold mr-2 ${
                              selected
                                ? "text-blue-700"
                                : "text-gray-700"
                            }`}
                          >
                            {opt}.
                          </Text>

                          <Text
                            className={`flex-1 text-sm leading-5 ${
                              selected
                                ? "text-blue-900"
                                : "text-gray-700"
                            }`}
                          >
                            {currentQuestion[
                              `option_${opt.toLowerCase()}`
                            ]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* SAVE STATUS */}

                  <Text className="text-gray-400 text-xs mt-4">
                    {saving
                      ? "Saving progress..."
                      : "Your progress is saved automatically."}
                  </Text>

                  {/* NAVIGATION */}

                  <View className="flex-row justify-between mt-7 gap-3">
                    <Pressable
                      disabled={
                        currentIndex === 0 || navLoading !== null
                      }
                      onPress={goPrev}
                      className={`flex-1 border border-gray-300 rounded-xl py-3 items-center ${
                        currentIndex === 0 || navLoading !== null
                          ? "opacity-40"
                          : ""
                      }`}
                    >
                      {navLoading === "prev" ? (
                        <ActivityIndicator color="#374151" />
                      ) : (
                        <Text className="text-gray-700 font-semibold">
                          Previous
                        </Text>
                      )}
                    </Pressable>

                    {currentIndex === totalQuestions - 1 ? (
                      <Pressable
                        onPress={() => submit("manual")}
                        disabled={submitting}
                        className="flex-1 bg-green-600 rounded-xl py-3 items-center"
                      >
                        {submitting ? (
                          <ActivityIndicator color="#ffffff" />
                        ) : (
                          <Text className="text-white font-bold">
                            Submit
                          </Text>
                        )}
                      </Pressable>
                    ) : (
                      <Pressable
                        onPress={goNext}
                        disabled={navLoading !== null}
                        className="flex-1 bg-blue-600 rounded-xl py-3 items-center"
                      >
                        {navLoading === "next" ? (
                          <ActivityIndicator color="#ffffff" />
                        ) : (
                          <Text className="text-white font-bold">
                            Next
                          </Text>
                        )}
                      </Pressable>
                    )}
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
