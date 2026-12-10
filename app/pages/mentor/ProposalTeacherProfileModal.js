
import React, { useState } from "react";
import {
    View,
    Text,
    Image,
    ScrollView,
    Modal,
    TouchableOpacity,
    ActivityIndicator,
    Linking,
    Alert,
} from "react-native";

import api from "../../Api/axios";

export default function ProposalTeacherProfileModal({
    teacher,
    setSelectedTeacher,
    setRequests,
    actionLoading,
    setActionLoading,
    rejectLoading,
    setRejectLoading,
    setActiveChat,
    setMessages,
    togglePopup,
    setChats,
}) {
    const [loadingMessageId, setLoadingMessageId] = useState(null);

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
        return colors[name.length % colors.length];
    };

    const getInitial = (name = "") => {
        return name.charAt(0).toUpperCase();
    };

    const acceptRequest = async () => {
        if (actionLoading) return;

        setActionLoading(teacher.id);

        try {
            const res = await api.patch(
                `/api/teacher-request/${teacher.id}/accept`
            );

            Alert.alert(
                "Success",
                res.data.message || "Request accepted."
            );

            setRequests(prev =>
                prev.map(item =>
                    item.id === teacher.id
                        ? { ...item, status: "accepted" }
                        : item
                )
            );

            setSelectedTeacher(prev => ({
                ...prev,
                status: "accepted",
            }));

        } catch (err) {
            Alert.alert(
                "Error",
                err.response?.data?.message ||
                "Unable to accept request."
            );
        } finally {
            setActionLoading(null);
        }
    };

    const rejectRequest = async () => {
        if (rejectLoading) return;

        setRejectLoading(teacher.id);

        try {
            const res = await api.patch(
                `/api/teacher-request/${teacher.id}/decline`
            );

            Alert.alert(
                "Success",
                res.data.message || "Request declined."
            );

            setRequests(prev =>
                prev.map(item =>
                    item.id === teacher.id
                        ? { ...item, status: "declined" }
                        : item
                )
            );

            setSelectedTeacher(prev => ({
                ...prev,
                status: "declined",
            }));

        } catch (err) {
            Alert.alert(
                "Error",
                err.response?.data?.message ||
                "Unable to decline request."
            );
        } finally {
            setRejectLoading(null);
        }
    };

    const removeCancelledRequest = async () => {
        try {
            setActionLoading(teacher.id);

            await api.delete(
                `/api/student/teacher-request/${teacher.id}`
            );

            setRequests(prev =>
                prev.filter(item => item.id !== teacher.id)
            );

            setSelectedTeacher(null);

            Alert.alert("Success", "Request removed.");

        } catch (err) {
            Alert.alert(
                "Error",
                err.response?.data?.message ||
                "Unable to remove request."
            );
        } finally {
            setActionLoading(null);
        }
    };

    const handleMessageTeacher = async () => {
        try {
            setLoadingMessageId(teacher.id);

            try {
                // Open existing chat
                const { data } = await api.get(
                    `/api/chat/user/${teacher.teacher_id}`
                );

                setActiveChat(data.chat);
                setMessages(data.messages);
                setSelectedTeacher(null);
                togglePopup();

            } catch (err) {
                if (err.response?.status === 404) {

                    // Create a new chat
                    const { data } = await api.post(
                        `/api/student/request/${teacher.id}/message`
                    );

                    setChats(prev => {
                        const exists = prev.some(
                            chat => chat.id === data.chat.id
                        );

                        if (exists) return prev;

                        return [data.chat, ...prev];
                    });

                    // Fetch messages
                    const msgRes = await api.get(
                        `/api/chats/${data.chat.id}/messages`
                    );

                    setActiveChat(data.chat);
                    setMessages(
                        msgRes.data.messages || []
                    );

                    setSelectedTeacher(null);
                    togglePopup();

                } else {
                    throw err;
                }
            }

        } catch (err) {
            Alert.alert(
                "Error",
                err.response?.data?.message ||
                "Unable to open chat."
            );
        } finally {
            setLoadingMessageId(null);
        }
    };

    const cvUrl = teacher.teacher_form?.cv
        ? `http://127.0.0.1:8000/storage/${teacher.teacher_form.cv}`
        : null;

    const t = teacher.teacher_form || {};

    const normalizeArray = (value) => {
        if (Array.isArray(value)) return value;

        if (typeof value === "string" && value.trim() !== "") {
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

    const specs = normalizeArray(t.specialization);

    const isOther =
        t.coursetitle_name?.toLowerCase() === "other";

    const displayTitle = isOther
        ? "Other"
        : t.coursetitle_name;

    const teacherName = teacher.teacher?.first_name || "";

    const renderActionButton = ({
        title,
        onPress,
        color,
        loading,
        disabled,
    }) => (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled || loading}
            className={`${color} flex-1 py-3 rounded-xl flex-row items-center justify-center`}
            activeOpacity={0.8}
        >
            {loading ? (
                <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="#ffffff" size="small" />
                    <Text className="text-white font-bold">
                        {title}
                    </Text>
                </View>
            ) : (
                <Text className="text-white font-bold text-sm">
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={!!teacher}
            transparent
            animationType="fade"
            onRequestClose={() => setSelectedTeacher(null)}
            statusBarTranslucent
        >
            <View className="flex-1 bg-black/60 justify-center px-3 py-6">

                <View className="bg-white rounded-2xl w-full max-h-[90%] overflow-hidden">

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 20,
                            paddingTop: 55,
                        }}
                    >

                        {/* Teacher Header */}

                        <View className="flex-col gap-4">

                            <View className="flex-row items-center gap-4">

                                {teacher.teacher_form?.logo_url ? (
                                    <Image
                                        source={{
                                            uri: teacher.teacher_form.logo_url,
                                        }}
                                        className="w-24 h-24 rounded-full border-4 border-black"
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View
                                        className={`w-24 h-24 rounded-full border-4 border-black items-center justify-center ${getColor(
                                            teacherName
                                        )}`}
                                    >
                                        <Text className="text-4xl text-white font-bold">
                                            {getInitial(teacherName)}
                                        </Text>
                                    </View>
                                )}

                                <View className="flex-1">

                                    <Text className="text-xl font-bold text-black">
                                        {teacherName}{" "}
                                        {teacher.teacher?.last_name || ""}
                                    </Text>

                                    <Text className="font-bold text-sm mt-2 text-gray-800">
                                        Teacher Payment
                                    </Text>

                                    <Text className="text-sm text-gray-700 font-semibold">
                                        {t.currency} {t.course_payment}
                                    </Text>

                                </View>

                            </View>

                            {/* Course Information */}

                            <View className="gap-2">

                                {displayTitle && (
                                    <Text className="text-base font-semibold text-black">
                                        📚 {displayTitle}
                                    </Text>
                                )}

                                {isOther && specs.map((spec, index) => (
                                    <Text
                                        key={index}
                                        className="text-sm text-gray-700"
                                    >
                                        • {spec}
                                    </Text>
                                ))}

                                <Text className="text-sm font-semibold text-gray-800">
                                    💼 Experience: {t.experience || "N/A"}
                                </Text>

                                <Text className="text-sm font-semibold text-gray-800">
                                    📍 Location: {teacher.teacher?.location || "N/A"}
                                </Text>

                                <Text className="text-sm font-semibold text-gray-800 capitalize">
                                    Gender: {teacher.teacher?.gender || "N/A"}
                                </Text>

                            </View>

                            {/* CV */}

                            {cvUrl && (
                                <TouchableOpacity
                                    onPress={() => Linking.openURL(cvUrl)}
                                    className="bg-blue-600 rounded-lg py-3 px-4 self-start"
                                    activeOpacity={0.8}
                                >
                                    <Text className="text-white font-bold">
                                        📄 View CV
                                    </Text>
                                </TouchableOpacity>
                            )}

                        </View>

                        {/* Qualification */}

                        <View className="mt-6 border-t border-gray-200 pt-4">

                            <Text className="font-bold text-lg text-black mb-2">
                                Qualification
                            </Text>

                            <Text className="text-sm text-gray-700 leading-6">
                                {t.qualification || "N/A"}
                            </Text>

                        </View>

                        {/* About Teacher */}

                        <View className="mt-5">

                            <Text className="font-bold text-lg text-black">
                                About Teacher
                            </Text>

                            <Text className="text-sm text-gray-700 mt-3 leading-6">
                                {t.compliment || "No description available."}
                            </Text>

                        </View>

                        {/* Actions */}

                        <View className="mt-7">

                            {teacher.status === "pending" && (
                                <View className="flex-row gap-3">

                                    {renderActionButton({
                                        title: "Accepting",
                                        onPress: acceptRequest,
                                        color: "bg-green-600",
                                        loading: actionLoading === teacher.id,
                                        disabled: actionLoading !== null,
                                    })}

                                    {renderActionButton({
                                        title: "Rejecting",
                                        onPress: rejectRequest,
                                        color: "bg-red-600",
                                        loading: rejectLoading === teacher.id,
                                        disabled: rejectLoading !== null,
                                    })}

                                </View>
                            )}

                            {teacher.status === "accepted" && (
                                <TouchableOpacity
                                    onPress={handleMessageTeacher}
                                    disabled={loadingMessageId === teacher.id}
                                    className="bg-blue-600 rounded-xl py-4 items-center justify-center"
                                >
                                    {loadingMessageId === teacher.id ? (
                                        <View className="flex-row items-center gap-2">
                                            <ActivityIndicator color="#fff" />
                                            <Text className="text-white font-bold">
                                                Loading...
                                            </Text>
                                        </View>
                                    ) : (
                                        <Text className="text-white font-bold">
                                            Message Teacher
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            )}

                            {teacher.status === "declined" && (
                                <View className="bg-red-100 rounded-xl p-4 mb-4">
                                    <Text className="text-red-700 text-sm font-semibold text-center">
                                        You rejected this request.
                                    </Text>
                                </View>
                            )}

                            {(teacher.status === "declined" ||
                                teacher.status === "cancelled") && (
                                <View className="gap-3">

                                    {teacher.status === "cancelled" && (
                                        <View className="bg-gray-100 rounded-xl p-4">
                                            <Text className="text-gray-700 text-sm font-semibold text-center">
                                                This teacher cancelled the request.
                                            </Text>
                                        </View>
                                    )}

                                    <TouchableOpacity
                                        onPress={removeCancelledRequest}
                                        disabled={actionLoading === teacher.id}
                                        className="bg-red-600 rounded-xl py-4 items-center"
                                    >
                                        {actionLoading === teacher.id ? (
                                            <ActivityIndicator color="#ffffff" />
                                        ) : (
                                            <Text className="text-white font-bold">
                                                Remove Request
                                            </Text>
                                        )}
                                    </TouchableOpacity>

                                </View>
                            )}

                        </View>

                    </ScrollView>

                    {/* Close Button */}

                    <TouchableOpacity
                        onPress={() => setSelectedTeacher(null)}
                        className="absolute top-3 right-3 bg-gray-100 w-10 h-10 rounded-full items-center justify-center z-10"
                    >
                        <Text className="text-black text-xl font-bold">
                            ✕
                        </Text>
                    </TouchableOpacity>

                </View>

            </View>
        </Modal>
    );
}
