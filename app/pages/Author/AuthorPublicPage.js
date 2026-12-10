
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    ImageBackground,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    Linking,
    RefreshControl,
    Pressable,
} from "react-native";

import { useNavigation, useRoute } from "@react-navigation/native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../../Api/axios";

const API_URL = "http://127.0.0.1:8000";
const STORAGE_URL = `${API_URL}/storage`;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getStorageUrl = (path) => {
    if (!path) return null;

    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path;
    }

    return `${STORAGE_URL}/${path.replace(/^\/?storage\//, "").replace(/^\//, "")}`;
};

const showMessage = (message, title = "Al-Islami") => {
    Alert.alert(title, message);
};

const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString("en-NG");
};

// --------------------------------------------------
// REUSABLE EXPANDABLE TEXT
// --------------------------------------------------

function ExpandableText({
    content,
    textClassName = "text-sm leading-7 text-gray-600 dark:text-gray-300",
}) {
    const [expanded, setExpanded] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    useEffect(() => {
        setExpanded(false);
        setHasMore(false);
    }, [content]);

    return (
        <View className="relative">
            {/* Hidden text measures the complete content */}
            <Text
                className={`${textClassName} absolute opacity-0`}
                onTextLayout={(event) => {
                    const lines = event.nativeEvent.lines || [];
                    setHasMore(lines.length > 2);
                }}
                accessible={false}
                pointerEvents="none"
            >
                {content}
            </Text>

            <Text
                className={textClassName}
                numberOfLines={expanded ? undefined : 2}
            >
                {content}
            </Text>

            {hasMore && (
                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setExpanded((previous) => !previous)}
                    className="self-start mt-2"
                >
                    <Text className="font-bold text-green-700 dark:text-green-400 text-sm">
                        {expanded ? "See Less" : "See More"}
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

// --------------------------------------------------
// SECTION HEADING
// --------------------------------------------------

function SectionHeading({
    icon,
    title,
    subtitle,
    color = "amber",
}) {
    const backgrounds = {
        amber: "bg-amber-100 dark:bg-amber-900/30",
        blue: "bg-blue-100 dark:bg-blue-900/30",
        green: "bg-green-100 dark:bg-green-900/30",
    };

    const iconColors = {
        amber: "#b45309",
        blue: "#1d4ed8",
        green: "#15803d",
    };

    return (
        <View className="flex-row items-center gap-3 mb-5">
            <View
                className={`w-11 h-11 rounded-xl items-center justify-center ${backgrounds[color]}`}
            >
                <Ionicons
                    name={icon}
                    size={23}
                    color={iconColors[color]}
                />
            </View>

            <View className="flex-1">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                    {title}
                </Text>

                {!!subtitle && (
                    <Text className="text-xs mt-1 text-gray-500 dark:text-gray-400">
                        {subtitle}
                    </Text>
                )}
            </View>
        </View>
    );
}

// --------------------------------------------------
// AUTHOR PUBLIC PAGE
// --------------------------------------------------

export default function AuthorPublicPage({
    currentUser,
    setMessages,
    setActiveChat,
    togglePopup,
    handleMessageOpen,
}) {
    const navigation = useNavigation();
    const route = useRoute();

    // Pass username when navigating to this screen:
    // navigation.navigate("AuthorPublicPage", { username })

    const username = route.params?.username;

    const [profile, setProfile] = useState(null);
    const [author, setAuthor] = useState(null);

    const [posts, setPosts] = useState([]);
    const [purchaseContents, setPurchaseContents] = useState([]);

    const [visiblePurchaseContents, setVisiblePurchaseContents] = useState(5);
    const [visiblePosts, setVisiblePosts] = useState(5);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [followLoading, setFollowLoading] = useState(false);
    const [isFollowing, setIsFollowing] = useState(false);

    const [loadingMessageId, setLoadingMessageId] = useState(null);

    const currentUserId = Number(currentUser?.id);
    const authorId = Number(author?.id);

    const targetProfile = profile?.currentUser ?? profile;
    const targetUserId = Number(targetProfile?.id);

    const isOwnProfile =
        currentUserId > 0 &&
        authorId > 0 &&
        currentUserId === authorId;

    // --------------------------------------------------
    // LOAD AUTHOR
    // --------------------------------------------------

    const loadAuthor = useCallback(async (isRefresh = false) => {
        if (!username) {
            setLoading(false);
            return;
        }

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const { data } = await api.get(
                `/api/authors/${encodeURIComponent(username)}`
            );

            setProfile(data.profile || null);
            setAuthor(data.author || data.profile?.user || null);

            setPosts(data.posts || []);
            setPurchaseContents(data.purchase_contents || []);

            setVisiblePosts(5);
            setVisiblePurchaseContents(5);
        } catch (error) {
            console.error(
                "Author page error:",
                error.response?.data || error
            );

            showMessage(
                error.response?.data?.message ||
                "Unable to load this author profile.",
                "Unable to Load Profile"
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [username]);

    useEffect(() => {
        loadAuthor();
    }, [loadAuthor]);

    // --------------------------------------------------
    // LOAD FOLLOWING STATUS
    // --------------------------------------------------

    const loadFollowingStatus = useCallback(async () => {
        if (
            !currentUserId ||
            !authorId ||
            currentUserId === authorId
        ) {
            setIsFollowing(false);
            return;
        }

        try {
            const { data } = await api.get("/api/following/ids");

            const ids = (data.following_ids || []).map(Number);

            setIsFollowing(ids.includes(authorId));
        } catch (error) {
            console.error(
                "Following status error:",
                error.response?.data || error
            );
        }
    }, [currentUserId, authorId]);

    useEffect(() => {
        loadFollowingStatus();
    }, [loadFollowingStatus]);

    // --------------------------------------------------
    // FOLLOW / UNFOLLOW
    // --------------------------------------------------

    const handleFollow = async () => {
        if (!currentUserId) {
            showMessage(
                "Please sign in to follow this author."
            );
            return;
        }

        if (!authorId || isOwnProfile || followLoading) {
            return;
        }

        setFollowLoading(true);

        const previousValue = isFollowing;

        // Optimistic update
        setIsFollowing(!previousValue);

        try {
            if (previousValue) {
                const { data } = await api.delete(
                    `/api/users/${authorId}/follow`
                );

                showMessage(
                    data.message || "You unfollowed this author."
                );
            } else {
                const { data } = await api.post(
                    `/api/users/${authorId}/follow`,
                    {}
                );

                showMessage(
                    data.message || "You are now following this author."
                );
            }
        } catch (error) {
            setIsFollowing(previousValue);

            console.error(
                "Author follow error:",
                error.response?.data || error
            );

            showMessage(
                error.response?.data?.message ||
                "Unable to update follow status."
            );
        } finally {
            setFollowLoading(false);
        }
    };

    // --------------------------------------------------
    // OPEN CHAT WITH AUTHOR
    // --------------------------------------------------

    const handleOpenChat = async () => {
        if (!currentUserId) {
            showMessage("Please sign in to message this author.");
            return;
        }

        if (!targetUserId) {
            showMessage("User ID not found.");

            console.error("Invalid author profile:", profile);

            return;
        }

        if (loadingMessageId === targetUserId) {
            return;
        }

        try {
            setLoadingMessageId(targetUserId);

            const { data } = await api.get(
                `/api/create-chat/user/${targetUserId}`
            );

            setActiveChat?.(data.chat);
            setMessages?.(data.messages);

            togglePopup?.();

            // Optional callback from the parent component
            // if your chat system needs it.
            handleMessageOpen?.();
        } catch (error) {
            console.error(
                "Open chat error:",
                error.response?.data || error
            );

            showMessage(
                error.response?.data?.message ||
                "Failed to open chat."
            );
        } finally {
            setLoadingMessageId(null);
        }
    };

    // --------------------------------------------------
    // NAVIGATION
    // --------------------------------------------------

    const goBack = () => {
        if (navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate("Home");
        }
    };

    const openAuthorDashboard = () => {
        navigation.navigate("AuthorDashboard");
    };

    const openPost = (postId) => {
        navigation.navigate("PostDetails", {
            id: postId,
            postId,
        });
    };

    const openWebsite = async () => {
        if (!profile?.website) return;

        let url = profile.website.trim();

        if (!/^https?:\/\//i.test(url)) {
            url = `https://${url}`;
        }

        try {
            await Linking.openURL(url);
        } catch (error) {
            showMessage("Unable to open this website.");
        }
    };

    // --------------------------------------------------
    // LOADING SCREEN
    // --------------------------------------------------

    if (loading) {
        return (
            <View className="flex-1 min-h-[400px] items-center justify-center bg-gray-50 dark:bg-gray-950">
                <ActivityIndicator
                    size="large"
                    color="#16a34a"
                />

                <Text className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                    Loading author profile...
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // AUTHOR NOT FOUND
    // --------------------------------------------------

    if (!profile || !author) {
        return (
            <View className="flex-1 min-h-[450px] items-center justify-center bg-gray-50 dark:bg-gray-950 px-5">
                <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl p-7 items-center border border-gray-200 dark:border-gray-800">
                    <View className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center">
                        <Ionicons
                            name="person-outline"
                            size={38}
                            color="#9ca3af"
                        />
                    </View>

                    <Text className="text-xl font-bold text-gray-900 dark:text-white mt-4">
                        Author not found
                    </Text>

                    <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
                        This author profile may not be available.
                    </Text>

                    <TouchableOpacity
                        onPress={() => loadAuthor()}
                        className="mt-5 flex-row items-center gap-2 bg-green-600 px-5 py-3 rounded-xl"
                        activeOpacity={0.8}
                    >
                        <Ionicons
                            name="refresh"
                            size={17}
                            color="white"
                        />

                        <Text className="text-white font-semibold">
                            Try Again
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    const coverUrl = getStorageUrl(profile.cover_image);

    // --------------------------------------------------
    // MAIN SCREEN
    // --------------------------------------------------

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => loadAuthor(true)}
                        tintColor="#16a34a"
                        colors={["#16a34a"]}
                    />
                }
                contentContainerStyle={{
                    paddingBottom: 35,
                }}
            >

                {/* ---------------------------------- */}
                {/* COVER */}
                {/* ---------------------------------- */}

                <ImageBackground
                    source={
                        coverUrl
                            ? { uri: coverUrl }
                            : undefined
                    }
                    resizeMode="cover"
                    className="h-64 w-full bg-green-900"
                >
                    {!coverUrl && (
                        <View className="absolute inset-0 bg-green-900" />
                    )}

                    <View className="absolute inset-0 bg-black/50" />

                    <TouchableOpacity
                        onPress={goBack}
                        activeOpacity={0.8}
                        className="absolute top-5 left-4 flex-row items-center gap-2 bg-black/40 px-4 py-3 rounded-xl"
                    >
                        <Ionicons
                            name="arrow-back"
                            size={18}
                            color="white"
                        />

                        <Text className="text-white text-sm font-semibold">
                            Back
                        </Text>
                    </TouchableOpacity>

                    <View className="absolute bottom-6 left-5 right-5">
                        <Text className="text-green-300 text-xs font-bold uppercase tracking-widest">
                            Author Profile
                        </Text>

                        <Text className="text-3xl font-extrabold text-white mt-2">
                            {profile.display_name}
                        </Text>

                        <Text className="text-sm text-gray-200 mt-2">
                            @{profile.username}
                        </Text>
                    </View>
                </ImageBackground>

                <View className="px-3 py-6">

                    {/* ---------------------------------- */}
                    {/* PROFILE INFORMATION */}
                    {/* ---------------------------------- */}

                    <View className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-5">

                        <View className="flex-row items-start gap-3">

                            <View className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-900/30 items-center justify-center">
                                <Ionicons
                                    name="person"
                                    size={34}
                                    color="#15803d"
                                />
                            </View>

                            <View className="flex-1 min-w-0">
                                <View className="flex-row items-center flex-wrap gap-2">
                                    <Text className="text-xl font-bold text-gray-900 dark:text-white flex-shrink">
                                        {profile.display_name}
                                    </Text>

                                    {author.upgrade?.status === "approved" && (
                                        <MaterialCommunityIcons
                                            name="check-decagram"
                                            size={22}
                                            color="#3b82f6"
                                        />
                                    )}
                                </View>

                                {profile.specialization && (
                                    <Text className="text-sm font-semibold text-green-700 dark:text-green-400 mt-2">
                                        {profile.specialization}
                                    </Text>
                                )}

                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                    @{profile.username}
                                </Text>
                            </View>
                        </View>

                        {/* FOLLOW / MANAGE BUTTON */}

                        {!isOwnProfile && currentUserId > 0 && (
                            <TouchableOpacity
                                onPress={handleFollow}
                                disabled={followLoading}
                                activeOpacity={0.8}
                                className={`mt-5 flex-row items-center justify-center gap-2 px-5 py-3 rounded-xl ${
                                    isFollowing
                                        ? "border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
                                        : "bg-green-600"
                                }`}
                            >
                                {followLoading ? (
                                    <ActivityIndicator
                                        size="small"
                                        color={isFollowing ? "#16a34a" : "#ffffff"}
                                    />
                                ) : (
                                    <Ionicons
                                        name="heart"
                                        size={18}
                                        color={isFollowing ? "#16a34a" : "#ffffff"}
                                    />
                                )}

                                <Text
                                    className={`font-semibold text-sm ${
                                        isFollowing
                                            ? "text-green-700 dark:text-green-400"
                                            : "text-white"
                                    }`}
                                >
                                    {isFollowing ? "Following" : "Follow Author"}
                                </Text>
                            </TouchableOpacity>
                        )}

                        {isOwnProfile && (
                            <TouchableOpacity
                                onPress={openAuthorDashboard}
                                activeOpacity={0.8}
                                className="mt-5 bg-green-600 px-5 py-3 rounded-xl items-center"
                            >
                                <Text className="text-white font-semibold text-sm">
                                    Manage Profile
                                </Text>
                            </TouchableOpacity>
                        )}

                        {/* ABOUT AUTHOR */}

                        <View className="mt-6 pt-5 border-t border-gray-100 dark:border-gray-800">
                            <Text className="font-bold text-sm text-gray-900 dark:text-white mb-2">
                                About the Author
                            </Text>

                            <Text className="text-sm leading-7 text-gray-600 dark:text-gray-300">
                                {profile.bio ||
                                    "This author has not added a biography yet."}
                            </Text>

                            {profile.website && (
                                <TouchableOpacity
                                    onPress={openWebsite}
                                    activeOpacity={0.7}
                                    className="flex-row items-center gap-2 mt-4"
                                >
                                    <Ionicons
                                        name="globe-outline"
                                        size={17}
                                        color="#2563eb"
                                    />

                                    <Text className="text-blue-600 dark:text-blue-400 text-sm font-semibold">
                                        Visit Website
                                    </Text>

                                    <Ionicons
                                        name="open-outline"
                                        size={14}
                                        color="#2563eb"
                                    />
                                </TouchableOpacity>
                            )}
                        </View>
                    </View>

                    {/* ---------------------------------- */}
                    {/* PURCHASE CONTENT */}
                    {/* ---------------------------------- */}

                    <View className="mt-7">

                        <SectionHeading
                            icon="bag-handle-outline"
                            title="Purchase Content"
                            subtitle="Premium content offered by this author."
                            color="amber"
                        />

                        {purchaseContents.length === 0 ? (
                            <View className="bg-white dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-7 items-center">
                                <Ionicons
                                    name="bag-outline"
                                    size={34}
                                    color="#9ca3af"
                                />

                                <Text className="font-semibold text-gray-900 dark:text-white mt-3">
                                    No purchase content available
                                </Text>

                                <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mt-2">
                                    This author has not added any premium content yet.
                                </Text>
                            </View>
                        ) : (
                            <>
                                <View className="gap-4">
                                    {purchaseContents
                                        .slice(0, visiblePurchaseContents)
                                        .map((item) => (
                                            <View
                                                key={item.id}
                                                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-4"
                                            >

                                                {/* TITLE AND PRICE */}

                                                <View className="flex-row items-center gap-3">

                                                    <View className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-900/20 items-center justify-center">
                                                        <Ionicons
                                                            name="book-outline"
                                                            size={23}
                                                            color="#b45309"
                                                        />
                                                    </View>

                                                    <View className="flex-1 min-w-0">
                                                        <Text className="font-bold text-gray-900 dark:text-white">
                                                            {item.title}
                                                        </Text>
                                                    </View>

                                                    <View className="items-end">
                                                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                                                            Price
                                                        </Text>

                                                        <Text className="text-base font-extrabold text-green-700 dark:text-green-400">
                                                            {item.currency}
                                                            {formatAmount(item.amount)}
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* MESSAGE AUTHOR */}

                                                {!isOwnProfile && currentUserId > 0 && (
                                                    <TouchableOpacity
                                                        onPress={handleOpenChat}
                                                        disabled={
                                                            loadingMessageId === targetUserId
                                                        }
                                                        activeOpacity={0.8}
                                                        className="mt-4 bg-green-600 rounded-xl px-4 py-3 flex-row items-center justify-center gap-2"
                                                    >
                                                        {loadingMessageId === targetUserId ? (
                                                            <ActivityIndicator
                                                                size="small"
                                                                color="#ffffff"
                                                            />
                                                        ) : (
                                                            <Ionicons
                                                                name="chatbubble-ellipses-outline"
                                                                size={18}
                                                                color="white"
                                                            />
                                                        )}

                                                        <Text className="text-white font-semibold text-sm">
                                                            {loadingMessageId === targetUserId
                                                                ? "Opening Chat..."
                                                                : "Message Author"}
                                                        </Text>
                                                    </TouchableOpacity>
                                                )}

                                                {/* DESCRIPTION */}

                                                {!!item.description && (
                                                    <View className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                                                        <ExpandableText
                                                            content={item.description}
                                                            textClassName="text-sm leading-6 text-gray-600 dark:text-gray-300"
                                                        />
                                                    </View>
                                                )}
                                            </View>
                                        ))}
                                </View>

                                {/* SEE MORE / SEE LESS */}

                                {purchaseContents.length > 5 && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            setVisiblePurchaseContents((previous) =>
                                                previous < purchaseContents.length
                                                    ? Math.min(
                                                        previous + 5,
                                                        purchaseContents.length
                                                    )
                                                    : 5
                                            );
                                        }}
                                        className="items-center mt-5 py-2"
                                    >
                                        <Text className="text-sm font-bold text-green-700 dark:text-green-400">
                                            {visiblePurchaseContents < purchaseContents.length
                                                ? "See More"
                                                : "See Less"}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
                    </View>

                    {/* ---------------------------------- */}
                    {/* AUTHOR POSTS */}
                    {/* ---------------------------------- */}

                    <View className="mt-10">

                        <SectionHeading
                            icon="book-outline"
                            title="Stories and Write-ups"
                            subtitle={`Posts shared by ${profile.display_name}.`}
                            color="blue"
                        />

                        {posts.length === 0 ? (
                            <View className="bg-white dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-7 items-center">
                                <Ionicons
                                    name="document-text-outline"
                                    size={34}
                                    color="#9ca3af"
                                />

                                <Text className="font-semibold text-gray-900 dark:text-white mt-3">
                                    No stories published yet
                                </Text>
                            </View>
                        ) : (
                            <>
                                <View className="gap-4">
                                    {posts
                                        .slice(0, visiblePosts)
                                        .map((post) => (
                                            <View
                                                key={post.id}
                                                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5"
                                            >

                                                {/* AUTHOR */}

                                                <View className="flex-row items-center gap-3 mb-4">
                                                    <View className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 items-center justify-center">
                                                        <Ionicons
                                                            name="person"
                                                            size={21}
                                                            color="#15803d"
                                                        />
                                                    </View>

                                                    <View className="flex-1">
                                                        <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                                            {profile.display_name}
                                                        </Text>

                                                        <Text className="text-xs text-gray-400 mt-1">
                                                            Author write-up
                                                        </Text>
                                                    </View>
                                                </View>

                                                {/* POST CONTENT */}

                                                <ExpandableText
                                                    content={post.content || ""}
                                                    textClassName="text-sm leading-7 text-gray-700 dark:text-gray-300"
                                                />

                                                {/* VIEW POST */}

                                                <TouchableOpacity
                                                    onPress={() => openPost(post.id)}
                                                    activeOpacity={0.7}
                                                    className="self-start mt-4 flex-row items-center gap-2"
                                                >
                                                    <Text className="text-sm font-bold text-green-700 dark:text-green-400">
                                                        View Post
                                                    </Text>

                                                    <Ionicons
                                                        name="arrow-forward"
                                                        size={15}
                                                        color="#15803d"
                                                    />
                                                </TouchableOpacity>
                                            </View>
                                        ))}
                                </View>

                                {/* SEE MORE / SEE LESS */}

                                {posts.length > 5 && (
                                    <TouchableOpacity
                                        onPress={() => {
                                            setVisiblePosts((previous) =>
                                                previous < posts.length
                                                    ? Math.min(previous + 5, posts.length)
                                                    : 5
                                            );
                                        }}
                                        className="items-center mt-6 py-2"
                                    >
                                        <Text className="text-sm font-bold text-green-700 dark:text-green-400">
                                            {visiblePosts < posts.length
                                                ? "See More"
                                                : "See Less"}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </>
                        )}
                    </View>

                </View>
            </ScrollView>
        </View>
    );
}
