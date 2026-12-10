
import React, { useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import api from "../../Api/axios";

export default function ProposalModal({
    proposal,
    onClose,
    setProposals,
    badges,
    setBadges,
}) {
    const navigation = useNavigation();

    const [loadingId, setLoadingId] = useState(null);
    const [loadingUnlock, setLoadingUnlock] = useState(false);
    const [showUnlockModal, setShowUnlockModal] = useState(false);
    const [adsWatched, setAdsWatched] = useState(0);

    const badgeTotal = Number(badges?.total || 0);

    const student = proposal?.student || {};
    const firstName = student.first_name || "";

    // Currency symbol
    const currencySymbol = (currency) => {
        switch (currency) {
            case "NGN":
                return "₦";
            case "USD":
                return "$";
            case "EUR":
                return "€";
            default:
                return currency || "";
        }
    };

    // Avatar colors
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
        "bg-stone-500",
        "bg-neutral-500",
        "bg-red-600",
        "bg-blue-600",
    ];

    const getColor = (name = "") => {
        if (!name) return "bg-gray-500";

        return colors[name.charCodeAt(0) % colors.length];
    };

    const getInitial = (name) => {
        if (!name) return "?";

        return name.charAt(0).toUpperCase();
    };

    const isProposalSent =
        proposal?.request?.status === "pending" ||
        proposal?.request?.status === "accepted";

    // Send proposal request
    const sendRequest = async (proposalId) => {
        if (loadingId !== null) return false;

        setLoadingId(proposalId);

        try {
            const res = await api.post(
                `/api/teacher-request/${proposalId}`
            );

            setBadges({
                total: res.data.balance,
            });

            setProposals((prev) =>
                prev.filter((item) => item.id !== proposalId)
            );

            return true;
        } catch (error) {
            if (error.response?.status === 403) {
                setShowUnlockModal(true);
            } else {
                console.error(error);
            }

            return false;
        } finally {
            setLoadingId(null);
        }
    };

    // Watch advertisement
    const handleWatchAd = async () => {
        if (adsWatched >= 6) return;

        try {
            const res = await api.post("/api/watch-ad");

            if (res.data.total !== undefined) {
                setBadges({
                    total: res.data.total,
                });
            }

            setAdsWatched((prev) => prev + 1);
        } catch (error) {
            console.error(error);
        }
    };

    // Unlock proposal
    const handleUnlock = async () => {
        if (badgeTotal < 20 || loadingUnlock) return;

        setLoadingUnlock(true);

        try {
            const success = await sendRequest(proposal.id);

            if (success) {
                setShowUnlockModal(false);
                onClose();
            }
        } finally {
            setLoadingUnlock(false);
        }
    };

    const openContact = () => {
        setShowUnlockModal(false);
        onClose();
        navigation.navigate("ContactUs");
    };

    return (
        <>
            {/* MAIN PROPOSAL MODAL */}
            <Modal
                visible={!!proposal}
                transparent
                animationType="slide"
                onRequestClose={onClose}
            >
                <View className="flex-1 bg-black/60 justify-center">

                    <View className="flex-1 bg-white dark:bg-gray-950 mt-8 rounded-t-3xl overflow-hidden">

                        {/* HEADER */}
                        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">

                            <Text className="text-xl font-bold text-black dark:text-white">
                                Proposal Details
                            </Text>

                            <TouchableOpacity
                                onPress={onClose}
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

                            {/* STUDENT PROFILE */}
                            <View className="flex-row items-center gap-4">

                                <View
                                    className={`w-24 h-24 rounded-full border-4 border-gray-900 items-center justify-center ${getColor(
                                        firstName
                                    )}`}
                                >
                                    <Text className="text-4xl font-bold text-white">
                                        {getInitial(firstName)}
                                    </Text>
                                </View>

                                <View className="flex-1">

                                    <Text className="font-bold text-xl text-black dark:text-white">
                                        {student.first_name || "N/A"}{" "}
                                        {student.last_name || ""}
                                    </Text>

                                    <Text className="font-semibold text-sm text-gray-700 dark:text-gray-300 mt-2">
                                        📍 {student.location || "Location not specified"}
                                    </Text>

                                    <Text className="font-bold text-base text-black dark:text-white mt-3">
                                        {proposal.title}
                                    </Text>

                                    <Text className="text-blue-600 font-semibold text-sm mt-1">
                                        {proposal.subject}
                                    </Text>

                                </View>

                            </View>

                            {/* PROPOSAL INFORMATION */}
                            <View className="mt-7">

                                <View className="flex-row flex-wrap">

                                    <InfoItem
                                        label="Budget"
                                        value={`${currencySymbol(
                                            proposal.currency
                                        )} ${proposal.price}`}
                                    />

                                    <InfoItem
                                        label="Teacher"
                                        value={proposal.teacher_type}
                                        capitalize
                                    />

                                    <InfoItem
                                        label="Teaching Mode"
                                        value={proposal.teaching_mode}
                                        capitalize
                                    />

                                    {proposal.teaching_mode !== "online" && (
                                        <InfoItem
                                            label="Preferred Location"
                                            value={`📍 ${
                                                proposal.preferred_location ||
                                                "Not specified"
                                            }`}
                                        />
                                    )}

                                    <InfoItem
                                        label="Qualification"
                                        value={proposal.qualification || "N/A"}
                                    />

                                    <InfoItem
                                        label="Teaching Hours"
                                        value={`${proposal.teaching_hours || 0} Hours`}
                                    />

                                    <InfoItem
                                        label="From - To"
                                        value={`🕒 ${proposal.from_time || "--:--"} - ${
                                            proposal.to_time || "--:--"
                                        }`}
                                    />

                                </View>

                            </View>

                            {/* DESCRIPTION */}
                            <View className="mt-7">

                                <Text className="font-bold text-lg text-black dark:text-white mb-3">
                                    Description
                                </Text>

                                <Text className="text-sm leading-6 text-gray-800 dark:text-gray-300">
                                    {proposal.description || "No description provided."}
                                </Text>

                            </View>

                            {/* ACTION BUTTONS */}
                            <View className="flex-row justify-end gap-3 mt-9">

                                <TouchableOpacity
                                    onPress={onClose}
                                    className="px-5 py-3 bg-gray-300 dark:bg-gray-700 rounded-xl"
                                >
                                    <Text className="font-bold text-sm text-black dark:text-white">
                                        Close
                                    </Text>
                                </TouchableOpacity>

                                {isProposalSent ? (
                                    <View className="px-5 py-3 bg-green-600 rounded-xl flex-row items-center">
                                        <Ionicons
                                            name="checkmark-circle"
                                            size={18}
                                            color="#FFFFFF"
                                        />

                                        <Text className="font-bold text-sm text-white ml-2">
                                            Proposal Sent
                                        </Text>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        onPress={() =>
                                            setShowUnlockModal(true)
                                        }
                                        className="px-5 py-3 bg-blue-600 rounded-xl"
                                    >
                                        <Text className="font-bold text-sm text-white">
                                            Send Proposal
                                        </Text>
                                    </TouchableOpacity>
                                )}

                            </View>

                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* UNLOCK MODAL */}
            <Modal
                visible={showUnlockModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowUnlockModal(false)}
            >
                <View className="flex-1 bg-black/60 justify-center items-center px-5">

                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 w-full max-w-sm relative">

                        {/* CLOSE BUTTON */}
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

                        {/* TITLE */}
                        <View className="flex-row items-center justify-center gap-2 mt-3">

                            <Ionicons
                                name="lock-closed"
                                size={22}
                                color="#EAB308"
                            />

                            <Text className="font-bold text-lg text-black dark:text-white">
                                Unlock Student Proposal
                            </Text>

                        </View>

                        <View className="h-px bg-gray-300 dark:bg-gray-700 mt-4" />

                        {/* WATCH AD */}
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

                        {/* REQUIRED BADGES */}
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

                        {/* UNLOCK BUTTON */}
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
                                <View className="flex-row items-center gap-2">
                                    <ActivityIndicator
                                        color="#FFFFFF"
                                        size="small"
                                    />

                                    <Text className="text-white font-bold">
                                        Sending Proposal
                                    </Text>
                                </View>
                            ) : (
                                <Text className="text-white font-bold">
                                    Unlock
                                </Text>
                            )}
                        </TouchableOpacity>

                        {/* LOW BADGE MESSAGE */}
                        {badgeTotal < 20 && (
                            <Text className="text-sm text-red-500 text-center font-semibold mt-3">
                                Your badge balance is low. Watch ads or pass an exam to earn badges.
                            </Text>
                        )}

                        {/* BALANCE */}
                        <View className="items-center mt-5">

                            <Text className="font-bold text-sm text-black dark:text-white">
                                Balance: {badgeTotal} 🏅
                            </Text>

                            {badgeTotal < 20 && (
                                <TouchableOpacity
                                    onPress={openContact}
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
        </>
    );
}

// Reusable information item
function InfoItem({ label, value, capitalize = false }) {
    return (
        <View className="w-1/2 pr-3 mb-5">

            <Text className="font-bold text-sm text-gray-900 dark:text-gray-200 mb-2">
                {label}
            </Text>

            <Text
                className={`text-sm text-gray-700 dark:text-gray-400 ${
                    capitalize ? "capitalize" : ""
                }`}
            >
                {value || "N/A"}
            </Text>

        </View>
    );
}
