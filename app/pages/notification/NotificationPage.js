
import React, {
    useState,
    useEffect,
    useRef,
    useCallback,
} from "react";

import {
    View,
    Text,
    ScrollView,
    Image,
    TouchableOpacity,
    Pressable,
    Animated,
    Linking,
} from "react-native";

import { useNavigation } from "@react-navigation/native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(relativeTime);
dayjs.extend(utc);
dayjs.extend(timezone);

// Change these names to match your registered React Navigation screens.
const notificationRoutes = {
    "/home": "Home",
    "/notifications": "Notifications",
    "/job-finder": "JobFinder",
    "/online-sale": "OnlineSale",
    "/get-mentor": "GetMentor",
    "/cart": "Cart",
    "/wishlist": "Wishlist",
    "/video": "ReelVideo",
    "/post/video": "ReelVideo",
};

const NotificationPage = ({
    handleMessageOpen,
    loading = false,
    setNotifications,
    notifications = [],
}) => {
    const navigation = useNavigation();

    const [visibleCount, setVisibleCount] = useState(10);

    // Popup notification state
    const [popupNotification, setPopupNotification] = useState(null);

    const slideAnimation = useRef(
        new Animated.Value(-180)
    ).current;

    const popupTimer = useRef(null);
    const previousNotificationIds = useRef(null);

    // Always normalize notification data
    const notificationList = Array.isArray(notifications)
        ? notifications
        : Array.isArray(notifications?.notifications)
            ? notifications.notifications
            : [];

    // ---------------------------------------
    // Avatar colors
    // ---------------------------------------

    const colors = [
        "#F87171",
        "#60A5FA",
        "#4ADE80",
        "#C084FC",
        "#F472B6",
        "#FACC15",
        "#FB923C",
        "#818CF8",
        "#2DD4BF",
        "#22D3EE",
        "#34D399",
        "#A3E635",
        "#FBBF24",
        "#FB7185",
        "#E879F9",
        "#A78BFA",
        "#38BDF8",
        "#94A3B8",
        "#9CA3AF",
        "#A1A1AA",
        "#A8A29E",
        "#A3A3A3",
        "#EF4444",
        "#3B82F6",
    ];

    const getColor = (value) => {
        if (!value) return "#9CA3AF";

        const str = String(value);

        let hash = 0;

        for (let i = 0; i < str.length; i++) {
            hash = str.charCodeAt(i) + ((hash << 5) - hash);
        }

        return colors[Math.abs(hash) % colors.length];
    };

    // ---------------------------------------
    // Initial
    // ---------------------------------------

    const getInitial = (name) => {
        if (!name) return "?";

        return String(name)
            .trim()
            .charAt(0)
            .toUpperCase();
    };

    // ---------------------------------------
    // Parse notification data
    // ---------------------------------------

    const parseData = (notification) => {
        if (!notification?.data) return {};

        if (
            typeof notification.data === "object" &&
            !Array.isArray(notification.data)
        ) {
            return notification.data;
        }

        if (typeof notification.data === "string") {
            try {
                const parsed = JSON.parse(notification.data);

                return parsed &&
                    typeof parsed === "object" &&
                    !Array.isArray(parsed)
                    ? parsed
                    : {};
            } catch {
                return {};
            }
        }

        return {};
    };

    // ---------------------------------------
    // Get notification name
    // ---------------------------------------

    const getNotificationName = (notification) => {
        const data = parseData(notification);

        if (
            notification.type === "post_reaction" ||
            notification.type === "post_comment"
        ) {
            const users = Array.isArray(data.reactors)
                ? data.reactors
                : Array.isArray(data.commenters)
                    ? data.commenters
                    : [];

            const firstUser = users[0];

            if (!firstUser) {
                return notification.names?.[0] || "User";
            }

            if (typeof firstUser === "object") {
                return (
                    firstUser.name ||
                    firstUser.full_name ||
                    `${firstUser.first_name || ""} ${firstUser.last_name || ""}`.trim() ||
                    "User"
                );
            }

            return String(firstUser);
        }

        if (
            notification.type === "mention" ||
            notification.type === "teacher_suggestion"
        ) {
            return (
                data.mentioned_by ||
                data.teacher_name ||
                notification.names?.[0] ||
                "User"
            );
        }

        if (notification.type === "friend_suggestion") {
            return data.name || notification.names?.[0] || "User";
        }

        if (notification.type === "new_job") {
            return data.company_name || data.title || "Job";
        }

        if (notification.type === "advertisement_visibility_expired") {
            return data.title || notification.names?.[0] || "Advertisement";
        }

        if (notification.type === "product_visibility_expired") {
            return data.name || notification.names?.[0] || "Product";
        }

        if (
            notification.type === "chat_reported" ||
            notification.type === "post_reported" ||
            notification.type === "comment_reported"
        ) {
            return (
                data.name ||
                data.reporter_name ||
                notification.names?.[0] ||
                "User"
            );
        }

        if (
            notification.type === "chat_blocked" ||
            notification.type === "chat_unblocked"
        ) {
            return (
                data.full_name ||
                `${data.first_name || ""} ${data.last_name || ""}`.trim() ||
                notification.names?.[0] ||
                "User"
            );
        }

        return notification.names?.[0] || "User";
    };

    // ---------------------------------------
    // Get avatar
    // ---------------------------------------

    const getAvatar = (notification) => {
        const data = parseData(notification);

        if (data.avatar) return data.avatar;
        if (data.image) return data.image;
        if (data.profile_image) return data.profile_image;

        if (
            notification.type === "post_reaction" ||
            notification.type === "post_comment"
        ) {
            const users = Array.isArray(data.reactors)
                ? data.reactors
                : Array.isArray(data.commenters)
                    ? data.commenters
                    : [];

            const firstUser = users[0];

            if (firstUser && typeof firstUser === "object") {
                return (
                    firstUser.avatar ||
                    firstUser.image ||
                    firstUser.profile_image ||
                    null
                );
            }
        }

        return null;
    };

    // ---------------------------------------
    // Normalize names
    // ---------------------------------------

    const getNames = (notification) => {
        const names = notification?.names;

        if (Array.isArray(names)) {
            return names.filter(Boolean);
        }

        if (typeof names === "string" && names.trim()) {
            return [names];
        }

        return [];
    };

    // ---------------------------------------
    // Render notification message as text
    // ---------------------------------------

    const renderMessage = (notification) => {
        const data = parseData(notification);
        const names = getNames(notification);
        const action = notification?.action || "";

        if (notification.type === "new_job") {
            const companyName =
                data.company_name || names[0] || "A company";

            const title = data.title || "a new job";

            return `${companyName} posted a new job: ${title}`;
        }

        if (notification.type === "advertisement_visibility_expired") {
            const title =
                data.title || names[0] || "Your advertisement";

            return `${title} advertisement visibility has expired`;
        }

        if (notification.type === "product_visibility_expired") {
            const name = data.name || names[0] || "Your product";

            return `${name} product visibility has expired`;
        }

        if (names.length === 0) {
            return action || "You have a new notification.";
        }

        if (names.length === 1) {
            return `${names[0]} ${action}`.trim();
        }

        if (names.length === 2) {
            return `${names[0]} and ${names[1]} ${action}`.trim();
        }

        return `${names[0]} and ${names.length - 1} others ${action}`.trim();
    };

    // ---------------------------------------
    // Format date
    // ---------------------------------------

    const formatDate = (date) => {
        if (!date) return "";

        const parsedDate = dayjs(date);

        if (!parsedDate.isValid()) {
            return String(date);
        }

        return parsedDate.fromNow();
    };

    // ---------------------------------------
    // Dismiss popup
    // ---------------------------------------

    const dismissPopup = useCallback(() => {
        if (popupTimer.current) {
            clearTimeout(popupTimer.current);
            popupTimer.current = null;
        }

        Animated.timing(slideAnimation, {
            toValue: -180,
            duration: 250,
            useNativeDriver: true,
        }).start(() => {
            setPopupNotification(null);
        });
    }, [slideAnimation]);

    // ---------------------------------------
    // Show popup notification
    // ---------------------------------------

    const showPopup = useCallback((notification) => {
        if (!notification) return;

        if (popupTimer.current) {
            clearTimeout(popupTimer.current);
        }

        setPopupNotification(notification);

        slideAnimation.setValue(-180);

        Animated.spring(slideAnimation, {
            toValue: 0,
            useNativeDriver: true,
            tension: 65,
            friction: 10,
        }).start();

        popupTimer.current = setTimeout(() => {
            Animated.timing(slideAnimation, {
                toValue: -180,
                duration: 250,
                useNativeDriver: true,
            }).start(() => {
                setPopupNotification(null);
            });
        }, 5000);
    }, [slideAnimation]);

    // ---------------------------------------
    // Detect incoming notifications
    // ---------------------------------------

    useEffect(() => {
        if (loading) return;

        const currentIds = notificationList.map(
            notification => notification.id
        );

        // Initial load: do not show popups for old notifications.
        if (previousNotificationIds.current === null) {
            previousNotificationIds.current = currentIds;
            return;
        }

        const previousIds = new Set(
            previousNotificationIds.current
        );

        const newNotifications = notificationList.filter(
            notification =>
                notification.id &&
                !previousIds.has(notification.id)
        );

        previousNotificationIds.current = currentIds;

        // Show the newest incoming notification.
        if (newNotifications.length > 0) {
            const newest = newNotifications[0];
            showPopup(newest);
        }
    }, [notificationList, loading, showPopup]);

    // ---------------------------------------
    // Navigate notification
    // ---------------------------------------

    const navigateNotification = (notification) => {
        if (
            notification.type === "chat_blocked" ||
            notification.type === "chat_unblocked"
        ) {
            const data = parseData(notification);

            if (data.other_user_id && handleMessageOpen) {
                handleMessageOpen(data.other_user_id);
            }

            return;
        }

        if (!notification.redirect_url) return;

        let cleanUrl = String(
            notification.redirect_url
        ).trim();

        // External URLs
        if (
            cleanUrl.startsWith("https://") ||
            cleanUrl.startsWith("http://")
        ) {
            Linking.openURL(cleanUrl).catch(console.log);
            return;
        }

        // Normalize internal path
        cleanUrl = cleanUrl.replace(/^\/+/, "/");

        const [path, queryString] = cleanUrl.split("?");

        const screen = notificationRoutes[path.toLowerCase()];

        if (screen) {
            navigation.navigate(screen);
            return;
        }

        // Dynamic application routes
        const userMatch = path.match(/^\/users\/(\d+)$/);

        if (userMatch) {
            navigation.navigate("UserProfile", {
                userId: Number(userMatch[1]),
            });
            return;
        }

        const postMatch = path.match(/^\/posts\/(\d+)$/);

        if (postMatch) {
            navigation.navigate("PostDetails", {
                postId: Number(postMatch[1]),
            });
            return;
        }

        const jobMatch = path.match(/^\/jobs\/(\d+)$/);

        if (jobMatch) {
            navigation.navigate("JobDetails", {
                jobId: Number(jobMatch[1]),
            });
            return;
        }

        console.log(
            "Notification route is not mapped:",
            cleanUrl,
            queryString
        );
    };

    // ---------------------------------------
    // Handle notification click
    // ---------------------------------------

    const handleClick = async (notification) => {
        if (!notification?.id) return;

        dismissPopup();

        // Optimistic update
        setNotifications?.(prev => {
            if (Array.isArray(prev)) {
                return prev.map(item =>
                    item.id === notification.id
                        ? { ...item, read: true }
                        : item
                );
            }

            if (Array.isArray(prev?.notifications)) {
                return {
                    ...prev,
                    notifications: prev.notifications.map(item =>
                        item.id === notification.id
                            ? { ...item, read: true }
                            : item
                    ),
                };
            }

            return prev;
        });

        // Navigate immediately
        navigateNotification(notification);

        // Mark as read in background
        try {
            await api.post(
                `/api/notifications/read/${notification.id}`
            );
        } catch (error) {
            console.error(
                "Could not mark notification as read:",
                error
            );
        }
    };

    // ---------------------------------------
    // Loading skeleton
    // ---------------------------------------

    if (loading) {
        return (
            <ScrollView
                className="flex-1 bg-gray-50"
                contentContainerStyle={{ padding: 16 }}
            >
                <View className="h-8 w-48 rounded-md bg-gray-200 mb-5" />

                {[...Array(6)].map((_, index) => (
                    <View
                        key={index}
                        className="flex-row items-start p-4 rounded-xl border border-gray-200 bg-white mb-3"
                    >
                        <View className="w-12 h-12 rounded-full bg-gray-200 mr-3" />

                        <View className="flex-1 gap-3">
                            <View className="h-4 w-4/5 rounded bg-gray-200" />
                            <View className="h-4 w-3/5 rounded bg-gray-200" />
                            <View className="h-3 w-20 rounded bg-gray-200" />
                        </View>
                    </View>
                ))}
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 bg-gray-50">

            {/* -------------------------------- */}
            {/* POPUP NOTIFICATION BANNER */}
            {/* -------------------------------- */}

            {popupNotification && (
                <Animated.View
                    style={{
                        position: "absolute",
                        top: 8,
                        left: 12,
                        right: 12,
                        zIndex: 9999,
                        elevation: 15,
                        transform: [
                            { translateY: slideAnimation },
                        ],
                    }}
                >
                    <Pressable
                        onPress={() =>
                            handleClick(popupNotification)
                        }
                        className="bg-white rounded-2xl p-4 shadow-2xl border border-gray-200"
                    >

                        <View className="flex-row items-center justify-between mb-3">

                            <View className="flex-row items-center gap-2">

                                <Ionicons
                                    name="notifications"
                                    size={18}
                                    color="#2563EB"
                                />

                                <Text className="text-gray-900 font-bold text-sm">
                                    Al-Islami
                                </Text>

                                <Text className="text-gray-400 text-xs">
                                    • Now
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={dismissPopup}
                                className="p-1"
                            >
                                <Ionicons
                                    name="close"
                                    size={20}
                                    color="#6B7280"
                                />
                            </TouchableOpacity>

                        </View>

                        <View className="flex-row items-center">

                            {(() => {
                                const avatar = getAvatar(popupNotification);
                                const name = getNotificationName(popupNotification);

                                const validImage =
                                    typeof avatar === "string" &&
                                    (
                                        avatar.startsWith("http://") ||
                                        avatar.startsWith("https://")
                                    );

                                return validImage ? (
                                    <Image
                                        source={{ uri: avatar }}
                                        className="w-12 h-12 rounded-full mr-3"
                                    />
                                ) : (
                                    <View
                                        style={{
                                            backgroundColor: getColor(name),
                                        }}
                                        className="w-12 h-12 rounded-full mr-3 items-center justify-center"
                                    >
                                        <Text className="text-white font-bold text-xl">
                                            {getInitial(name)}
                                        </Text>
                                    </View>
                                );
                            })()}

                            <View className="flex-1">

                                <Text className="font-bold text-gray-900 text-sm">
                                    {getNotificationName(popupNotification)}
                                </Text>

                                <Text
                                    numberOfLines={2}
                                    className="text-gray-600 text-sm mt-1"
                                >
                                    {renderMessage(popupNotification)}
                                </Text>

                            </View>

                        </View>

                        <Text className="text-blue-600 text-xs font-semibold mt-3">
                            Tap to view notification
                        </Text>

                    </Pressable>
                </Animated.View>
            )}

            {/* -------------------------------- */}
            {/* EMPTY STATE */}
            {/* -------------------------------- */}

            {notificationList.length === 0 ? (
                <View className="flex-1 items-center justify-center p-6">

                    <Ionicons
                        name="notifications-off-outline"
                        size={65}
                        color="#9CA3AF"
                    />

                    <Text className="text-xl font-bold text-gray-700 mt-4">
                        No Notifications
                    </Text>

                    <Text className="text-gray-500 mt-2 text-center">
                        You're all caught up. New notifications will appear here.
                    </Text>

                </View>
            ) : (

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        padding: 16,
                        paddingBottom: 40,
                    }}
                >

                    {/* HEADER */}
                    <Text className="text-2xl font-bold text-gray-900 mb-5">
                        Notifications
                    </Text>

                    {/* NOTIFICATION LIST */}
                    {notificationList
                        .slice(0, visibleCount)
                        .map(notification => {

                            const avatar = getAvatar(notification);

                            const notificationName =
                                getNotificationName(notification);

                            const isImage =
                                typeof avatar === "string" &&
                                (
                                    avatar.startsWith("http://") ||
                                    avatar.startsWith("https://")
                                );

                            const avatarColor =
                                getColor(notificationName);

                            return (
                                <TouchableOpacity
                                    key={notification.id}
                                    activeOpacity={0.75}
                                    onPress={() =>
                                        handleClick(notification)
                                    }
                                    className={`flex-row items-start p-4 rounded-xl mb-3 border ${
                                        notification.read
                                            ? "bg-white border-green-200"
                                            : "bg-blue-50 border-blue-600 border-2"
                                    }`}
                                >

                                    {/* AVATAR */}
                                    <View className="mr-3">

                                        {isImage ? (
                                            <Image
                                                source={{ uri: avatar }}
                                                className="w-12 h-12 rounded-full"
                                            />
                                        ) : (
                                            <View
                                                style={{
                                                    backgroundColor: avatarColor,
                                                }}
                                                className="w-12 h-12 rounded-full items-center justify-center"
                                            >
                                                <Text className="text-white font-semibold text-xl">
                                                    {getInitial(notificationName)}
                                                </Text>
                                            </View>
                                        )}

                                    </View>

                                    {/* CONTENT */}
                                    <View className="flex-1">

                                        <Text className="text-sm text-gray-800 leading-5">
                                            {renderMessage(notification)}
                                        </Text>

                                        <Text className="text-xs text-gray-500 mt-2">
                                            {formatDate(notification.created_at)}
                                        </Text>

                                    </View>

                                    {/* UNREAD INDICATOR */}
                                    {!notification.read && (
                                        <View className="w-3 h-3 bg-blue-600 rounded-full mt-2 ml-3" />
                                    )}

                                </TouchableOpacity>
                            );
                        })}

                    {/* READ MORE */}
                    {visibleCount < notificationList.length && (
                        <TouchableOpacity
                            onPress={() =>
                                setVisibleCount(prev => prev + 10)
                            }
                            className="bg-blue-600 rounded-full py-3 px-6 self-center mt-4"
                        >
                            <Text className="text-white font-bold">
                                Read More Notifications
                            </Text>
                        </TouchableOpacity>
                    )}

                </ScrollView>
            )}

        </View>
    );
};

export default NotificationPage;
