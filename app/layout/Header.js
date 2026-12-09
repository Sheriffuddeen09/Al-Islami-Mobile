
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    Alert,
    Linking,
    StatusBar,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
    Feather,
} from "@expo/vector-icons";

import { useNavigation, useRoute } from "@react-navigation/native";

import { useAuth } from "./AuthProvider";

import { linkList, islamicApps } from "../pages/homepageComponent/LinkDataHeader";

import SearchUser from "./SearchUser";
import ChatPage from "../chat/chatbox/Chatpage";
import CreateAdvertisementModal from "../advertisement/CreateAdvertisementModal";
import CreateJobModal from "../job/CreateJobModal";
import ReelViewerModal from "../pages/reel/ReelViewerModal";

import api from "../Api/axios";
import useApplicationNotification from "../job/useApplicationNotification";


const API_URL = "http://127.0.0.1:8000";


export default function Navbar({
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
    handleVideoClick,
    videoCount,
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
    loadingChats,
    fetchChats,
}) {
    const navigation = useNavigation();
    const route = useRoute();

    const { user, isLoggedin } = useAuth();

    const [menu, setMenu] = useState(false);
    const [showProfileRequiredModal, setShowProfileRequiredModal] = useState(false);
    const [showApp, setShowApp] = useState(false);
    const [showAppDownload, setShowAppDownload] = useState(false);
    const [seeMoreApps, setSeeMoreApps] = useState(false);

    const [reelVideos, setReelVideos] = useState([]);
    const [reelsLoading, setReelsLoading] = useState(true);

    const {
        applicationCount,
        markApplicationsAsRead,
    } = useApplicationNotification();


    // --------------------------------------------------
    // Navigation helper
    // --------------------------------------------------

    const navigateTo = (path) => {
        setMenu(false);

        if (!path) return;

        const routes = {
            "/": "Home",
            "/friend": "Friend",
            "/notifications": "Notifications",
            "/online-sale": "OnlineSale",
            "/admin/dashboard": "AdminDashboard",
            "/student/dashboard": "StudentDashboard",
            "/job-finder": "JobFinder",
            "/applicate/job-create": "JobCreatorApplications",
            "/applicate/job-finder": "JobFinderApplications",
        };

        // Reel route
        if (path.startsWith("/reel/video/")) {
            const id = path.split("/").pop();

            navigation.navigate("ReelVideo", {
                id,
            });

            return;
        }

        const screenName = routes[path];

        if (screenName) {
            navigation.navigate(screenName);
        } else {
            // Add additional paths to the routes object
            console.warn("No React Navigation screen configured for:", path);
        }
    };


    // --------------------------------------------------
    // Fetch reels
    // --------------------------------------------------

    useEffect(() => {
        let mounted = true;

        const fetchReelVideos = async () => {
            try {
                const response = await api.get("/api/reels-get");

                const reels = Array.isArray(response.data?.posts)
                    ? response.data.posts.filter(
                        reel => reel?.post_type === "reel"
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


    // --------------------------------------------------
    // Filter header links
    // --------------------------------------------------

    const filteredLinks = linkList.filter(item => {
        if (
            item.admin_choice &&
            item.admin_choice !== user?.admin_choice
        ) {
            return false;
        }

        return true;
    });


    const currentRoute = route.name;

    const dashboardScreen =
        user?.role === "admin"
            ? "AdminDashboard"
            : "StudentDashboard";


    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    const toggleMenu = () => {
        setMenu(previous => !previous);
    };

    const openDashboard = () => {
        setMenu(false);
        navigation.navigate(dashboardScreen);
    };

    const handleOpenMessages = () => {
        handleMessageOpenHeader?.();
        handleMessageClick?.();
        togglePopup?.();
    };

    const handleOpenHome = () => {
        handleHomeClick?.();
        togglePopup?.();
        navigateTo("/");
    };

    const handleOpenFriends = () => {
        handleFriendClick?.();
        togglePopup?.();
        navigateTo("/friend");
    };

    const handleOpenNotifications = () => {
        handleNotification?.();
        togglePopup?.();
        navigateTo("/notifications");
    };

    const handleOpenReels = () => {
        if (reelsLoading) return;

        if (!reelVideos.length) {
            Alert.alert("Reels", "No reels available.");
            return;
        }

        const firstUnviewedReel = reelVideos.find(
            reel =>
                reel?.has_viewed === false ||
                reel?.viewed === false
        );

        const reelToOpen = firstUnviewedReel || reelVideos[0];

        handleReelClick?.();
        togglePopup?.();

        navigation.navigate("ReelVideo", {
            id: reelToOpen.id,
        });
    };

    const handleJobAction = () => {
        if (!jobProfile) {
            setShow?.(true);
            setMenu(false);
            return;
        }

        if (jobProfile.type === "creator") {
            setShowJobCreate(true);
            setMenu(false);
            return;
        }

        navigateTo("/job-finder");
    };

    const handleApplicationNavigation = async () => {
        await markApplicationsAsRead?.();

        if (jobProfile?.type === "creator") {
            navigateTo("/applicate/job-create");
        } else {
            navigateTo("/applicate/job-finder");
        }
    };

    const handleLinkAction = (item) => {
        if (item.toggle) {
            setShowAdvertisement(true);
            setMenu(false);
            return;
        }

        if (item.id === 5) {
            handleVideoClick?.();
            navigateTo(item.link);
            return;
        }

        navigateTo(item.link);
    };


    // --------------------------------------------------
    // Badge component
    // --------------------------------------------------

    const Badge = ({ count, max = 99 }) => {
        if (!count || count <= 0) return null;

        return (
            <View className="absolute -top-2 -right-3 min-w-[19px] h-[19px] px-1 rounded-full bg-red-500 items-center justify-center border-2 border-white">
                <Text className="text-white text-[9px] font-bold">
                    {count > max ? `${max}+` : count}
                </Text>
            </View>
        );
    };


    // --------------------------------------------------
    // Header navigation item
    // --------------------------------------------------

    const NavItem = ({
        icon,
        label,
        count,
        active,
        onPress,
    }) => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            className="flex-1 items-center justify-center py-2"
        >
            <View className="relative items-center justify-center">
                {icon}

                <Badge count={count} max={15} />
            </View>

            <Text
                numberOfLines={1}
                className={`text-[9px] sm:text-[10px] mt-1 font-semibold ${
                    active ? "text-blue-600" : "text-gray-600"
                }`}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );


    // --------------------------------------------------
    // Profile avatar
    // --------------------------------------------------

    const ProfileAvatar = ({ large = false }) => (
        <TouchableOpacity
            onPress={openDashboard}
            className={`rounded-full bg-gray-800 items-center justify-center ${
                large ? "w-16 h-16" : "w-10 h-10"
            }`}
        >
            <Text
                className={`text-white font-bold uppercase ${
                    large ? "text-2xl" : "text-lg"
                }`}
            >
                {user?.first_name?.[0] || ""}
                {user?.last_name?.[0] || ""}
            </Text>
        </TouchableOpacity>
    );


    // --------------------------------------------------
    // Mobile menu card
    // --------------------------------------------------

    const MenuCard = ({
        icon,
        title,
        onPress,
        badge,
    }) => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.7}
            className="flex-1 min-h-[105px] rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 items-center justify-center"
        >
            <View className="w-11 h-11 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center relative">
                {icon}
                {badge}
            </View>

            <Text className="text-gray-800 dark:text-gray-100 text-center text-xs font-semibold mt-2">
                {title}
            </Text>
        </TouchableOpacity>
    );


    // --------------------------------------------------
    // Link icon renderer
    // --------------------------------------------------

    const renderLinkIcon = (item) => {
        // linkList icons should be Expo vector icon elements
        // or other React Native-compatible components.
        return item.icon || (
            <Ionicons
                name="apps-outline"
                size={23}
                color="#64748b"
            />
        );
    };


    // --------------------------------------------------
    // Main render
    // --------------------------------------------------

    return (
        <View className="z-50">

            <StatusBar
                barStyle="dark-content"
                backgroundColor="#ffffff"
            />

            {/* ================= HEADER ================= */}

            <View className="bg-white border-b border-gray-200 shadow-sm px-2">

                <View className="flex-row items-center justify-between min-h-[62px]">

                    {/* Logo */}

                    <TouchableOpacity
                        onPress={() => navigateTo("/")}
                        className="hidden"
                    >
                        <Image
                            source={require("../../assets/favicon.png")}
                            className="w-24 h-12"
                            resizeMode="contain"
                        />
                    </TouchableOpacity>


                    {/* Main navigation */}

                    <View className="flex-1 flex-row items-center justify-around">

                        <NavItem
                            label="Home"
                            active={currentRoute === "Home" && !messageOpen}
                            count={homeCount}
                            onPress={handleOpenHome}
                            icon={
                                <Ionicons
                                    name="home-outline"
                                    size={22}
                                    color={currentRoute === "Home" ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                        <NavItem
                            label="Friend"
                            active={currentRoute === "Friend" && !messageOpen}
                            count={friendCount}
                            onPress={handleOpenFriends}
                            icon={
                                <Ionicons
                                    name="people-outline"
                                    size={22}
                                    color={currentRoute === "Friend" ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                        <NavItem
                            label="Message"
                            active={messageOpen}
                            count={unreadCount}
                            onPress={handleOpenMessages}
                            icon={
                                <Ionicons
                                    name="chatbubble-ellipses-outline"
                                    size={22}
                                    color={messageOpen ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                        <NavItem
                            label="Reel"
                            active={currentRoute === "ReelVideo"}
                            count={reelCount}
                            onPress={handleOpenReels}
                            icon={
                                <Ionicons
                                    name="play-circle-outline"
                                    size={23}
                                    color={currentRoute === "ReelVideo" ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                        <NavItem
                            label="Alerts"
                            active={currentRoute === "Notifications"}
                            count={unreadNotification}
                            onPress={handleOpenNotifications}
                            icon={
                                <Ionicons
                                    name="notifications-outline"
                                    size={22}
                                    color={currentRoute === "Notifications" ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                        <NavItem
                            label="Market"
                            active={currentRoute === "OnlineSale"}
                            onPress={() => {
                                togglePopup?.();
                                navigateTo("/online-sale");
                            }}
                            icon={
                                <Ionicons
                                    name="storefront-outline"
                                    size={22}
                                    color={currentRoute === "OnlineSale" ? "#2563eb" : "#4b5563"}
                                />
                            }
                        />

                    </View>


                    {/* Profile and menu */}

                    <View className="flex-row items-center ml-1">

                        <TouchableOpacity
                            onPress={() => setShowApp(true)}
                            className="mr-3 items-center"
                        >
                            <Ionicons
                                name="phone-portrait-outline"
                                size={21}
                                color="#4b5563"
                            />

                            <Text className="text-[9px] text-gray-600 mt-1">
                                App
                            </Text>
                        </TouchableOpacity>

                        {isLoggedin && <ProfileAvatar />}

                        <TouchableOpacity
                            onPress={toggleMenu}
                            className="ml-2 w-10 h-10 rounded-full bg-gray-800 items-center justify-center"
                        >
                            <Ionicons
                                name="menu"
                                size={25}
                                color="#ffffff"
                            />
                        </TouchableOpacity>

                    </View>

                </View>

            </View>


            {/* ================= MOBILE MENU ================= */}

            <Modal
                visible={menu}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setMenu(false)}
            >
                <View className="flex-1 bg-white dark:bg-gray-950 pt-10">

                    {/* Menu header */}

                    <View className="flex-row items-center justify-between px-4 py-3">

                        <TouchableOpacity
                            onPress={() => setMenu(false)}
                            className="flex-row items-center"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={25}
                                color="#64748b"
                            />

                            <Text className="text-lg font-bold text-gray-900 dark:text-white ml-2">
                                Menu
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => setMenu(false)}
                        >
                            <Ionicons
                                name="close"
                                size={27}
                                color="#64748b"
                            />
                        </TouchableOpacity>

                    </View>


                    {/* Search */}

                    <View className="px-4 mb-3">
                        <SearchUser />
                    </View>


                    {/* User profile */}

                    {isLoggedin && (
                        <TouchableOpacity
                            onPress={openDashboard}
                            className="mx-4 bg-gray-900 rounded-xl p-4 flex-row items-center"
                        >
                            <ProfileAvatar large />

                            <View className="ml-3 flex-1">
                                <Text className="text-white font-bold text-lg uppercase">
                                    {user?.first_name} • {user?.last_name}
                                </Text>

                                <View className="flex-row items-center mt-2">
                                    <Ionicons
                                        name="grid-outline"
                                        size={17}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white text-sm ml-2">
                                        Dashboard
                                    </Text>
                                </View>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color="#ffffff"
                            />
                        </TouchableOpacity>
                    )}


                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{ padding: 14, paddingBottom: 35 }}
                        showsVerticalScrollIndicator={false}
                    >

                        <View className="flex-row flex-wrap">

                            {/* Job profile action */}

                            <View className="w-1/2 p-1.5">
                                <MenuCard
                                    title={
                                        !jobProfile
                                            ? "Post / Find Halal Job"
                                            : jobProfile.type === "creator"
                                                ? "Post Job"
                                                : "Find Job"
                                    }
                                    icon={
                                        <Ionicons
                                            name={
                                                !jobProfile
                                                    ? "briefcase-outline"
                                                    : jobProfile.type === "creator"
                                                        ? "add-circle-outline"
                                                        : "search-outline"
                                            }
                                            size={24}
                                            color="#2563eb"
                                        />
                                    }
                                    onPress={handleJobAction}
                                />
                            </View>


                            {/* Application shortcut */}

                            {jobProfile?.type && (
                                <View className="w-1/2 p-1.5">
                                    <MenuCard
                                        title="Application"
                                        icon={
                                            jobProfile.type === "creator"
                                                ? (
                                                    <Ionicons
                                                        name="clipboard-outline"
                                                        size={24}
                                                        color="#2563eb"
                                                    />
                                                )
                                                : (
                                                    <MaterialCommunityIcons
                                                        name="account-search-outline"
                                                        size={24}
                                                        color="#2563eb"
                                                    />
                                                )
                                        }
                                        badge={
                                            jobProfile.type === "creator" && applicationCount > 0
                                                ? (
                                                    <View className="absolute -top-2 -right-2 bg-red-500 min-w-[19px] h-[19px] rounded-full items-center justify-center px-1">
                                                        <Text className="text-white text-[9px] font-bold">
                                                            {applicationCount > 99 ? "99+" : applicationCount}
                                                        </Text>
                                                    </View>
                                                )
                                                : null
                                        }
                                        onPress={handleApplicationNavigation}
                                    />
                                </View>
                            )}


                            {/* Other menu links */}

                            {filteredLinks.map(item => {

                                // App information
                                if (item.appSite) {
                                    return (
                                        <View
                                            key={item.id}
                                            className="w-1/2 p-1.5"
                                        >
                                            <MenuCard
                                                title={item.name}
                                                icon={renderLinkIcon(item)}
                                                onPress={() => {
                                                    setShowApp(true);
                                                    setMenu(false);
                                                }}
                                            />
                                        </View>
                                    );
                                }


                                // Application downloads
                                if (item.id === 7) {
                                    return (
                                        <View
                                            key={item.id}
                                            className="w-1/2 p-1.5"
                                        >
                                            <MenuCard
                                                title={item.name}
                                                icon={renderLinkIcon(item)}
                                                onPress={() => setShowAppDownload(previous => !previous)}
                                            />
                                        </View>
                                    );
                                }


                                // Other menu items
                                return (
                                    <View
                                        key={item.id}
                                        className="w-1/2 p-1.5"
                                    >
                                        <MenuCard
                                            title={item.name}
                                            icon={renderLinkIcon(item)}
                                            onPress={() => handleLinkAction(item)}
                                            badge={
                                                item.id === 5 && videoCount > 0
                                                    ? (
                                                        <View className="absolute -top-2 -right-2 bg-red-500 min-w-[19px] h-[19px] rounded-full items-center justify-center px-1">
                                                            <Text className="text-white text-[9px] font-bold">
                                                                {videoCount > 15 ? "15+" : videoCount}
                                                            </Text>
                                                        </View>
                                                    )
                                                    : null
                                            }
                                        />
                                    </View>
                                );
                            })}

                        </View>


                        {/* ================= APP DOWNLOADS ================= */}

                        {showAppDownload && (
                            <View className="mt-4 p-4 rounded-xl border border-green-400 bg-white dark:bg-gray-900">

                                <View className="flex-row items-center justify-between mb-4">
                                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                        Applications
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() => setShowAppDownload(false)}
                                    >
                                        <Ionicons
                                            name="close"
                                            size={22}
                                            color="#64748b"
                                        />
                                    </TouchableOpacity>
                                </View>


                                <View className="flex-row flex-wrap">

                                    {(seeMoreApps
                                        ? islamicApps
                                        : islamicApps.slice(0, 6)
                                    ).map(app => (
                                        <TouchableOpacity
                                            key={app.id}
                                            onPress={() => {
                                                // Add app navigation or Linking.openURL here
                                                if (app.url) {
                                                    Linking.openURL(app.url);
                                                }
                                            }}
                                            className="w-1/2 p-2"
                                        >
                                            <View className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 items-center min-h-[100px] justify-center">

                                                <View className="items-center justify-center">
                                                    {app.icon}
                                                </View>

                                                <Text className="text-gray-800 dark:text-gray-100 font-semibold text-center text-xs mt-2">
                                                    {app.name}
                                                </Text>

                                            </View>
                                        </TouchableOpacity>
                                    ))}

                                </View>


                                <TouchableOpacity
                                    onPress={() => setSeeMoreApps(previous => !previous)}
                                    className="mt-4 self-center bg-blue-600 px-6 py-2.5 rounded-full"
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


            {/* ================= CHAT PAGE ================= */}

            <ChatPage
                fetchChats={fetchChats}
                loadingChats={loadingChats}
                handleReelCreated={handleReelCreated}
                chats={chats}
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


            {/* ================= ADVERTISEMENT MODAL ================= */}

            {showAdvertisement && (
                <CreateAdvertisementModal
                    onClose={() => setShowAdvertisement(false)}
                    isOpen={showAdvertisement}
                />
            )}


            {/* ================= REEL VIEWER ================= */}

            {selectedReel && selectedUser && (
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


            {/* ================= CREATE JOB MODAL ================= */}

            <CreateJobModal
                open={showJobCreate}
                onClose={() => setShowJobCreate(false)}
            />


            {/* ================= APP INFORMATION MODAL ================= */}

            <Modal
                visible={showApp}
                transparent
                animationType="fade"
                onRequestClose={() => setShowApp(false)}
            >
                <View className="flex-1 bg-black/60 justify-center items-center px-5">

                    <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">

                        <TouchableOpacity
                            onPress={() => setShowApp(false)}
                            className="self-end w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={22}
                                color="#64748b"
                            />
                        </TouchableOpacity>


                        <View className="items-center mt-2">

                            <View className="w-20 h-20 rounded-2xl bg-blue-100 dark:bg-blue-900/40 items-center justify-center">
                                <Ionicons
                                    name="phone-portrait-outline"
                                    size={42}
                                    color="#2563eb"
                                />
                            </View>

                        </View>


                        <Text className="text-2xl font-bold italic text-center text-gray-900 dark:text-white mt-5">
                            An-Nuvia App
                        </Text>


                        <Text className="text-gray-600 dark:text-gray-300 text-center leading-6 mt-4">
                            Our mobile application is currently under development.
                            It is not available for download yet, but we are working
                            hard to make it available soon.
                        </Text>


                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-3">
                            We will let you know when the application is ready.
                        </Text>


                        <View className="mt-6 bg-gray-200 dark:bg-gray-700 rounded-xl py-3 flex-row justify-center items-center">
                            <Ionicons
                                name="download-outline"
                                size={19}
                                color="#9ca3af"
                            />

                            <Text className="text-gray-500 dark:text-gray-400 font-semibold ml-2">
                                Get App
                            </Text>
                        </View>

                    </View>

                </View>
            </Modal>


            {/* ================= PROFILE REQUIRED MODAL ================= */}

            <Modal
                visible={showProfileRequiredModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowProfileRequiredModal(false)}
            >
                <View className="flex-1 bg-black/50 justify-center items-center px-5">

                    <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">

                        <View className="items-center">
                            <Ionicons
                                name="alert-circle"
                                size={58}
                                color="#ef4444"
                            />
                        </View>


                        <Text className="text-xl font-bold text-center text-gray-900 dark:text-white mt-4">
                            Profile Required
                        </Text>


                        <Text className="text-gray-600 dark:text-gray-300 text-center mt-3 leading-6">
                            You have not created a Job Profile yet.
                            Please create your profile before accessing job applications.
                        </Text>


                        <View className="flex-row justify-center mt-6">

                            <TouchableOpacity
                                onPress={() => setShowProfileRequiredModal(false)}
                                className="px-5 py-3 rounded-lg border border-gray-300 dark:border-gray-600 mr-2"
                            >
                                <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                                    Cancel
                                </Text>
                            </TouchableOpacity>


                            <TouchableOpacity
                                onPress={() => {
                                    setShowProfileRequiredModal(false);
                                    setShow?.(true);
                                }}
                                className="px-5 py-3 rounded-lg bg-blue-600 ml-2"
                            >
                                <Text className="text-white font-semibold">
                                    Create Profile
                                </Text>
                            </TouchableOpacity>

                        </View>

                    </View>

                </View>
            </Modal>

        </View>
    );
}
