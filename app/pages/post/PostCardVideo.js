
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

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
    Share,
    Pressable,
} from "react-native";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";

import { useAuth } from "../../layout/AuthProvider";
import api from "../../Api/axios";

import PostOptions from "./PostOption";
import { PostFeedIdModal } from "./PostFeedIdModal";
import PostVideoCard from "./PostVideoCard";
import ReelViewerModal from "../reel/ReelViewerModal";
import LiveViewer from "../../live/LiveViewer";

const REACTION_LIST = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const API_URL = "http://192.168.1.100:8000";

const getInitial = (name) => {
    if (!name) return "?";
    return name.trim().charAt(0).toUpperCase();
};

const getColor = (value) => {
    const colors = [
        "#f87171", "#60a5fa", "#4ade80", "#c084fc",
        "#f472b6", "#facc15", "#fb923c", "#818cf8",
        "#2dd4bf", "#22d3ee", "#34d399", "#a3e635",
        "#fbbf24", "#fb7185", "#e879f9", "#a78bfa",
        "#38bdf8", "#94a3b8", "#9ca3af", "#a1a1aa",
    ];

    if (!value) return "#9ca3af";

    const str = String(value);
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
};

const UpgradeBadge = ({ upgrade }) => {
    if (upgrade?.status !== "approved") return null;

    return (
        <Ionicons
            name="checkmark-circle"
            size={16}
            color="#22c55e"
        />
    );
};

const UpgradeIcon = ({ upgrade }) => {
    if (upgrade?.status !== "approved") return null;

    const icons = {
        question_page: "globe-outline",
        author: "book-outline",
        marketer: "briefcase-outline",
    };

    const icon = icons[upgrade.profile_type];

    if (!icon) return null;

    return (
        <Ionicons
            name={icon}
            size={12}
            color="#3b82f6"
        />
    );
};

