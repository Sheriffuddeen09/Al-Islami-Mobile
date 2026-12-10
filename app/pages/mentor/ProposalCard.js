
import React from "react";

import {
    View,
    Text,
    TouchableOpacity,
} from "react-native";

export default function ProposalCard({
    proposal,
    onView,
}) {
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

    const firstName = proposal?.student?.first_name || "";

    const getColor = (name = "") => {
        if (!name) return "bg-gray-500";

        const index = name.charCodeAt(0) % colors.length;

        return colors[index];
    };

    const getInitial = (name) => {
        if (!name) return "?";

        return name.charAt(0).toUpperCase();
    };

    const description = proposal?.description || "";

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={onView}
            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden mt-3"
        >
            <View className="p-4">

                <View className="flex-row gap-4">

                    {/* STUDENT AVATAR */}
                    <View className="justify-start">

                        <View
                            className={`w-20 h-20 rounded-full items-center justify-center border-4 border-black ${getColor(
                                firstName
                            )}`}
                        >
                            <Text className="text-3xl font-bold text-white">
                                {getInitial(firstName)}
                            </Text>
                        </View>

                    </View>

                    {/* PROPOSAL CONTENT */}
                    <View className="flex-1">

                        {/* TITLE */}
                        <Text className="font-bold text-lg text-gray-800 dark:text-white">
                            {proposal?.title || "Untitled Proposal"}
                        </Text>

                        {/* SUBJECT */}
                        {proposal?.subject && (
                            <Text className="text-blue-600 font-semibold text-sm mt-1">
                                {proposal.subject}
                            </Text>
                        )}

                        {/* LOCATION AND TEACHER TYPE */}
                        <View className="flex-row flex-wrap gap-3 mt-3">

                            {proposal?.student?.location && (
                                <Text className="text-sm text-gray-700 dark:text-gray-300 font-semibold">
                                    📍 {proposal.student.location}
                                </Text>
                            )}

                            {proposal?.teacher_type && (
                                <Text className="text-sm text-gray-700 dark:text-gray-300 font-semibold capitalize">
                                    👨‍🏫 {proposal.teacher_type}
                                </Text>
                            )}

                        </View>

                        {/* TEACHING MODE AND PREFERRED LOCATION */}
                        {proposal?.teaching_mode !== "online" && (
                            <View className="mt-2">

                                <Text className="text-sm text-gray-700 dark:text-gray-300 font-semibold">
                                    Prefer: 📍 {proposal?.preferred_location || "Not specified"}
                                </Text>

                            </View>
                        )}

                        {/* PRICE, HOURS AND TIME */}
                        <View className="flex-row flex-wrap gap-4 mt-4">

                            <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                💰 {currencySymbol(proposal?.currency)}
                                {proposal?.price ?? "N/A"}
                            </Text>

                            <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                ⏰ {proposal?.teaching_hours ?? "N/A"} hrs
                            </Text>

                            <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                🕒 {proposal?.from_time || "--:--"}
                                {" - "}
                                {proposal?.to_time || "--:--"}
                            </Text>

                        </View>

                    </View>

                </View>

                {/* DESCRIPTION */}
                {description.length > 0 && (
                    <Text className="mt-4 text-sm font-semibold text-gray-800 dark:text-gray-300 leading-6">
                        {description.length > 200
                            ? description.slice(0, 200) + "..."
                            : description}
                    </Text>
                )}

                {/* VIEW INDICATOR */}
                <View className="flex-row justify-end items-center mt-3">
                    <Text className="text-blue-600 text-xs font-bold">
                        View Proposal
                    </Text>
                </View>

            </View>
        </TouchableOpacity>
    );
}
