
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    View,
    Text,
    Image,
    TouchableOpacity,
    Pressable,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    Share,
    Linking,
    TextInput,
} from "react-native";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import { useAuth } from "../../layout/AuthProvider";
import api from "../../Api/axios";

import PostOptions from "./PostOption";
import ImageGrid from "./ImageGrid";
import { PostFeedIdModal } from "./PostFeedIdModal";
import PostVideoCard from "./PostVideoCard";
import LiveViewer from "../../live/LiveViewer";

// Set this to the public URL of your Al-Islami website.
const APP_URL = process.env.EXPO_PUBLIC_APP_URL || "https://your-domain.com";

const REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const COLORS = [
    "bg-red-400", "bg-blue-400", "bg-green-400", "bg-purple-400",
    "bg-pink-400", "bg-yellow-400", "bg-orange-400", "bg-indigo-400",
    "bg-teal-400", "bg-cyan-400", "bg-emerald-400", "bg-lime-400",
    "bg-amber-400", "bg-rose-400", "bg-fuchsia-400", "bg-violet-400",
    "bg-sky-400", "bg-slate-400", "bg-gray-400", "bg-zinc-400",
    "bg-stone-400", "bg-neutral-400", "bg-red-500", "bg-blue-500",
];

const getColor = (value) => {
    if (!value) return "bg-gray-400";

    const str = String(value);
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return COLORS[Math.abs(hash) % COLORS.length];
};

const getInitial = (name) =>
    name?.trim()?.charAt(0)?.toUpperCase() || "?";

const getFullName = (chat) => {
    const person =
        chat?.other_user ||
        chat?.other ||
        chat?.teacher ||
        chat?.student;

    return (
        `${person?.first_name || ""} ${person?.last_name || ""}`.trim() ||
        person?.name ||
        chat?.name ||
        "Unknown User"
    );
};

function UpgradeBadge({ upgrade }) {
    if (upgrade?.status !== "approved") return null;

    return (
        <Ionicons
            name="checkmark-circle"
            size={15}
            color="#22c55e"
        />
    );
}

function UpgradeIcon({ upgrade }) {
    if (upgrade?.status !== "approved") return null;

    const icons = {
        question_page: "globe-outline",
        author: "book-outline",
        marketer: "briefcase-outline",
    };

    const icon = icons[upgrade?.profile_type];
    if (!icon) return null;

    return (
        <Ionicons
            name={icon}
            size={12}
            color="#3b82f6"
        />
    );
}

function Avatar({
    name,
    image,
    size = 42,
    borderColor = "#d1d5db",
    onPress,
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={!onPress}
            className="items-center justify-center"
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: 2,
                borderColor,
                backgroundColor: "#64748b",
                overflow: "hidden",
            }}
        >
            {image ? (
                <Image
                    source={{ uri: image }}
                    className="w-full h-full"
                />
            ) : (
                <Text
                    className="text-white font-bold"
                    style={{ fontSize: size * 0.42 }}
                >
                    {getInitial(name)}
                </Text>
            )}
        </TouchableOpacity>
    );
}

