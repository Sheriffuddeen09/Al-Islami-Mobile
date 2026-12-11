
import React, { useEffect, useState, useCallback } from "react";

import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  BookOpen,
  Bookmark,
  MapPin,
  UserRound,
  Award,
  MessageSquareQuote,
  Lock,
  X,
  Star,
  Wallet,
  GraduationCap,
} from "lucide-react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

export default function GetMentorProfileId({
  id,
  route,
  navigation,
}) {
  const { user } = useAuth();

  const teacherId = id ?? route?.params?.id;
  const authReady = user !== null;

  const [requestStatus, setRequestStatus] = useState({});
  const [notification, setNotification] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadingId, setLoadingId] = useState(null);
  const [teacher, setTeacher] = useState(null);
  const [error, setError] = useState("");

  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [adsWatched, setAdsWatched] = useState(0);
  const [loadingUnlock, setLoadingUnlock] = useState(false);

  const [teacherReviews, setTeacherReviews] = useState([]);

  const [badges, setBadges] = useState({
    total: 0,
  });

  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewLoading, setReviewLoading] = useState(false);

  // ---------------------------------------
  // NOTIFICATION
  // ---------------------------------------

  const showNotification = useCallback((type, text) => {
    setNotification({ type, text });
  }, []);

  useEffect(() => {
    if (!notification) return;

    const timer = setTimeout(() => {
      setNotification(null);
    }, 3000);

    return () => clearTimeout(timer);
  }, [notification]);

  // ---------------------------------------
  // FETCH BADGES
  // ---------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchBadges = async () => {
      try {
        const res = await api.get("/api/user/badges");

        if (mounted) {
          setBadges({
            total: Number(res.data.total || 0),
          });
        }
      } catch (error) {
        if (mounted) {
          setBadges({ total: 0 });
        }
      }
    };

    fetchBadges();

    return () => {
      mounted = false;
    };
  }, []);

  // ---------------------------------------
  // FETCH TEACHER PROFILE
  // ---------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      if (!teacherId) {
        setError("Teacher ID is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const res = await api.get(
          `/api/teacher-single/${teacherId}`
        );

        if (!mounted) return;

        if (!res.data.status) {
          setError(
            res.data.message || "Unable to load teacher profile."
          );
        } else {
          setTeacher(res.data.teacher || null);
          setTeacherReviews(res.data.reviews || []);
        }
      } catch (err) {
        if (!mounted) return;

        if (err.response?.status === 403) {
          setError("Teacher profile not completed");
        } else {
          setError("Failed to load profile");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      mounted = false;
    };
  }, [teacherId]);

  // ---------------------------------------
  // FETCH TEACHER REVIEWS
  // ---------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchReviews = async () => {
      if (!teacherId) return;

      setReviewLoading(true);

      try {
        const res = await api.get("/api/teacher/reviews", {
          params: {
            teacher_id: teacherId,
          },
        });

        if (!mounted) return;

        setTeacherReviews(res.data.reviews || []);
        setAverageRating(
          Number(res.data.average_rating || 0)
        );
        setReviewCount(
          Number(res.data.review_count || 0)
        );
      } catch (err) {
        console.log("Teacher reviews error:", err);

        if (!mounted) return;

        setTeacherReviews([]);
        setAverageRating(0);
        setReviewCount(0);
      } finally {
        if (mounted) {
          setReviewLoading(false);
        }
      }
    };

    fetchReviews();

    return () => {
      mounted = false;
    };
  }, [teacherId]);

  // ---------------------------------------
  // FETCH REQUEST STATUS
  // ---------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchRequestStatus = async () => {
      try {
        const res = await api.get(
          "/api/live-class/my-requests"
        );

        if (!mounted) return;

        const statusObj = {};

        (res.data.requests || []).forEach((request) => {
          statusObj[request.teacher_id] = request.status;
        });

        setRequestStatus(statusObj);
      } catch (err) {
        console.error("Request status error:", err);
      }
    };

    fetchRequestStatus();

    return () => {
      mounted = false;
    };
  }, []);

  // ---------------------------------------
  // SEND LIVE CLASS REQUEST
  // ---------------------------------------

  const sendLiveRequest = async (teacherId) => {
    return api.post("/api/live-class/request", {
      teacher_id: teacherId,
    });
  };

  // ---------------------------------------
  // UNLOCK TEACHER
  // ---------------------------------------

  const handleUnlock = async (targetTeacherId) => {
    if (loadingUnlock || loadingId) return;

    if (!authReady) {
      showNotification(
        "error",
        "Please log in before sending a request."
      );
      return;
    }

    if (user?.role === "admin") {
      showNotification(
        "error",
        "Admins cannot send requests."
      );
      return;
    }

    if (badges.total < 20) {
      showNotification(
        "error",
        "You need at least 20 badges to unlock this teacher."
      );
      return;
    }

    setLoadingId(targetTeacherId);
    setLoadingUnlock(true);

    try {
      const res = await sendLiveRequest(targetTeacherId);

      showNotification("success", "Request sent.");

      setBadges({
        total: Number(res.data.total ?? badges.total),
      });

      setShowUnlockModal(false);

      setRequestStatus((previous) => ({
        ...previous,
        [targetTeacherId]: "pending",
      }));
    } catch (err) {
      showNotification(
        "error",
        err.response?.data?.message || "Request failed."
      );
    } finally {
      setLoadingUnlock(false);
      setLoadingId(null);
    }
  };

  // ---------------------------------------
  // WATCH AD
  // ---------------------------------------

  const handleWatchAd = async () => {
    if (adsWatched >= 6) return;

    try {
      const res = await api.post("/api/student/watch-ad");

      setBadges({
        total: Number(res.data.total ?? badges.total),
      });

      setAdsWatched((previous) => previous + 1);

      showNotification(
        "success",
        "Your badge balance has been updated."
      );
    } catch (error) {
      showNotification(
        "error",
        error.response?.data?.message ||
          "Unable to complete this action."
      );
    }
  };

  // ---------------------------------------
  // OPEN CV
  // ---------------------------------------

  const openCV = async () => {
    if (!teacher?.cv) return;

    try {
      const supported = await Linking.canOpenURL(
        teacher.cv
      );

      if (supported) {
        await Linking.openURL(teacher.cv);
      } else {
        Alert.alert("Error", "Unable to open this CV.");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to open CV.");
    }
  };

  // ---------------------------------------
  // CONTACT / BADGE INQUIRY
  // ---------------------------------------

  const openContact = () => {
    if (navigation?.navigate) {
      navigation.navigate("Contact");
    } else {
      Alert.alert(
        "Contact",
        "Please configure the Contact screen in your navigation."
      );
    }
  };

  // ---------------------------------------
  // REQUEST STATUS
  // ---------------------------------------

  const currentStatus = teacher
    ? requestStatus[teacher.id]
    : null;

  const isPending = currentStatus === "pending";
  const isAccepted = currentStatus === "accepted";

  const isDisabled =
    isPending ||
    isAccepted ||
    loadingId === teacher?.id ||
    loadingUnlock;

  const rating = Math.max(
    0,
    Math.min(5, Math.round(
      Number(teacher?.average_rating ?? averageRating ?? 0)
    ))
  );

  // ---------------------------------------
  // LOADING
  // ---------------------------------------

  if (loading) {
    return <TeacherCardSkeleton />;
  }

  // ---------------------------------------
  // ERROR
  // ---------------------------------------

  if (error) {
    return (
      <View className="mx-4 mt-6 rounded-xl bg-red-50 p-4">
        <Text className="text-center font-semibold text-red-600">
          {error}
        </Text>
      </View>
    );
  }

  // ---------------------------------------
  // EMPTY
  // ---------------------------------------

  if (!teacher) {
    return (
      <View className="px-4 py-10">
        <Text className="text-center text-xl font-medium text-gray-400">
          No teacher available
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1">

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 12,
          paddingTop: 20,
          paddingBottom: 40,
        }}
      >
        {/* TEACHER CARD */}
        <View className="overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 shadow-lg">

          {/* TOP SECTION */}
          <View className="flex-row flex-wrap items-center p-4">

            {/* AVATAR */}
            {teacher.logo ? (
              <Image
                source={{ uri: teacher.logo }}
                className="h-28 w-28 rounded-full border-4 border-white"
                resizeMode="cover"
              />
            ) : (
              <View className="h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-purple-600">
                <Text className="text-4xl font-bold text-white">
                  {teacher.first_name?.[0]?.toUpperCase() || "T"}
                </Text>
              </View>
            )}

            {/* PAYMENT AND ACTIONS */}
            <View className="ml-4 mt-3 flex-1">

              {teacher.course_payment && (
                <View>
                  <Text className="text-sm text-gray-300">
                    Payment
                  </Text>

                  <Text className="mt-1 text-lg font-bold text-white">
                    {teacher.currency} {teacher.course_payment}
                  </Text>
                </View>
              )}

              {/* RATING */}
              <View className="mt-4 flex-row flex-wrap items-center">

                <View className="flex-row">
                  {[1, 2, 3, 4, 5].map((number) => (
                    <Star
                      key={number}
                      size={17}
                      color="#eab308"
                      fill={
                        number <= rating
                          ? "#eab308"
                          : "transparent"
                      }
                    />
                  ))}
                </View>

                <Text className="ml-2 font-semibold text-white">
                  {Number(
                    teacher.average_rating ?? averageRating ?? 0
                  ).toFixed(1)}
                </Text>

                <Text className="ml-2 text-xs text-gray-300">
                  ({teacher.review_count ?? reviewCount} Reviews)
                </Text>
              </View>

              {/* BUTTONS */}
              <View className="mt-4 flex-row flex-wrap items-center">

                {teacher.cv ? (
                  <Pressable
                    onPress={openCV}
                    className="mb-2 mr-2 rounded-xl bg-blue-600 px-5 py-3"
                  >
                    <Text className="text-xs font-bold text-white">
                      View CV
                    </Text>
                  </Pressable>
                ) : (
                  <View className="mb-2 mr-2 rounded-xl bg-gray-600 px-5 py-3">
                    <Text className="text-xs font-bold text-white">
                      No CV
                    </Text>
                  </View>
                )}

                {/* REQUEST BUTTON */}
                <Pressable
                  disabled={isDisabled}
                  onPress={() => {
                    if (!isDisabled) {
                      setShowUnlockModal(true);
                    }
                  }}
                  className={`mb-2 min-w-[125px] items-center rounded-lg px-4 py-3 ${
                    isAccepted
                      ? "bg-green-600"
                      : isPending
                      ? "bg-gray-300"
                      : "bg-green-600"
                  }`}
                >
                  {loadingId === teacher.id ? (
                    <ActivityIndicator
                      color="#ffffff"
                      size="small"
                    />
                  ) : (
                    <Text
                      className={`text-xs font-bold ${
                        isPending
                          ? "text-gray-800"
                          : "text-white"
                      }`}
                    >
                      {isAccepted
                        ? "Request Accepted"
                        : isPending
                        ? "Request Pending"
                        : "Send Request"}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>

          {/* TEACHER DETAILS */}
          <View className="px-5 pb-6">

            {/* COURSE AND EXPERIENCE */}
            {teacher.coursetitle_name && teacher.experience && (
              <View className="mt-4 flex-row flex-wrap">

                <View className="mb-3 mr-5 flex-row items-center">
                  <BookOpen size={18} color="#ffffff" />

                  <Text className="ml-2 text-sm font-semibold text-white">
                    {teacher.coursetitle_name}
                  </Text>
                </View>

                <View className="mb-3 flex-row items-center">
                  <Bookmark size={18} color="#ffffff" />

                  <Text className="ml-2 text-sm font-semibold text-white">
                    {teacher.experience}
                  </Text>
                </View>
              </View>
            )}

            {/* LOCATION AND GENDER */}
            <View className="mt-4 flex-row flex-wrap">

              {teacher.location && (
                <View className="mb-3 mr-5 flex-row items-center">
                  <MapPin size={18} color="#ffffff" />

                  <Text className="ml-2 text-sm font-semibold text-white">
                    {teacher.location}
                  </Text>
                </View>
              )}

              {teacher.gender && (
                <View className="mb-3 flex-row items-center">
                  <UserRound size={18} color="#ffffff" />

                  <Text className="ml-2 text-sm font-semibold text-white">
                    {teacher.gender}
                  </Text>
                </View>
              )}
            </View>

            {/* QUALIFICATION */}
            {teacher.qualification && (
              <View className="mt-6">
                <View className="mb-3 flex-row items-center">
                  <Award size={22} color="#ffffff" />

                  <Text className="ml-2 text-base font-bold text-white">
                    Qualification
                  </Text>
                </View>

                <Text className="text-sm leading-6 text-gray-200">
                  {teacher.qualification}
                </Text>
              </View>
            )}

            {/* COMPLIMENT */}
            {teacher.compliment && (
              <View className="mt-6">
                <View className="mb-3 flex-row items-center">
                  <MessageSquareQuote
                    size={22}
                    color="#ffffff"
                  />

                  <Text className="ml-2 text-base font-bold text-white">
                    Compliment
                  </Text>
                </View>

                <Text className="text-sm italic leading-6 text-gray-200">
                  {teacher.compliment}
                </Text>
              </View>
            )}

            {/* STUDENT REVIEWS */}
            <View className="mt-10">

              <View className="border-b border-gray-600 pb-3">
                <Text className="text-2xl font-bold text-white">
                  Student Reviews
                </Text>
              </View>

              {reviewLoading ? (
                <View className="items-center py-10">
                  <ActivityIndicator
                    size="large"
                    color="#ffffff"
                  />

                  <Text className="mt-3 text-white">
                    Loading reviews...
                  </Text>
                </View>
              ) : teacherReviews.length === 0 ? (
                <View className="items-center py-10">
                  <Text className="text-5xl">
                    ⭐
                  </Text>

                  <Text className="mt-4 font-bold text-white">
                    No reviews yet
                  </Text>
                </View>
              ) : (
                <View className="mt-6">
                  {teacherReviews.map((review) => {
                    const reviewRating = Math.max(
                      0,
                      Math.min(5, Number(review.rating || 0))
                    );

                    return (
                      <View
                        key={review.id}
                        className="mb-5 rounded-xl border border-gray-700 p-4"
                      >
                        {/* REVIEW HEADER */}
                        <View className="flex-row items-center">

                          <View className="h-12 w-12 items-center justify-center rounded-full bg-blue-600">
                            <Text className="text-lg font-bold text-white">
                              {review.avatar ||
                                review.first_name?.[0] ||
                                "U"}
                            </Text>
                          </View>

                          <View className="ml-3 flex-1">
                            <Text className="font-bold text-white">
                              {review.first_name} {review.last_name}
                            </Text>

                            <View className="mt-1 flex-row">
                              {[1, 2, 3, 4, 5].map((number) => (
                                <Star
                                  key={number}
                                  size={14}
                                  color="#eab308"
                                  fill={
                                    number <= reviewRating
                                      ? "#eab308"
                                      : "transparent"
                                  }
                                />
                              ))}
                            </View>
                          </View>

                          <Text className="ml-2 text-right text-xs text-gray-300">
                            {review.created_at}
                          </Text>
                        </View>

                        {/* REVIEW TEXT */}
                        {review.review && (
                          <Text className="mt-4 text-sm leading-6 text-white">
                            {review.review}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ---------------------------------- */}
      {/* UNLOCK TEACHER MODAL */}
      {/* ---------------------------------- */}

      <Modal
        visible={showUnlockModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowUnlockModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-5">

          <View className="w-full max-w-[360px] rounded-2xl bg-white p-5">

            {/* MODAL HEADER */}
            <View className="flex-row items-center justify-center">
              <Lock size={23} color="#111827" />

              <Text className="ml-2 text-lg font-bold text-gray-900">
                Unlock Teacher
              </Text>
            </View>

            <View className="my-4 h-px bg-gray-200" />

            {/* WATCH AD */}
            <Pressable
              disabled={adsWatched >= 6}
              onPress={handleWatchAd}
              className={`mt-5 self-center rounded-lg border-b-2 px-5 py-3 ${
                adsWatched >= 6
                  ? "bg-gray-300"
                  : "bg-blue-600"
              }`}
            >
              <Text className="text-center text-xs font-bold text-white">
                Watch Ad (+5 badges) ({adsWatched}/6)
              </Text>
            </Pressable>

            {/* BADGE REQUIREMENT */}
            <View className="mb-8 mt-8 items-center">
              <View className="h-12 w-12 items-center justify-center rounded-full border-2 border-gray-900">
                <Lock size={25} color="#111827" />
              </View>

              <Text className="mt-3 text-lg font-bold text-gray-900">
                Badges Required 20 🏅
              </Text>
            </View>

            {/* UNLOCK BUTTON */}
            <Pressable
              disabled={badges.total < 20 || loadingUnlock}
              onPress={() => handleUnlock(teacher.id)}
              className={`items-center justify-center rounded-full py-4 ${
                badges.total >= 20
                  ? "bg-red-600"
                  : "bg-gray-400"
              }`}
            >
              {loadingUnlock ? (
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />
              ) : (
                <Text className="font-bold text-white">
                  Unlock
                </Text>
              )}
            </Pressable>

            {/* LOW BALANCE MESSAGE */}
            {badges.total < 20 && (
              <Text className="mt-3 text-center text-xs font-bold text-red-500">
                Your badge balance is low. Watch ads or pass an exam to earn badges.
              </Text>
            )}

            {/* BALANCE */}
            <View className="mt-5 items-center">
              <Text className="text-sm font-bold text-gray-900">
                Balance: {badges.total} 🏅
              </Text>

              {badges.total < 20 && (
                <Pressable
                  onPress={openContact}
                  className="mt-3"
                >
                  <Text className="text-sm font-bold text-blue-700">
                    Inquiry for more Badges 🏅
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CLOSE BUTTON */}
            <Pressable
              onPress={() => setShowUnlockModal(false)}
              className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-gray-200"
            >
              <X size={21} color="#111827" />
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ---------------------------------- */}
      {/* NOTIFICATION */}
      {/* ---------------------------------- */}

      {notification && (
        <View
          className={`absolute left-4 right-4 top-3 z-50 rounded-xl px-5 py-4 ${
            notification.type === "success"
              ? "bg-green-600"
              : "bg-red-600"
          }`}
        >
          <Text className="text-center font-semibold text-white">
            {notification.text}
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------
// TEACHER CARD SKELETON
// ---------------------------------------

function TeacherCardSkeleton() {
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{
        paddingHorizontal: 12,
        paddingTop: 20,
        paddingBottom: 30,
      }}
    >
      <View className="overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 p-4">

        {/* TOP SECTION */}
        <View className="flex-row flex-wrap items-center">
          <View className="h-28 w-28 rounded-full bg-gray-700" />

          <View className="ml-4 flex-1">
            <View className="mb-3 h-4 w-32 rounded bg-gray-700" />
            <View className="h-7 w-24 rounded bg-gray-600" />

            <View className="mt-5 h-5 w-36 rounded bg-gray-700" />

            <View className="mt-5 flex-row">
              <View className="mr-3 h-11 w-24 rounded-xl bg-gray-700" />
              <View className="h-11 w-28 rounded-xl bg-gray-700" />
            </View>
          </View>
        </View>

        {/* COURSE AND EXPERIENCE */}
        <View className="mt-7 flex-row flex-wrap">
          <View className="mb-3 mr-4 h-5 w-36 rounded bg-gray-700" />
          <View className="mb-3 h-5 w-32 rounded bg-gray-700" />
        </View>

        {/* LOCATION AND GENDER */}
        <View className="mt-5 flex-row flex-wrap">
          <View className="mb-3 mr-4 h-5 w-32 rounded bg-gray-700" />
          <View className="mb-3 h-5 w-24 rounded bg-gray-700" />
        </View>

        {/* QUALIFICATION */}
        <View className="mt-8">
          <View className="mb-4 h-5 w-32 rounded bg-gray-700" />
          <View className="mb-2 h-4 w-full rounded bg-gray-700" />
          <View className="h-4 w-3/4 rounded bg-gray-700" />
        </View>

        {/* COMPLIMENT */}
        <View className="mt-8">
          <View className="mb-4 h-5 w-32 rounded bg-gray-700" />
          <View className="mb-2 h-4 w-full rounded bg-gray-700" />
          <View className="mb-2 h-4 w-full rounded bg-gray-700" />
          <View className="h-4 w-2/3 rounded bg-gray-700" />
        </View>

        <View className="mt-8 items-center">
          <ActivityIndicator
            size="small"
            color="#60a5fa"
          />
        </View>
      </View>
    </ScrollView>
  );
}
