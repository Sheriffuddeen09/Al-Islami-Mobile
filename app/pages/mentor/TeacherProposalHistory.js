
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function TeacherProposalHistory({
    setActiveChat,
    setMessages,
    togglePopup,
    setChats,
}) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [selectedProposal, setSelectedProposal] = useState(null);
    const [loadingMessageId, setLoadingMessageId] = useState(null);

    // Fetch history
    const fetchHistory = async () => {
        try {
            const res = await api.get(
                "/api/teacher-request-history"
            );

            setHistory(
                Array.isArray(res.data) ? res.data : []
            );
        } catch (err) {
            console.log(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    // Cancel request
    const cancelRequest = async (id) => {
        if (actionLoading !== null) return;

        Alert.alert(
            "Cancel Request",
            "Are you sure you want to cancel this proposal request?",
            [
                {
                    text: "No",
                    style: "cancel",
                },
                {
                    text: "Yes, Cancel",
                    style: "destructive",
                    onPress: async () => {
                        setActionLoading(id);

                        try {
                            await api.patch(
                                `/api/teacher-request/${id}/cancel`
                            );

                            setHistory(prev =>
                                prev.map(item =>
                                    item.id === id
                                        ? {
                                            ...item,
                                            status: "cancelled",
                                        }
                                        : item
                                )
                            );

                        } catch (err) {
                            Alert.alert(
                                "Error",
                                err.response?.data?.message ||
                                "Unable to cancel request."
                            );
                        } finally {
                            setActionLoading(null);
                        }
                    },
                },
            ]
        );
    };

    // Delete history
    const deleteHistory = async (id) => {
        if (actionLoading !== null) return;

        Alert.alert(
            "Delete History",
            "Are you sure you want to permanently delete this history?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        setActionLoading(id);

                        try {
                            await api.delete(
                                `/api/teacher-request/${id}`
                            );

                            setHistory(prev =>
                                prev.filter(item => item.id !== id)
                            );

                            if (selectedProposal?.id === id) {
                                setSelectedProposal(null);
                            }

                        } catch (err) {
                            Alert.alert(
                                "Error",
                                err.response?.data?.message ||
                                "Unable to delete history."
                            );
                        } finally {
                            setActionLoading(null);
                        }
                    },
                },
            ]
        );
    };

    // Message student
    const handleMessageTeacher = async (requestId, studentId) => {
        if (loadingMessageId !== null) return;

        try {
            setLoadingMessageId(requestId);

            try {
                // Open existing chat
                const { data } = await api.get(
                    `/api/chat/user/${studentId}`
                );

                setActiveChat(data.chat);
                setMessages(data.messages || []);
                togglePopup();

            } catch (err) {
                // Create chat if it doesn't exist
                if (err.response?.status === 404) {
                    const { data } = await api.post(
                        `/api/student/request/${requestId}/message`
                    );

                    setChats(prev => {
                        const exists = prev.some(
                            chat => chat.id === data.chat.id
                        );

                        if (exists) return prev;

                        return [data.chat, ...prev];
                    });

                    // Load messages
                    const msgRes = await api.get(
                        `/api/chats/${data.chat.id}/messages`
                    );

                    setActiveChat(data.chat);
                    setMessages(msgRes.data.messages || []);
                    togglePopup();

                } else {
                    throw err;
                }
            }

        } catch (err) {
            Alert.alert(
                "Chat Error",
                err.response?.data?.message ||
                "Unable to open chat."
            );
        } finally {
            setLoadingMessageId(null);
        }
    };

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
        if (!name) return "bg-gray-500";

        return colors[
            name.charCodeAt(0) % colors.length
        ];
    };

    const getInitial = (name) => {
        if (!name) return "?";

        return name.charAt(0).toUpperCase();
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
                        className="bg-white rounded-2xl border border-gray-200 p-6 mb-3"
                    >
                        <View className="flex-row gap-5">
                            <View className="w-20 h-20 rounded-full bg-gray-200" />

                            <View className="flex-1 gap-3">
                                <View className="h-5 bg-gray-200 rounded" />
                                <View className="h-4 bg-gray-200 rounded w-2/3" />
                                <View className="h-4 bg-gray-200 rounded" />
                                <View className="h-4 bg-gray-200 rounded w-3/4" />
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
                        History Proposal
                    </Text>
                </View>

                {/* EMPTY STATE */}
                {history.length === 0 && (
                    <View className="bg-white rounded-xl border-2 border-gray-200 shadow-sm p-8 items-center">
                        <Text className="text-xl font-bold text-gray-900">
                            No History
                        </Text>

                        <Text className="mt-2 text-gray-600 text-center">
                            You haven't sent any proposal request yet.
                        </Text>
                    </View>
                )}

                {/* HISTORY LIST */}
                {history.map(proposal => {
                    const student = proposal.student || {};
                    const proposalData = proposal.proposal || {};

                    const isDeletedByStudent =
                        proposalData.student_deleted;

                    const studentName =
                        student.first_name || "?";

                    return (
                        <TouchableOpacity
                            key={proposal.id}
                            activeOpacity={0.95}
                            onPress={() => setSelectedProposal(proposal)}
                            className="bg-white rounded-2xl border border-gray-200 shadow-sm mt-3 overflow-hidden"
                        >

                            <View className="p-5">

                                {/* TOP SECTION */}
                                <View className="flex-row gap-4">

                                    {/* AVATAR */}
                                    <View
                                        className={`w-20 h-20 rounded-full items-center justify-center border-4 border-black shadow-lg ${getColor(
                                            studentName
                                        )}`}
                                    >
                                        <Text className="text-3xl font-bold text-white">
                                            {getInitial(studentName)}
                                        </Text>
                                    </View>

                                    {/* CONTENT */}
                                    <View className="flex-1">

                                        <Text className="font-bold text-lg text-gray-800">
                                            {proposalData.title || "Untitled proposal"}
                                        </Text>

                                        <Text className="text-blue-600 font-semibold mt-1">
                                            {proposalData.subject || "No subject"}
                                        </Text>

                                        {/* STUDENT AND PROPOSAL DETAILS */}
                                        <View className="flex-row flex-wrap gap-3 mt-3">

                                            <Text className="text-sm text-gray-800 font-semibold">
                                                📍 {student.location || "Location not provided"}
                                            </Text>

                                            <Text className="text-sm text-gray-800 font-semibold">
                                                👨‍🏫 {proposalData.teacher_type || "Any"}
                                            </Text>

                                            {proposalData.teaching_mode !== "online" && (
                                                <Text className="text-sm text-gray-800 font-semibold">
                                                    📍 {proposalData.preferred_location || "Location not specified"}
                                                </Text>
                                            )}

                                        </View>

                                        {/* PRICE AND HOURS */}
                                        <View className="flex-row flex-wrap gap-4 mt-3">

                                            <Text className="text-sm text-gray-800">
                                                💰 {currencySymbol(proposalData.currency)}
                                                {proposalData.price ?? "0"}
                                            </Text>

                                            <Text className="text-sm text-gray-800">
                                                ⏰ {proposalData.teaching_hours ?? 0} hrs
                                            </Text>

                                        </View>

                                        <Text className="text-sm text-gray-700 mt-2">
                                            🕒 {proposalData.from_time || "--:--"} - {proposalData.to_time || "--:--"}
                                        </Text>

                                    </View>
                                </View>

                                {/* DESCRIPTION */}
                                <Text className="mt-4 text-sm text-gray-700 font-semibold leading-6">
                                    {proposalData.description?.length > 200
                                        ? proposalData.description.substring(0, 200) + "..."
                                        : proposalData.description || "No description provided."}
                                </Text>

                                {/* STATUS AND ACTIONS */}
                                <View className="mt-5">

                                    {/* DELETED BY STUDENT */}
                                    {isDeletedByStudent ? (
                                        <View>
                                            <StatusBadge
                                                label="Proposal Deleted by Student"
                                                color="bg-red-100"
                                                textColor="text-red-700"
                                            />

                                            <ActionButton
                                                label="Delete History"
                                                loadingLabel="Deleting History"
                                                loading={actionLoading === proposal.id}
                                                onPress={() => deleteHistory(proposal.id)}
                                                color="bg-gray-700"
                                                disabled={actionLoading !== null}
                                            />
                                        </View>
                                    ) : (
                                        <>

                                            {/* PENDING */}
                                            {proposal.status === "pending" && (
                                                <View>
                                                    <StatusBadge
                                                        label="Pending"
                                                        color="bg-yellow-100"
                                                        textColor="text-yellow-700"
                                                    />

                                                    <ActionButton
                                                        label="Cancel Request"
                                                        loadingLabel="Cancelling Request"
                                                        loading={actionLoading === proposal.id}
                                                        onPress={() => cancelRequest(proposal.id)}
                                                        color="bg-red-600"
                                                        disabled={actionLoading !== null}
                                                    />
                                                </View>
                                            )}

                                            {/* ACCEPTED */}
                                            {proposal.status === "accepted" && (
                                                <View className="flex-row gap-3 mt-2">

                                                    <TouchableOpacity
                                                        onPress={() =>
                                                            handleMessageTeacher(
                                                                proposal.id,
                                                                student.id
                                                            )
                                                        }
                                                        disabled={loadingMessageId !== null}
                                                        className="flex-1 bg-blue-600 rounded-xl py-3 items-center justify-center"
                                                    >
                                                        {loadingMessageId === proposal.id ? (
                                                            <View className="flex-row items-center gap-2">
                                                                <ActivityIndicator color="#FFFFFF" size="small" />
                                                                <Text className="text-white font-bold">
                                                                    Loading
                                                                </Text>
                                                            </View>
                                                        ) : (
                                                            <Text className="text-white text-sm font-bold">
                                                                Message Student
                                                            </Text>
                                                        )}
                                                    </TouchableOpacity>

                                                    <TouchableOpacity
                                                        onPress={() => deleteHistory(proposal.id)}
                                                        disabled={actionLoading !== null}
                                                        className="bg-gray-200 rounded-xl px-5 py-3 items-center justify-center"
                                                    >
                                                        {actionLoading === proposal.id ? (
                                                            <ActivityIndicator color="#374151" />
                                                        ) : (
                                                            <Text className="font-semibold text-gray-900">
                                                                Delete
                                                            </Text>
                                                        )}
                                                    </TouchableOpacity>

                                                </View>
                                            )}

                                            {/* DECLINED */}
                                            {proposal.status === "declined" && (
                                                <View>
                                                    <StatusBadge
                                                        label="Declined"
                                                        color="bg-red-100"
                                                        textColor="text-red-700"
                                                    />

                                                    <ActionButton
                                                        label="Delete History"
                                                        loadingLabel="Deleting History"
                                                        loading={actionLoading === proposal.id}
                                                        onPress={() => deleteHistory(proposal.id)}
                                                        color="bg-gray-700"
                                                        disabled={actionLoading !== null}
                                                    />
                                                </View>
                                            )}

                                            {/* CANCELLED */}
                                            {proposal.status === "cancelled" && (
                                                <View>
                                                    <StatusBadge
                                                        label="Cancelled"
                                                        color="bg-gray-100"
                                                        textColor="text-gray-700"
                                                    />

                                                    <ActionButton
                                                        label="Delete History"
                                                        loadingLabel="Deleting History"
                                                        loading={actionLoading === proposal.id}
                                                        onPress={() => deleteHistory(proposal.id)}
                                                        color="bg-gray-700"
                                                        disabled={actionLoading !== null}
                                                    />
                                                </View>
                                            )}

                                        </>
                                    )}

                                </View>

                                <Text className="text-blue-600 text-xs font-bold text-right mt-4">
                                    View Full Details →
                                </Text>

                            </View>

                        </TouchableOpacity>
                    );
                })}

            </ScrollView>

            {/* PROPOSAL DETAILS MODAL */}
            <Modal
                visible={!!selectedProposal}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedProposal(null)}
            >
                <View className="flex-1 bg-black/60 justify-center px-4 py-6">

                    <View className="bg-white rounded-2xl max-h-[90%] overflow-hidden">

                        {/* MODAL HEADER */}
                        <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">

                            <Text className="text-xl font-bold text-gray-900">
                                Proposal Details
                            </Text>

                            <TouchableOpacity
                                onPress={() => setSelectedProposal(null)}
                                className="p-1"
                            >
                                <Ionicons
                                    name="close"
                                    size={28}
                                    color="#374151"
                                />
                            </TouchableOpacity>

                        </View>

                        {selectedProposal && (() => {
                            const student = selectedProposal.student || {};
                            const data = selectedProposal.proposal || {};

                            return (
                                <ScrollView
                                    showsVerticalScrollIndicator={false}
                                    contentContainerStyle={{
                                        padding: 20,
                                        paddingBottom: 30,
                                    }}
                                >

                                    {/* STUDENT PROFILE */}
                                    <View className="flex-row items-center gap-4">

                                        <View
                                            className={`w-24 h-24 rounded-full border-4 border-gray-900 items-center justify-center ${getColor(
                                                student.first_name || ""
                                            )}`}
                                        >
                                            <Text className="text-4xl font-bold text-white">
                                                {getInitial(student.first_name)}
                                            </Text>
                                        </View>

                                        <View className="flex-1">
                                            <Text className="font-bold text-xl text-gray-900">
                                                {student.first_name || ""} {student.last_name || ""}
                                            </Text>

                                            <Text className="font-semibold text-sm text-gray-600 mt-2">
                                                📍 {student.location || "Location not provided"}
                                            </Text>

                                            <Text className="text-lg font-bold text-gray-900 mt-2">
                                                {data.title || "Untitled proposal"}
                                            </Text>

                                            <Text className="text-blue-600 font-semibold">
                                                {data.subject || "No subject"}
                                            </Text>
                                        </View>

                                    </View>

                                    {/* PROPOSAL INFORMATION */}
                                    <View className="flex-row flex-wrap mt-7">

                                        <DetailItem
                                            label="Budget"
                                            value={`${currencySymbol(data.currency)} ${data.price ?? "0"}`}
                                        />

                                        <DetailItem
                                            label="Teacher"
                                            value={data.teacher_type}
                                        />

                                        <DetailItem
                                            label="Teaching Mode"
                                            value={data.teaching_mode}
                                        />

                                        {data.teaching_mode !== "online" && (
                                            <DetailItem
                                                label="Preferred Location"
                                                value={data.preferred_location}
                                            />
                                        )}

                                        <DetailItem
                                            label="Qualification"
                                            value={data.qualification}
                                        />

                                        <DetailItem
                                            label="Teaching Hours"
                                            value={`${data.teaching_hours ?? 0} Hours`}
                                        />

                                        <DetailItem
                                            label="From - To"
                                            value={`${data.from_time || "--:--"} - ${data.to_time || "--:--"}`}
                                        />

                                        <DetailItem
                                            label="Request Status"
                                            value={selectedProposal.status}
                                        />

                                    </View>

                                    {/* DESCRIPTION */}
                                    <View className="mt-6">
                                        <Text className="font-bold text-lg text-gray-900 mb-2">
                                            Description
                                        </Text>

                                        <Text className="text-sm text-gray-700 leading-6">
                                            {data.description || "No description provided."}
                                        </Text>
                                    </View>

                                    <TouchableOpacity
                                        onPress={() => setSelectedProposal(null)}
                                        className="bg-gray-200 rounded-lg py-3 px-6 self-end mt-7"
                                    >
                                        <Text className="font-bold text-gray-900">
                                            Close
                                        </Text>
                                    </TouchableOpacity>

                                </ScrollView>
                            );
                        })()}

                    </View>
                </View>
            </Modal>

        </View>
    );
}

// Status badge
function StatusBadge({ label, color, textColor }) {
    return (
        <View className={`${color} self-start px-3 py-2 rounded-xl mb-2`}>
            <Text className={`${textColor} font-semibold text-sm`}>
                {label}
            </Text>
        </View>
    );
}

// Action button
function ActionButton({
    label,
    loadingLabel,
    loading,
    onPress,
    color,
    disabled,
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            className={`${color} rounded-xl py-3 px-4 mt-2 items-center justify-center`}
        >
            {loading ? (
                <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="#FFFFFF" size="small" />

                    <Text className="text-white font-semibold">
                        {loadingLabel}
                    </Text>
                </View>
            ) : (
                <Text className="text-white font-semibold">
                    {label}
                </Text>
            )}
        </TouchableOpacity>
    );
}

// Proposal details item
function DetailItem({ label, value }) {
    return (
        <View className="w-1/2 pr-3 mb-5">
            <Text className="font-bold text-sm text-gray-900 mb-2">
                {label}
            </Text>

            <Text className="text-sm text-gray-700">
                {value || "N/A"}
            </Text>
        </View>
    );
}
