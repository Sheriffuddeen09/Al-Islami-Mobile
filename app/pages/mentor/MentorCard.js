
import React, { useState } from "react";

import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import api from "../../Api/axios";

export default function MentorCard({
    filteredCourse = [],
    loadingId,
    requestStatus = {},
    sendLiveRequest,
    setLoadingId,
    setNotification,
    selectedTeacher,
    setSelectedTeacher,
    t,
    notification,
    setRequestStatus,
    user,
    authReady,
    averageRating = 0,
    reviewCount = 0,
    reviewLoading,
    teacherReviews = [],
    badges,
    setBadges,
}) {
    const navigation = useNavigation();

    const [showUnlockModal, setShowUnlockModal] = useState(false);
    const [adsWatched, setAdsWatched] = useState(0);
    const [loadingUnlock, setLoadingUnlock] = useState(false);

    const badgeTotal = Number(badges?.total || 0);

    const isOther =
        t.coursetitle_name?.toLowerCase() === "other";

    const displayTitle = isOther
        ? "Other"
        : t.coursetitle_name;

    const complimentText = Array.isArray(t.compliment)
        ? t.compliment.join(" ")
        : typeof t.compliment === "string"
        ? t.compliment
        : "";

    const normalizeArray = (value) => {
        if (Array.isArray(value)) return value;

        if (typeof value === "string" && value.trim()) {
            return [value];
        }

        return [];
    };

    const specs = normalizeArray(t.specialization);
    const experience = normalizeArray(t.experience);

    const colors = [
        "bg-red-500",
        "bg-blue-500",
        "bg-green-500",
        "bg-purple-500",
        "bg-pink-500",
        "bg-yellow-500",
        "bg-orange-500",
        "bg-indigo-500",
        "bg-teal-500",
        "bg-cyan-500",
        "bg-emerald-500",
        "bg-lime-500",
        "bg-amber-500",
        "bg-rose-500",
        "bg-fuchsia-500",
        "bg-violet-500",
        "bg-sky-500",
        "bg-slate-500",
        "bg-gray-500",
        "bg-zinc-500",
    ];

    const getColor = (name = "") => {
        return colors[name.length % colors.length];
    };

    const getInitial = (name = "") => {
        return name?.charAt(0).toUpperCase() || "?";
    };

    const detailsVisible =
        selectedTeacher?.id === t.id;

    const roundedRating = Math.max(
        0,
        Math.min(5, Math.round(Number(averageRating) || 0))
    );

    // Send live-class request
    const handleUnlock = async () => {
        if (loadingId !== null || loadingUnlock) return;

        if (!authReady) {
            setNotification({
                type: "error",
                text: "Please log in before sending a request.",
            });
            return;
        }

        if (badgeTotal < 20) {
            setNotification({
                type: "error",
                text: "You need at least 20 badges to unlock this teacher.",
            });
            return;
        }

        setLoadingId(t.id);
        setLoadingUnlock(true);

        try {
            const res = await sendLiveRequest(t.id);

            if (res?.data?.total !== undefined) {
                setBadges({ total: res.data.total });
            }

            setRequestStatus((prev) => ({
                ...prev,
                [t.id]: "pending",
            }));

            setShowUnlockModal(false);
            setSelectedTeacher(null);

            setNotification({
                type: "success",
                text: "Request sent successfully.",
            });
        } catch (error) {
            setNotification({
                type: "error",
                text:
                    error.response?.data?.message ||
                    "Request failed. Please try again.",
            });
        } finally {
            setLoadingId(null);
            setLoadingUnlock(false);
        }
    };

    // Watch advertisement to earn badges
    const handleWatchAd = async () => {
        if (adsWatched >= 6) return;

        try {
            const res = await api.post("/api/student/watch-ad");

            if (res.data.total !== undefined) {
                setBadges({ total: res.data.total });
            }

            setAdsWatched((prev) => prev + 1);

            setNotification({
                type: "success",
                text: "Advertisement completed successfully.",
            });
        } catch (error) {
            console.error(error);

            setNotification({
                type: "error",
                text:
                    error.response?.data?.message ||
                    "Unable to process advertisement.",
            });
        }
    };

    const openCV = async () => {
        if (!selectedTeacher?.cv) return;

        try {
            await Linking.openURL(selectedTeacher.cv);
        } catch (error) {
            setNotification({
                type: "error",
                text: "Unable to open CV.",
            });
        }
    };

    const closeDetails = () => {
        setSelectedTeacher(null);
    };

    return (
        <View className="w-full">

            {/* TEACHER CARD */}
            {requestStatus[t.id] !== "pending" &&
                requestStatus[t.id] !== "accepted" && (
                    <View className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-md p-4 items-center">

                        {/* Teacher image */}
                        {t.logo ? (
                            <Image
                                source={{ uri: t.logo }}
                                className="w-24 h-24 rounded-full border-4 border-black"
                                resizeMode="cover"
                            />
                        ) : (
                            <View
                                className={`w-24 h-24 rounded-full border-4 border-black items-center justify-center ${getColor(
                                    t.first_name
                                )}`}
                            >
                                <Text className="text-4xl font-bold text-white">
                                    {getInitial(t.first_name)}
                                </Text>
                            </View>
                        )}

                        {/* Name and payment */}
                        {(t.first_name || t.last_name) && (
                            <Text className="font-bold text-base text-black dark:text-white text-center mt-3">
                                {t.first_name} {t.last_name?.[0]}.
                                {" "}• {t.currency} {t.course_payment}
                            </Text>
                        )}

                        {/* Course */}
                        {displayTitle && (
                            <Text className="text-xs font-bold text-black dark:text-gray-200 text-center mt-2">
                                📚 {displayTitle}
                            </Text>
                        )}

                        {/* Specialization */}
                        {isOther && specs.length > 0 && (
                            <Text className="text-xs font-semibold text-black dark:text-gray-300 text-center mt-1">
                                {specs.map((spec) => `• (${spec})`).join(" ")}
                            </Text>
                        )}

                        {/* Experience */}
                        {experience.length > 0 && (
                            <Text className="text-xs font-semibold text-black dark:text-gray-300 text-center mt-2">
                                🧑‍🏫 {experience.join(", ")}
                            </Text>
                        )}

                        {/* Compliment */}
                        {complimentText !== "" && (
                            <Text className="text-xs font-semibold text-gray-800 dark:text-gray-300 text-center mt-3">
                                {complimentText.length > 95
                                    ? `${complimentText.substring(0, 95)}...`
                                    : complimentText}
                            </Text>
                        )}

                        {/* Actions */}
                        <View className="flex-row w-full gap-2 mt-4">

                            <TouchableOpacity
                                onPress={() => setShowUnlockModal(true)}
                                className="flex-1 bg-green-600 rounded-xl py-3 items-center"
                            >
                                <Text className="text-white text-xs font-bold">
                                    Send Request
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => setSelectedTeacher(t)}
                                className="flex-1 bg-blue-600 rounded-xl py-3 items-center"
                            >
                                <Text className="text-white text-xs font-bold">
                                    View Details
                                </Text>
                            </TouchableOpacity>

                        </View>
                    </View>
                )}

            {/* TEACHER DETAILS MODAL */}
            <Modal
                visible={!!detailsVisible}
                transparent
                animationType="slide"
                onRequestClose={closeDetails}
            >
                <View className="flex-1 bg-black/60 justify-center">

                    <View className="flex-1 bg-white dark:bg-gray-950 mt-10 rounded-t-3xl overflow-hidden">

                        {/* Header */}
                        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">

                            <Text className="text-xl font-bold text-black dark:text-white">
                                Teacher Details
                            </Text>

                            <TouchableOpacity
                                onPress={closeDetails}
                                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800"
                            >
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color="#888888"
                                />
                            </TouchableOpacity>

                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 20,
                                paddingBottom: 40,
                            }}
                        >
                            {/* Teacher image */}
                            <View className="items-center">

                                {selectedTeacher?.logo ? (
                                    <Image
                                        source={{
                                            uri: selectedTeacher.logo,
                                        }}
                                        className="w-28 h-28 rounded-full border-4 border-black"
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View
                                        className={`w-28 h-28 rounded-full border-4 border-black items-center justify-center ${getColor(
                                            selectedTeacher?.first_name
                                        )}`}
                                    >
                                        <Text className="text-4xl font-bold text-white">
                                            {getInitial(
                                                selectedTeacher?.first_name
                                            )}
                                        </Text>
                                    </View>
                                )}

                                <Text className="text-2xl font-bold text-black dark:text-white text-center mt-4">
                                    {selectedTeacher?.first_name || "N/A"}{" "}
                                    {selectedTeacher?.last_name || "N/A"}
                                </Text>

                            </View>

                            {/* Rating */}
                            <View className="flex-row items-center justify-center mt-4 flex-wrap">

                                <View className="flex-row">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Ionicons
                                            key={star}
                                            name={
                                                star <= roundedRating
                                                    ? "star"
                                                    : "star-outline"
                                            }
                                            size={20}
                                            color="#EAB308"
                                        />
                                    ))}
                                </View>

                                <Text className="font-bold text-black dark:text-white ml-2">
                                    {Number(averageRating || 0).toFixed(1)}
                                </Text>

                                <Text className="text-gray-500 ml-2">
                                    ({reviewCount} Reviews)
                                </Text>

                            </View>

                            {/* CV and request buttons */}
                            <View className="flex-row gap-3 mt-5">

                                <TouchableOpacity
                                    disabled={!selectedTeacher?.cv}
                                    onPress={openCV}
                                    className={`flex-1 py-3 rounded-xl items-center ${
                                        selectedTeacher?.cv
                                            ? "bg-blue-600"
                                            : "bg-gray-400"
                                    }`}
                                >
                                    <Text className="text-white font-bold text-sm">
                                        {selectedTeacher?.cv
                                            ? "View CV"
                                            : "No CV"}
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => setShowUnlockModal(true)}
                                    className="flex-1 bg-green-600 py-3 rounded-xl items-center"
                                >
                                    <Text className="text-white font-bold text-sm">
                                        Send Request
                                    </Text>
                                </TouchableOpacity>

                            </View>

                            {/* Teacher information */}
                            <View className="mt-7">

                                <DetailRow
                                    label="Subject"
                                    value={`${selectedTeacher?.coursetitle_name || "N/A"} ${
                                        Array.isArray(selectedTeacher?.specialization)
                                            ? selectedTeacher.specialization.join(", ")
                                            : selectedTeacher?.specialization || ""
                                    }`}
                                />

                                <DetailRow
                                    label="Experience"
                                    value={
                                        Array.isArray(selectedTeacher?.experience)
                                            ? selectedTeacher.experience.join(", ")
                                            : selectedTeacher?.experience || "N/A"
                                    }
                                />

                                <DetailRow
                                    label="Payment Required"
                                    value={`${selectedTeacher?.currency || ""} ${
                                        selectedTeacher?.course_payment ?? "N/A"
                                    }`}
                                />

                                <DetailRow
                                    label="Location"
                                    value={selectedTeacher?.location || "N/A"}
                                />

                                <DetailRow
                                    label="Gender"
                                    value={selectedTeacher?.gender || "N/A"}
                                />

                                <Text className="text-lg font-bold text-black dark:text-white border-b border-blue-600 pb-2 mt-5">
                                    Qualification
                                </Text>

                                <Text className="text-sm font-medium text-gray-800 dark:text-gray-300 mt-3">
                                    {selectedTeacher?.qualification || "N/A"}
                                </Text>

                                <Text className="text-lg font-bold text-black dark:text-white border-b border-blue-600 pb-2 mt-6">
                                    Compliment
                                </Text>

                                <Text className="text-sm font-medium text-gray-800 dark:text-gray-300 mt-3">
                                    {Array.isArray(selectedTeacher?.compliment)
                                        ? selectedTeacher.compliment.join(" ")
                                        : selectedTeacher?.compliment || "N/A"}
                                </Text>

                            </View>

                            {/* Student reviews */}
                            <View className="mt-10">

                                <Text className="text-xl font-bold text-black dark:text-white border-b border-gray-300 dark:border-gray-700 pb-3">
                                    Student Reviews
                                </Text>

                                {reviewLoading ? (
                                    <View className="py-10 items-center">
                                        <ActivityIndicator
                                            size="large"
                                            color="#2563EB"
                                        />

                                        <Text className="text-gray-500 mt-3">
                                            Loading reviews...
                                        </Text>
                                    </View>
                                ) : teacherReviews.length === 0 ? (
                                    <View className="items-center py-10">
                                        <Ionicons
                                            name="star-outline"
                                            size={55}
                                            color="#EAB308"
                                        />

                                        <Text className="font-bold text-black dark:text-white mt-3">
                                            No reviews yet
                                        </Text>
                                    </View>
                                ) : (
                                    <View className="mt-5">

                                        {teacherReviews.map((review) => (
                                            <View
                                                key={review.id}
                                                className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4"
                                            >

                                                <View className="flex-row items-center">

                                                    <View className="w-12 h-12 rounded-full bg-blue-600 items-center justify-center">
                                                        <Text className="text-white font-bold text-lg">
                                                            {review.avatar ||
                                                                getInitial(review.first_name)}
                                                        </Text>
                                                    </View>

                                                    <View className="flex-1 ml-3">

                                                        <Text className="font-bold text-black dark:text-white">
                                                            {review.first_name}{" "}
                                                            {review.last_name}
                                                        </Text>

                                                        <View className="flex-row mt-1">
                                                            {[1, 2, 3, 4, 5].map(
                                                                (star) => (
                                                                    <Ionicons
                                                                        key={star}
                                                                        name={
                                                                            star <=
                                                                            Number(review.rating)
                                                                                ? "star"
                                                                                : "star-outline"
                                                                        }
                                                                        size={14}
                                                                        color="#EAB308"
                                                                    />
                                                                )
                                                            )}
                                                        </View>

                                                    </View>

                                                </View>

                                                {review.created_at && (
                                                    <Text className="text-xs text-gray-500 mt-2">
                                                        {review.created_at}
                                                    </Text>
                                                )}

                                                {review.review && (
                                                    <Text className="text-sm text-gray-800 dark:text-gray-300 mt-3">
                                                        {review.review}
                                                    </Text>
                                                )}

                                            </View>
                                        ))}

                                    </View>
                                )}

                            </View>

                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* UNLOCK TEACHER MODAL */}
            <Modal
                visible={showUnlockModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowUnlockModal(false)}
            >
                <View className="flex-1 bg-black/60 justify-center items-center px-5">

                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 w-full max-w-sm relative">

                        {/* Close */}
                        <TouchableOpacity
                            onPress={() => setShowUnlockModal(false)}
                            className="absolute right-3 top-3 z-10 p-1"
                        >
                            <Ionicons
                                name="close-circle"
                                size={30}
                                color="#777777"
                            />
                        </TouchableOpacity>

                        {/* Heading */}
                        <View className="flex-row justify-center items-center gap-2 mt-3">
                            <Ionicons
                                name="lock-closed"
                                size={22}
                                color="#111827"
                            />

                            <Text className="font-bold text-xl text-black dark:text-white">
                                Unlock Teacher
                            </Text>
                        </View>

                        <View className="h-px bg-gray-300 dark:bg-gray-700 mt-4" />

                        {/* Watch ad */}
                        <TouchableOpacity
                            disabled={adsWatched >= 6}
                            onPress={handleWatchAd}
                            className={`self-center w-52 py-3 rounded-xl mt-8 ${
                                adsWatched >= 6
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            <Text className="text-white text-xs font-bold text-center">
                                Watch Ad (+5 badges) ({adsWatched}/6)
                            </Text>
                        </TouchableOpacity>

                        {/* Required badges */}
                        <View className="items-center mt-8 mb-7">

                            <View className="w-12 h-12 rounded-full border-2 border-black dark:border-white items-center justify-center">
                                <Ionicons
                                    name="lock-closed"
                                    size={22}
                                    color="#EAB308"
                                />
                            </View>

                            <Text className="font-bold text-lg text-black dark:text-white mt-3">
                                Badges Required: 20 🏅
                            </Text>

                        </View>

                        {/* Unlock button */}
                        <TouchableOpacity
                            disabled={badgeTotal < 20 || loadingUnlock}
                            onPress={handleUnlock}
                            className={`py-4 rounded-full items-center ${
                                badgeTotal >= 20
                                    ? "bg-red-600"
                                    : "bg-gray-400"
                            }`}
                        >
                            {loadingUnlock ? (
                                <ActivityIndicator
                                    color="#FFFFFF"
                                    size="small"
                                />
                            ) : (
                                <Text className="text-white font-bold">
                                    Unlock
                                </Text>
                            )}
                        </TouchableOpacity>

                        {/* Low balance */}
                        {badgeTotal < 20 && (
                            <Text className="text-sm text-red-500 text-center font-semibold mt-3">
                                Your badge balance is low. Watch ads or pass an exam to earn badges.
                            </Text>
                        )}

                        {/* Balance */}
                        <View className="items-center mt-5">

                            <Text className="font-bold text-sm text-black dark:text-white">
                                Balance: {badgeTotal} 🏅
                            </Text>

                            {badgeTotal < 20 && (
                                <TouchableOpacity
                                    onPress={() => {
                                        setShowUnlockModal(false);
                                        navigation.navigate("ContactUs");
                                    }}
                                    className="mt-3"
                                >
                                    <Text className="font-bold text-sm text-blue-700">
                                        Inquiry for more Badges 🏅
                                    </Text>
                                </TouchableOpacity>
                            )}

                        </View>

                    </View>
                </View>
            </Modal>

        </View>
    );
}

// Reusable teacher detail row
function DetailRow({ label, value }) {
    return (
        <Text className="text-base font-semibold text-gray-900 dark:text-gray-200 mb-4">
            {label} • {value}
        </Text>
    );
}
