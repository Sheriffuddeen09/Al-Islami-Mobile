
import React, { useState } from "react";

import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Linking,
} from "react-native";

import ProposalTeacherProfileModal from "./ProposalTeacherProfileModal";

export default function ProposalTeacherRequests({
    setActiveChat,
    setMessages,
    togglePopup,
    setChats,
    proposalCounts = 0,
    loading = false,
    requests = [],
    setRequests,
}) {
    const [selectedTeacher, setSelectedTeacher] = useState(null);

    const [actionLoading, setActionLoading] = useState(null);
    const [rejectLoading, setRejectLoading] = useState(null);

    // Safe requests
    const safeRequests = Array.isArray(requests)
        ? requests
        : [];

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
        "bg-red-400",
        "bg-blue-400",
        "bg-green-400",
        "bg-purple-400",
        "bg-pink-400",
        "bg-yellow-400",
        "bg-orange-400",
        "bg-indigo-400",
        "bg-teal-400",
        "bg-cyan-400",
        "bg-emerald-400",
        "bg-lime-400",
        "bg-amber-400",
        "bg-rose-400",
        "bg-fuchsia-400",
        "bg-violet-400",
        "bg-sky-400",
        "bg-slate-400",
        "bg-gray-400",
        "bg-zinc-400",
        "bg-stone-400",
        "bg-neutral-400",
        "bg-red-500",
        "bg-blue-500",
    ];

    const getColor = (name = "") => {
        return colors[String(name).length % colors.length];
    };

    // Avatar initial
    const getInitial = (name = "") => {
        return String(name || "?")
            .charAt(0)
            .toUpperCase();
    };

    // Normalize arrays
    const normalizeArray = (value) => {
        if (Array.isArray(value)) {
            return value;
        }

        if (
            typeof value === "string" &&
            value.trim() !== ""
        ) {
            try {
                const parsed = JSON.parse(value);

                return Array.isArray(parsed)
                    ? parsed
                    : [value];
            } catch {
                return [value];
            }
        }

        return [];
    };

    // Open CV
    const openCV = (url) => {
        if (url) {
            Linking.openURL(url).catch(() => {});
        }
    };

    // Loading skeleton
    if (loading) {
        return (
            <ScrollView
                className="flex-1 bg-gray-50"
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 30,
                }}
            >
                {[...Array(4)].map((_, index) => (
                    <View
                        key={index}
                        className="bg-white rounded-2xl border border-gray-200 p-5 mb-3"
                    >
                        <View className="flex-row gap-4">

                            <View className="w-20 h-20 rounded-full bg-gray-200" />

                            <View className="flex-1 gap-3">
                                <View className="h-5 bg-gray-200 rounded-lg w-3/4" />

                                <View className="h-4 bg-gray-200 rounded-lg w-2/3" />

                                <View className="h-4 bg-gray-200 rounded-lg" />

                                <View className="h-4 bg-gray-200 rounded-lg w-3/4" />
                            </View>

                        </View>
                    </View>
                ))}
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 bg-gray-50">

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 40,
                }}
            >

                {/* HEADER */}
                <View className="border-b-2 border-blue-500 pb-3 mb-5">

                    <Text className="text-2xl font-bold text-gray-900">
                        Teacher Proposal ({proposalCounts || 0}) Pending
                    </Text>

                </View>

                {/* EMPTY STATE */}
                {safeRequests.length === 0 && (
                    <View className="bg-white border-2 border-gray-200 rounded-2xl shadow-sm p-8 items-center">

                        <Text className="text-2xl font-bold text-gray-900 text-center">
                            No Teacher Requests
                        </Text>

                        <Text className="mt-3 text-gray-600 text-center">
                            No teacher has applied for your proposal yet.
                        </Text>

                    </View>
                )}

                {/* REQUEST CARDS */}
                {safeRequests.map((request) => {

                    const teacher = request?.teacher || {};
                    const teacherForm = request?.teacher_form || {};
                    const proposal = request?.proposal || {};

                    const teacherName = [
                        teacher.first_name || "",
                        teacher.last_name || "",
                    ]
                        .filter(Boolean)
                        .join(" ");

                    const teacherFirstName =
                        teacher.first_name || "?";

                    const cvUrl = teacherForm.cv
                        ? `http://127.0.0.1:8000/storage/${teacherForm.cv}`
                        : null;

                    const specs = normalizeArray(
                        teacherForm.specialization
                    );

                    const isOther =
                        teacherForm.coursetitle_name
                            ?.toLowerCase() === "other";

                    const displayTitle = isOther
                        ? "Other"
                        : teacherForm.coursetitle_name;

                    const qualification =
                        teacherForm.qualification || "";

                    const shortQualification =
                        qualification.length > 200
                            ? qualification.slice(0, 200) + "..."
                            : qualification;

                    return (
                        <TouchableOpacity
                            key={request.id}
                            activeOpacity={0.9}
                            onPress={() => setSelectedTeacher(request)}
                            className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mt-3"
                        >

                            {/* TOP SECTION */}
                            <View className="flex-row gap-4">

                                {/* AVATAR */}
                                <View>
                                    {teacherForm.logo_url ? (
                                        <Image
                                            source={{
                                                uri: teacherForm.logo_url,
                                            }}
                                            className="w-20 h-20 rounded-full border-4 border-black"
                                            resizeMode="cover"
                                        />
                                    ) : (
                                        <View
                                            className={`w-20 h-20 rounded-full border-4 border-black items-center justify-center ${getColor(
                                                teacherFirstName
                                            )}`}
                                        >
                                            <Text className="text-3xl font-bold text-white">
                                                {getInitial(teacherFirstName)}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                {/* RIGHT CONTENT */}
                                <View className="flex-1">

                                    {/* PROPOSAL TITLE */}
                                    <View className="flex-row flex-wrap items-center gap-2">

                                        <View className="bg-green-200 rounded-md px-2 py-1">
                                            <Text className="text-[9px] font-semibold text-gray-700">
                                                Applied for:
                                            </Text>
                                        </View>

                                        <Text className="font-bold text-xs text-gray-800 flex-shrink">
                                            {proposal.title || "Untitled proposal"}
                                        </Text>

                                    </View>

                                    <Text className="text-blue-600 font-semibold text-xs mt-1">
                                        {proposal.subject || "No subject"}
                                    </Text>

                                    {/* BUDGET */}
                                    <View className="flex-row items-center flex-wrap gap-2 mt-3">

                                        <View className="bg-blue-200 rounded-md px-2 py-1">
                                            <Text className="text-[9px] font-semibold text-gray-700">
                                                Amount Budget
                                            </Text>
                                        </View>

                                        <Text className="font-bold text-sm text-gray-800">
                                            {currencySymbol(proposal.currency)}
                                            {proposal.price ?? "0"}
                                        </Text>

                                    </View>

                                    {/* HOURS AND TIME */}
                                    <View className="flex-row flex-wrap gap-3 mt-3">

                                        <Text className="text-xs text-gray-700">
                                            ⏰ {proposal.teaching_hours ?? 0} hrs
                                        </Text>

                                        <Text className="text-xs text-gray-700">
                                            🕒 {proposal.from_time || "--:--"} - {proposal.to_time || "--:--"}
                                        </Text>

                                    </View>

                                </View>

                            </View>

                            {/* TEACHER NAME */}
                            <Text className="font-bold text-xl text-gray-900 mt-4">
                                {teacherName || "Unknown Teacher"}
                            </Text>

                            {/* TEACHER DETAILS */}
                            <View className="flex-row flex-wrap items-center gap-2 mt-2">

                                {displayTitle && (
                                    <Text className="font-semibold text-sm text-gray-800">
                                        📚 {displayTitle}
                                    </Text>
                                )}

                                {isOther && specs.map((spec, index) => (
                                    <Text
                                        key={index}
                                        className="font-semibold text-sm text-gray-800"
                                    >
                                        {spec}
                                    </Text>
                                ))}

                                {displayTitle && (
                                    <Text className="text-gray-500">•</Text>
                                )}

                                <Text className="text-sm text-gray-700">
                                    💼 {teacherForm.experience || "Experience not provided"}
                                </Text>

                                <Text className="text-sm text-gray-700">
                                    💰 {teacherForm.currency || ""}{" "}
                                    {teacherForm.course_payment ?? "Not specified"}
                                </Text>

                            </View>

                            {/* CV AND STATUS */}
                            <View className="flex-row flex-wrap items-center gap-2 mt-4">

                                {cvUrl && (
                                    <TouchableOpacity
                                        onPress={() => openCV(cvUrl)}
                                        className="bg-blue-600 rounded-lg px-4 py-2"
                                    >
                                        <Text className="text-white text-sm font-semibold">
                                            📄 View CV
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {request.status === "pending" && (
                                    <StatusBadge
                                        label="Pending"
                                        color="bg-yellow-100"
                                        textColor="text-yellow-700"
                                    />
                                )}

                                {request.status === "accepted" && (
                                    <StatusBadge
                                        label="Accepted"
                                        color="bg-green-100"
                                        textColor="text-green-700"
                                    />
                                )}

                                {request.status === "declined" && (
                                    <StatusBadge
                                        label="Declined"
                                        color="bg-red-100"
                                        textColor="text-red-700"
                                    />
                                )}

                                {request.status === "cancelled" && (
                                    <StatusBadge
                                        label="Cancelled by Teacher"
                                        color="bg-gray-100"
                                        textColor="text-gray-700"
                                    />
                                )}

                            </View>

                            {/* QUALIFICATION */}
                            <Text className="text-sm font-semibold text-gray-800 mt-4">
                                🎓 {shortQualification || "Qualification not provided"}
                            </Text>

                            {/* VIEW DETAILS */}
                            <View className="flex-row justify-end mt-4">
                                <Text className="text-blue-600 font-bold text-sm">
                                    View Teacher Details →
                                </Text>
                            </View>

                        </TouchableOpacity>
                    );
                })}

            </ScrollView>

            {/* TEACHER PROFILE MODAL */}
            {selectedTeacher && (
                <ProposalTeacherProfileModal
                    teacher={selectedTeacher}
                    setRequests={setRequests}
                    setSelectedTeacher={setSelectedTeacher}
                    actionLoading={actionLoading}
                    setActionLoading={setActionLoading}
                    rejectLoading={rejectLoading}
                    setRejectLoading={setRejectLoading}
                    setActiveChat={setActiveChat}
                    setMessages={setMessages}
                    togglePopup={togglePopup}
                    setChats={setChats}
                />
            )}

        </View>
    );
}

// Status badge
function StatusBadge({ label, color, textColor }) {
    return (
        <View className={`${color} px-3 py-2 rounded-lg`}>
            <Text className={`${textColor} text-xs font-semibold`}>
                {label}
            </Text>
        </View>
    );
}
