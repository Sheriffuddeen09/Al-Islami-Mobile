
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
    Alert,
    Linking,
    StatusBar,
    RefreshControl,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../Api/axios";


const API_URL = "http://127.0.0.1:8000";


export default function JobPosterApplications() {

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [page, setPage] = useState(1);
    const [pagination, setPagination] = useState(null);

    const [selectedApplication, setSelectedApplication] = useState(null);

    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showInterviewModal, setShowInterviewModal] = useState(false);

    const [interviewDate, setInterviewDate] = useState("");
    const [meetingLink, setMeetingLink] = useState("");
    const [interviewTime, setInterviewTime] = useState("");
    const [interviewNotes, setInterviewNotes] = useState("");

    const [actionLoading, setActionLoading] = useState(null);
    const [interviewLoading, setInterviewLoading] = useState(false);
    const [removingId, setRemovingId] = useState(null);


    // FETCH APPLICATIONS
    const fetchApplications = async (currentPage = 1, isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response = await api.get(
                `/api/job-poster/applications?page=${currentPage}`
            );

            setApplications(
                response.data.applications.data || []
            );

            setPagination(
                response.data.applications
            );

        } catch (error) {

            console.error("Applications error:", error);

            Alert.alert(
                "Error",
                "Unable to load applications."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    };


    useEffect(() => {
        fetchApplications(page);
    }, [page]);


    const onRefresh = () => {
        fetchApplications(page, true);
    };


    // CURRENCY
    const currencySymbol = (currency) => {

        switch (currency) {
            case "NGN": return "₦";
            case "USD": return "$";
            case "EUR": return "€";
            default: return currency || "";
        }

    };


    // OPEN PROFILE
    const openProfile = (application) => {

        setSelectedApplication(application);
        setShowProfileModal(true);

    };


    // OPEN INTERVIEW MODAL
    const openInterviewModal = (application) => {

        setSelectedApplication(application);

        setInterviewDate("");
        setInterviewTime("");
        setInterviewNotes("");
        setMeetingLink("");

        setShowInterviewModal(true);

    };


    // REMOVE APPLICATION
    const removeApplication = (applicationId) => {

        Alert.alert(
            "Remove Applicant",
            "Are you sure you want to remove this applicant?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {

                        try {

                            setRemovingId(applicationId);

                            await api.delete(
                                `/api/job-applications/${applicationId}/remove`
                            );

                            setApplications(prev =>
                                prev.filter(
                                    application =>
                                        application.id !== applicationId
                                )
                            );

                            Alert.alert(
                                "Success",
                                "Applicant removed successfully."
                            );

                        } catch (error) {

                            Alert.alert(
                                "Error",
                                error.response?.data?.message ||
                                "Unable to remove applicant."
                            );

                        } finally {

                            setRemovingId(null);

                        }

                    },
                },
            ]
        );

    };


    // ACCEPT APPLICATION
    const acceptApplication = async () => {

        if (!selectedApplication) return;

        if (!interviewDate || !interviewTime || !meetingLink.trim()) {

            Alert.alert(
                "Missing Information",
                "Please enter the interview date, time and Google Meet link."
            );

            return;

        }

        const datePattern = /^\d{4}-\d{2}-\d{2}$/;
        const timePattern = /^\d{2}:\d{2}$/;

        if (!datePattern.test(interviewDate)) {

            Alert.alert(
                "Invalid Date",
                "Enter the date in YYYY-MM-DD format."
            );

            return;

        }

        if (!timePattern.test(interviewTime)) {

            Alert.alert(
                "Invalid Time",
                "Enter the time in HH:MM format."
            );

            return;

        }

        try {

            setInterviewLoading(true);

            const response = await api.post(
                `/api/job-poster/applications/${selectedApplication.id}/accept`,
                {
                    interview_date: interviewDate,
                    interview_time: interviewTime,
                    notes: interviewNotes,
                    call_link: meetingLink.trim(),
                }
            );

            Alert.alert(
                "Success",
                response.data.message ||
                "Application accepted successfully."
            );

            setShowInterviewModal(false);
            setSelectedApplication(null);

            await fetchApplications(page);

        } catch (error) {

            console.error("Accept application error:", error);

            const errors = error.response?.data?.errors;

            if (errors) {

                const messages = Object.values(errors).flat();

                Alert.alert(
                    "Validation Error",
                    messages.join("\n")
                );

            } else {

                Alert.alert(
                    "Error",
                    error.response?.data?.message ||
                    "Unable to accept application."
                );

            }

        } finally {

            setInterviewLoading(false);

        }

    };


    // DECLINE APPLICATION
    const declineApplication = (application) => {

        Alert.alert(
            "Decline Application",
            "Are you sure you want to decline this application?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Decline",
                    style: "destructive",
                    onPress: async () => {

                        try {

                            setActionLoading(
                                `decline-${application.id}`
                            );

                            const response = await api.post(
                                `/api/job-poster/applications/${application.id}/decline`
                            );

                            Alert.alert(
                                "Success",
                                response.data.message ||
                                "Application declined."
                            );

                            await fetchApplications(page);

                        } catch (error) {

                            Alert.alert(
                                "Error",
                                error.response?.data?.message ||
                                "Unable to decline application."
                            );

                        } finally {

                            setActionLoading(null);

                        }

                    },
                },
            ]
        );

    };


    // WITHDRAW APPLICATION
    const withdrawApplication = (application) => {

        Alert.alert(
            "Withdraw Application",
            "Are you sure you want to withdraw this application?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Withdraw",
                    style: "destructive",
                    onPress: async () => {

                        try {

                            setActionLoading(
                                `withdraw-${application.id}`
                            );

                            const response = await api.post(
                                `/api/job-poster/applications/${application.id}/withdraw`
                            );

                            Alert.alert(
                                "Success",
                                response.data.message ||
                                "Application withdrawn."
                            );

                            await fetchApplications(page);

                        } catch (error) {

                            Alert.alert(
                                "Error",
                                error.response?.data?.message ||
                                "Unable to withdraw application."
                            );

                        } finally {

                            setActionLoading(null);

                        }

                    },
                },
            ]
        );

    };


    // STATUS BADGE
    const StatusBadge = ({ status }) => {

        let color = "bg-yellow-100";
        let textColor = "text-yellow-700";
        let label = "Pending";
        let icon = "time-outline";

        if (status === "accepted") {
            color = "bg-green-100";
            textColor = "text-green-700";
            label = "Accepted";
            icon = "checkmark-circle";
        } else if (status === "rejected") {
            color = "bg-red-100";
            textColor = "text-red-700";
            label = "Declined";
            icon = "close-circle";
        } else if (status === "reviewed") {
            color = "bg-gray-100";
            textColor = "text-gray-700";
            label = "Withdrawn";
            icon = "remove-circle";
        }

        return (

            <View className={`${color} rounded-full px-3 py-1.5 flex-row items-center self-start`}>

                <Ionicons
                    name={icon}
                    size={14}
                    color={
                        status === "accepted" ? "#15803d" :
                        status === "rejected" ? "#b91c1c" :
                        status === "reviewed" ? "#374151" :
                        "#a16207"
                    }
                />

                <Text className={`${textColor} text-xs font-bold ml-1`}>
                    {label}
                </Text>

            </View>

        );

    };


    // OPEN EXTERNAL URL
    const openExternalLink = async (url) => {

        if (!url) return;

        const finalUrl = url.startsWith("http")
            ? url
            : `https://${url}`;

        try {
            await Linking.openURL(finalUrl);
        } catch (error) {
            Alert.alert("Error", "Unable to open this link.");
        }

    };


    // LOADING
    if (loading) {

        return (

            <View className="flex-1 bg-gray-50 p-5">

                <StatusBar barStyle="dark-content" />

                <View className="h-8 w-52 bg-gray-200 rounded-xl mb-8" />

                {[1, 2, 3].map(item => (

                    <View
                        key={item}
                        className="bg-white border border-gray-200 rounded-3xl p-5 mb-4"
                    >

                        <View className="flex-row items-center">

                            <View className="w-14 h-14 rounded-2xl bg-gray-200" />

                            <View className="flex-1 ml-4">

                                <View className="h-5 w-2/3 bg-gray-200 rounded mb-3" />

                                <View className="h-4 w-1/2 bg-gray-200 rounded" />

                            </View>

                        </View>

                        <View className="h-20 bg-gray-200 rounded-2xl mt-6" />

                    </View>

                ))}

            </View>

        );

    }


    const jobProfile = selectedApplication?.user?.job_profile;

    const cvUrl = jobProfile?.cv
        ? `${API_URL}/storage/${jobProfile.cv}`
        : null;

    const skills = Array.isArray(jobProfile?.skills)
        ? jobProfile.skills
        : [];


    return (

        <View className="flex-1 bg-gray-50">

            <StatusBar barStyle="dark-content" />

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                    />
                }
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
            >

                {/* HEADER */}
                <View className="mb-7">

                    <Text className="text-gray-900 text-2xl font-bold">
                        Job Applications
                    </Text>

                    <Text className="text-gray-500 text-sm mt-2">
                        Manage applicants for your posted jobs.
                    </Text>

                    <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 mt-5 self-start">

                        <Text className="text-gray-900 font-bold text-xl">
                            {pagination?.total || 0}
                        </Text>

                        <Text className="text-gray-500 text-xs mt-1">
                            Applications
                        </Text>

                    </View>

                </View>


                {/* EMPTY STATE */}
                {applications.length === 0 ? (

                    <View className="border border-gray-200 rounded-3xl p-8 items-center">

                        <View className="w-20 h-20 rounded-full bg-blue-50 items-center justify-center">

                            <MaterialCommunityIcons
                                name="briefcase-outline"
                                size={42}
                                color="#2563eb"
                            />

                        </View>

                        <Text className="text-gray-900 text-xl font-bold mt-5">
                            No applications yet
                        </Text>

                        <Text className="text-gray-500 text-sm text-center mt-2 leading-6">
                            Applications from job seekers will appear here.
                        </Text>

                    </View>

                ) : (

                    applications.map(application => {

                        const applicant = application.user;
                        const post = application.job_post;

                        const isRemoving =
                            removingId === application.id;

                        const isDeclining =
                            actionLoading === `decline-${application.id}`;

                        const isWithdrawing =
                            actionLoading === `withdraw-${application.id}`;

                        return (

                            <View
                                key={application.id}
                                className="bg-white border border-gray-200 rounded-3xl mb-5 overflow-hidden"
                            >

                                <View className="p-4">

                                    {/* APPLICANT */}
                                    <View className="flex-row items-start">

                                        <View className="w-14 h-14 rounded-2xl bg-blue-100 items-center justify-center">

                                            <Text className="text-blue-700 text-xl font-bold">
                                                {applicant?.first_name?.charAt(0) || "U"}
                                            </Text>

                                        </View>

                                        <View className="flex-1 ml-3">

                                            <View className="flex-row flex-wrap items-center">

                                                <Text className="text-gray-900 text-base font-bold mr-2">
                                                    {applicant?.first_name} {applicant?.last_name}
                                                </Text>

                                                <StatusBadge status={application.status} />

                                            </View>

                                            <Text className="text-gray-500 text-sm mt-2">
                                                {applicant?.email || "No email"}
                                            </Text>

                                            <Text className="text-blue-600 text-sm font-semibold mt-2">
                                                Applied for: {post?.title || "Job"}
                                            </Text>

                                        </View>

                                    </View>


                                    {/* REMOVE */}
                                    {["accepted", "rejected", "reviewed"].includes(application.status) && (

                                        <TouchableOpacity
                                            onPress={() => removeApplication(application.id)}
                                            disabled={isRemoving}
                                            className="bg-red-50 rounded-xl px-3 py-2 flex-row items-center self-start mt-4"
                                        >

                                            {isRemoving ? (

                                                <ActivityIndicator size="small" color="#dc2626" />

                                            ) : (

                                                <Ionicons name="trash-outline" size={17} color="#dc2626" />

                                            )}

                                            <Text className="text-red-600 text-xs font-bold ml-2">
                                                {isRemoving ? "Removing" : "Remove Applicant"}
                                            </Text>

                                        </TouchableOpacity>

                                    )}


                                    {/* JOB DETAILS */}
                                    <View className="border border-blue-200 rounded-2xl p-4 mt-5">

                                        <View className="flex-row items-center">

                                            <MaterialCommunityIcons
                                                name="briefcase-outline"
                                                size={19}
                                                color="#2563eb"
                                            />

                                            <Text className="text-gray-900 font-bold text-sm ml-2 flex-1">
                                                {post?.title || "Job"}
                                            </Text>

                                        </View>

                                        <View className="flex-row flex-wrap items-center mt-4">

                                            <View className="flex-row items-center mr-5">

                                                <Ionicons
                                                    name="location-outline"
                                                    size={16}
                                                    color="#6b7280"
                                                />

                                                <Text className="text-gray-600 text-xs ml-1">
                                                    {post?.location || "Not specified"}
                                                </Text>

                                            </View>

                                            <Text className="text-gray-800 text-sm font-semibold">
                                                {currencySymbol(post?.currency)} {Number(post?.payment || 0).toLocaleString()}
                                            </Text>

                                        </View>

                                    </View>


                                    {/* ACTION BUTTONS */}
                                    <View className="mt-5">

                                        <TouchableOpacity
                                            onPress={() => openProfile(application)}
                                            className="border border-gray-300 rounded-xl py-3.5 flex-row items-center justify-center mb-3"
                                        >

                                            <Ionicons
                                                name="eye-outline"
                                                size={19}
                                                color="#374151"
                                            />

                                            <Text className="text-gray-800 font-bold text-sm ml-2">
                                                View Details
                                            </Text>

                                        </TouchableOpacity>


                                        {application.status === "pending" && (

                                            <View className="flex-row">

                                                <TouchableOpacity
                                                    onPress={() => openInterviewModal(application)}
                                                    className="flex-1 bg-green-600 rounded-xl py-3.5 flex-row items-center justify-center mr-2"
                                                >

                                                    <Ionicons
                                                        name="checkmark-circle-outline"
                                                        size={19}
                                                        color="#ffffff"
                                                    />

                                                    <Text className="text-white font-bold text-sm ml-2">
                                                        Accept
                                                    </Text>

                                                </TouchableOpacity>


                                                <TouchableOpacity
                                                    onPress={() => declineApplication(application)}
                                                    disabled={!!actionLoading}
                                                    className="flex-1 bg-red-50 rounded-xl py-3.5 flex-row items-center justify-center ml-2"
                                                >

                                                    {isDeclining ? (

                                                        <ActivityIndicator size="small" color="#dc2626" />

                                                    ) : (

                                                        <Ionicons
                                                            name="close-circle-outline"
                                                            size={19}
                                                            color="#dc2626"
                                                        />

                                                    )}

                                                    <Text className="text-red-600 font-bold text-sm ml-2">
                                                        Decline
                                                    </Text>

                                                </TouchableOpacity>

                                            </View>

                                        )}


                                        {application.status === "accepted" && (

                                            <TouchableOpacity
                                                onPress={() => withdrawApplication(application)}
                                                disabled={!!actionLoading}
                                                className="bg-orange-50 border border-orange-200 rounded-xl py-3.5 flex-row items-center justify-center"
                                            >

                                                {isWithdrawing ? (

                                                    <ActivityIndicator size="small" color="#ea580c" />

                                                ) : (

                                                    <Ionicons
                                                        name="close-circle-outline"
                                                        size={19}
                                                        color="#ea580c"
                                                    />

                                                )}

                                                <Text className="text-orange-600 font-bold text-sm ml-2">
                                                    Withdraw
                                                </Text>

                                            </TouchableOpacity>

                                        )}

                                    </View>


                                    {/* INTERVIEW */}
                                    {application.interview && application.status === "accepted" && (

                                        <View className="mt-5 rounded-2xl bg-green-50 border border-green-200 p-4">

                                            <View className="flex-row items-center">

                                                <Ionicons
                                                    name="checkmark-circle"
                                                    size={21}
                                                    color="#15803d"
                                                />

                                                <Text className="text-green-800 font-bold ml-2">
                                                    Interview Scheduled
                                                </Text>

                                            </View>

                                            <Text className="text-green-700 text-sm mt-2">
                                                {new Date(application.interview.interview_date).toLocaleDateString()} • {application.interview.interview_time}
                                            </Text>

                                            {application.interview.is_expired ? (

                                                <View className="bg-gray-400 rounded-xl py-3 mt-4 items-center flex-row justify-center">

                                                    <Text className="text-white font-bold text-sm">
                                                        Interview Expired
                                                    </Text>

                                                    <Ionicons
                                                        name="time-outline"
                                                        size={17}
                                                        color="#ffffff"
                                                        style={{ marginLeft: 7 }}
                                                    />

                                                </View>

                                            ) : (

                                                <TouchableOpacity
                                                    onPress={() => openExternalLink(application.interview.call_link)}
                                                    className="bg-green-600 rounded-xl py-3 mt-4 items-center flex-row justify-center"
                                                >

                                                    <Ionicons
                                                        name="videocam-outline"
                                                        size={19}
                                                        color="#ffffff"
                                                    />

                                                    <Text className="text-white font-bold text-sm ml-2">
                                                        Join Interview
                                                    </Text>

                                                    <Ionicons
                                                        name="open-outline"
                                                        size={16}
                                                        color="#ffffff"
                                                        style={{ marginLeft: 8 }}
                                                    />

                                                </TouchableOpacity>

                                            )}

                                        </View>

                                    )}

                                </View>

                            </View>

                        );

                    })

                )}


                {/* PAGINATION */}
                {pagination?.last_page > 1 && (

                    <View className="flex-row flex-wrap justify-center mt-5">

                        {Array.from(
                            { length: pagination.last_page },
                            (_, index) => index + 1
                        ).map(number => (

                            <TouchableOpacity
                                key={number}
                                onPress={() => setPage(number)}
                                className={`w-10 h-10 rounded-xl items-center justify-center mx-1 mb-2 ${
                                    page === number
                                        ? "bg-blue-600"
                                        : "bg-white border border-gray-200"
                                }`}
                            >

                                <Text className={`font-bold ${
                                    page === number
                                        ? "text-white"
                                        : "text-gray-700"
                                }`}>
                                    {number}
                                </Text>

                            </TouchableOpacity>

                        ))}

                    </View>

                )}

            </ScrollView>


            {/* ================================================= */}
            {/* APPLICANT PROFILE MODAL */}
            {/* ================================================= */}

            <Modal
                visible={showProfileModal}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() => setShowProfileModal(false)}
            >

                <View className="flex-1 bg-black/60 justify-center px-3 py-6">

                    <View className="bg-white rounded-3xl overflow-hidden flex-1 max-h-full">

                        {/* HEADER */}
                        <View className="bg-gray-800 px-5 py-5 flex-row items-center justify-between">

                            <View>

                                <Text className="text-white text-xl font-bold">
                                    Applicant Details
                                </Text>

                                <Text className="text-gray-300 text-xs mt-1">
                                    Full application and profile
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={() => setShowProfileModal(false)}
                                className="w-10 h-10 bg-white rounded-xl items-center justify-center"
                            >

                                <Ionicons
                                    name="close"
                                    size={22}
                                    color="#111827"
                                />

                            </TouchableOpacity>

                        </View>


                        <ScrollView
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 18,
                                paddingBottom: 35,
                            }}
                        >

                            {/* USER */}
                            <View className="border border-blue-200 rounded-2xl p-4 flex-row items-center">

                                <View className="w-16 h-16 rounded-2xl bg-blue-600 items-center justify-center">

                                    <Text className="text-white text-2xl font-bold">
                                        {selectedApplication?.user?.first_name?.charAt(0) || "U"}
                                    </Text>

                                </View>

                                <View className="flex-1 ml-4">

                                    <Text className="text-gray-900 text-lg font-bold">
                                        {selectedApplication?.user?.first_name} {selectedApplication?.user?.last_name}
                                    </Text>

                                    <Text className="text-gray-500 text-sm mt-1">
                                        {selectedApplication?.user?.email}
                                    </Text>

                                </View>

                            </View>


                            {/* JOB PROFILE */}
                            <Text className="text-gray-900 text-lg font-bold mt-7 mb-4">
                                Job Profile
                            </Text>


                            {cvUrl ? (

                                <TouchableOpacity
                                    onPress={() => openExternalLink(cvUrl)}
                                    className="bg-gray-900 rounded-xl py-3.5 flex-row items-center justify-center mb-4"
                                >

                                    <Ionicons
                                        name="download-outline"
                                        size={20}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-bold text-sm ml-2">
                                        View / Download CV
                                    </Text>

                                </TouchableOpacity>

                            ) : (

                                <View className="bg-gray-100 rounded-xl p-4 mb-4">

                                    <Text className="text-gray-500 text-sm">
                                        CV not provided
                                    </Text>

                                </View>

                            )}


                            <Detail
                                label="Profile Type"
                                value={jobProfile?.type}
                            />

                            <Detail
                                label="Location"
                                value={jobProfile?.location}
                            />

                            <Detail
                                label="Address"
                                value={jobProfile?.address}
                            />


                            {/* SKILLS */}
                            <View className="border border-blue-200 rounded-xl p-4 mt-3">

                                <Text className="text-gray-500 text-xs font-bold uppercase mb-3">
                                    Skills
                                </Text>

                                {skills.length > 0 ? (

                                    <View className="flex-row flex-wrap">

                                        {skills.map((skill, index) => (

                                            <View
                                                key={`${skill}-${index}`}
                                                className="bg-blue-50 rounded-lg px-3 py-2 mr-2 mb-2"
                                            >

                                                <Text className="text-blue-700 text-xs font-semibold">
                                                    {skill}
                                                </Text>

                                            </View>

                                        ))}

                                    </View>

                                ) : (

                                    <Text className="text-gray-500 text-sm">
                                        Not provided
                                    </Text>

                                )}

                            </View>


                            {/* PORTFOLIO */}
                            <View className="border border-blue-200 rounded-xl p-4 mt-3">

                                <Text className="text-gray-500 text-xs font-bold uppercase mb-2">
                                    Portfolio
                                </Text>

                                {jobProfile?.portfolio ? (

                                    <TouchableOpacity
                                        onPress={() => openExternalLink(jobProfile.portfolio)}
                                        className="flex-row items-center"
                                    >

                                        <Text className="text-blue-600 font-semibold text-sm flex-1">
                                            View Portfolio
                                        </Text>

                                        <Ionicons
                                            name="open-outline"
                                            size={18}
                                            color="#2563eb"
                                        />

                                    </TouchableOpacity>

                                ) : (

                                    <Text className="text-gray-500 text-sm">
                                        Not provided
                                    </Text>

                                )}

                            </View>


                            {/* CERTIFICATION */}
                            <View className="border border-blue-200 rounded-xl p-4 mt-3">

                                <Text className="text-gray-500 text-xs font-bold uppercase mb-2">
                                    Certification
                                </Text>

                                {jobProfile?.certification ? (

                                    <TouchableOpacity
                                        onPress={() => openExternalLink(jobProfile.certification)}
                                        className="flex-row items-center"
                                    >

                                        <Text className="text-blue-600 font-semibold text-sm flex-1">
                                            View Certification
                                        </Text>

                                        <Ionicons
                                            name="open-outline"
                                            size={18}
                                            color="#2563eb"
                                        />

                                    </TouchableOpacity>

                                ) : (

                                    <Text className="text-gray-500 text-sm">
                                        Not provided
                                    </Text>

                                )}

                            </View>


                            <Detail
                                label="Qualification"
                                value={jobProfile?.qualifications}
                            />


                            {/* APPLICATION DETAILS */}
                            <Text className="text-gray-900 text-lg font-bold mt-7 mb-4">
                                Application
                            </Text>

                            <Detail
                                label="Qualification"
                                value={selectedApplication?.qualification}
                            />

                            <Detail
                                label="Experience"
                                value={selectedApplication?.experience}
                            />

                            <Detail
                                label="Years of Experience"
                                value={selectedApplication?.year_experience}
                            />

                            <Detail
                                label="Expected Payment"
                                value={
                                    selectedApplication?.payment
                                        ? `${selectedApplication.currency || ""} ${Number(selectedApplication.payment).toLocaleString()}`
                                        : null
                                }
                            />


                            <View className="border border-blue-200 rounded-xl p-4 mt-3">

                                <Text className="text-gray-500 text-xs font-bold uppercase mb-2">
                                    Additional Message
                                </Text>

                                <Text className="text-gray-800 text-sm leading-6">
                                    {selectedApplication?.additional_text || "No additional message."}
                                </Text>

                            </View>

                        </ScrollView>

                    </View>

                </View>

            </Modal>


            {/* ================================================= */}
            {/* INTERVIEW SCHEDULING MODAL */}
            {/* ================================================= */}

            <Modal
                visible={showInterviewModal}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() => setShowInterviewModal(false)}
            >

                <View className="flex-1 bg-black/60 justify-center px-3 py-6">

                    <View className="bg-white rounded-3xl overflow-hidden max-h-full">

                        {/* HEADER */}
                        <View className="bg-green-600 p-5 flex-row items-center justify-between">

                            <View className="flex-1">

                                <Text className="text-white text-xl font-bold">
                                    Accept Application
                                </Text>

                                <Text className="text-green-100 text-sm mt-1">
                                    Schedule the applicant's interview.
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={() => setShowInterviewModal(false)}
                                className="w-9 h-9 bg-white/20 rounded-xl items-center justify-center"
                            >

                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#ffffff"
                                />

                            </TouchableOpacity>

                        </View>


                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 20,
                                paddingBottom: 30,
                            }}
                        >

                            {/* APPLICANT */}
                            <View className="bg-green-50 border border-green-200 rounded-2xl p-4 mb-5">

                                <Text className="text-gray-500 text-xs">
                                    Applicant
                                </Text>

                                <Text className="text-gray-900 font-bold mt-1">
                                    {selectedApplication?.user?.first_name} {selectedApplication?.user?.last_name}
                                </Text>

                            </View>


                            {/* DATE */}
                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Interview Date
                            </Text>

                            <View className="border border-gray-300 rounded-xl flex-row items-center px-3 mb-5">

                                <Ionicons
                                    name="calendar-outline"
                                    size={20}
                                    color="#16a34a"
                                />

                                <TextInput
                                    value={interviewDate}
                                    onChangeText={setInterviewDate}
                                    placeholder="YYYY-MM-DD"
                                    placeholderTextColor="#9ca3af"
                                    className="flex-1 px-3 py-3 text-gray-900"
                                    keyboardType="numbers-and-punctuation"
                                />

                            </View>


                            {/* TIME */}
                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Interview Time
                            </Text>

                            <View className="border border-gray-300 rounded-xl flex-row items-center px-3 mb-5">

                                <Ionicons
                                    name="time-outline"
                                    size={20}
                                    color="#16a34a"
                                />

                                <TextInput
                                    value={interviewTime}
                                    onChangeText={setInterviewTime}
                                    placeholder="HH:MM (e.g. 14:30)"
                                    placeholderTextColor="#9ca3af"
                                    className="flex-1 px-3 py-3 text-gray-900"
                                    keyboardType="numbers-and-punctuation"
                                />

                            </View>


                            {/* MEETING LINK */}
                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Google Meet Link
                            </Text>

                            <View className="border border-gray-300 rounded-xl flex-row items-center px-3 mb-2">

                                <Ionicons
                                    name="videocam-outline"
                                    size={20}
                                    color="#16a34a"
                                />

                                <TextInput
                                    value={meetingLink}
                                    onChangeText={setMeetingLink}
                                    placeholder="https://meet.google.com/..."
                                    placeholderTextColor="#9ca3af"
                                    autoCapitalize="none"
                                    keyboardType="url"
                                    className="flex-1 px-3 py-3 text-gray-900"
                                />

                            </View>

                            <Text className="text-gray-400 text-xs mb-5">
                                Create a Google Meet meeting and paste the link here.
                            </Text>


                            {/* NOTES */}
                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Interview Notes (Optional)
                            </Text>

                            <TextInput
                                value={interviewNotes}
                                onChangeText={setInterviewNotes}
                                placeholder="Add interview instructions, meeting information or notes..."
                                placeholderTextColor="#9ca3af"
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                                className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 min-h-28 mb-5"
                            />


                            {/* INFO */}
                            <View className="bg-blue-50 rounded-2xl p-4 flex-row items-start mb-5">

                                <Ionicons
                                    name="mail-outline"
                                    size={20}
                                    color="#2563eb"
                                />

                                <Text className="text-blue-800 text-xs leading-5 ml-3 flex-1">
                                    An interview notification will be sent to the applicant using your backend's existing acceptance workflow.
                                </Text>

                            </View>


                            {/* SUBMIT */}
                            <TouchableOpacity
                                onPress={acceptApplication}
                                disabled={interviewLoading}
                                activeOpacity={0.8}
                                className={`rounded-xl py-4 flex-row items-center justify-center ${
                                    interviewLoading
                                        ? "bg-green-400"
                                        : "bg-green-600"
                                }`}
                            >

                                {interviewLoading ? (

                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />

                                ) : (

                                    <Ionicons
                                        name="checkmark-circle-outline"
                                        size={21}
                                        color="#ffffff"
                                    />

                                )}

                                <Text className="text-white font-bold ml-2">
                                    {interviewLoading
                                        ? "Accepting..."
                                        : "Accept & Schedule"}
                                </Text>

                            </TouchableOpacity>

                        </ScrollView>

                    </View>

                </View>

            </Modal>

        </View>

    );

}


// REUSABLE DETAIL
const Detail = ({ label, value }) => {

    return (

        <View className="rounded-xl border border-blue-200 bg-white p-4 mt-3">

            <Text className="text-gray-500 text-xs font-bold uppercase mb-2">
                {label}
            </Text>

            <Text className="text-gray-800 text-sm font-medium leading-6">
                {value !== null && value !== undefined && value !== ""
                    ? String(value)
                    : "Not provided"}
            </Text>

        </View>

    );

};