export default function PostCard({
    post,
    setPosts,
    image,
    setImage,
    postComments,
    setPostComments,
    loading,
    setLoading,
    newComment,
    setNewComment,
    emojiList,
    setEmojiList,
    showEmoji,
    setShowEmoji,
    messageOpen,
    setMessageOpen,
    chats,
    setChats,
    commentsByPost,
    setCommentsByPost,
    reelUsers,
    openUserReels,
    video,
    setVideo,
    followedUserIds = [],
    setFollowedUserIds,
    followIdsLoaded,
}) {
    const navigation = useNavigation();
    const { user } = useAuth();
    const currentUser = user;

    const [showUsersPopup, setShowUsersPopup] = useState(false);
    const [showReactions, setShowReactions] = useState(false);
    const [counts, setCounts] = useState(post?.reaction_counts || {});
    const [myReaction, setMyReaction] = useState(post?.my_reaction || null);
    const [usersPreview, setUsersPreview] = useState([]);
    const [postIdModal, setPostIdModal] = useState(null);
    const [reactionLoading, setReactionLoading] = useState(false);
    const [messageOpenShare, setMessageOpenShare] = useState(false);
    const [shares, setShares] = useState(false);
    const [selectedChats, setSelectedChats] = useState([]);
    const [sending, setSending] = useState(false);
    const [currentPost, setCurrentPost] = useState(post);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [followLoadingId, setFollowLoadingId] = useState(null);
    const [showFullText, setShowFullText] = useState(false);
    const [hasViewed, setHasViewed] = useState(false);

    const commentInputRef = useRef(null);

    // Keep local post data synchronized when the feed updates.
    useEffect(() => {
        setCurrentPost(post);
        setCounts(post?.reaction_counts || {});
        setMyReaction(post?.my_reaction || null);
    }, [post]);

    // Native replacement for the web IntersectionObserver.
    // This records a view once when this card mounts.
    useEffect(() => {
        if (!post?.id || hasViewed) return;

        let active = true;

        api.post(`/api/posts/${post.id}/view`)
            .then(() => {
                if (active) setHasViewed(true);
            })
            .catch((error) => {
                console.error("Post view request failed:", error);
            });

        return () => {
            active = false;
        };
    }, [post?.id, hasViewed]);

    useEffect(() => {
        let active = true;

        const fetchReactions = async () => {
            try {
                const res = await api.get(
                    `/api/post/${post.id}/reactions`
                );

                if (!active) return;

                setCounts(res.data?.counts || {});
                setUsersPreview(res.data?.users || []);
                setMyReaction(res.data?.my_reaction || null);
            } catch (error) {
                console.error("Fetching reactions failed:", error);
            }
        };

        fetchReactions();

        return () => {
            active = false;
        };
    }, [post?.id]);

    const text = post?.content || "";

    const hasMedia = post?.media?.some(
        (item) => item.type === "image" || item.type === "video"
    );

    const isQuestionPagePost =
        post?.user?.upgrade?.profile_type === "question_page" &&
        post?.user?.upgrade?.status === "approved";

    const approvedQuestions = isQuestionPagePost
        ? post?.user?.approved_questions || []
        : [];

    const hasApprovedAnswers = approvedQuestions.some(
        (item) => item.answer?.trim()
    );

    const contentToDisplay = hasApprovedAnswers ? "" : text;
    const contentLimit = hasMedia ? 200 : 450;
    const shouldShowMore = contentToDisplay.length > contentLimit;

    const displayedText =
        shouldShowMore && !showFullText
            ? `${contentToDisplay.slice(0, contentLimit)}...`
            : contentToDisplay;

    const shareUrl = `${APP_URL}/post/${post?.id}`;

    const total = Object.values(counts || {}).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    const uniqueUsers = useMemo(
        () =>
            Array.from(
                new Map(
                    usersPreview.map((person) => [person.id, person])
                ).values()
            ),
        [usersPreview]
    );

    const me = uniqueUsers.find(
        (person) => person.id === currentUser?.id
    );

    const others = uniqueUsers.filter(
        (person) => person.id !== currentUser?.id
    );

    const firstUser = others[0];
    const allUsers = uniqueUsers;

    const repostUserId = Number(post?.reposted_by?.id);
    const postUserId = Number(post?.user?.id);

    const repostUserIndex = Array.isArray(reelUsers)
        ? reelUsers.findIndex((item) => {
            const itemUserId = Number(item?.user?.id);
            const directUserId = Number(item?.user_id);
            const reelUserIds = (item?.reels || []).map(
                (reel) => Number(reel?.user_id)
            );

            return (
                itemUserId === repostUserId ||
                directUserId === repostUserId ||
                reelUserIds.includes(repostUserId)
            );
        })
        : -1;

    const repostUserReels =
        repostUserIndex >= 0
            ? reelUsers[repostUserIndex]?.reels || []
            : [];

    const hasRepostReel = repostUserReels.length > 0;

    const hasUnviewedRepostReel = repostUserReels.some(
        (reel) => reel?.has_viewed !== true
    );

    const userIndex = Array.isArray(reelUsers)
        ? reelUsers.findIndex((item) => {
            const itemUserId = Number(item?.user?.id);
            const directUserId = Number(item?.user_id);
            const reelUserIds = (item?.reels || []).map(
                (reel) => Number(reel?.user_id)
            );

            return (
                itemUserId === postUserId ||
                directUserId === postUserId ||
                reelUserIds.includes(postUserId)
            );
        })
        : -1;

    const userReels =
        userIndex >= 0 ? reelUsers[userIndex]?.reels || [] : [];

    const hasUnviewedReel = userReels.some(
        (reel) => reel?.has_viewed !== true
    );

    const targetProfile = post?.user ?? post;
    const targetUserId = Number(targetProfile?.id);
    const loggedInUserId = Number(currentUser?.id);

    const sameUser =
        loggedInUserId > 0 && loggedInUserId === targetUserId;

    const isProfileUpgraded =
        String(targetProfile?.upgrade?.status || "").toLowerCase() ===
        "approved";

    const isUserInChatList = (userId) => {
        if (!userId || !Array.isArray(chats)) return false;

        const targetId = Number(userId);

        return chats.some((chat) => {
            const ids = [
                chat?.teacher_id,
                chat?.student_id,
                chat?.user_one_id,
                chat?.user_two_id,
                chat?.teacher?.id,
                chat?.student?.id,
                chat?.user_one?.id,
                chat?.user_two?.id,
                chat?.other_user?.id,
                chat?.other?.id,
                ...(Array.isArray(chat?.users)
                    ? chat.users.map((person) => person?.id)
                    : []),
            ]
                .filter((id) => id !== null && id !== undefined)
                .map(Number);

            return ids.includes(targetId);
        });
    };

    const alreadyFollowing =
        Array.isArray(followedUserIds) &&
        followedUserIds.some((id) => Number(id) === targetUserId);

    const showFollowButton = Boolean(
        followIdsLoaded &&
        loggedInUserId > 0 &&
        targetUserId > 0 &&
        !sameUser &&
        isProfileUpgraded &&
        !isUserInChatList(targetUserId) &&
        !alreadyFollowing
    );

    const navigateToProfile = (userId) => {
        if (!userId) return;

        // Change "Profile" to the actual profile screen name in your navigator.
        navigation.navigate("Profile", { userId });
    };

    const handleFollow = async (userId) => {
        const numericTargetId = Number(userId);

        if (
            !numericTargetId ||
            followLoadingId === numericTargetId ||
            numericTargetId === loggedInUserId
        ) {
            return;
        }

        if (isUserInChatList(numericTargetId)) {
            Alert.alert(
                "Already connected",
                "This user is already in your chat list."
            );
            return;
        }

        if (followedUserIds.includes(numericTargetId)) return;

        setFollowedUserIds?.((prev) =>
            prev.includes(numericTargetId)
                ? prev
                : [...prev, numericTargetId]
        );

        setFollowLoadingId(numericTargetId);

        try {
            const { data } = await api.post(
                `/api/users/${numericTargetId}/follow`,
                {},
                { withCredentials: true }
            );

            Alert.alert(
                "Following",
                data?.message || "You are now following this user."
            );
        } catch (error) {
            setFollowedUserIds?.((prev) =>
                prev.filter((id) => id !== numericTargetId)
            );

            Alert.alert(
                "Unable to follow",
                error.response?.data?.message ||
                "Unable to follow this user."
            );
        } finally {
            setFollowLoadingId(null);
        }
    };

    const handleHidePost = async () => {
        try {
            await api.post(`/api/posts/${post.id}/hide`);

            setPosts?.((prev) =>
                Array.isArray(prev)
                    ? prev.filter((item) => item.id !== post.id)
                    : prev
            );

            Alert.alert(
                "Hidden",
                post?.is_advertisement
                    ? "Ad hidden for you."
                    : "Post hidden for you."
            );
        } catch (error) {
            Alert.alert(
                "Error",
                error?.response?.data?.message ||
                "Unable to hide this post."
            );
        }
    };

    const confirmHidePost = () => {
        Alert.alert(
            "Hide post",
            "Are you sure you want to hide this post?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Hide",
                    style: "destructive",
                    onPress: handleHidePost,
                },
            ]
        );
    };

    const toggleReaction = async (emoji) => {
        if (!currentUser) {
            Alert.alert("Login required", "Please log in to react.");
            return;
        }

        if (reactionLoading) return;

        setReactionLoading(true);

        try {
            if (myReaction === emoji) {
                setMyReaction(null);

                setCounts((prev) => {
                    const copy = { ...prev };
                    copy[emoji] = Number(copy[emoji] || 0) - 1;

                    if (copy[emoji] <= 0) delete copy[emoji];

                    return copy;
                });

                setUsersPreview((prev) =>
                    prev.filter((person) => person.id !== currentUser.id)
                );

                await api.delete(`/api/post/${post.id}/reaction`);
                return;
            }

            setCounts((prev) => {
                const copy = { ...prev };

                if (myReaction) {
                    copy[myReaction] =
                        Number(copy[myReaction] || 1) - 1;

                    if (copy[myReaction] <= 0) {
                        delete copy[myReaction];
                    }
                }

                copy[emoji] = Number(copy[emoji] || 0) + 1;

                return copy;
            });

            setMyReaction(emoji);

            const res = await api.post(
                `/api/post/${post.id}/reaction`,
                { emoji }
            );

            if (res?.data?.counts) setCounts(res.data.counts);

            if (res?.data?.users) {
                setUsersPreview(res.data.users.slice(0, 6));
            }

            if (res?.data?.my_reaction !== undefined) {
                setMyReaction(res.data.my_reaction);
            }
        } catch (error) {
            Alert.alert("Reaction error", "Unable to update your reaction.");
        } finally {
            setReactionLoading(false);
            setShowReactions(false);
        }
    };

    const onLikeClick = () => {
        toggleReaction(myReaction || "👍");
    };

    const handleShare = async (platform) => {
        const encodedUrl = encodeURIComponent(shareUrl);

        const links = {
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
            whatsapp: `https://wa.me/?text=${encodedUrl}`,
            twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
            telegram: `https://t.me/share/url?url=${encodedUrl}`,
        };

        try {
            if (links[platform]) {
                await Linking.openURL(links[platform]);
            } else {
                await Share.share({ message: shareUrl });
            }

            await api.post(`/api/post/${post.id}/share`);
        } catch (error) {
            Alert.alert("Share error", "Unable to share this post.");
        }
    };

    const shareToChat = async (chatId) => {
        await api.post(`/api/chats/${chatId}/messages`, {
            type: "link",
            message: shareUrl,
            post_id: post.id,
        });

        await api.post(`/api/post/${post.id}/share`);
    };

    const sendToSelectedChats = async () => {
        if (!selectedChats.length || sending) return;

        try {
            setSending(true);

            for (const chatId of selectedChats) {
                await shareToChat(chatId);
            }

            setSelectedChats([]);
            setMessageOpenShare(false);

            Alert.alert("Shared", "Post shared successfully.");
        } catch (error) {
            Alert.alert(
                "Share failed",
                error?.response?.data?.message ||
                "Unable to share this post."
            );
        } finally {
            setSending(false);
        }
    };

    const focusCommentInput = () => {
        setTimeout(() => commentInputRef.current?.focus(), 100);
    };

    const openComments = () => {
        setPostIdModal(post);

        setPostComments(
            Object.prototype.hasOwnProperty.call(
                commentsByPost || {},
                post.id
            )
                ? commentsByPost[post.id]
                : []
        );

        focusCommentInput();
    };

    const handleLiveEnded = async (endedPost) => {
        if (!endedPost?.id) return;

        setCurrentPost((prev) => ({
            ...prev,
            ...endedPost,
            is_live: false,
            live_status: "ended",
        }));

        if (!endedPost?.live_egress_id) return;

        let attempts = 0;
        const maxAttempts = 30;

        const checkReplay = async () => {
            try {
                const response = await api.get(
                    `/api/live/${endedPost.id}/replay`
                );

                if (response.data?.ready && response.data?.post) {
                    setCurrentPost(response.data.post);

                    Alert.alert(
                        "Recording ready",
                        "Live recording is now available."
                    );

                    return true;
                }

                return false;
            } catch (error) {
                console.error("Checking live replay failed:", error);
                return false;
            }
        };

        const poll = async () => {
            attempts += 1;

            const ready = await checkReplay();

            if (ready) return;

            if (attempts >= maxAttempts) {
                Alert.alert(
                    "Recording processing",
                    "The live recording is taking longer than expected."
                );
                return;
            }

            setTimeout(poll, 2000);
        };

        poll();
    };

    const imageMedia = (post?.media || []).filter(
        (item) => item.type === "image"
    );

    const videoMedia = (currentPost?.media || []).filter(
        (item) => item.type === "video"
    );

    const renderFollowButton = () => {
        if (!showFollowButton) return null;

        return (
            <TouchableOpacity
                onPress={() => handleFollow(targetUserId)}
                disabled={followLoadingId === targetUserId}
                className="border border-blue-600 rounded-lg px-3 py-2 flex-row items-center"
            >
                {followLoadingId === targetUserId ? (
                    <>
                        <ActivityIndicator size="small" color="#2563eb" />
                        <Text className="text-blue-600 text-xs ml-2">
                            Following
                        </Text>
                    </>
                ) : (
                    <Text className="text-blue-600 text-xs font-semibold">
                        Follow
                    </Text>
                )}
            </TouchableOpacity>
        );
    };

    const renderPostHeader = (person, date, isRepostHeader = false) => {
        const hasReels = isRepostHeader
            ? hasRepostReel
            : userReels.length > 0;

        const unviewed = isRepostHeader
            ? hasUnviewedRepostReel
            : hasUnviewedReel;

        const reelIndex = isRepostHeader
            ? repostUserIndex
            : userIndex;

        return (
            <View className="flex-row items-center flex-1">
                <Avatar
                    name={person?.name}
                    image={person?.profile_image || person?.profile_picture}
                    borderColor={
                        hasReels && unviewed ? "#22c55e" : "#d1d5db"
                    }
                    onPress={
                        hasReels && reelIndex >= 0
                            ? () => openUserReels?.(reelIndex)
                            : undefined
                    }
                />

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center flex-wrap">
                        <TouchableOpacity
                            onPress={() => navigateToProfile(person?.id)}
                        >
                            <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                {person?.name?.length > 18
                                    ? `${person.name.slice(0, 18)}...`
                                    : person?.name}
                            </Text>
                        </TouchableOpacity>

                        <View className="ml-1">
                            <UpgradeBadge upgrade={person?.upgrade} />
                        </View>
                    </View>

                    <View className="flex-row items-center flex-wrap mt-1">
                        <UpgradeIcon upgrade={person?.upgrade} />

                        <Text className="text-gray-500 text-xs mx-1">
                            • {date}
                        </Text>

                        {!isRepostHeader && post?.is_advertisement && (
                            <View className="flex-row items-center">
                                <Ionicons
                                    name="ribbon-outline"
                                    size={13}
                                    color="#6b7280"
                                />
                                <Text className="text-gray-500 text-xs ml-1">
                                    {post.advertisement?.type === "advertisement"
                                        ? "Advertisement"
                                        : "Sponsorship"}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View className="mt-4 mb-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">

            {/* REPOST HEADER */}
            {post?.is_repost && (
                <View className="flex-row items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
                    {renderPostHeader(
                        post.reposted_by,
                        post.created_at,
                        true
                    )}

                    <View className="flex-row items-center ml-2">
                        {renderFollowButton()}

                        <View className="ml-2">
                            <PostOptions
                                post={post}
                                messageOpen={messageOpen}
                                setMessageOpen={setMessageOpen}
                                chats={chats}
                                setChats={setChats}
                                setPosts={setPosts}
                            />
                        </View>

                        <TouchableOpacity
                            onPress={confirmHidePost}
                            className="ml-2 p-1"
                        >
                            <Ionicons
                                name="close"
                                size={23}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* MAIN USER HEADER */}
            <View className="flex-row items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
                {renderPostHeader(
                    post?.user,
                    post?.is_repost
                        ? post?.original_created_at
                        : post?.created_at
                )}

                {!post?.is_repost && (
                    <View className="flex-row items-center ml-2">
                        {renderFollowButton()}

                        <View className="ml-2">
                            <PostOptions
                                post={post}
                                setPosts={setPosts}
                                messageOpen={messageOpen}
                                setMessageOpen={setMessageOpen}
                                chats={chats}
                                setChats={setChats}
                            />
                        </View>

                        <TouchableOpacity
                            onPress={confirmHidePost}
                            className="ml-2 p-1"
                        >
                            <Ionicons
                                name="close"
                                size={23}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* POST TEXT */}
            <View className="p-4">
                {!!contentToDisplay && (
                    <Text className="text-xs leading-5 text-gray-800 dark:text-gray-100">
                        {displayedText}
                        {shouldShowMore && !showFullText && (
                            <Text
                                className="text-blue-600 font-bold"
                                onPress={() => setShowFullText(true)}
                            >
                                {" "}See more
                            </Text>
                        )}
                    </Text>
                )}

                {isQuestionPagePost && approvedQuestions.length > 0 && (
                    <View className="mt-1">
                        {approvedQuestions.map((item) => (
                            <View key={item.id} className="mb-3">
                                <Text className="text-xs leading-5 text-gray-800 dark:text-gray-100">
                                    {item.question}
                                </Text>

                                {!!item.answer?.trim() && (
                                    <Text className="text-xs leading-5 text-gray-800 dark:text-gray-100 mt-5">
                                        <Text className="font-bold">
                                            Answer:{" "}
                                        </Text>
                                        {item.answer}
                                    </Text>
                                )}
                            </View>
                        ))}
                    </View>
                )}
            </View>

            {/* IMAGE MEDIA */}
            {imageMedia.length > 0 && (
                <View className="px-1">
                    <ImageGrid
                        media={imageMedia}
                        postId={post.id}
                        post={post}
                        counts={counts}
                        total={total}
                        me={me}
                        firstUser={firstUser}
                        others={others}
                        allUsers={allUsers}
                        myReaction={myReaction}
                        reactionList={REACTIONS}
                        reactionLoading={reactionLoading}
                        toggleReaction={toggleReaction}
                        onLikeClick={onLikeClick}
                        showReactions={showReactions}
                        setShowReactions={setShowReactions}
                        showEmojiPicker={showEmojiPicker}
                        setShowEmojiPicker={setShowEmojiPicker}
                        showUsersPopup={showUsersPopup}
                        setShowUsersPopup={setShowUsersPopup}
                        currentUser={currentUser}
                        getColor={getColor}
                        postComments={postComments}
                        setPostComments={setPostComments}
                        commentsByPost={commentsByPost}
                        setCommentsByPost={setCommentsByPost}
                        commentInputRef={commentInputRef}
                        focusCommentInput={focusCommentInput}
                        newComment={newComment}
                        setNewComment={setNewComment}
                        loading={loading}
                        setLoading={setLoading}
                        showEmoji={showEmoji}
                        setShowEmoji={setShowEmoji}
                        emojiList={emojiList}
                        setEmojiList={setEmojiList}
                        chats={chats}
                        setPostIdModal={setPostIdModal}
                        shares={shares}
                        setShares={setShares}
                        setMessageOpenShare={setMessageOpenShare}
                        handleShare={handleShare}
                        sending={sending}
                        messageOpenShare={messageOpenShare}
                        selectedChats={selectedChats}
                        setSelectedChats={setSelectedChats}
                        setSending={setSending}
                        shareToChat={shareToChat}
                        postIdModal={postIdModal}
                    />
                </View>
            )}

            {/* LIVE VIDEO OR POST VIDEOS */}
            {currentPost?.is_live &&
            currentPost?.live_status === "live" ? (
                <LiveViewer
                    post={currentPost}
                    onEnded={handleLiveEnded}
                />
            ) : (
                videoMedia.map((item) => (
                    <PostVideoCard
                        key={item.id || item.url || item.path}
                        v={item}
                        post={currentPost}
                    />
                ))
            )}

            {/* REACTION SUMMARY */}
            <View className="flex-row items-center justify-between px-4 mt-4">
                <View className="flex-row items-center flex-1">
                    <View className="flex-row items-center">
                        {Object.keys(counts).map((emoji) => (
                            <Text key={emoji} className="text-sm mr-1">
                                {emoji}
                            </Text>
                        ))}
                    </View>

                    {total > 0 && (
                        <TouchableOpacity
                            onPress={() => setShowUsersPopup(true)}
                            className="flex-row items-center ml-1 flex-1"
                        >
                            {me && (
                                <Text className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                                    You{total > 1 ? ", " : ""}
                                </Text>
                            )}

                            {firstUser && (
                                <Text
                                    numberOfLines={1}
                                    className="text-xs font-semibold text-gray-700 dark:text-gray-200"
                                >
                                    {firstUser.name}
                                </Text>
                            )}

                            {others.length > 1 && (
                                <Text className="text-xs text-gray-500">
                                    {" "}and {others.length - 1} other
                                    {others.length - 1 > 1 ? "s" : ""}
                                </Text>
                            )}
                        </TouchableOpacity>
                    )}
                </View>

                <View className="flex-row items-center ml-2">
                    <View className="flex-row items-center mr-3">
                        <Text className="text-xs text-gray-500 mr-1">
                            {post?.comments_count || 0}
                        </Text>
                        <Ionicons
                            name="chatbubble-outline"
                            size={15}
                            color="#9ca3af"
                        />
                    </View>

                    <View className="flex-row items-center mr-3">
                        <Text className="text-xs text-gray-500 mr-1">
                            {post?.shares_count || 0}
                        </Text>
                        <Ionicons
                            name="share-social-outline"
                            size={16}
                            color="#9ca3af"
                        />
                    </View>

                    {!post?.is_advertisement &&
                    post?.user?.id !== user?.id &&
                    post?.is_repost && (
                        <View className="flex-row items-center">
                            <Text className="text-xs text-gray-500 mr-1">
                                {post?.reposts_count || 0}
                            </Text>
                            <Ionicons
                                name="repeat-outline"
                                size={17}
                                color="#9ca3af"
                            />
                        </View>
                    )}
                </View>
            </View>

            {/* ACTION BUTTONS */}
            <View className="flex-row items-center justify-around py-3 mt-2 border-t border-gray-100 dark:border-gray-800">

                {/* LIKE */}
                <View className="flex-row items-center">
                    <TouchableOpacity
                        onPress={() => setShowReactions((prev) => !prev)}
                        className="flex-row items-center px-2 py-2"
                    >
                        <Text className="text-lg mr-2">
                            {myReaction || "👍"}
                        </Text>

                        <Text
                            className={`font-semibold text-sm ${
                                myReaction
                                    ? "text-blue-600"
                                    : "text-gray-600 dark:text-gray-300"
                            }`}
                        >
                            Like
                        </Text>
                    </TouchableOpacity>

                    {showReactions && (
                        <View className="flex-row items-center">
                            {REACTIONS.map((emoji) => (
                                <TouchableOpacity
                                    key={emoji}
                                    disabled={reactionLoading}
                                    onPress={() => toggleReaction(emoji)}
                                    className="p-1"
                                >
                                    <Text className="text-xl">
                                        {reactionLoading && myReaction === emoji
                                            ? "⏳"
                                            : emoji}
                                    </Text>
                                </TouchableOpacity>
                            ))}

                            <TouchableOpacity
                                onPress={() =>
                                    setShowEmojiPicker((prev) => !prev)
                                }
                                className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center ml-1"
                            >
                                <Ionicons
                                    name="add"
                                    size={20}
                                    color="#6b7280"
                                />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    onPress={openComments}
                    className="flex-row items-center px-2 py-2"
                >
                    <Ionicons
                        name="chatbubble-outline"
                        size={20}
                        color="#6b7280"
                    />
                    <Text className="font-semibold text-sm text-gray-600 dark:text-gray-300 ml-2">
                        Comment
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => setShares(true)}
                    className="flex-row items-center px-2 py-2"
                >
                    <Ionicons
                        name="share-social-outline"
                        size={20}
                        color="#6b7280"
                    />
                    <Text className="font-semibold text-sm text-gray-600 dark:text-gray-300 ml-2">
                        Share
                    </Text>
                </TouchableOpacity>
            </View>

            {/* NATIVE EMOJI PICKER */}
            <Modal
                visible={showEmojiPicker}
                transparent
                animationType="slide"
                onRequestClose={() => setShowEmojiPicker(false)}
            >
                <Pressable
                    className="flex-1 bg-black/50 justify-end"
                    onPress={() => setShowEmojiPicker(false)}
                >
                    <Pressable
                        className="bg-white dark:bg-gray-900 rounded-t-2xl p-5"
                        onPress={() => {}}
                    >
                        <View className="flex-row justify-between items-center mb-4">
                            <Text className="font-bold text-base text-gray-900 dark:text-white">
                                Choose a reaction
                            </Text>
                            <TouchableOpacity
                                onPress={() => setShowEmojiPicker(false)}
                            >
                                <Ionicons name="close" size={24} color="#9ca3af" />
                            </TouchableOpacity>
                        </View>

                        <View className="flex-row flex-wrap justify-center">
                            {[
                                ...REACTIONS,
                                "🥰", "😍", "🤔", "👏", "🙏",
                                "🎉", "💯", "🤝", "💔", "✨",
                                "😎", "🤗", "😡", "😭", "🥳",
                            ].map((emoji) => (
                                <TouchableOpacity
                                    key={emoji}
                                    onPress={() => {
                                        toggleReaction(emoji);
                                        setShowEmojiPicker(false);
                                    }}
                                    className="p-3"
                                >
                                    <Text className="text-3xl">{emoji}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* SHARE OPTIONS MODAL */}
            <Modal
                visible={shares}
                transparent
                animationType="fade"
                onRequestClose={() => setShares(false)}
            >
                <Pressable
                    className="flex-1 bg-black/70 justify-center px-5"
                    onPress={() => setShares(false)}
                >
                    <Pressable
                        className="bg-white dark:bg-gray-900 rounded-2xl p-5"
                        onPress={() => {}}
                    >
                        <View className="flex-row justify-between items-center">
                            <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                Share
                            </Text>
                            <TouchableOpacity onPress={() => setShares(false)}>
                                <Ionicons name="close" size={24} color="#9ca3af" />
                            </TouchableOpacity>
                        </View>

                        <Text className="text-xs text-gray-500 mt-1 mb-5">
                            Choose how you want to share this.
                        </Text>

                        <TouchableOpacity
                            onPress={() => {
                                setMessageOpenShare(true);
                                setShares(false);
                            }}
                            className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700"
                        >
                            <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                                <Ionicons
                                    name="chatbubbles"
                                    size={23}
                                    color="#2563eb"
                                />
                            </View>

                            <View className="ml-3">
                                <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                    Chat List
                                </Text>
                                <Text className="text-xs text-gray-500 mt-1">
                                    Share with your chats
                                </Text>
                            </View>
                        </TouchableOpacity>

                        <View className="border-t border-gray-200 dark:border-gray-700 mt-5 pt-4">
                            <View className="flex-row justify-around">
                                {[
                                    {
                                        name: "facebook",
                                        label: "Facebook",
                                        color: "#1877F2",
                                    },
                                    {
                                        name: "whatsapp",
                                        label: "WhatsApp",
                                        color: "#25D366",
                                    },
                                    {
                                        name: "twitter",
                                        label: "Twitter",
                                        color: "#1DA1F2",
                                    },
                                    {
                                        name: "telegram",
                                        label: "Telegram",
                                        color: "#229ED9",
                                    },
                                ].map((item) => (
                                    <TouchableOpacity
                                        key={item.name}
                                        onPress={() => handleShare(item.name)}
                                        className="items-center p-2"
                                    >
                                        <FontAwesome5
                                            name={item.name}
                                            size={25}
                                            color={item.color}
                                        />
                                        <Text className="text-xs text-gray-600 dark:text-gray-300 mt-2">
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => handleShare("native")}
                            className="mt-4 bg-blue-600 rounded-xl py-3 items-center"
                        >
                            <Text className="text-white font-semibold">
                                More sharing options
                            </Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* SHARE TO CHAT MODAL */}
            <Modal
                visible={messageOpenShare}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setMessageOpenShare(false);
                    setSelectedChats([]);
                }}
            >
                <View className="flex-1 bg-black/70 justify-center px-4 py-8">
                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-4 flex-1 max-h-[85%]">

                        <View className="flex-row items-center justify-between mb-4">
                            <View>
                                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                    Share to chat
                                </Text>
                                <Text className="text-xs text-gray-500 mt-1">
                                    Select one or more chats
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => {
                                    setMessageOpenShare(false);
                                    setSelectedChats([]);
                                }}
                            >
                                <Ionicons name="close" size={24} color="#9ca3af" />
                            </TouchableOpacity>
                        </View>

                        <View className="flex-row justify-between items-center mb-3">
                            <Text className="text-xs text-gray-500">
                                {selectedChats.length === 0
                                    ? "No chat selected"
                                    : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                            </Text>

                            {selectedChats.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => setSelectedChats([])}
                                >
                                    <Text className="text-xs text-red-500">
                                        Clear
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <ScrollView
                            className="flex-1"
                            keyboardShouldPersistTaps="handled"
                        >
                            {(chats || []).map((chat) => {
                                const selected = selectedChats.includes(chat.id);
                                const chatUser =
                                    chat.other_user ||
                                    chat.other ||
                                    chat.teacher ||
                                    chat.student;

                                const fullName = getFullName(chat);

                                const avatar =
                                    chatUser?.profile_image ||
                                    chatUser?.profile_picture ||
                                    chatUser?.avatar ||
                                    chat.image;

                                return (
                                    <TouchableOpacity
                                        key={chat.id}
                                        onPress={() => {
                                            setSelectedChats((prev) =>
                                                prev.includes(chat.id)
                                                    ? prev.filter((id) => id !== chat.id)
                                                    : [...prev, chat.id]
                                            );
                                        }}
                                        className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                                            selected
                                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                                : "border-gray-200 dark:border-gray-700"
                                        }`}
                                    >
                                        <Avatar
                                            name={fullName}
                                            image={avatar}
                                            size={44}
                                        />

                                        <View className="flex-1 ml-3">
                                            <Text
                                                numberOfLines={1}
                                                className={`font-medium text-sm ${
                                                    selected
                                                        ? "text-blue-600"
                                                        : "text-gray-900 dark:text-white"
                                                }`}
                                            >
                                                {fullName}
                                            </Text>

                                            <Text className="text-xs text-gray-500 mt-1">
                                                {chat.type === "group" ? "Group" : "Chat"}
                                            </Text>
                                        </View>

                                        <View
                                            className={`w-7 h-7 rounded-full items-center justify-center ${
                                                selected
                                                    ? "bg-blue-600"
                                                    : "border border-gray-300"
                                            }`}
                                        >
                                            {selected && (
                                                <Ionicons
                                                    name="checkmark"
                                                    size={17}
                                                    color="white"
                                                />
                                            )}
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}

                            {(!chats || chats.length === 0) && (
                                <View className="items-center py-12">
                                    <Ionicons
                                        name="chatbubbles-outline"
                                        size={36}
                                        color="#9ca3af"
                                    />
                                    <Text className="text-sm text-gray-500 mt-2">
                                        No chats available
                                    </Text>
                                </View>
                            )}
                        </ScrollView>

                        <TouchableOpacity
                            disabled={sending || selectedChats.length === 0}
                            onPress={sendToSelectedChats}
                            className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {sending ? (
                                <>
                                    <ActivityIndicator color="white" />
                                    <Text className="text-white font-semibold ml-2">
                                        Sending...
                                    </Text>
                                </>
                            ) : (
                                <>
                                    <Ionicons
                                        name="send"
                                        size={17}
                                        color="white"
                                    />
                                    <Text className="text-white font-semibold ml-2">
                                        Send
                                        {selectedChats.length > 0
                                            ? ` (${selectedChats.length})`
                                            : ""}
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            disabled={sending}
                            onPress={() => {
                                setMessageOpenShare(false);
                                setSelectedChats([]);
                            }}
                            className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
                        >
                            <Text className="font-semibold text-gray-700 dark:text-gray-200">
                                Cancel
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* LIKES USERS MODAL */}
            <Modal
                visible={showUsersPopup}
                transparent
                animationType="fade"
                onRequestClose={() => setShowUsersPopup(false)}
            >
                <Pressable
                    className="flex-1 bg-black/60 justify-center px-5"
                    onPress={() => setShowUsersPopup(false)}
                >
                    <Pressable
                        className="bg-white dark:bg-gray-900 rounded-xl p-4 max-h-[75%]"
                        onPress={() => {}}
                    >
                        <View className="flex-row items-center justify-between mb-4">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                User Likes
                            </Text>

                            <TouchableOpacity
                                onPress={() => setShowUsersPopup(false)}
                            >
                                <Ionicons name="close" size={24} color="#9ca3af" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView>
                            {allUsers.map((person) => (
                                <TouchableOpacity
                                    key={person.id}
                                    onPress={() => {
                                        setShowUsersPopup(false);
                                        navigateToProfile(person.id);
                                    }}
                                    className="flex-row items-center p-2"
                                >
                                    <Avatar
                                        name={person.name}
                                        image={
                                            person.profile_image ||
                                            person.profile_picture
                                        }
                                        size={34}
                                    />

                                    <Text className="text-sm font-medium text-gray-800 dark:text-gray-100 ml-3">
                                        {person.id === currentUser?.id
                                            ? "You"
                                            : person.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}

                            {allUsers.length === 0 && (
                                <Text className="text-sm text-gray-500 text-center py-8">
                                    No reactions yet.
                                </Text>
                            )}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* COMMENTS MODAL */}
            {postIdModal && (
                <PostFeedIdModal
                    total={total}
                    others={others}
                    setShowUsersPopup={setShowUsersPopup}
                    me={me}
                    image={image}
                    setImage={setImage}
                    video={video}
                    setVideo={setVideo}
                    postComments={postComments}
                    loading={loading}
                    setLoading={setLoading}
                    showUsersPopup={showUsersPopup}
                    currentUser={currentUser}
                    usersPreview={usersPreview}
                    user={user}
                    counts={counts}
                    setShowReactions={setShowReactions}
                    reactionLoading={reactionLoading}
                    setPostComments={setPostComments}
                    commentsByPost={commentsByPost}
                    setCommentsByPost={setCommentsByPost}
                    showReactions={showReactions}
                    reactionList={REACTIONS}
                    commentInputRef={commentInputRef}
                    toggleReaction={toggleReaction}
                    onLikeClick={onLikeClick}
                    focusCommentInput={focusCommentInput}
                    myReaction={myReaction}
                    postId={post.id}
                    post={postIdModal}
                    onClose={() => setPostIdModal(null)}
                    firstUser={firstUser}
                    allUsers={allUsers}
                    getColor={getColor}
                    newComment={newComment}
                    setNewComment={setNewComment}
                    showEmoji={showEmoji}
                    setShowEmoji={setShowEmoji}
                    emojiList={emojiList}
                    setEmojiList={setEmojiList}
                    chats={chats}
                    setPosts={setPosts}
                    setPostIdModal={setPostIdModal}
                    postIdModal={postIdModal}
                    showEmojiPicker={showEmojiPicker}
                    setShowEmojiPicker={setShowEmojiPicker}
                />
            )}
        </View>
    );
}
