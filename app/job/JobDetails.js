
import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Modal,
    Linking,
    Share,
    RefreshControl,
    StatusBar,
} from "react-native";

import { useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import api from "../Api/axios";
import ApplyJobModal from "./ApplyJobModal";

const API_URL = "http://127.0.0.1:8000";

// Change this to your actual website domain.
const WEBSITE_URL = "https://your-domain.com";


export default function JobDetails() {
    const navigation = useNavigation();
    const route = useRoute();

    const { id } = route.params || {};

    const [job, setJob] = useState(null);
    const [relatedJobs, setRelatedJobs] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [showApplyModal, setShowApplyModal] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [copied, setCopied] = useState(false);

    const jobLink = `${WEBSITE_URL}/job-finder/${id}`;

    // --------------------------------------------------
    // FETCH JOB
    // --------------------------------------------------

    const fetchJob = useCallback(async (isRefresh = false) => {
        try {
            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response = await api.get(`/api/jobs/${id}`);

            setJob(response.data.job || response.data);
            setRelatedJobs(response.data.related_jobs || []);

        } catch (error) {
            console.log(
                "Fetch job error:",
                error.response?.data || error.message
            );

            setJob(null);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) {
            fetchJob();
        }
    }, [id, fetchJob]);

    // --------------------------------------------------
    // HELPERS
    // --------------------------------------------------

    const currencySymbol = (currency) => {
        const symbols = {
            NGN: "₦",
            USD: "$",
            GBP: "£",
            EUR: "€",
            GHS: "₵",
            KES: "KSh",
            ZAR: "R",
            INR: "₹",
        };

        return symbols[currency] || currency || "";
    };

    const formatSalary = () => {
        if (!job) return "Salary not specified";

        const currency = currencySymbol(job.currency);

        const min = job.minimum_salary ?? job.min_salary;
        const max = job.maximum_salary ?? job.max_salary;

        if (min && max) {
            return `${currency}${Number(min).toLocaleString()} - ${currency}${Number(max).toLocaleString()}`;
        }

        if (min) {
            return `From ${currency}${Number(min).toLocaleString()}`;
        }

        if (max) {
            return `Up to ${currency}${Number(max).toLocaleString()}`;
        }

        if (job.salary) {
            return `${currency}${Number(job.salary).toLocaleString()}`;
        }

        return "Salary not specified";
    };

    const timeAgo = (date) => {
        if (!date) return "";

        const now = new Date();
        const past = new Date(date);

        if (Number.isNaN(past.getTime())) return "";

        const seconds = Math.floor((now - past) / 1000);

        if (seconds < 60) return "Just now";

        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes} minutes ago`;

        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours} hours ago`;

        const days = Math.floor(hours / 24);
        if (days < 30) return `${days} days ago`;

        const months = Math.floor(days / 30);
        if (months < 12) return `${months} months ago`;

        return `${Math.floor(months / 12)} years ago`;
    };

    const formatDate = (date) => {
        if (!date) return "Not specified";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) {
            return date;
        }

        return parsed.toLocaleDateString("en-US", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const companyLogo = job?.user?.job_profile?.company_logo
        ? `${API_URL}/storage/${job.user.job_profile.company_logo}`
        : null;

    const companyName =
        job?.user?.job_profile?.company_name ||
        job?.company_name ||
        "Company";

    const companyType =
        job?.user?.job_profile?.company_type || "Company";

    // --------------------------------------------------
    // SHARE JOB
    // --------------------------------------------------

    const handleShare = async () => {
        try {
            await Share.share({
                message: `Check out this job opportunity: ${job?.title}\n${jobLink}`,
                url: jobLink,
                title: job?.title || "Job Opportunity",
            });
        } catch (error) {
            console.log("Share error:", error);
        }
    };

    const handleCopyLink = async () => {
        try {
            await Clipboard.setStringAsync(jobLink);
            setCopied(true);

            setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch (error) {
            console.log("Copy link error:", error);
        }
    };

    // --------------------------------------------------
    // OPEN WEBSITE
    // --------------------------------------------------

    const openApplicationWebsite = async () => {
        const website =
            job?.application_website ||
            job?.apply_on_website;

        if (!website) return;

        const url = website.startsWith("http")
            ? website
            : `https://${website}`;

        try {
            await Linking.openURL(url);
        } catch (error) {
            console.log("Unable to open website:", error);
        }
    };

    // --------------------------------------------------
    // RELATED JOB NAVIGATION
    // --------------------------------------------------

    const openRelatedJob = (relatedJob) => {
        navigation.push("JobDetails", {
            id: relatedJob.id,
        });
    };

    // --------------------------------------------------
    // REUSABLE COMPONENTS
    // --------------------------------------------------

    const InfoItem = ({ icon, label, value }) => (
        <View className="flex-row items-start mb-5">
            <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center mr-3">
                <Ionicons
                    name={icon}
                    size={19}
                    color="#2563eb"
                />
            </View>

            <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">
                    {label}
                </Text>

                <Text className="text-gray-800 font-semibold text-sm">
                    {value || "Not specified"}
                </Text>
            </View>
        </View>
    );

    const Section = ({ title, children }) => (
        <View className="bg-white rounded-2xl p-4 mb-4 border border-gray-100">
            <Text className="text-gray-900 text-lg font-bold mb-4">
                {title}
            </Text>

            {children}
        </View>
    );

    const DetailText = ({ value }) => (
        <Text className="text-gray-600 text-sm leading-6">
            {value || "No information provided."}
        </Text>
    );

    // --------------------------------------------------
    // LOADING
    // --------------------------------------------------

    if (loading) {
        return (
            <View className="flex-1 bg-gray-50 items-center justify-center">
                <StatusBar barStyle="dark-content" />

                <ActivityIndicator
                    size="large"
                    color="#2563eb"
                />

                <Text className="text-gray-500 mt-3 text-sm">
                    Loading job details...
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // JOB NOT FOUND
    // --------------------------------------------------

    if (!job) {
        return (
            <View className="flex-1 bg-gray-50 items-center justify-center px-6">
                <StatusBar barStyle="dark-content" />

                <View className="w-20 h-20 bg-gray-100 rounded-full items-center justify-center mb-4">
                    <Ionicons
                        name="briefcase-outline"
                        size={38}
                        color="#9ca3af"
                    />
                </View>

                <Text className="text-gray-900 text-xl font-bold mb-2">
                    Job Not Found
                </Text>

                <Text className="text-gray-500 text-center mb-6">
                    This job may have been removed or is no longer available.
                </Text>

                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    className="bg-blue-600 px-7 py-3 rounded-xl"
                >
                    <Text className="text-white font-semibold">
                        Go Back
                    </Text>
                </TouchableOpacity>
            </View>
        );
    }

    // --------------------------------------------------
    // MAIN SCREEN
    // --------------------------------------------------

    return (
        <View className="flex-1 bg-gray-50">
            <StatusBar
                backgroundColor="#ffffff"
                barStyle="dark-content"
            />

            {/* HEADER */}
            <View className="bg-white px-4 py-3 flex-row items-center justify-between border-b border-gray-100">
                <TouchableOpacity
                    onPress={() => navigation.goBack()}
                    className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                >
                    <Ionicons
                        name="arrow-back"
                        size={22}
                        color="#111827"
                    />
                </TouchableOpacity>

                <Text className="text-gray-900 font-bold text-base">
                    Job Details
                </Text>

                <TouchableOpacity
                    onPress={() => setShowShareModal(true)}
                    className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                >
                    <Ionicons
                        name="share-social-outline"
                        size={21}
                        color="#111827"
                    />
                </TouchableOpacity>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchJob(true)}
                        colors={["#2563eb"]}
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 35,
                }}
            >
                {/* JOB TITLE CARD */}
                <View className="bg-white px-4 pt-6 pb-5 mb-4">
                    <View className="flex-row items-start">
                        <View className="w-14 h-14 rounded-2xl bg-blue-50 items-center justify-center mr-3 overflow-hidden">
                            {companyLogo ? (
                                <Image
                                    source={{ uri: companyLogo }}
                                    className="w-full h-full"
                                    resizeMode="cover"
                                />
                            ) : (
                                <Text className="text-blue-600 text-2xl font-bold">
                                    {companyName.charAt(0).toUpperCase()}
                                </Text>
                            )}
                        </View>

                        <View className="flex-1">
                            <Text className="text-gray-900 text-xl font-bold leading-7">
                                {job.title}
                            </Text>

                            <Text className="text-blue-600 font-semibold mt-1">
                                {companyName}
                            </Text>

                            <Text className="text-gray-400 text-xs mt-2">
                                {job.approved_at
                                    ? `Posted ${timeAgo(job.approved_at)}`
                                    : "Job opportunity"}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row flex-wrap mt-5">
                        <View className="bg-blue-50 px-3 py-2 rounded-lg mr-2 mb-2 flex-row items-center">
                            <Ionicons
                                name="briefcase-outline"
                                size={14}
                                color="#2563eb"
                            />
                            <Text className="text-blue-700 text-xs font-semibold ml-1">
                                {job.job_type || "Job"}
                            </Text>
                        </View>

                        <View className="bg-green-50 px-3 py-2 rounded-lg mr-2 mb-2 flex-row items-center">
                            <Ionicons
                                name="location-outline"
                                size={14}
                                color="#16a34a"
                            />
                            <Text className="text-green-700 text-xs font-semibold ml-1">
                                {job.location || "Location not specified"}
                            </Text>
                        </View>
                    </View>

                    <View className="border-t border-gray-100 mt-3 pt-4">
                        <Text className="text-gray-400 text-xs mb-1">
                            Salary / Compensation
                        </Text>

                        <Text className="text-green-700 text-xl font-bold">
                            {formatSalary()}
                        </Text>
                    </View>
                </View>

                {/* QUICK JOB INFORMATION */}
                <View className="bg-white mx-4 rounded-2xl p-4 mb-4 border border-gray-100">
                    <Text className="text-gray-900 font-bold text-lg mb-4">
                        Job Overview
                    </Text>

                    <View className="flex-row flex-wrap">
                        <View className="w-1/2 pr-2 mb-5">
                            <Text className="text-gray-400 text-xs mb-1">
                                Job Type
                            </Text>
                            <Text className="text-gray-800 font-semibold text-sm">
                                {job.job_type || "Not specified"}
                            </Text>
                        </View>

                        <View className="w-1/2 pl-2 mb-5">
                            <Text className="text-gray-400 text-xs mb-1">
                                Experience
                            </Text>
                            <Text className="text-gray-800 font-semibold text-sm">
                                {job.experience || "Not specified"}
                            </Text>
                        </View>

                        <View className="w-1/2 pr-2 mb-2">
                            <Text className="text-gray-400 text-xs mb-1">
                                Employees Needed
                            </Text>
                            <Text className="text-gray-800 font-semibold text-sm">
                                {job.employee_needed || "Not specified"}
                            </Text>
                        </View>

                        <View className="w-1/2 pl-2 mb-2">
                            <Text className="text-gray-400 text-xs mb-1">
                                Applications
                            </Text>
                            <Text className="text-gray-800 font-semibold text-sm">
                                {job.application_count ?? 0}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* JOB DESCRIPTION */}
                <View className="mx-4">
                    <Section title="Job Description">
                        <DetailText value={job.description} />
                    </Section>

                    {/* ABOUT COMPANY */}
                    <Section title="About the Company">
                        <DetailText value={job.about_us} />
                    </Section>

                    {/* RESPONSIBILITIES */}
                    <Section title="What You Will Do">
                        <DetailText value={job.what_you_do} />
                    </Section>

                    {/* QUALIFICATIONS */}
                    <Section title="Qualifications">
                        <DetailText value={job.qualification} />
                    </Section>

                    {/* EXPERIENCE */}
                    <Section title="Experience Required">
                        <DetailText value={job.experience} />
                    </Section>

                    {/* ADDITIONAL COMPENSATION */}
                    {job.additional_compensation ? (
                        <Section title="Additional Compensation">
                            <DetailText
                                value={job.additional_compensation}
                            />
                        </Section>
                    ) : null}

                    {/* COMPANY INFORMATION */}
                    <Section title="Company Information">
                        <InfoItem
                            icon="business-outline"
                            label="Company Name"
                            value={companyName}
                        />

                        <InfoItem
                            icon="briefcase-outline"
                            label="Company Type"
                            value={companyType}
                        />

                        <InfoItem
                            icon="people-outline"
                            label="Organisation Size"
                            value={job.user?.job_profile?.organisation_size}
                        />

                        <InfoItem
                            icon="location-outline"
                            label="Company Location"
                            value={job.user?.job_profile?.company_location}
                        />

                        <InfoItem
                            icon="map-outline"
                            label="Company Address"
                            value={job.user?.job_profile?.company_address}
                        />
                    </Section>

                    {/* APPLICATION INFORMATION */}
                    <Section title="Application Information">
                        <InfoItem
                            icon="calendar-outline"
                            label="Application Deadline"
                            value={formatDate(job.expire_date)}
                        />

                        <InfoItem
                            icon="people-outline"
                            label="Number of Applicants"
                            value={`${job.application_count ?? 0} applicants`}
                        />
                    </Section>
                </View>

                {/* APPLY BUTTONS */}
                <View className="bg-white mx-4 rounded-2xl p-4 mb-5 border border-gray-100">
                    <Text className="text-gray-900 font-bold text-lg mb-2">
                        Interested in this position?
                    </Text>

                    <Text className="text-gray-500 text-sm mb-4">
                        Submit your application for this job opportunity.
                    </Text>

                    {job.apply_on_website ||
                    job.application_website ? (
                        <TouchableOpacity
                            onPress={openApplicationWebsite}
                            className="bg-blue-600 py-4 rounded-xl flex-row items-center justify-center mb-3"
                        >
                            <Ionicons
                                name="open-outline"
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                Apply on Company Website
                            </Text>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            onPress={() => setShowApplyModal(true)}
                            className="bg-blue-600 py-4 rounded-xl flex-row items-center justify-center mb-3"
                        >
                            <Ionicons
                                name="paper-plane-outline"
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                Apply for this Job
                            </Text>
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={() => setShowShareModal(true)}
                        className="border border-blue-600 py-4 rounded-xl flex-row items-center justify-center"
                    >
                        <Ionicons
                            name="share-social-outline"
                            size={19}
                            color="#2563eb"
                        />

                        <Text className="text-blue-600 font-bold ml-2">
                            Share Job
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* RELATED JOBS */}
                {relatedJobs.length > 0 && (
                    <View className="mx-4 mb-5">
                        <View className="flex-row justify-between items-center mb-4">
                            <Text className="text-gray-900 font-bold text-lg">
                                Related Jobs
                            </Text>

                            <Text className="text-gray-400 text-xs">
                                {relatedJobs.length} jobs
                            </Text>
                        </View>

                        {relatedJobs.map((related) => {
                            const relatedProfile =
                                related.user?.job_profile;

                            const relatedLogo =
                                relatedProfile?.company_logo
                                    ? `${API_URL}/storage/${relatedProfile.company_logo}`
                                    : null;

                            return (
                                <TouchableOpacity
                                    key={related.id}
                                    onPress={() => openRelatedJob(related)}
                                    className="bg-white rounded-2xl p-4 mb-3 border border-gray-100"
                                    activeOpacity={0.8}
                                >
                                    <View className="flex-row items-center">
                                        <View className="w-12 h-12 rounded-xl bg-blue-50 items-center justify-center overflow-hidden mr-3">
                                            {relatedLogo ? (
                                                <Image
                                                    source={{
                                                        uri: relatedLogo,
                                                    }}
                                                    className="w-full h-full"
                                                    resizeMode="cover"
                                                />
                                            ) : (
                                                <Ionicons
                                                    name="business-outline"
                                                    size={23}
                                                    color="#2563eb"
                                                />
                                            )}
                                        </View>

                                        <View className="flex-1">
                                            <Text
                                                className="text-gray-900 font-bold text-sm"
                                                numberOfLines={2}
                                            >
                                                {related.title}
                                            </Text>

                                            <Text className="text-gray-500 text-xs mt-1">
                                                {relatedProfile?.company_name ||
                                                    "Company"}
                                            </Text>
                                        </View>

                                        <Ionicons
                                            name="chevron-forward"
                                            size={20}
                                            color="#9ca3af"
                                        />
                                    </View>

                                    <View className="flex-row flex-wrap mt-3">
                                        <Text className="text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg text-xs mr-2">
                                            {related.job_type || "Job"}
                                        </Text>

                                        <Text className="text-green-700 bg-green-50 px-3 py-1.5 rounded-lg text-xs">
                                            {related.location || "Location"}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                )}
            </ScrollView>

            {/* APPLY MODAL */}
            <ApplyJobModal
                job={job}
                isOpen={showApplyModal}
                onClose={() => setShowApplyModal(false)}
                onSuccess={() => {
                    setShowApplyModal(false);
                    fetchJob();
                }}
            />

            {/* SHARE MODAL */}
            <Modal
                visible={showShareModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowShareModal(false)}
            >
                <View className="flex-1 bg-black/50 justify-end">
                    <TouchableOpacity
                        activeOpacity={1}
                        onPress={() => setShowShareModal(false)}
                        className="flex-1"
                    />

                    <View className="bg-white rounded-t-3xl px-5 pt-5 pb-9">
                        <View className="flex-row items-center justify-between mb-5">
                            <Text className="text-gray-900 text-lg font-bold">
                                Share Job
                            </Text>

                            <TouchableOpacity
                                onPress={() => setShowShareModal(false)}
                                className="w-9 h-9 bg-gray-100 rounded-full items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#374151"
                                />
                            </TouchableOpacity>
                        </View>

                        <Text className="text-gray-500 text-sm mb-4">
                            Share this job opportunity with friends and family.
                        </Text>

                        <View className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex-row items-center mb-4">
                            <Ionicons
                                name="link-outline"
                                size={20}
                                color="#6b7280"
                            />

                            <Text
                                className="text-gray-600 text-xs flex-1 ml-2"
                                numberOfLines={1}
                            >
                                {jobLink}
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={handleCopyLink}
                            className={`py-4 rounded-xl flex-row items-center justify-center mb-3 ${
                                copied ? "bg-green-600" : "bg-blue-600"
                            }`}
                        >
                            <Ionicons
                                name={copied ? "checkmark-circle" : "copy-outline"}
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                {copied ? "Link Copied!" : "Copy Job Link"}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleShare}
                            className="border border-gray-200 py-4 rounded-xl flex-row items-center justify-center"
                        >
                            <Ionicons
                                name="share-social-outline"
                                size={19}
                                color="#374151"
                            />

                            <Text className="text-gray-800 font-bold ml-2">
                                Share Using Other Apps
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