function ShareModal({
    visible,
    onClose,
    onOpenChats,
    onShare,
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/70 justify-center px-5">
                <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
                    <View className="flex-row items-center justify-between mb-5">
                        <View>
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Share
                            </Text>
                            <Text className="text-xs text-gray-500 mt-1">
                                Choose how you want to share this
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center"
                        >
                            <Ionicons name="close" size={20} color="white" />
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        onPress={onOpenChats}
                        className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-4"
                    >
                        <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                            <Ionicons
                                name="chatbubble-ellipses"
                                size={23}
                                color="#2563eb"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                Chat List
                            </Text>
                            <Text className="text-xs text-gray-500 mt-1">
                                Share with your chats
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={18}
                            color="#9ca3af"
                        />
                    </TouchableOpacity>

                    <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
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
                                    onPress={() => onShare(item.name)}
                                    className="items-center p-2"
                                >
                                    <FontAwesome5
                                        name={item.name}
                                        size={25}
                                        color={item.color}
                                    />
                                    <Text className="text-[10px] text-gray-600 dark:text-gray-300 mt-2">
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

function ShareToChatModal({
    visible,
    chats = [],
    selectedChats,
    setSelectedChats,
    sending,
    onSend,
    onClose,
}) {
    const toggleChat = (chatId) => {
        setSelectedChats((previous) =>
            previous.includes(chatId)
                ? previous.filter((id) => id !== chatId)
                : [...previous, chatId]
        );
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/70 justify-center px-4">
                <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 max-h-[85%]">
                    <View className="flex-row justify-between items-center mb-4">
                        <View>
                            <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                Share to chat
                            </Text>
                            <Text className="text-xs text-gray-500 mt-1">
                                Select one or more chats
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            disabled={sending}
                            className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center"
                        >
                            <Ionicons name="close" size={20} color="white" />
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
                        {chats.map((chat) => {
                            const isSelected = selectedChats.includes(chat.id);

                            const chatUser =
                                chat.other_user ||
                                chat.other ||
                                chat.teacher ||
                                chat.student;

                            const fullName =
                                `${chatUser?.first_name || ""} ${chatUser?.last_name || ""}`.trim() ||
                                chatUser?.name ||
                                chat.name ||
                                "Unknown User";

                            const avatar =
                                chatUser?.profile_image ||
                                chatUser?.profile_picture ||
                                chatUser?.avatar ||
                                chat.image;

                            return (
                                <TouchableOpacity
                                    key={chat.id}
                                    onPress={() => toggleChat(chat.id)}
                                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                                        isSelected
                                            ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                                            : "border-gray-200 dark:border-gray-700"
                                    }`}
                                >
                                    {avatar ? (
                                        <Image
                                            source={{
                                                uri: avatar.startsWith("http")
                                                    ? avatar
                                                    : `${API_URL}/storage/${avatar}`,
                                            }}
                                            className="w-11 h-11 rounded-full"
                                        />
                                    ) : (
                                        <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                                            <Text className="text-white font-bold">
                                                {getInitial(fullName)}
                                            </Text>
                                        </View>
                                    )}

                                    <View className="flex-1 ml-3">
                                        <Text
                                            numberOfLines={1}
                                            className={`font-semibold text-sm ${
                                                isSelected
                                                    ? "text-blue-600"
                                                    : "text-gray-900 dark:text-white"
                                            }`}
                                        >
                                            {fullName}
                                        </Text>

                                        <Text className="text-[11px] text-gray-500 mt-1">
                                            {chat.type === "group" ? "Group" : "Chat"}
                                        </Text>
                                    </View>

                                    <View
                                        className={`w-7 h-7 rounded-full items-center justify-center ${
                                            isSelected
                                                ? "bg-blue-600"
                                                : "border-2 border-gray-300"
                                        }`}
                                    >
                                        {isSelected && (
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

                        {chats.length === 0 && (
                            <View className="items-center py-10">
                                <Ionicons
                                    name="chatbubbles-outline"
                                    size={36}
                                    color="#9ca3af"
                                />
                                <Text className="text-gray-500 mt-2">
                                    No chats available
                                </Text>
                            </View>
                        )}
                    </ScrollView>

                    <TouchableOpacity
                        disabled={sending || selectedChats.length === 0}
                        onPress={onSend}
                        className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                            sending || selectedChats.length === 0
                                ? "bg-gray-400"
                                : "bg-blue-600"
                        }`}
                    >
                        {sending ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <>
                                <Ionicons
                                    name="send"
                                    size={18}
                                    color="white"
                                />
                                <Text className="text-white font-semibold ml-2">
                                    Send ({selectedChats.length})
                                </Text>
                            </>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={onClose}
                        disabled={sending}
                        className="mt-2 py-3 rounded-xl bg-gray-200 items-center"
                    >
                        <Text className="text-gray-700 font-semibold">
                            Cancel
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

function UsersLikesModal({
    visible,
    users,
    currentUser,
    onClose,
    onOpenProfile,
}) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <Pressable
                onPress={onClose}
                className="flex-1 bg-black/60 justify-center px-6"
            >
                <Pressable
                    onPress={() => {}}
                    className="bg-white dark:bg-gray-900 rounded-xl p-4 max-h-[70%]"
                >
                    <View className="flex-row items-center justify-between mb-4">
                        <Text className="text-lg font-bold text-gray-900 dark:text-white">
                            User Likes
                        </Text>

                        <TouchableOpacity onPress={onClose}>
                            <Ionicons
                                name="close"
                                size={24}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>

                    <ScrollView>
                        {users.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                onPress={() => onOpenProfile(item.id)}
                                className="flex-row items-center p-2"
                            >
                                <View
                                    style={{
                                        backgroundColor: getColor(item.id),
                                    }}
                                    className="w-9 h-9 rounded-full items-center justify-center"
                                >
                                    <Text className="text-white font-bold">
                                        {item.id === currentUser?.id
                                            ? "Y"
                                            : getInitial(item.name)}
                                    </Text>
                                </View>

                                <Text className="ml-3 text-sm font-semibold text-gray-900 dark:text-white">
                                    {item.id === currentUser?.id
                                        ? "You"
                                        : item.name}
                                </Text>
                            </TouchableOpacity>
                        ))}

                        {users.length === 0 && (
                            <Text className="text-gray-500 text-center py-6">
                                No reactions yet.
                            </Text>
                        )}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

export default function PostCardVideo({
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
    reelUsers,
    openUserReels,
    showEmoji,
    setShowEmoji,
    messageOpen,
    setMessageOpen,
    chats,
    setChats,
    commentsByPost,
    setCommentsByPost,
    sendReeling,
    setSendReeling,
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
    messageOpenShared,
    setMessageOpenShared,
    shareds,
    setShareds,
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
    video,
    setVideo,
    followedUserIds = [],
    setFollowedUserIds,
    followIdsLoaded,
    onViewPost,
}) {
    const { user } = useAuth();
    const currentUser = user;

    const [showReactions, setShowReactions] = useState(false);
    const [counts, setCounts] = useState(post.reaction_counts || {});
    const [myReaction, setMyReaction] = useState(post.my_reaction || null);
    const [usersPreview, setUsersPreview] = useState([]);
    const [postIdModal, setPostIdModal] = useState(null);
    const [reactionLoading, setReactionLoading] = useState(false);
    const [shares, setShares] = useState(false);
    const [selectedChats, setSelectedChats] = useState([]);
    const [sending, setSending] = useState(false);
    const [showUsersPopup, setShowUsersPopup] = useState(false);
    const [followLoadingId, setFollowLoadingId] = useState(null);
    const [currentPost, setCurrentPost] = useState(post);
    const [showFullText, setShowFullText] = useState(false);
    const [hasViewed, setHasViewed] = useState(false);

    const lastViewAttempt = useRef(false);

    useEffect(() => {
        setCurrentPost(post);
        setCounts(post.reaction_counts || {});
        setMyReaction(post.my_reaction || null);
        setHasViewed(false);
        lastViewAttempt.current = false;
    }, [post.id]);

    // Call onViewPost when the feed list identifies this card as visible.
    // If no callback is provided, view tracking can be triggered by the
    // parent FlatList's onViewableItemsChanged callback.
    const handleCardVisible = useCallback(async () => {
        if (hasViewed || lastViewAttempt.current) return;

        lastViewAttempt.current = true;

        try {
            if (onViewPost) {
                await onViewPost(post.id);
            } else {
                await api.post(`/api/posts/${post.id}/view`);
            }

            setHasViewed(true);
        } catch (error) {
            lastViewAttempt.current = false;
            console.error("Post view failed:", error);
        }
    }, [hasViewed, onViewPost, post.id]);

    useEffect(() => {
        const fetchReactions = async () => {
            try {
                const response = await api.get(
                    `/api/post/${post.id}/reactions`
                );

                setCounts(response.data.counts || {});
                setUsersPreview(response.data.users || []);
                setMyReaction(response.data.my_reaction || null);
            } catch (error) {
                console.error("Fetching reactions failed:", error);
            }
        };

        fetchReactions();
    }, [post.id]);

    const toggleReaction = async (emoji) => {
        if (!currentUser) {
            Alert.alert("Login required", "Please log in to react.");
            return;
        }

        if (reactionLoading) return;

        setReactionLoading(true);

        const previousReaction = myReaction;
        const previousCounts = { ...counts };

        try {
            if (previousReaction === emoji) {
                setMyReaction(null);

                setCounts((previous) => {
                    const copy = { ...previous };
                    copy[emoji] = Number(copy[emoji] || 0) - 1;

                    if (copy[emoji] <= 0) {
                        delete copy[emoji];
                    }

                    return copy;
                });

                setUsersPreview((previous) =>
                    previous.filter((item) => item.id !== currentUser.id)
                );

                await api.delete(`/api/post/${post.id}/reaction`);
                return;
            }

            setCounts((previous) => {
                const copy = { ...previous };

                if (previousReaction) {
                    copy[previousReaction] =
                        Number(copy[previousReaction] || 1) - 1;

                    if (copy[previousReaction] <= 0) {
                        delete copy[previousReaction];
                    }
                }

                copy[emoji] = Number(copy[emoji] || 0) + 1;

                return copy;
            });

            setMyReaction(emoji);

            const response = await api.post(
                `/api/post/${post.id}/reaction`,
                { emoji }
            );

            if (response?.data?.counts) {
                setCounts(response.data.counts);
            }

            if (response?.data?.users) {
                setUsersPreview(response.data.users.slice(0, 6));
            }

            if (response?.data?.my_reaction !== undefined) {
                setMyReaction(response.data.my_reaction);
            }
        } catch (error) {
            setMyReaction(previousReaction);
            setCounts(previousCounts);

            Alert.alert("Error", "Unable to update reaction.");
        } finally {
            setReactionLoading(false);
            setShowReactions(false);
        }
    };

    const onLikeClick = () => {
        toggleReaction(myReaction || "👍");
    };

    const total = Object.values(counts || {}).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    const uniqueUsers = useMemo(
        () =>
            Array.from(
                new Map(usersPreview.map((item) => [item.id, item])).values()
            ),
        [usersPreview]
    );

    const me = uniqueUsers.find(
        (item) => item.id === currentUser?.id
    );

    const others = uniqueUsers.filter(
        (item) => item.id !== currentUser?.id
    );

    const firstUser = others[0];

    const allUsers = uniqueUsers;

    const text = post.content || "";

    const hasMedia = post.media?.some(
        (item) => item.type === "image" || item.type === "video"
    );

    const contentLimit = hasMedia ? 200 : 560;

    const shouldShowMore = text.length > contentLimit;

    const displayedText =
        shouldShowMore && !showFullText
            ? `${text.substring(0, contentLimit)}...`
            : text;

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
                    ? chat.users.map((item) => item?.id)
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

    const handleFollow = async (userId) => {
        const numericTargetId = Number(userId);

        if (!numericTargetId || followLoadingId === numericTargetId) {
            return;
        }

        if (numericTargetId === loggedInUserId) return;

        if (isUserInChatList(numericTargetId)) {
            Alert.alert(
                "Already connected",
                "This user is already in your chat list."
            );
            return;
        }

        if (followedUserIds.includes(numericTargetId)) return;

        setFollowedUserIds((previous) =>
            previous.includes(numericTargetId)
                ? previous
                : [...previous, numericTargetId]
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
                data.message || "You are now following this user."
            );
        } catch (error) {
            setFollowedUserIds((previous) =>
                previous.filter((id) => id !== numericTargetId)
            );

            Alert.alert(
                "Error",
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

            Alert.alert(
                "Done",
                post?.is_advertisement === true
                    ? "Ad hidden for you."
                    : "Post hidden for you."
            );

            setPosts?.((previous) =>
                Array.isArray(previous)
                    ? previous.filter((item) => item.id !== post.id)
                    : previous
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

    const repostUserId = Number(post?.reposted_by?.id);
    const postUserId = Number(post?.user?.id);

    const findReelUserIndex = (userId) => {
        if (!Array.isArray(reelUsers)) return -1;

        return reelUsers.findIndex((item) => {
            const itemUserId = Number(item?.user?.id);
            const directUserId = Number(item?.user_id);

            const reelUserIds = Array.isArray(item?.reels)
                ? item.reels.map((reel) => Number(reel?.user_id))
                : [];

            return (
                itemUserId === userId ||
                directUserId === userId ||
                reelUserIds.includes(userId)
            );
        });
    };

    const repostUserIndex = findReelUserIndex(repostUserId);
    const userIndex = findReelUserIndex(postUserId);

    const repostUserReels =
        repostUserIndex >= 0 &&
        Array.isArray(reelUsers[repostUserIndex]?.reels)
            ? reelUsers[repostUserIndex].reels
            : [];

    const userReels =
        userIndex >= 0 && Array.isArray(reelUsers[userIndex]?.reels)
            ? reelUsers[userIndex].reels
            : [];

    const hasRepostReel = repostUserReels.length > 0;

    const hasUnviewedRepostReel = repostUserReels.some(
        (item) => item?.has_viewed !== true
    );

    const hasUnviewedReel = userReels.some(
        (item) => item?.has_viewed !== true
    );

    const shareUrl = `${API_URL}/post/${post?.id}`;

    const handleShare = async (platform) => {
        const encodedUrl = encodeURIComponent(shareUrl);

        const shareLinks = {
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
            whatsapp: `https://wa.me/?text=${encodedUrl}`,
            twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
            telegram: `https://t.me/share/url?url=${encodedUrl}`,
        };

        try {
            const url = shareLinks[platform];

            if (url) {
                await Linking.openURL(url);
            } else {
                await Share.share({ message: shareUrl });
            }

            await api.post(`/api/post/${post.id}/share`);
        } catch (error) {
            console.error("Sharing failed:", error);
            Alert.alert("Error", "Unable to share this post.");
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

    const handleSendToChats = async () => {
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
            console.error("Sharing to chat failed:", error);
            Alert.alert("Error", "Unable to share the post to all selected chats.");
        } finally {
            setSending(false);
        }
    };

    const handleLiveEnded = async (endedPost) => {
        if (!endedPost?.id) return;

        setCurrentPost((previous) => ({
            ...previous,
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

                const data = response.data;

                if (data?.ready && data?.post) {
                    setCurrentPost(data.post);
                    Alert.alert(
                        "Recording ready",
                        "The live recording is now available."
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
                    "Still processing",
                    "The live recording is taking longer than expected."
                );
                return;
            }

            setTimeout(poll, 2000);
        };

        poll();
    };

    const openProfile = (userId) => {
        // Replace this route name if your navigator uses a different name.
        setShowUsersPopup(false);
        Alert.alert(
            "Profile",
            `Connect your profile screen navigation for user ${userId}.`
        );
    };

    const openCommentModal = () => {
        setPostIdModal(post);

        setPostComments(
            commentsByPost?.[post.id] || []
        );
    };

    const renderAvatar = (name, size = 42, colorValue = name) => (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: getColor(colorValue),
            }}
            className="items-center justify-center border-2 border-gray-300"
        >
            <Text
                style={{ fontSize: size * 0.45 }}
                className="text-white font-bold"
            >
                {getInitial(name)}
            </Text>
        </View>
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
                        <ActivityIndicator
                            size="small"
                            color="#2563eb"
                        />
                        <Text className="text-blue-600 text-xs ml-2">
                            Following
                        </Text>
                    </>
                ) : (
                    <Text className="text-blue-600 text-sm font-semibold">
                        Follow
                    </Text>
                )}
            </TouchableOpacity>
        );
    };

    const renderPostOptions = () => (
        <PostOptions
            post={post}
            setPosts={setPosts}
            messageOpen={messageOpen}
            setMessageOpen={setMessageOpen}
            chats={chats}
            setChats={setChats}
        />
    );

    const renderHeaderUser = ({
        profile,
        createdAt,
        showReels,
        hasUnviewed,
        onPressReels,
    }) => (
        <View className="flex-row items-center flex-1">
            <TouchableOpacity
                onPress={onPressReels}
                disabled={!showReels}
                className="mr-3"
            >
                <View
                    className={`rounded-full ${
                        hasUnviewed
                            ? "border-2 border-green-500"
                            : "border-2 border-gray-300"
                    }`}
                >
                    {renderAvatar(profile?.name, 42, profile?.name)}
                </View>
            </TouchableOpacity>

            <View className="flex-1">
                <View className="flex-row items-center flex-wrap">
                    <TouchableOpacity
                        onPress={() => openProfile(profile?.id)}
                    >
                        <Text className="font-bold text-sm text-gray-900 dark:text-white">
                            {(profile?.name || "User").length > 9
                                ? `${profile.name.slice(0, 9)}...`
                                : profile?.name || "User"}
                        </Text>
                    </TouchableOpacity>

                    <View className="ml-2">
                        <UpgradeBadge upgrade={profile?.upgrade} />
                    </View>
                </View>

                <View className="flex-row items-center mt-1">
                    <UpgradeIcon upgrade={profile?.upgrade} />

                    <Text className="text-xs text-gray-500 mx-2">
                        •
                    </Text>

                    <Text className="text-xs text-gray-500">
                        {createdAt}
                    </Text>
                </View>
            </View>
        </View>
    );

    return (
        <View
            className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 mb-3 pb-3 w-full"
            onLayout={handleCardVisible}
        >
            {post.is_repost && (
                <View className="flex-row items-center justify-between p-4 bg-gray-100 dark:bg-gray-800">
                    <View className="flex-row items-center flex-1">
                        <TouchableOpacity
                            onPress={() => {
                                if (repostUserIndex !== -1 && hasRepostReel) {
                                    openUserReels(repostUserIndex);
                                }
                            }}
                            disabled={!hasRepostReel}
                            className="mr-3"
                        >
                            <View
                                className={`rounded-full ${
                                    hasRepostReel && hasUnviewedRepostReel
                                        ? "border-2 border-green-500"
                                        : "border-2 border-gray-300"
                                }`}
                            >
                                {renderAvatar(
                                    post?.reposted_by?.name,
                                    42,
                                    post?.reposted_by?.name
                                )}
                            </View>
                        </TouchableOpacity>

                        <View className="flex-1">
                            <View className="flex-row items-center">
                                <TouchableOpacity
                                    onPress={() =>
                                        openProfile(post.reposted_by?.id)
                                    }
                                >
                                    <Text className="font-bold text-sm text-gray-900 dark:text-white">
                                        {post.reposted_by?.name?.length > 9
                                            ? `${post.reposted_by.name.slice(0, 9)}...`
                                            : post.reposted_by?.name}
                                    </Text>
                                </TouchableOpacity>

                                <View className="ml-2">
                                    <UpgradeBadge
                                        upgrade={post.reposted_by?.upgrade}
                                    />
                                </View>
                            </View>

                            <View className="flex-row items-center mt-1">
                                <UpgradeIcon
                                    upgrade={post.reposted_by?.upgrade}
                                />
                                <Text className="text-xs text-gray-500 mx-2">
                                    •
                                </Text>
                                <Text className="text-xs text-gray-500">
                                    {post.created_at}
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View className="flex-row items-center">
                        {renderFollowButton()}
                        <View className="ml-2">
                            {renderPostOptions()}
                        </View>

                        <TouchableOpacity
                            onPress={confirmHidePost}
                            className="ml-2 p-1"
                        >
                            <Ionicons
                                name="close"
                                size={22}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            <View className="flex-row items-start justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                <View className="flex-1">
                    {renderHeaderUser({
                        profile: post.user,
                        createdAt: post.is_repost
                            ? post.original_created_at
                            : post.created_at,
                        showReels: userReels.length > 0,
                        hasUnviewed: hasUnviewedReel,
                        onPressReels: () => {
                            if (userIndex >= 0 && userReels.length > 0) {
                                openUserReels(userIndex);
                            }
                        },
                    })}

                    {post.is_advertisement === true && (
                        <View className="flex-row items-center mt-2">
                            <Ionicons
                                name="ribbon-outline"
                                size={15}
                                color="#9ca3af"
                            />
                            <Text className="text-xs text-gray-500 ml-1 font-semibold">
                                {post.advertisement?.type === "advertisement"
                                    ? "Advertisement"
                                    : "Sponsorship"}
                            </Text>
                        </View>
                    )}
                </View>

                {!post.is_repost && (
                    <View className="flex-row items-center ml-2">
                        {renderFollowButton()}

                        <View className="ml-2">
                            {renderPostOptions()}
                        </View>

                        <TouchableOpacity
                            onPress={confirmHidePost}
                            className="ml-2 p-1"
                        >
                            <Ionicons
                                name="close"
                                size={22}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {post.is_repost && (
                <Text className="text-xs italic text-gray-500 px-4 pt-2">
                    Reposted
                </Text>
            )}

            {text.length > 0 && (
                <View className="px-4 pt-3">
                    <Text className="text-sm leading-6 text-gray-900 dark:text-gray-100">
                        {displayedText}
                    </Text>

                    {shouldShowMore && (
                        <TouchableOpacity
                            onPress={() =>
                                setShowFullText((previous) => !previous)
                            }
                        >
                            <Text className="text-blue-500 font-semibold text-sm mt-1">
                                {showFullText ? "See less" : "See more"}
                            </Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            <View className="mt-3">
                {currentPost?.is_live &&
                currentPost?.live_status === "live" ? (
                    <LiveViewer
                        post={currentPost}
                        onEnded={handleLiveEnded}
                    />
                ) : (
                    currentPost?.media
                        ?.filter((item) => item.type === "video")
                        .map((item) => (
                            <PostVideoCard
                                key={item.id || item.url || item.path}
                                v={item}
                                post={currentPost}
                            />
                        ))
                )}
            </View>

            <View className="flex-row items-center justify-between px-4 mt-4">
                <TouchableOpacity
                    onPress={() => setShowUsersPopup(true)}
                    className="flex-row items-center flex-1"
                >
                    {Object.keys(counts).map((emoji) => (
                        <Text key={emoji} className="text-base mr-1">
                            {emoji}
                        </Text>
                    ))}

                    {total > 0 && (
                        <Text
                            numberOfLines={1}
                            className="text-xs text-gray-600 dark:text-gray-300 ml-1"
                        >
                            {me ? "You" : firstUser?.name || ""}
                            {me && total > 1 ? ", " : ""}
                            {others.length > 0
                                ? others.length === 1
                                    ? others[0].name
                                    : `${others[0].name} and ${others.length - 1} other${others.length - 1 > 1 ? "s" : ""}`
                                : ""}
                        </Text>
                    )}
                </TouchableOpacity>

                <View className="flex-row items-center">
                    <View className="flex-row items-center ml-2">
                        <Text className="text-xs text-gray-500 mr-1">
                            {post.comments_count || 0}
                        </Text>
                        <Ionicons
                            name="chatbubble-outline"
                            size={15}
                            color="#9ca3af"
                        />
                    </View>

                    <View className="flex-row items-center ml-3">
                        <Text className="text-xs text-gray-500 mr-1">
                            {post.shares_count || 0}
                        </Text>
                        <Ionicons
                            name="share-social-outline"
                            size={16}
                            color="#9ca3af"
                        />
                    </View>

                    {!post.is_advertisement &&
                        post.user?.id !== user?.id &&
                        post.is_repost && (
                            <View className="flex-row items-center ml-3">
                                <Text className="text-xs text-gray-500 mr-1">
                                    {post.reposts_count || 0}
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

            <View className="flex-row items-center justify-around py-3 mt-3 border-t border-gray-100 dark:border-gray-800">
                <View className="flex-1 items-center">
                    {showReactions && (
                        <View className="flex-row items-center bg-gray-100 dark:bg-gray-800 rounded-full px-2 py-1 mb-2">
                            {REACTION_LIST.map((emoji) => (
                                <TouchableOpacity
                                    key={emoji}
                                    disabled={reactionLoading}
                                    onPress={() => toggleReaction(emoji)}
                                    className="px-1"
                                >
                                    <Text className="text-2xl">
                                        {emoji}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}

                    <TouchableOpacity
                        onLongPress={() => setShowReactions(true)}
                        onPress={onLikeClick}
                        disabled={reactionLoading}
                        className="flex-row items-center"
                    >
                        {reactionLoading ? (
                            <ActivityIndicator
                                size="small"
                                color="#2563eb"
                            />
                        ) : (
                            <Ionicons
                                name="thumbs-up-outline"
                                size={21}
                                color={myReaction ? "#2563eb" : "#6b7280"}
                            />
                        )}

                        <Text
                            className={`ml-2 font-semibold text-sm ${
                                myReaction
                                    ? "text-blue-600"
                                    : "text-gray-600 dark:text-gray-300"
                            }`}
                        >
                            {myReaction || "Like"}
                        </Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    onPress={openCommentModal}
                    className="flex-1 flex-row items-center justify-center"
                >
                    <Ionicons
                        name="chatbubble-outline"
                        size={21}
                        color="#6b7280"
                    />
                    <Text className="ml-2 font-semibold text-sm text-gray-600 dark:text-gray-300">
                        Comment
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => setShares(true)}
                    className="flex-1 flex-row items-center justify-center"
                >
                    <Ionicons
                        name="share-social-outline"
                        size={21}
                        color="#6b7280"
                    />
                    <Text className="ml-2 font-semibold text-sm text-gray-600 dark:text-gray-300">
                        Share
                    </Text>
                </TouchableOpacity>
            </View>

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
                    reactionList={REACTION_LIST}
                    commentInputRef={null}
                    toggleReaction={toggleReaction}
                    onLikeClick={onLikeClick}
                    focusCommentInput={() => {}}
                    myReaction={myReaction}
                    postId={post.id}
                    post={postIdModal}
                    onClose={() => setPostIdModal(null)}
                    newComment={newComment}
                    setNewComment={setNewComment}
                    showEmoji={showEmoji}
                    setShowEmoji={setShowEmoji}
                    emojiList={emojiList}
                    setEmojiList={setEmojiList}
                />
            )}

            <ShareModal
                visible={shares}
                onClose={() => setShares(false)}
                onOpenChats={() => {
                    setShares(false);
                    setMessageOpenShare(true);
                }}
                onShare={handleShare}
            />

            <ShareToChatModal
                visible={messageOpenShare}
                chats={chats || []}
                selectedChats={selectedChats}
                setSelectedChats={setSelectedChats}
                sending={sending}
                onSend={handleSendToChats}
                onClose={() => {
                    if (sending) return;
                    setMessageOpenShare(false);
                    setSelectedChats([]);
                }}
            />

            <UsersLikesModal
                visible={showUsersPopup}
                users={allUsers}
                currentUser={currentUser}
                onClose={() => setShowUsersPopup(false)}
                onOpenProfile={openProfile}
            />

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
                    sending={sendReeling}
                    setSending={setSendReeling}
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
                    messageOpenShare={messageOpenShared}
                    setMessageOpenShare={setMessageOpenShared}
                    openReport={openReport}
                    setOpenReport={setOpenReport}
                    shares={shareds}
                    setShares={setShareds}
                />
            )}
        </View>
    );
}
