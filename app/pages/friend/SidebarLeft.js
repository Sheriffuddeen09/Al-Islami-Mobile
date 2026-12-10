
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Modal,
    Linking,
    Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { linkList, islamicApps } from "../homepageComponent/LinkData";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../layout/AuthProvider";

import JobProfileModal from "../../job/JobProfileModal";
import CreateAdvertisementModal from "../../advertisement/CreateAdvertisementModal";
import CreateJobModal from "../../job/CreateJobModal";
import CreatePostHome from "../post/CreatePostHome";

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
    const auth = useAuth();

    // Supports either a context returning { user } or the user directly.
    const authUser = auth?.user ?? auth;

    const [showCreatePost, setShowCreatePost] = useState(false);
    const [showAppDownload, setShowAppDownload] = useState(true);
    const [seeMoreApps, setSeeMoreApps] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        if (!successMessage) return;

        const timer = setTimeout(() => {
            setSuccessMessage("");
        }, 5000);

        return () => clearTimeout(timer);
    }, [successMessage]);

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

    // Update these names to match the screens registered in your navigator.
    const routeMap = {
        "/job-finder": "JobFinder",
        "/post/video": "ReelVideo",
    };

    const navigateToLink = (link, screen) => {
        const routeName = screen || routeMap[link];

        if (routeName) {
            navigation.navigate(routeName);
            return;
        }

        // If your LinkData contains route names rather than URL paths,
        // those names can be used directly.
        if (link && !link.startsWith("/")) {
            navigation.navigate(link);
            return;
        }

        Alert.alert(
            "Navigation",
            `Please add the screen mapping for ${link} in SidebarLeft.`
        );
    };

    const handleJobAction = () => {
        if (isPendingProfile) {
            setShow(true);
            return;
        }

        if (isApprovedProfile && jobProfile?.type === "creator") {
            setShowJobCreate(true);
            return;
        }

        if (isApprovedProfile && jobProfile?.type === "finder") {
            navigation.navigate("JobFinder");
        }
    };

    const handleItemPress = (item) => {
        if (item.jobAction) {
            handleJobAction();
            return;
        }

        if (item.createPost) {
            setShowCreatePost((previous) => !previous);
            return;
        }

        if (item.toggle) {
            setShowAdvertisement(!showAdvertisement);
            return;
        }

        if (item.appDownload) {
            setShowAppDownload((previous) => !previous);
            return;
        }

        if (item.link === "/post/video") {
            handleVideoClick?.();
            navigateToLink(item.link, item.screen);
            return;
        }

        if (item.link) {
            navigateToLink(item.link, item.screen);
        }
    };

    const handleJobCreated = () => {
        setShowJobCreate(false);

        setSuccessMessage(
            "Job created successfully. It is now waiting for admin approval."
        );
    };

    const openExternalLink = async (url) => {
        if (!url) return;

        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert("Unable to open link", "Please try again later.");
        }
    };

    // LinkData should provide iconName instead of web JSX icons.
    const renderIcon = (iconName, size = 22, color = "currentColor") => {
        return (
            <Ionicons
                name={iconName || "ellipse-outline"}
                size={size}
                color={color === "currentColor" ? "#64748b" : color}
            />
        );
    };

    const getJobIcon = () => {
        if (isPendingProfile) return "briefcase-outline";
        if (jobProfile?.type === "creator") return "add-circle-outline";
        return "search-outline";
    };

    return (
        <View className="flex-1 bg-white dark:bg-gray-950">

            {/* SIDEBAR CONTENT */}
            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 30 }}
            >
                <View className="px-3 pt-4">

                    {/* SUCCESS MESSAGE */}
                    {!!successMessage && (
                        <View className="mb-4 rounded-xl bg-green-100 p-3">
                            <Text className="text-sm font-medium text-green-800">
                                {successMessage}
                            </Text>
                        </View>
                    )}

                    {filteredLinks.map((item) => (
                        <View key={item.id}>

                            {/* JOB PROFILE / FIND JOB */}
                            {item.jobAction ? (
                                <TouchableOpacity
                                    activeOpacity={0.7}
                                    onPress={handleJobAction}
                                    className="mb-2 flex-row items-center rounded-xl p-3"
                                >
                                    <View className="mr-3 h-9 w-9 items-center justify-center rounded-full">
                                        {renderIcon(getJobIcon(), 23)}
                                    </View>

                                    <Text className="flex-1 text-sm font-medium text-gray-800 dark:text-gray-100">
                                        {isPendingProfile
                                            ? "Post / Find Halal Job"
                                            : jobProfile?.type === "creator"
                                                ? "Post Job"
                                                : "Find Job"}
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <>
                                    {/* OTHER SIDEBAR ITEMS */}
                                    <TouchableOpacity
                                        activeOpacity={0.7}
                                        onPress={() => handleItemPress(item)}
                                        className="mb-1 flex-row items-center rounded-xl p-3"
                                    >
                                        <View className="relative mr-3 h-9 w-9 items-center justify-center rounded-full">
                                            {renderIcon(item.iconName, 23)}

                                            {item.link === "/post/video" &&
                                                videoCount > 0 && (
                                                    <View className="absolute -right-2 -top-2 min-w-[19px] items-center justify-center rounded-full bg-red-500 px-1 py-0.5">
                                                        <Text className="text-[10px] font-bold text-white">
                                                            {videoCount > 15
                                                                ? "15+"
                                                                : videoCount}
                                                        </Text>
                                                    </View>
                                                )}
                                        </View>

                                        <Text
                                            className={`flex-1 text-sm text-gray-800 dark:text-gray-100 ${
                                                item.createPost
                                                    ? "font-bold"
                                                    : "font-medium"
                                            }`}
                                        >
                                            {item.name}
                                        </Text>
                                    </TouchableOpacity>

                                    {/* ISLAMIC APP DOWNLOAD LIST */}
                                    {item.appDownload && showAppDownload && (
                                        <View className="ml-10 mb-3">

                                            {(seeMoreApps
                                                ? islamicApps
                                                : islamicApps.slice(0, 5)
                                            ).map((app) => (
                                                <TouchableOpacity
                                                    key={app.id}
                                                    activeOpacity={0.7}
                                                    onPress={() =>
                                                        openExternalLink(app.link)
                                                    }
                                                    className="mb-1 flex-row items-center rounded-lg p-2"
                                                >
                                                    {renderIcon(
                                                        app.iconName,
                                                        18
                                                    )}

                                                    <Text className="ml-2 flex-1 text-sm text-gray-700 dark:text-gray-200">
                                                        {app.name}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}

                                            <TouchableOpacity
                                                onPress={() =>
                                                    setSeeMoreApps(
                                                        (previous) => !previous
                                                    )
                                                }
                                                className="py-2"
                                            >
                                                <Text className="text-sm font-semibold text-blue-600">
                                                    {seeMoreApps
                                                        ? "See Less"
                                                        : "See More"}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </>
                            )}
                        </View>
                    ))}
                </View>
            </ScrollView>

            {/* CREATE POST MODAL */}
            <Modal
                visible={showCreatePost}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCreatePost(false)}
            >
                <View className="flex-1 justify-center bg-black/70 p-3">
                    <CreatePostHome
                        handlePostCreated={handlePostCreated}
                        onClose={() => setShowCreatePost(false)}
                    />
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
                visible={!!showSuccessModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowSuccessModal(false)}
            >
                <View className="flex-1 items-center justify-center bg-black/60 px-5">
                    <View className="w-full max-w-lg rounded-3xl bg-white p-6">

                        <View className="mb-5 h-20 w-20 self-center items-center justify-center rounded-full bg-green-100">
                            <Ionicons
                                name="checkmark-circle"
                                size={55}
                                color="#16a34a"
                            />
                        </View>

                        <Text className="mb-3 text-center text-2xl font-bold text-gray-900">
                            Thank You!
                        </Text>

                        <Text className="text-center leading-6 text-gray-600">
                            Your Job Profile has been submitted successfully.
                        </Text>

                        <Text className="mt-3 text-center leading-6 text-gray-600">
                            Please wait for platform approval before you can
                            continue to post jobs or search for jobs on our
                            platform.
                        </Text>

                        <View className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4">
                            <Text className="text-sm leading-6 text-gray-700">
                                Your profile is currently under review. You
                                will gain access to job-related features once
                                it has been approved.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={() => setShowSuccessModal(false)}
                            className="mt-7 items-center rounded-xl bg-blue-600 py-3"
                        >
                            <Text className="font-semibold text-white">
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
