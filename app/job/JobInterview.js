
import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    Linking,
    ScrollView,
    StatusBar,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import {
    useRoute,
} from "expo-router/react-navigation";

import api from "../Api/axios";


export default function JobInterview() {

    const route = useRoute();

    const token =
        route.params?.token;


    const [interview, setInterview] =
        useState(null);

    const [loading, setLoading] =
        useState(true);


    useEffect(() => {

        const fetchInterview = async () => {

            try {

                setLoading(true);

                const response = await api.get(
                    `/api/job-interviews/${token}`
                );

                setInterview(
                    response.data.interview
                );

            } catch (error) {

                console.error(
                    "Failed to fetch interview:",
                    error
                );

                setInterview(null);

            } finally {

                setLoading(false);

            }

        };


        if (token) {
            fetchInterview();
        } else {
            setLoading(false);
        }

    }, [token]);


    // Join Google Meet
    const handleJoinMeeting = async () => {

        if (!interview?.call_link) return;

        const meetingUrl =
            interview.call_link.startsWith("http")
                ? interview.call_link
                : `https://${interview.call_link}`;

        try {

            await Linking.openURL(meetingUrl);

        } catch (error) {

            console.error(
                "Unable to open meeting link:",
                error
            );

        }

    };


    // Format interview date
    const formatInterviewDate = (date) => {

        if (!date) return "Not specified";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Not specified";
        }

        return parsedDate.toLocaleDateString(
            undefined,
            {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
            }
        );

    };


    // Loading screen
    if (loading) {

        return (

            <View className="flex-1 bg-gray-50 items-center justify-center">

                <StatusBar barStyle="dark-content" />

                <ActivityIndicator
                    size="large"
                    color="#2563eb"
                />

                <Text className="text-gray-500 text-sm mt-4">
                    Loading interview details...
                </Text>

            </View>

        );

    }


    // Interview not found
    if (!interview) {

        return (

            <View className="flex-1 bg-gray-50 items-center justify-center px-5">

                <StatusBar barStyle="dark-content" />

                <View className="bg-white border border-gray-200 rounded-3xl p-8 w-full max-w-md items-center">

                    <View className="w-16 h-16 bg-red-50 rounded-full items-center justify-center">

                        <Ionicons
                            name="alert-circle-outline"
                            size={38}
                            color="#dc2626"
                        />

                    </View>

                    <Text className="text-gray-900 text-2xl font-bold text-center mt-5">
                        Interview Not Found
                    </Text>

                    <Text className="text-gray-500 text-sm text-center leading-6 mt-2">
                        This interview link may be invalid or no longer available.
                    </Text>

                </View>

            </View>

        );

    }


    const application =
        interview.application;

    const job =
        application?.job;


    const applicantName = [
        application?.user?.first_name,
        application?.user?.last_name,
    ]
        .filter(Boolean)
        .join(" ") || "Not specified";


    return (

        <View className="flex-1 bg-gray-50">

            <StatusBar
                barStyle="light-content"
                backgroundColor="#16a34a"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 35,
                    paddingBottom: 45,
                }}
            >

                <View className="w-full max-w-2xl self-center">

                    {/* MAIN CARD */}
                    <View className="bg-white rounded-3xl border border-gray-200 overflow-hidden">

                        {/* SUCCESS HEADER */}
                        <View className="bg-green-600 px-6 py-9 items-center">

                            <View className="w-20 h-20 rounded-full bg-white/20 items-center justify-center">

                                <Ionicons
                                    name="checkmark-circle"
                                    size={58}
                                    color="#ffffff"
                                />

                            </View>

                            <Text className="text-white text-2xl font-bold mt-4 text-center">
                                Interview Scheduled
                            </Text>

                            <Text className="text-green-100 text-sm mt-2 text-center">
                                Your application has been accepted.
                            </Text>

                        </View>


                        {/* DETAILS */}
                        <View className="p-5">

                            {/* APPLICANT */}
                            <View className="mb-6">

                                <Text className="text-gray-500 text-sm">
                                    Applicant
                                </Text>

                                <Text className="text-gray-900 text-xl font-bold mt-1">
                                    {applicantName}
                                </Text>

                            </View>


                            {/* JOB DETAILS */}
                            <View className="border border-blue-500 rounded-2xl p-5 mb-5">

                                {/* POSITION */}
                                <View className="flex-row items-center">

                                    <View className="w-11 h-11 bg-blue-50 rounded-xl items-center justify-center">

                                        <MaterialCommunityIcons
                                            name="briefcase-outline"
                                            size={23}
                                            color="#2563eb"
                                        />

                                    </View>

                                    <View className="flex-1 ml-3">

                                        <Text className="text-gray-500 text-xs">
                                            Position
                                        </Text>

                                        <Text className="text-gray-900 font-bold text-sm mt-1">
                                            {job?.title || "Not specified"}
                                        </Text>

                                    </View>

                                </View>


                                {/* LOCATION */}
                                <View className="flex-row items-center mt-5">

                                    <View className="w-11 h-11 bg-blue-50 rounded-xl items-center justify-center">

                                        <Ionicons
                                            name="location-outline"
                                            size={23}
                                            color="#2563eb"
                                        />

                                    </View>

                                    <View className="flex-1 ml-3">

                                        <Text className="text-gray-500 text-xs">
                                            Location
                                        </Text>

                                        <Text className="text-gray-900 font-semibold text-sm mt-1">
                                            {job?.location || "Remote"}
                                        </Text>

                                    </View>

                                </View>

                            </View>


                            {/* DATE AND TIME */}
                            <View className="flex-row mb-5">

                                {/* INTERVIEW DATE */}
                                <View className="flex-1 border border-blue-500 rounded-2xl p-4 mr-2">

                                    <Ionicons
                                        name="calendar-outline"
                                        size={24}
                                        color="#2563eb"
                                    />

                                    <Text className="text-gray-500 text-xs mt-3">
                                        Interview Date
                                    </Text>

                                    <Text className="text-gray-900 font-bold text-sm mt-1">
                                        {formatInterviewDate(
                                            interview.interview_date
                                        )}
                                    </Text>

                                </View>


                                {/* INTERVIEW TIME */}
                                <View className="flex-1 border border-blue-500 rounded-2xl p-4 ml-2">

                                    <Ionicons
                                        name="time-outline"
                                        size={24}
                                        color="#9333ea"
                                    />

                                    <Text className="text-gray-500 text-xs mt-3">
                                        Interview Time
                                    </Text>

                                    <Text className="text-gray-900 font-bold text-sm mt-1">
                                        {interview.interview_time || "Not specified"}
                                    </Text>

                                </View>

                            </View>


                            {/* INTERVIEW NOTES */}
                            {interview.notes ? (

                                <View className="border border-blue-500 rounded-2xl p-5 mb-5">

                                    <View className="flex-row items-center">

                                        <Ionicons
                                            name="document-text-outline"
                                            size={21}
                                            color="#2563eb"
                                        />

                                        <Text className="text-gray-900 text-sm font-bold ml-2">
                                            Interview Notes
                                        </Text>

                                    </View>

                                    <Text className="text-gray-600 text-sm leading-6 mt-3">
                                        {interview.notes}
                                    </Text>

                                </View>

                            ) : null}


                            {/* EXPIRED OR JOIN MEETING */}
                            {interview.is_expired ? (

                                <View className="w-full bg-gray-400 rounded-xl py-4 flex-row items-center justify-center">

                                    <Ionicons
                                        name="lock-closed-outline"
                                        size={20}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-bold text-sm ml-2">
                                        Interview Link Expired
                                    </Text>

                                </View>

                            ) : (

                                <TouchableOpacity
                                    onPress={handleJoinMeeting}
                                    activeOpacity={0.8}
                                    disabled={!interview.call_link}
                                    className={`w-full rounded-xl py-4 flex-row items-center justify-center ${
                                        interview.call_link
                                            ? "bg-green-600"
                                            : "bg-gray-400"
                                    }`}
                                >

                                    <Ionicons
                                        name="videocam-outline"
                                        size={22}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-bold text-sm ml-2">
                                        Join Google Meet
                                    </Text>

                                    <Ionicons
                                        name="open-outline"
                                        size={17}
                                        color="#ffffff"
                                        style={{ marginLeft: 8 }}
                                    />

                                </TouchableOpacity>

                            )}

                        </View>

                    </View>


                    {/* FOOTER */}
                    <Text className="text-gray-400 text-xs text-center mt-5">
                        Good luck with your interview!
                    </Text>

                </View>

            </ScrollView>

        </View>

    );

}
