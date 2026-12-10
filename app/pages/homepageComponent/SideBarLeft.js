
import React, { useState, useEffect } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Modal,
    Linking,
    Alert,
    ActivityIndicator,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { linkList, islamicApps } from "./LinkData";

import JobProfileModal from "../../job/JobProfileModal";
import CreateAdvertisementModal from "../../advertisement/CreateAdvertisementModal";
import CreateJobModal from "../../job/CreateJobModal";
import CreatePostHome from "../post/CreatePostHome";

import { useAuth } from "../../layout/AuthProvider";


export default function SidebarLeft({
    fetchJobProfile,
    show,
    setShow,
    jobProfile,
    showSuccessModal,
    setShowSuccessModal,
    setShowAdvertisement,
    showAdvertisement,
    showJobCreate,
    setShowJobCreate,
    videoCount,
    handleVideoClick,
    handlePostCreated,
}) {
    const navigation = useNavigation();
    const authUser = useAuth();

    const [showCreatePost, setShowCreatePost] = useState(false);
    const [showAppDownload, setShowAppDownload] = useState(true);
    const [seeMoreApps, setSeeMoreApps] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const [jobCreatedLoading, setJobCreatedLoading] = useState(false);

    useEffect(() => {
        if (!successMessage) return;

        const timer = setTimeout(() => {
            setSuccessMessage("");
        }, 5000);

        return () => clearTimeout(timer);
    }, [successMessage]);

    const handleJobCreated = (job) => {
        setShowJobCreate(false);

        setSuccessMessage(
            "Job created successfully. It is now waiting for admin approval."
        );
    };

    const filteredLinks = linkList.filter((item) => {
        if (
            item.admin_choice &&
            item.admin_choice !== authUser?.admin_choice
        ) {
            return false;
        }

        return true;
    });

    const isPendingProfile = !jobProfile;
    const isApprovedProfile = !!jobProfile;

    const openExternalLink = async (url) => {
        try {
            await Linking.openURL(url);
        } catch (error) {
            Alert.alert("Unable to open link", "Please try again.");
        }
    };

    const navigateTo = (path) => {
        const routeMap = {
            "/online-sale": "OnlineSale",
            "/get-mentor": "GetMentor",
            "/cart": "Cart",
            "/wishlist": "Wishlist",
            "/about": "About",
            "/privacy": "Privacy",
            "/contact-us": "ContactUs",
            "/job-finder": "JobFinder",
            "/post/video": "ReelVideo",
        };

        const routeName = routeMap[path];

        if (routeName) {
            navigation.navigate(routeName);
        } else {
            Alert.alert(
                "Navigation",
                `Please register a screen for ${path} in your navigator.`
            );
        }
    };

    const handleJobAction = () => {
        if (isPendingProfile) {
            setShow(true);
            return;
        }

        if (
            isApprovedProfile &&
            jobProfile?.type === "creator"
        ) {
            setShowJobCreate(true);
            return;
        }

        if (
            isApprovedProfile &&
            jobProfile?.type === "finder"
        ) {
            navigateTo("/job-finder");
        }
    };

    const handleItemPress = (item) => {
        if (item.createPost) {
            setShowCreatePost(true);
            return;
        }

        if (item.toggle) {
            setShowAdvertisement(!showAdvertisement);
            return;
        }

        if (item.appDownload) {
            setShowAppDownload((prev) => !prev);
            return;
        }

        if (item.link === "/post/video") {
            handleVideoClick?.();
            navigateTo(item.link);
            return;
        }

        if (item.link) {
            navigateTo(item.link);
        }
    };

    const renderIcon = (iconName, size = 22, color = "#64748b") => {
        if (!iconName) {
            return <Ionicons name="ellipse-outline" size={size} color={color} />;
        }

        return (
            <Ionicons
                name={iconName}
                size={size}
                color={color}
            />
        );
    };

    const visibleApps = seeMoreApps
        ? islamicApps
        : islamicApps.slice(0, 5);

    return (
        <View className="flex-1">

            {/* SIDEBAR */}
            <ScrollView
                className="flex-1 bg-white dark:bg-gray-950"
                contentContainerStyle={{
                    paddingHorizontal: 14,
                    paddingTop: 16,
                    paddingBottom: 30,
                }}
                showsVerticalScrollIndicator={false}
            >
                {/* SUCCESS MESSAGE */}
                {!!successMessage && (
                    <View className="mb-4 p-3 rounded-xl bg-green-100 border border-green-300">
                        <Text className="text-green-800 text-sm font-semibold">
                            {successMessage}
                        </Text>
                    </View>
                )}

                {/* SIDEBAR LINKS */}
                <View className="mb-5">
                    {filteredLinks.map((item) => {
                        if (item.jobAction) {
                            return (
                                <TouchableOpacity
                                    key={item.id}
                                    onPress={handleJobAction}
                                    activeOpacity={0.7}
                                    className="flex-row items-center gap-3 p-3 rounded-xl mb-1"
                                >
                                    <View className="w-9 h-9 rounded-full items-center justify-center">
                                        {isPendingProfile ? (
                                            <Ionicons
                                                name="briefcase-outline"
                                                size={23}
                                                color="#64748b"
                                            />
                                        ) : jobProfile?.type === "creator" ? (
                                            <Ionicons
                                                name="add-circle-outline"
                                                size={23}
                                                color="#64748b"
                                            />
                                        ) : (
                                            <Ionicons
                                                name="search-outline"
                                                size={23}
                                                color="#64748b"
                                            />
                                        )}
                                    </View>

                                    <Text className="flex-1 text-sm text-gray-800 dark:text-gray-100">
                                        {isPendingProfile
                                            ? "Post / Find Halal Job"
                                            : jobProfile?.type === "creator"
                                                ? "Post Job"
                                                : "Find Job"}
                                    </Text>
                                </TouchableOpacity>
                            );
                        }

                        return (
                            <View key={item.id}>
                                <TouchableOpacity
                                    onPress={() => handleItemPress(item)}
                                    activeOpacity={0.7}
                                    className={`flex-row items-center gap-3 p-3 rounded-xl mb-1 ${
                                        item.createPost
                                            ? "bg-green-50 dark:bg-green-950"
                                            : ""
                                    }`}
                                >
                                    <View className="w-9 h-9 rounded-full items-center justify-center relative">
                                        {renderIcon(
                                            item.iconName,
                                            23,
                                            item.createPost ? "#15803d" : "#64748b"
                                        )}

                                        {item.link === "/post/video" &&
                                            videoCount > 0 && (
                                                <View className="absolute -top-2 -right-3 bg-red-500 min-w-5 h-5 rounded-full items-center justify-center px-1">
                                                    <Text className="text-white text-[10px] font-bold">
                                                        {videoCount > 15
                                                            ? "15+"
                                                            : videoCount}
                                                    </Text>
                                                </View>
                                            )}
                                    </View>

                                    <Text
                                        className={`flex-1 text-sm ${
                                            item.createPost
                                                ? "font-bold text-green-800 dark:text-green-400"
                                                : "text-gray-800 dark:text-gray-100"
                                        }`}
                                    >
                                        {item.name}
                                    </Text>

                                    {item.appDownload && (
                                        <Ionicons
                                            name={
                                                showAppDownload
                                                    ? "chevron-up"
                                                    : "chevron-down"
                                            }
                                            size={17}
                                            color="#64748b"
                                        />
                                    )}
                                </TouchableOpacity>

                                {/* ISLAMIC APPS */}
                                {item.appDownload && showAppDownload && (
                                    <View className="ml-10 mb-3">
                                        {visibleApps.map((app) => (
                                            <TouchableOpacity
                                                key={app.id}
                                                onPress={() =>
                                                    openExternalLink(app.link)
                                                }
                                                activeOpacity={0.7}
                                                className="flex-row items-center gap-3 p-3 rounded-lg"
                                            >
                                                {renderIcon(
                                                    app.iconName,
                                                    19,
                                                    "#64748b"
                                                )}

                                                <Text className="flex-1 text-sm text-gray-700 dark:text-gray-200">
                                                    {app.name}
                                                </Text>

                                                <Ionicons
                                                    name="open-outline"
                                                    size={14}
                                                    color="#94a3b8"
                                                />
                                            </TouchableOpacity>
                                        ))}

                                        <TouchableOpacity
                                            onPress={() =>
                                                setSeeMoreApps((prev) => !prev)
                                            }
                                            className="py-3"
                                        >
                                            <Text className="text-blue-600 font-semibold text-sm">
                                                {seeMoreApps
                                                    ? "See Less"
                                                    : "See More"}
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </View>
            </ScrollView>

            {/* CREATE POST MODAL */}
            <Modal
                visible={showCreatePost}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCreatePost(false)}
            >
                <View className="flex-1 bg-black/70 justify-center p-3">
                    <View className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden max-h-[90%]">
                        <TouchableOpacity
                            onPress={() => setShowCreatePost(false)}
                            className="self-end p-3"
                        >
                            <Ionicons
                                name="close"
                                size={25}
                                color="#64748b"
                            />
                        </TouchableOpacity>

                        <CreatePostHome
                            handlePostCreated={handlePostCreated}
                            onClose={() => setShowCreatePost(false)}
                        />
                    </View>
                </View>
            </Modal>

            {/* JOB PROFILE MODAL */}
            <JobProfileModal
                onClose={() => setShow(false)}
                show={show}
                fetchJobProfile={fetchJobProfile}
                showSuccessModal={showSuccessModal}
                setShowSuccessModal={setShowSuccessModal}
            />

            {/* JOB PROFILE SUCCESS MODAL */}
            <Modal
                visible={showSuccessModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSuccessModal(false)}
            >
                <View className="flex-1 bg-black/60 justify-center items-center px-5">
                    <View className="bg-white rounded-3xl p-7 w-full max-w-lg items-center">
                        <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center mb-5">
                            <Ionicons
                                name="checkmark-circle"
                                size={55}
                                color="#16a34a"
                            />
                        </View>

                        <Text className="text-2xl font-bold text-gray-900 mb-3">
                            Thank You!
                        </Text>

                        <Text className="text-gray-600 text-center leading-6">
                            Your Job Profile has been submitted successfully.
                        </Text>

                        <Text className="text-gray-600 text-center leading-6 mt-3">
                            Please wait for platform approval before you can
                            continue to post jobs or search for jobs on our
                            platform.
                        </Text>

                        <View className="mt-6 rounded-2xl bg-blue-50 border border-blue-200 p-4">
                            <Text className="text-sm text-gray-700 text-center">
                                Your profile is currently under review. You
                                will gain access to job-related features once
                                it has been approved.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={() => setShowSuccessModal(false)}
                            className="mt-7 bg-blue-600 rounded-xl px-8 py-3"
                        >
                            <Text className="text-white font-bold">
                                Continue
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ADVERTISEMENT MODAL */}
            <CreateAdvertisementModal
                onClose={() => setShowAdvertisement(false)}
                isOpen={showAdvertisement}
            />

            {/* CREATE JOB MODAL */}
            <CreateJobModal
                open={showJobCreate}
                onClose={() => setShowJobCreate(false)}
                onCreated={handleJobCreated}
            />

        </View>
    );
}
