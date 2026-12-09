
import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  StatusBar,
  Platform,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";
import { Check, ChevronLeft, ChevronRight, Clock } from "lucide-react-native";

import api from "../Api/axios";
import useAssignmentTimer from "./useAssignmentTimer";

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatTime = (seconds) => {
  const safeSeconds = Math.max(0, Number(seconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(remainingSeconds).padStart(2, "0"),
  ].join(":");
};

const dateToString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function StudentAssignment() {
  const { token } = useLocalSearchParams();
  const router = useRouter();

  const assignmentToken = Array.isArray(token) ? token[0] : token;

  const [assignment, setAssignment] = useState({ questions: [] });
  const [status, setStatus] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);

  const [resumeData, setResumeData] = useState(null);
  const [showResume, setShowResume] = useState(false);

  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [rescheduleCount, setRescheduleCount] = useState(0);
  const [restartLocked, setRestartLocked] = useState(false);
  const [started, setStarted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [restarting, setRestarting] = useState(false);

  const [saving, setSaving] = useState(false);
  const [navLoading, setNavLoading] = useState(null);

  const [startedAt, setStartedAt] = useState(null);

  const [showReschedule, setShowReschedule] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [loadingReschedule, setLoadingReschedule] = useState(false);

  const [datePickerTarget, setDatePickerTarget] = useState(null);
  const [pickerDate, setPickerDate] = useState(new Date());

  const submittingRef = useRef(false);
  const savingRef = useRef(false);

  // Keep the latest progress available to the periodic save.
  const answersRef = useRef(answers);
  const currentIndexRef = useRef(currentIndex);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const durationSeconds =
    Math.max(0, Number(assignment?.duration_minutes) || 0) * 60;

  const { timeLeft, setTimeLeft } = useAssignmentTimer(
    started ? durationSeconds : null
  );

  const questions = assignment?.questions || [];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;

  const progressPercent =
    totalQuestions > 0
      ? Math.min((answeredCount / totalQuestions) * 100, 100)
      : 0;

  const currentQuestion = questions[currentIndex];

  // --------------------------------------------------
  // DATE PICKER
  // --------------------------------------------------

  const openDatePicker = (target, existingDate) => {
    let initialDate = existingDate
      ? new Date(`${existingDate}T12:00:00`)
      : new Date();

    if (Number.isNaN(initialDate.getTime())) {
      initialDate = new Date();
    }

    setPickerDate(initialDate);
    setDatePickerTarget(target);
  };

  const closeDatePicker = () => {
    setDatePickerTarget(null);
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS === "android") {
      if (event.type === "dismissed") {
        closeDatePicker();
        return;
      }

      if (selectedDate) {
        if (datePickerTarget === "reschedule") {
          setNewDate(dateToString(selectedDate));
        }

        closeDatePicker();
      }

      return;
    }

    if (selectedDate) {
      setPickerDate(selectedDate);
    }
  };

  const confirmDate = () => {
    if (datePickerTarget === "reschedule") {
      setNewDate(dateToString(pickerDate));
    }

    closeDatePicker();
  };

  // --------------------------------------------------
  // LOAD ASSIGNMENT
  // --------------------------------------------------

  useEffect(() => {
    if (!assignmentToken) {
      setLoading(false);
      Toast.show({
        type: "error",
        text1: "Invalid assignment link",
      });
      router.replace("/expire");
      return;
    }

    let active = true;

    const loadAssignment = async () => {
      try {
        const res = await api.get(
          `/api/student/assignments/${assignmentToken}`
        );

        if (!active) return;

        const data = res.data;

        setStatus(data.status);
        setAssignment(data.assignment || { questions: [] });

        if (data.status === "blocked") {
          router.replace("/block");
          return;
        }

        if (data.status === "expired_not_started") {
          Toast.show({
            type: "error",
            text1: "Assignment has expired",
          });

          router.replace("/expire");
          return;
        }

        if (data.status === "submitted") {
          Toast.show({
            type: "error",
            text1: "Already submitted",
          });

          router.replace(
            `/student/assignment/result/${data.result_id}`
          );

          return;
        }

        if (data.status === "in_progress") {
          setResumeData(data);
          setShowResume(true);
        }
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 403) {
          router.replace("/block");
        } else {
          Toast.show({
            type: "error",
            text1: "Assignment not found",
          });

          router.replace("/expire");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAssignment();

    return () => {
      active = false;
    };
  }, [assignmentToken, router]);

  // --------------------------------------------------
  // SUBMIT ASSIGNMENT
  // --------------------------------------------------

  const submit = async (source = "manual") => {
    if (submittingRef.current) return;

    if (!totalQuestions) {
      Toast.show({
        type: "error",
        text1: "No questions available",
      });
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await api.post(
        `/api/student/assignment/${assignmentToken}/submit`,
        {
          answers: answersRef.current,
          source,
        }
      );

      Toast.show({
        type: "success",
        text1: "Assignment submitted",
      });

      router.replace(
        `/student/assignment/result/${res.data.result_id}`
      );
    } catch (error) {
      submittingRef.current = false;

      Toast.show({
        type: "error",
        text1: "Submission failed",
        text2:
          error.response?.data?.message ||
          "Please try submitting again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // SAVE PROGRESS
  // --------------------------------------------------

  const saveProgress = async () => {
    if (!assignment?.id || savingRef.current) return;

    savingRef.current = true;
    setSaving(true);

    try {
      await api.post("/api/assignments/save-progress", {
        assignment_id: assignment.id,
        answers: answersRef.current,
        current_index: currentIndexRef.current,
      });

      return true;
    } catch (error) {
      console.error(
        "Failed to save progress:",
        error.response?.data || error
      );

      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // Save progress every 15 seconds while the assignment is running.
  useEffect(() => {
    if (status !== "in_progress" || !started || !assignment?.id) {
      return;
    }

    const interval = setInterval(() => {
      saveProgress();
    }, 15000);

    return () => clearInterval(interval);
  }, [status, started, assignment?.id]);

  // --------------------------------------------------
  // START ASSIGNMENT
  // --------------------------------------------------

  const startAssignment = async () => {
    setStarting(true);

    try {
      await api.post(
        `/api/student/assignments/${assignmentToken}/start`
      );

      setStarted(true);
      setStatus("in_progress");
      setTimeLeft(durationSeconds);
      setRestartLocked(false);

      Toast.show({
        type: "success",
        text1: "Assignment started",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Unable to start assignment",
        text2: error.response?.data?.message || "Please try again.",
      });
    } finally {
      setStarting(false);
    }
  };

  // --------------------------------------------------
  // RESUME ASSIGNMENT
  // --------------------------------------------------

  const resumeAssignment = async () => {
    setResuming(true);

    try {
      const res = await api.get(
        `/api/student/assignments/${assignmentToken}/resume`
      );

      const data = res.data;

      setAnswers(data.answers || {});
      answersRef.current = data.answers || {};

      setCurrentIndex(data.current_index || 0);
      currentIndexRef.current = data.current_index || 0;

      setStartedAt(data.started_at);

      setTimeLeft(
        data.remaining_seconds ?? durationSeconds
      );

      setStarted(true);
      setStatus("in_progress");
      setShowResume(false);
      setRestartLocked(true);

    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Unable to resume assignment",
        text2: error.response?.data?.message || "Please try again.",
      });
    } finally {
      setResuming(false);
    }
  };

  // --------------------------------------------------
  // RESTART ASSIGNMENT
  // --------------------------------------------------

  const disableRestartAfter =
    resumeData?.created_at &&
    Date.now() -
      new Date(resumeData.created_at).getTime() >
      5 * 60 * 1000;

  const restartDisabled = restartLocked || !!disableRestartAfter;

  const restartAssignment = async () => {
    if (restartDisabled || restarting) return;

    setRestarting(true);

    try {
      await api.post(
        `/api/student/assignments/${assignmentToken}/restart`,
        {
          assignment_id: assignment.id,
        }
      );

      setAnswers({});
      answersRef.current = {};

      setCurrentIndex(0);
      currentIndexRef.current = 0;

      setTimeLeft(durationSeconds);
      setRestartLocked(true);
      setShowResume(false);

      setStarted(true);
      setStatus("in_progress");

      Toast.show({
        type: "success",
        text1: "Assignment restarted",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Restart failed",
        text2:
          error.response?.data?.message ||
          "Unable to restart assignment.",
      });
    } finally {
      setRestarting(false);
    }
  };

  // --------------------------------------------------
  // RESCHEDULE ASSIGNMENT
  // --------------------------------------------------

  const extend = async () => {
    if (!newDate || loadingReschedule) return;

    setLoadingReschedule(true);

    try {
      const res = await api.post(
        "/api/student/assignments/reschedule",
        {
          assignment_id: assignment.id,
          new_due_at: newDate,
        }
      );

      Toast.show({
        type: "success",
        text1: "Assignment rescheduled",
      });

      setLocked(true);
      setShowReschedule(false);
      setNewDate("");

      setRescheduleCount((prev) => prev + 1);

      setAssignment((prev) => ({
        ...prev,
        due_at: res.data.new_due_at,
        extended: true,
      }));
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Reschedule failed",
        text2:
          error.response?.data?.message ||
          "Unable to reschedule assignment.",
      });
    } finally {
      setLoadingReschedule(false);
    }
  };

  // --------------------------------------------------
  // QUESTION NAVIGATION
  // --------------------------------------------------

  const goNext = async () => {
    if (navLoading || !currentQuestion) return;

    if (!answers[currentQuestion.id]) {
      Toast.show({
        type: "error",
        text1: "Please select an answer before continuing!",
      });
      return;
    }

    setNavLoading("next");

    try {
      await saveProgress();
      setCurrentIndex((prev) => Math.min(prev + 1, totalQuestions - 1));
    } finally {
      setNavLoading(null);
    }
  };

  const goPrev = async () => {
    if (navLoading || currentIndex <= 0) return;

    setNavLoading("prev");

    try {
      await saveProgress();
      setCurrentIndex((prev) => Math.max(prev - 1, 0));
    } finally {
      setNavLoading(null);
    }
  };

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center">
        <StatusBar barStyle="dark-content" />

        <ActivityIndicator size="large" color="#2563EB" />

        <Text className="text-gray-600 mt-3">
          Loading assignment...
        </Text>
      </View>
    );
  }

  if (!assignment) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center p-6">
        <Text className="text-gray-800 font-semibold text-lg">
          Assignment unavailable
        </Text>

        <TouchableOpacity
          onPress={() => router.replace("/student/dashboard")}
          className="bg-blue-600 rounded-lg px-5 py-3 mt-4"
        >
          <Text className="text-white font-semibold">
            Go to Dashboard
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View className="flex-1 bg-gray-100">
      <StatusBar
        hidden={status === "in_progress"}
        backgroundColor="#111827"
        barStyle="light-content"
      />

      {/* TOP NAVIGATION */}
      <View className="bg-gray-900 px-4 py-3 flex-row items-center justify-between">
        <Text className="text-white text-lg font-bold">
          An-Nuvia
        </Text>

        <TouchableOpacity
          onPress={() => router.replace("/student/dashboard")}
          className="bg-gray-700 px-4 py-2 rounded-lg"
        >
          <Text className="text-white text-sm font-semibold">
            Dashboard
          </Text>
        </TouchableOpacity>
      </View>

      {/* TIMER */}
      {status === "in_progress" && started && (
        <View className="bg-white px-4 py-3 border-b border-gray-200">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Clock size={19} color="#2563EB" />

              <Text className="text-gray-600 text-sm ml-2">
                Time remaining
              </Text>
            </View>

            <Text
              className={`font-bold text-lg ${
                timeLeft <= 300 ? "text-red-600" : "text-blue-700"
              }`}
            >
              {formatTime(timeLeft)}
            </Text>
          </View>

          {assignment.extended && (
            <Text className="text-orange-600 text-xs mt-2">
              Deadline rescheduled: {formatDate(assignment.due_at)}
            </Text>
          )}
        </View>
      )}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="bg-white rounded-xl shadow-sm p-5">
          {/* STARTED AT */}
          {startedAt && status === "in_progress" && (
            <Text className="text-sm text-gray-500 mb-3">
              Started at: {formatDate(startedAt)}
            </Text>
          )}

          {/* EXTENSION BADGE */}
          {assignment.extended && (
            <View className="self-start bg-yellow-100 px-3 py-2 rounded-full mb-4">
              <Text className="text-yellow-800 text-xs font-semibold">
                Extended ({rescheduleCount || 1})
              </Text>
            </View>
          )}

          {/* NEW ASSIGNMENT */}
          {status === "new" && (
            <View>
              <Text className="text-lg font-bold text-gray-800 mb-4">
                ASSIGNMENT
              </Text>

              <Text className="text-gray-700 mb-5">
                <Text className="font-bold">Deadline: </Text>
                {formatDate(assignment.due_at)}
              </Text>

              <TouchableOpacity
                onPress={startAssignment}
                disabled={starting}
                activeOpacity={0.8}
                className={`rounded-lg py-4 items-center ${
                  starting ? "bg-blue-400" : "bg-blue-600"
                }`}
              >
                {starting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-white font-bold">
                    Start Assignment
                  </Text>
                )}
              </TouchableOpacity>

              {/* RESCHEDULE BUTTON */}
              <TouchableOpacity
                onPress={() => setShowReschedule((prev) => !prev)}
                disabled={locked}
                className="border border-gray-300 rounded-lg py-3 items-center mt-3"
              >
                <Text className="text-gray-800 font-semibold">
                  Reschedule
                </Text>
              </TouchableOpacity>

              {showReschedule && !locked && (
                <View className="mt-4">
                  <Text className="text-sm font-semibold text-gray-700 mb-2">
                    Select new due date
                  </Text>

                  <TouchableOpacity
                    onPress={() =>
                      openDatePicker("reschedule", newDate)
                    }
                    className="border border-gray-300 rounded-lg px-4 py-3"
                  >
                    <Text className={newDate ? "text-gray-800" : "text-gray-400"}>
                      {newDate || "Choose a date"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={extend}
                    disabled={!newDate || loadingReschedule}
                    className={`rounded-lg py-3 items-center mt-3 ${
                      !newDate || loadingReschedule
                        ? "bg-green-300"
                        : "bg-green-600"
                    }`}
                  >
                    {loadingReschedule ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Confirm
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      setShowReschedule(false);
                      setNewDate("");
                    }}
                    className="bg-gray-200 rounded-lg py-3 items-center mt-2"
                  >
                    <Text className="text-gray-800 font-semibold">
                      Cancel
                    </Text>
                  </TouchableOpacity>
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
            <View className="flex-1 bg-black/60 items-center justify-center px-5">
              <View className="bg-white w-full max-w-sm rounded-2xl p-6">
                <Text className="text-gray-900 text-center font-bold text-xl">
                  Resume Assignment?
                </Text>

                <Text className="text-gray-500 text-center text-sm mt-3">
                  You have an assignment in progress. Continue where you
                  stopped or restart if restarting is still allowed.
                </Text>

                <View className="flex-row gap-3 mt-6">
                  <TouchableOpacity
                    onPress={restartAssignment}
                    disabled={restartDisabled || restarting || resuming}
                    className={`flex-1 rounded-lg py-3 items-center ${
                      restartDisabled || restarting
                        ? "bg-gray-400"
                        : "bg-gray-900"
                    }`}
                  >
                    {restarting ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Restart
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={resumeAssignment}
                    disabled={resuming || restarting}
                    className="flex-1 bg-blue-600 rounded-lg py-3 items-center"
                  >
                    {resuming ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Continue
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                {restartDisabled && (
                  <Text className="text-red-500 text-center text-xs mt-3">
                    Restart disabled after 5 minutes or after resuming.
                  </Text>
                )}
              </View>
            </View>
          </Modal>

          {/* QUESTIONS */}
          {status === "in_progress" && started && (
            <>
              {currentQuestion ? (
                <>
                  {/* PROGRESS */}
                  <View className="h-2 bg-gray-200 rounded-full overflow-hidden mb-4">
                    <View
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </View>

                  <View className="flex-row justify-between items-center mb-3">
                    <Text className="font-bold text-gray-800">
                      ANSWER {answeredCount} of {totalQuestions}
                    </Text>

                    {saving && (
                      <Text className="text-xs text-gray-500">
                        Saving...
                      </Text>
                    )}
                  </View>

                  {/* QUESTION */}
                  <Text className="text-gray-800 text-base font-semibold leading-6 mt-3">
                    {currentQuestion.question}
                  </Text>

                  {/* ANSWER OPTIONS */}
                  <View className="mt-5">
                    {["A", "B", "C", "D"].map((opt) => {
                      const selected = answers[currentQuestion.id] === opt;

                      const optionText =
                        currentQuestion[
                          `option_${opt.toLowerCase()}`
                        ];

                      return (
                        <TouchableOpacity
                          key={opt}
                          onPress={() => {
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQuestion.id]: opt,
                            }));
                          }}
                          activeOpacity={0.8}
                          className={`flex-row items-center border rounded-xl p-4 mb-3 ${
                            selected
                              ? "border-blue-600 bg-blue-50"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <View
                            className={`w-8 h-8 rounded-full items-center justify-center border ${
                              selected
                                ? "bg-blue-600 border-blue-600"
                                : "bg-white border-gray-400"
                            }`}
                          >
                            {selected ? (
                              <Check size={17} color="#FFFFFF" />
                            ) : (
                              <Text className="text-gray-700 font-bold">
                                {opt}
                              </Text>
                            )}
                          </View>

                          <Text
                            className={`flex-1 ml-3 text-sm leading-5 ${
                              selected
                                ? "text-blue-800 font-semibold"
                                : "text-gray-700"
                            }`}
                          >
                            {optionText}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* QUESTION NAVIGATION */}
                  <View className="flex-row justify-between items-center mt-6">
                    <TouchableOpacity
                      onPress={goPrev}
                      disabled={currentIndex === 0 || !!navLoading}
                      className={`flex-row items-center px-4 py-3 rounded-lg border border-gray-300 ${
                        currentIndex === 0 || navLoading
                          ? "opacity-40"
                          : "bg-white"
                      }`}
                    >
                      {navLoading === "prev" ? (
                        <ActivityIndicator color="#374151" />
                      ) : (
                        <>
                          <ChevronLeft size={18} color="#374151" />
                          <Text className="text-gray-700 font-semibold">
                            Previous
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {currentIndex === totalQuestions - 1 ? (
                      <TouchableOpacity
                        onPress={() => submit("manual")}
                        disabled={submitting || !!navLoading}
                        className="flex-row items-center px-6 py-3 rounded-lg bg-green-600"
                      >
                        {submitting ? (
                          <ActivityIndicator color="#FFFFFF" />
                        ) : (
                          <Text className="text-white font-bold">
                            Submit
                          </Text>
                        )}
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={goNext}
                        disabled={!!navLoading}
                        className="flex-row items-center px-6 py-3 rounded-lg bg-blue-600"
                      >
                        {navLoading === "next" ? (
                          <ActivityIndicator color="#FFFFFF" />
                        ) : (
                          <>
                            <Text className="text-white font-bold">
                              Next
                            </Text>
                            <ChevronRight size={18} color="#FFFFFF" />
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </>
              ) : (
                <Text className="text-red-600 text-center py-6">
                  No questions are available for this assignment.
                </Text>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* DATE PICKER MODAL */}
      <Modal
        visible={!!datePickerTarget}
        transparent
        animationType="fade"
        onRequestClose={closeDatePicker}
      >
        <View className="flex-1 bg-black/50 justify-center px-5">
          <View className="bg-white rounded-xl p-4">
            <Text className="text-gray-900 font-bold text-lg mb-3">
              Select due date
            </Text>

            <DateTimePicker
              value={pickerDate}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              minimumDate={new Date()}
              onChange={handleDateChange}
            />

            {Platform.OS === "ios" && (
              <View className="flex-row justify-end gap-3 mt-4">
                <TouchableOpacity
                  onPress={closeDatePicker}
                  className="bg-gray-200 rounded-lg px-4 py-3"
                >
                  <Text className="text-gray-800 font-semibold">
                    Cancel
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={confirmDate}
                  className="bg-blue-600 rounded-lg px-4 py-3"
                >
                  <Text className="text-white font-semibold">
                    Confirm
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
