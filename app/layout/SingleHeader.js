
import React, { useEffect, useMemo, useState } from "react";
import {
    View,
    Text,
    Image,
    ScrollView,
    TextInput,
    TouchableOpacity,
    Modal,
    Pressable,
    ActivityIndicator,
    Alert,
    StatusBar,
    Linking,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import { useAuth } from "./AuthProvider";
import { linkList, islamicApps } from "../pages/homepageComponent/LinkDataHeader";
import SearchUser from "./SearchUser";
import ChatPage from "../chat/chatbox/Chatpage";
import CreateAdvertisementModal from "../advertisement/CreateAdvertisementModal";
import CreateJobModal from "../job/CreateJobModal";
import CreatePostHome from "../pages/post/CreatePostHome";
import ReelViewerModal from "../pages/reel/ReelViewerModal";

import api from "../Api/axios";
import useApplicationNotification from "../job/useApplicationNotification";

const API_URL = "http://127.0.0.1:8000";

const ICONS = {
    home: "home-outline",
    friend: "people-outline",
    message: "chatbubble-ellipses-outline",
    reel: "play-circle-outline",
    notification: "notifications-outline",
    market: "storefront-outline",
    application: "clipboard-outline",
    workflow: "git-network-outline",
    search: "search-outline",
    plus: "add-circle-outline",
    briefcase: "briefcase-outline",
    download: "download-outline",
    smartphone: "phone-portrait-outline",
    close: "close",
    back: "arrow-back",
    chevron: "chevron-down",
};

function HeaderButton({
    icon,
    label,
    active,
    count,
    onPress,
    compact = false,
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            className={`items-center justify-center px-1 ${
                compact ? "min-w-[48px]" : "min-w-[58px]"
            }`}
        >
            <View className="relative items-center">
                <Ionicons
                    name={icon}
                    size={compact ? 21 : 23}
                    color={active ? "#2563eb" : "#6b7280"}
                />

                {count > 0 && (
                    <View className="absolute -top-2 -right-3 min-w-[17px] h-[17px] px-1 rounded-full bg-red-500 items-center justify-center">
                        <Text className="text-white text-[9px] font-bold">
                            {count > 99 ? "99+" : count > 15 ? "15+" : count}
                        </Text>
                    </View>
                )}
            </View>

            <Text
                numberOfLines={1}
                className={`text-[10px] mt-1 ${
                    active ? "text-blue-600" : "text-gray-600"
                }`}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}

function MenuCard({ children, onPress }) {
    return (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.75}
            className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 items-center justify-center min-h-[100px] bg-white dark:bg-gray-900"
        >
            {children}
        </TouchableOpacity>
    );
}

function HeaderModal({
    visible,
    onClose,
    children,
    dark = false,
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/60 justify-center items-center px-4">
                <Pressable
                    className="absolute inset-0"
                    onPress={onClose}
                />

                <View
                    className={`w-full rounded-2xl overflow-hidden ${
                        dark ? "bg-gray-950" : "bg-white"
                    }`}
                >
                    {children}
                </View>
            </View>
        </Modal>
    );
}

function SingleHeader({
    messageOpen,
    activeChat,
    setActiveChat,
    chats,
    setChats,
    handleMessageOpenHeader,
    unreadCount,
    friendCount,
    homeCount,
    reelCount,
    handleFriendClick,
    handleHomeClick,
    handleReelClick,
    handleMessageClick,
    handleNotification,
    unreadNotification,
    messagesMap,
    setMessagesMap,
    setUiMode,
    uiMode,
    togglePopup,
    showSettings,
    setShowSettings,
    setMessages,
    incomingCall,
    setIncomingCall,
    callMode,
    setCallMode,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    meetingData,
    setMeetingData,
    setShow,
    jobProfile,
    videoCount,
    handleVideoClick,
    reelUsers,
    openUserReels,
    sending,
    setSending,
    closeViewer,
    nextReel,
    previousReel,
    selectedReel,
    selectedUser,
    markReelViewed,
    open,
    setOpen,
    openReport,
    setOpenReport,
    showImagePicker,
    setShowImagePicker,
    messageOpenShare,
    setMessageOpenShare,
    shares,
    setShares,
    setMyReels,
    setReelUsers,
    selectedReelIndex,
    selectedUserIndex,
    setMediaIndex,
    mediaIndex,
    setProgress,
    progress,
    setMessage,
    message,
    setReaction,
    reaction,
    setShowOptions,
    showOptions,
    handleReelCreated,
    fetchChats,
    loadingChats,
    handlePostCreated,
}) {
    const navigation = useNavigation();
    const route = useRoute();
    const homepage = route.name;

    const { isLoggedin, user } = useAuth();

    const {
        applicationCount,
        markApplicationsAsRead,
    } = useApplicationNotification();

    const [menu, setMenu] = useState(false);
    const [showProfileRequiredModal, setShowProfileRequiredModal] = useState(false);
    const [showApp, setShowApp] = useState(false);
    const [showCreatePost, setShowCreatePost] = useState(false);
    const [showAppDownload, setShowAppDownload] = useState(false);
    const [seeMoreApps, setSeeMoreApps] = useState(false);
    const [reelVideos, setReelVideos] = useState([]);
    const [reelsLoading, setReelsLoading] = useState(true);

    const dashboardLink =
        user?.role === "admin" ? "AdminDashboard" : "StudentDashboard";

    const filteredLinks = useMemo(() => {
        return linkList.filter((item) => {
            if (
                item.admin_choice &&
                item.admin_choice !== user?.admin_choice
            ) {
                return false;
            }

            return true;
        });
    }, [user?.admin_choice]);

    useEffect(() => {
        let mounted = true;

        const fetchReelVideos = async () => {
            try {
                const response = await api.get("/api/reels-get");

                const reels = Array.isArray(response.data?.posts)
                    ? response.data.posts.filter(
                        (reel) => reel?.post_type === "reel"
                    )
                    : [];

                if (mounted) {
                    setReelVideos(reels);
                }
            } catch (error) {
                console.error(
                    "REEL LOAD ERROR:",
                    error.response?.data || error
                );
            } finally {
                if (mounted) {
                    setReelsLoading(false);
                }
            }
        };

        fetchReelVideos();

        return () => {
            mounted = false;
        };
    }, []);

    const navigateTo = (screen, params) => {
        setMenu(false);
        navigation.navigate(screen, params);
    };

    const goToProfileDashboard = () => {
        navigation.navigate(dashboardLink);
        setMenu(false);
    };

    const handleMenuToggle = () => {
        setMenu((prev) => !prev);
    };

    const handleReels = () => {
        if (reelsLoading) return;

        if (!reelVideos.length) {
            Alert.alert("Reels", "No reels available.");
            return;
        }

        const firstUnviewedReel = reelVideos.find(
            (reel) =>
                reel?.has_viewed === false ||
                reel?.viewed === false
        );

        const reelToOpen = firstUnviewedReel || reelVideos[0];

        navigation.navigate("ReelVideo", {
            id: reelToOpen.id,
        });

        handleReelClick?.();
        togglePopup?.();
    };

    const openJobSection = () => {
        if (!jobProfile) {
            setShow(true);
            setMenu(false);
            return;
        }

        if (jobProfile.type === "creator") {
            setShowJobCreate(true);
            setMenu(false);
            return;
        }

        navigateTo("JobFinder");
    };

    const openApplications = async () => {
        setMenu(false);

        if (jobProfile?.type) {
            await markApplicationsAsRead();
            navigation.navigate(
                jobProfile.type === "creator"
                    ? "JobCreatorApplications"
                    : "JobFinderApplications"
            );
        }
    };

    const handleLinkPress = (list) => {
        if (list.toggle) {
            setShowAdvertisement(true);
            setMenu(false);
            return;
        }

        if (list.id === 5) {
            handleVideoClick?.();
        }

        if (list.link) {
            navigateTo(list.screen || list.link);
        }
    };

    const initials = `${user?.first_name?.[0] || ""}${user?.last_name?.[0] || ""}`;

    const showApplicationCount =
        jobProfile?.type === "creator" && applicationCount > 0;

    return (
        <>
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#ffffff"
            />

            {/* Main Header */}
            <View className="bg-white border-b border-gray-200 shadow-sm z-40">
                {/* Mobile Brand Row */}
                <View className="sm:hidden flex-row items-center justify-between px-3 py-2">
                    <TouchableOpacity
                        onPress={() => navigation.navigate("Home")}
                    >
                        <Text className="text-2xl font-bold italic text-gray-900">
                            An-Nuvia
                        </Text>
                    </TouchableOpacity>

                    <View className="flex-row items-center gap-3">
                        <SearchUser />

                        <TouchableOpacity
                            onPress={() => setShowCreatePost(true)}
                        >
                            <Ionicons
                                name="add-circle-outline"
                                size={27}
                                color="#111827"
                            />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Navigation Row */}
                <View className="flex-row items-center justify-between px-2 py-2">
                    {/* Desktop Logo */}
                    <View className="hidden sm:flex flex-row items-center">
                        <TouchableOpacity
                            onPress={() => navigation.navigate("Home")}
                        >
                            <Image
                                source={require("../../public/images/favicon.png")}
                                className="w-24 h-12"
                                resizeMode="contain"
                            />
                        </TouchableOpacity>

                        <View className="ml-4">
                            <SearchUser />
                        </View>
                    </View>

                    {/* Main Navigation */}
                    <View className="flex-1 flex-row items-center justify-around">
                        <HeaderButton
                            icon="home-outline"
                            label="Home"
                            active={homepage === "Home" && !messageOpen}
                            count={homeCount}
                            onPress={() => {
                                togglePopup?.();
                                handleHomeClick?.();
                                navigation.navigate("Home");
                            }}
                        />

                        <HeaderButton
                            icon="people-outline"
                            label="Friend"
                            active={homepage === "Friend" && !messageOpen}
                            count={friendCount}
                            onPress={() => {
                                togglePopup?.();
                                handleFriendClick?.();
                                navigation.navigate("Friend");
                            }}
                        />

                        <HeaderButton
                            icon="chatbubble-ellipses-outline"
                            label="Message"
                            active={messageOpen}
                            count={unreadCount}
                            onPress={() => {
                                handleMessageOpenHeader?.();
                                handleMessageClick?.();
                                togglePopup?.();
                            }}
                        />

                        <HeaderButton
                            icon="play-square-outline"
                            label="Reels"
                            active={homepage === "ReelVideo" && !messageOpen}
                            count={reelCount}
                            onPress={handleReels}
                        />

                        <HeaderButton
                            icon="notifications-outline"
                            label="Alerts"
                            active={homepage === "Notifications" && !messageOpen}
                            count={unreadNotification}
                            onPress={() => {
                                togglePopup?.();
                                handleNotification?.();
                                navigation.navigate("Notifications");
                            }}
                        />

                        <HeaderButton
                            icon="storefront-outline"
                            label="Market"
                            active={homepage === "OnlineSale" && !messageOpen}
                            onPress={() => {
                                togglePopup?.();
                                navigation.navigate("OnlineSale");
                            }}
                            compact
                        />
                    </View>

                    {/* Right Side */}
                    <View className="flex-row items-center gap-3">
                        {/* Applications */}
                        {jobProfile?.type && (
                            <TouchableOpacity
                                onPress={openApplications}
                                className="hidden lg:flex items-center"
                            >
                                <View className="relative">
                                    <Ionicons
                                        name={
                                            jobProfile.type === "creator"
                                                ? "clipboard-outline"
                                                : "git-network-outline"
                                        }
                                        size={23}
                                        color="#4b5563"
                                    />

                                    {showApplicationCount && (
                                        <View className="absolute -top-2 -right-3 bg-red-500 rounded-full min-w-[18px] h-[18px] items-center justify-center px-1">
                                            <Text className="text-white text-[9px] font-bold">
                                                {applicationCount > 99
                                                    ? "99+"
                                                    : applicationCount}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <Text className="text-gray-600 text-[10px] mt-1">
                                    Application
                                </Text>
                            </TouchableOpacity>
                        )}

                        {!jobProfile?.type && (
                            <TouchableOpacity
                                onPress={() => setShowProfileRequiredModal(true)}
                                className="hidden lg:flex items-center"
                            >
                                <Ionicons
                                    name="git-network-outline"
                                    size={23}
                                    color="#4b5563"
                                />
                                <Text className="text-gray-600 text-[10px] mt-1">
                                    Application
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* App Information */}
                        <TouchableOpacity
                            onPress={() => setShowApp(true)}
                            className="hidden lg:flex items-center"
                        >
                            <Ionicons
                                name="phone-portrait-outline"
                                size={22}
                                color="#4b5563"
                            />
                            <Text className="text-gray-600 text-[10px] mt-1">
                                App
                            </Text>
                        </TouchableOpacity>

                        {/* User Menu */}
                        <TouchableOpacity
                            onPress={goToProfileDashboard}
                            className="bg-gray-800 w-10 h-10 rounded-full items-center justify-center"
                        >
                            <Text className="text-white font-bold text-base uppercase">
                                {initials}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleMenuToggle}
                            className="lg:hidden"
                        >
                            <Ionicons
                                name="menu"
                                size={27}
                                color="#111827"
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </View>

            {/* Mobile Menu */}
            <Modal
                visible={menu}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setMenu(false)}
            >
                <View className="flex-1 bg-white dark:bg-gray-950">
                    <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-800">
                        <TouchableOpacity
                            onPress={() => setMenu(false)}
                            className="flex-row items-center gap-2"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={23}
                                color="#2563eb"
                            />
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Menu
                            </Text>
                        </TouchableOpacity>

                        <SearchUser />
                    </View>

                    {/* User Dashboard Card */}
                    <View className="mx-4 mt-3 bg-gray-900 rounded-xl p-4 flex-row items-center">
                        <TouchableOpacity
                            onPress={goToProfileDashboard}
                            className="w-14 h-14 rounded-full bg-gray-700 items-center justify-center"
                        >
                            <Text className="text-white text-xl font-bold">
                                {initials}
                            </Text>
                        </TouchableOpacity>

                        <View className="flex-1 ml-3">
                            <Text className="text-white text-base font-bold uppercase">
                                {user?.first_name} • {user?.last_name}
                            </Text>

                            <TouchableOpacity
                                onPress={goToProfileDashboard}
                                className="flex-row items-center mt-2"
                            >
                                <Ionicons
                                    name="grid-outline"
                                    size={17}
                                    color="white"
                                />
                                <Text className="text-white ml-2 font-semibold">
                                    Dashboard
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{ padding: 14 }}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Job Card */}
                        <View className="flex-row flex-wrap gap-3">
                            <View className="w-[48%]">
                                <MenuCard onPress={openJobSection}>
                                    <Ionicons
                                        name={
                                            !jobProfile
                                                ? "briefcase-outline"
                                                : jobProfile.type === "creator"
                                                    ? "add-circle-outline"
                                                    : "search-outline"
                                        }
                                        size={27}
                                        color="#2563eb"
                                    />

                                    <Text className="text-center text-gray-900 dark:text-white font-semibold mt-2 text-sm">
                                        {!jobProfile
                                            ? "Post / Find Halal Job"
                                            : jobProfile.type === "creator"
                                                ? "Post Job"
                                                : "Find Job"}
                                    </Text>
                                </MenuCard>
                            </View>

                            {/* Application Card */}
                            {jobProfile && (
                                <View className="w-[48%]">
                                    <MenuCard onPress={openApplications}>
                                        <View>
                                            <Ionicons
                                                name={
                                                    jobProfile.type === "creator"
                                                        ? "clipboard-outline"
                                                        : "git-network-outline"
                                                }
                                                size={27}
                                                color="#2563eb"
                                            />

                                            {showApplicationCount && (
                                                <View className="absolute -top-2 -right-3 bg-red-500 rounded-full min-w-[18px] h-[18px] items-center justify-center px-1">
                                                    <Text className="text-white text-[9px] font-bold">
                                                        {applicationCount > 99
                                                            ? "99+"
                                                            : applicationCount}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>

                                        <Text className="text-gray-900 dark:text-white font-semibold mt-2 text-sm">
                                            Application
                                        </Text>
                                    </MenuCard>
                                </View>
                            )}

                            {/* Other Menu Items */}
                            {filteredLinks.map((list) => {
                                if (list.appSite) {
                                    return (
                                        <View
                                            key={list.id}
                                            className="w-[48%]"
                                        >
                                            <MenuCard
                                                onPress={() => {
                                                    setShowApp(true);
                                                    setMenu(false);
                                                }}
                                            >
                                                <Ionicons
                                                    name="apps-outline"
                                                    size={27}
                                                    color="#2563eb"
                                                />
                                                <Text className="text-gray-900 dark:text-white font-semibold mt-2 text-sm text-center">
                                                    {list.name}
                                                </Text>
                                            </MenuCard>
                                        </View>
                                    );
                                }

                                if (list.id === 7) {
                                    return (
                                        <View
                                            key={list.id}
                                            className="w-[48%]"
                                        >
                                            <MenuCard
                                                onPress={() =>
                                                    setShowAppDownload((prev) => !prev)
                                                }
                                            >
                                                <Ionicons
                                                    name="download-outline"
                                                    size={27}
                                                    color="#2563eb"
                                                />
                                                <Text className="text-gray-900 dark:text-white font-semibold mt-2 text-sm text-center">
                                                    {list.name}
                                                </Text>
                                                <Ionicons
                                                    name={
                                                        showAppDownload
                                                            ? "chevron-up"
                                                            : "chevron-down"
                                                    }
                                                    size={18}
                                                    color="#6b7280"
                                                />
                                            </MenuCard>
                                        </View>
                                    );
                                }

                                return (
                                    <View
                                        key={list.id}
                                        className="w-[48%]"
                                    >
                                        <MenuCard
                                            onPress={() => handleLinkPress(list)}
                                        >
                                            <Ionicons
                                                name={
                                                    list.id === 5
                                                        ? "videocam-outline"
                                                        : "apps-outline"
                                                }
                                                size={27}
                                                color="#2563eb"
                                            />

                                            {list.id === 5 && videoCount > 0 && (
                                                <View className="absolute top-2 right-8 bg-red-500 rounded-full px-2 py-0.5">
                                                    <Text className="text-white text-[9px] font-bold">
                                                        {videoCount > 15 ? "15+" : videoCount}
                                                    </Text>
                                                </View>
                                            )}

                                            <Text className="text-gray-900 dark:text-white font-semibold mt-2 text-sm text-center">
                                                {list.name}
                                            </Text>
                                        </MenuCard>
                                    </View>
                                );
                            })}
                        </View>

                        {/* Islamic App Downloads */}
                        {showAppDownload && (
                            <View className="mt-5 border border-green-400 rounded-xl p-4">
                                <View className="flex-row justify-between items-center mb-4">
                                    <Text className="text-gray-900 dark:text-white font-bold text-lg">
                                        Applications
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() => setShowAppDownload(false)}
                                    >
                                        <Ionicons
                                            name="close"
                                            size={22}
                                            color="#6b7280"
                                        />
                                    </TouchableOpacity>
                                </View>

                                <View className="flex-row flex-wrap gap-3">
                                    {(seeMoreApps
                                        ? islamicApps
                                        : islamicApps.slice(0, 6)
                                    ).map((app) => (
                                        <TouchableOpacity
                                            key={app.id}
                                            activeOpacity={0.7}
                                            className="w-[48%] border border-gray-200 dark:border-gray-700 rounded-xl p-4 items-center"
                                        >
                                            <Ionicons
                                                name="apps-outline"
                                                size={30}
                                                color="#2563eb"
                                            />

                                            <Text className="text-gray-900 dark:text-white text-sm font-semibold mt-2 text-center">
                                                {app.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    onPress={() => setSeeMoreApps((prev) => !prev)}
                                    className="bg-blue-600 rounded-full self-center px-6 py-2 mt-5"
                                >
                                    <Text className="text-white font-semibold">
                                        {seeMoreApps ? "See Less" : "See More"}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </Modal>

            {/* Chat */}
            <ChatPage
                fetchChats={fetchChats}
                loadingChats={loadingChats}
                chats={chats}
                handleReelCreated={handleReelCreated}
                setChats={setChats}
                activeChat={activeChat}
                setActiveChat={setActiveChat}
                messagesMap={messagesMap}
                setMessagesMap={setMessagesMap}
                setUiMode={setUiMode}
                uiMode={uiMode}
                togglePopup={togglePopup}
                showSettings={showSettings}
                setShowSettings={setShowSettings}
                setMessages={setMessages}
                setCallMode={setCallMode}
                callMode={callMode}
                setIncomingCall={setIncomingCall}
                incomingCall={incomingCall}
                setMeetingData={setMeetingData}
                meetingData={meetingData}
                openUserReels={openUserReels}
                reelUsers={reelUsers}
            />

            {/* Create Advertisement */}
            {showAdvertisement && (
                <CreateAdvertisementModal
                    onClose={() => setShowAdvertisement(false)}
                    isOpen={showAdvertisement}
                />
            )}

            {/* Create Job */}
            <CreateJobModal
                open={showJobCreate}
                onClose={() => setShowJobCreate(false)}
            />

            {/* Create Post */}
            <Modal
                visible={showCreatePost}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCreatePost(false)}
            >
                <View className="flex-1 bg-black/70 justify-center p-3">
                    <View className="flex-1 justify-center">
                        <CreatePostHome
                            handlePostCreated={handlePostCreated}
                            onClose={() => setShowCreatePost(false)}
                        />
                    </View>
                </View>
            </Modal>

            {/* Reel Viewer */}
            {selectedReel && selectedUser?.user && (
                <ReelViewerModal
                    chats={chats}
                    user={selectedUser.user}
                    reel={selectedReel}
                    reelIndex={selectedReelIndex}
                    totalReels={selectedUser.reels?.length || 0}
                    onClose={closeViewer}
                    onNext={nextReel}
                    onPrevious={previousReel}
                    showOptions={showOptions}
                    setShowOptions={setShowOptions}
                    message={message}
                    setMessage={setMessage}
                    sending={sending}
                    setSending={setSending}
                    reaction={reaction}
                    setReelUsers={setReelUsers}
                    setMyReels={setMyReels}
                    setReaction={setReaction}
                    currentUserIndex={selectedUserIndex}
                    reelUsers={reelUsers}
                    currentUser={user}
                    selectedReel={selectedReel}
                    mediaIndex={mediaIndex}
                    setMediaIndex={setMediaIndex}
                    progress={progress}
                    setProgress={setProgress}
                    nextReel={nextReel}
                    markReelViewed={markReelViewed}
                    open={open}
                    setOpen={setOpen}
                    showImagePicker={showImagePicker}
                    setShowImagePicker={setShowImagePicker}
                    messageOpenShare={messageOpenShare}
                    setMessageOpenShare={setMessageOpenShare}
                    openReport={openReport}
                    setOpenReport={setOpenReport}
                    shares={shares}
                    setShares={setShares}
                />
            )}

            {/* App Information Modal */}
            <HeaderModal
                visible={showApp}
                onClose={() => setShowApp(false)}
            >
                <View className="p-6">
                    <TouchableOpacity
                        onPress={() => setShowApp(false)}
                        className="absolute right-4 top-4 z-10 w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                    >
                        <Ionicons
                            name="close"
                            size={21}
                            color="#374151"
                        />
                    </TouchableOpacity>

                    <View className="items-center mt-5">
                        <View className="w-20 h-20 rounded-2xl bg-blue-100 items-center justify-center">
                            <Ionicons
                                name="phone-portrait-outline"
                                size={42}
                                color="#2563eb"
                            />
                        </View>
                    </View>

                    <Text className="text-xl font-bold text-center mt-5 italic text-gray-900">
                        An-Nuvia App
                    </Text>

                    <Text className="text-gray-600 text-center mt-3 leading-6">
                        Our mobile application is currently under development.
                        It is not available for download yet, but we are working
                        hard to make it available soon.
                    </Text>

                    <Text className="text-gray-600 text-center mt-3">
                        We will let you know when the application is ready.
                    </Text>

                    <View className="mt-6 bg-gray-200 rounded-xl py-3 flex-row items-center justify-center">
                        <Ionicons
                            name="download-outline"
                            size={19}
                            color="#6b7280"
                        />
                        <Text className="text-gray-500 font-semibold ml-2">
                            Get App
                        </Text>
                    </View>
                </View>
            </HeaderModal>

            {/* Profile Required Modal */}
            <HeaderModal
                visible={showProfileRequiredModal}
                onClose={() => setShowProfileRequiredModal(false)}
            >
                <View className="p-6">
                    <View className="items-center">
                        <Ionicons
                            name="alert-circle-outline"
                            size={55}
                            color="#ef4444"
                        />
                    </View>

                    <Text className="text-xl font-bold text-center mt-4 text-gray-900">
                        Profile Required
                    </Text>

                    <Text className="text-gray-600 text-center mt-3 leading-6">
                        You have not created a Job Profile yet. Please create
                        your profile before accessing job applications.
                    </Text>

                    <View className="flex-row justify-center gap-3 mt-6">
                        <TouchableOpacity
                            onPress={() => setShowProfileRequiredModal(false)}
                            className="px-5 py-3 rounded-lg border border-gray-300"
                        >
                            <Text className="text-gray-700 font-semibold">
                                Cancel
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => {
                                setShowProfileRequiredModal(false);
                                setShow(true);
                            }}
                            className="px-5 py-3 rounded-lg bg-blue-600"
                        >
                            <Text className="text-white font-semibold">
                                Create Profile
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </HeaderModal>
        </>
    );
}

export default SingleHeader;
