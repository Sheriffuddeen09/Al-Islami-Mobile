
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
    Pressable,
    ScrollView,
    FlatList,
    Modal,
    ActivityIndicator,
    Linking,
    Share,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from "react-native";

import { Ionicons, FontAwesome } from "@expo/vector-icons";

import { useRoute, useNavigation } from "@react-navigation/native";

import api from "../../Api/axios";

import PostComment from "./PostComment";
import ReplyImageSlider from "./ReplyImageSlider";
import { useAuth } from "../../layout/AuthProvider";
import { PostCommentInput } from "./PostCommentInput";
import PostOptionsId from "./PostOptionId";
import ImageFlex from "./ImageFlex";

// --------------------------------------------------
// SERVER URL
// --------------------------------------------------

const getServerBaseUrl = () => {
    const baseURL = api.defaults.baseURL || "http://127.0.0.1:8000";

    return baseURL
        .replace(/\/api\/?$/, "")
        .replace(/\/$/, "");
};

const getMediaUrl = (url) => {
    if (!url) return null;

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("file://")
    ) {
        return url;
    }

    return `${getServerBaseUrl()}/${url.replace(/^\/+/, "")}`;
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function PostImagePageId({
    image,
    postComments,
    setPostComments,
    showUsersPopup,
    setShowUsersPopup,
    loadingComment,
    showEmoji,
    setShowEmoji,
    emojiList,
    newComment,
    setNewComment,
    setImage,
    post,
    setPost,
    postId,
    chats,
    commentsByPost,
    setCommentsByPost,
    user,
    setEmojiList,
    postIdModal,
    setPostIdModal,
    video,
    setVideo,
    onOpenProfile,
    onClose,
}) {
    const route = useRoute();
    const navigation = useNavigation();

    const id = route?.params?.id || postId || post?.id;

    const { user: currentUser } = useAuth();

    // --------------------------------------------------
    // STATES
    // --------------------------------------------------

    const [counts, setCounts] = useState({});
    const [myReaction, setMyReaction] = useState(null);
    const [usersPreview, setUsersPreview] = useState([]);

    const [loading, setLoading] = useState(true);

    const [showMore, setShowMore] = useState(false);
    const [showReactions, setShowReactions] = useState(false);
    const [showCommentPop, setShowCommentPop] = useState(false);

    const [notify, setNotify] = useState({
        message: "",
        type: "",
    });

    const [reactionLoading, setReactionLoading] = useState(false);

    const [messageOpenShare, setMessageOpenShare] = useState(false);
    const [shares, setShares] = useState(false);

    const [selectedChats, setSelectedChats] = useState([]);
    const [sending, setSending] = useState(false);

    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [showOverlay, setShowOverlay] = useState(true);

    const [commentModalVisible, setCommentModalVisible] = useState(false);

    const commentInputRef = useRef(null);
    const notificationTimerRef = useRef(null);

    // --------------------------------------------------
    // NOTIFICATION
    // --------------------------------------------------

    const showNotification = useCallback((message, type = "success") => {
        setNotify({ message, type });

        if (notificationTimerRef.current) {
            clearTimeout(notificationTimerRef.current);
        }

        notificationTimerRef.current = setTimeout(() => {
            setNotify({
                message: "",
                type: "",
            });
        }, 5000);
    }, []);

    useEffect(() => {
        return () => {
            if (notificationTimerRef.current) {
                clearTimeout(notificationTimerRef.current);
            }
        };
    }, []);

    // --------------------------------------------------
    // FETCH POST
    // --------------------------------------------------

    useEffect(() => {
        let cancelled = false;

        const fetchPost = async () => {
            if (!id) {
                setLoading(false);
                return;
            }

            setLoading(true);

            try {
                const response = await api.get(`/api/posts/${id}`);

                if (!cancelled) {
                    setPost(response.data.post);
                }
            } catch (error) {
                console.error(
                    "Unable to load post:",
                    error.response?.data || error
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchPost();

        return () => {
            cancelled = true;
        };
    }, [id, setPost]);

    // --------------------------------------------------
    // POST TIME
    // --------------------------------------------------

    const formatPostTime = (date) => {
        if (!date) return "";

        const created = new Date(date);
        const now = new Date();

        const diffMs = now - created;

        if (Number.isNaN(created.getTime())) {
            return "";
        }

        const diffSeconds = Math.max(
            0,
            Math.floor(diffMs / 1000)
        );

        if (diffSeconds < 60) {
            return `${diffSeconds} sec${diffSeconds === 1 ? "" : "s"}`;
        }

        const diffMinutes = Math.floor(diffSeconds / 60);

        if (diffMinutes < 60) {
            return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"}`;
        }

        const diffHours = Math.floor(diffMinutes / 60);

        if (diffHours < 24) {
            return `${diffHours} hour${diffHours === 1 ? "" : "s"}`;
        }

        const diffDays = Math.floor(diffHours / 24);

        return `${diffDays} day${diffDays === 1 ? "" : "s"}`;
    };

    // --------------------------------------------------
    // SHARE URL
    // --------------------------------------------------

    const shareUrl = useMemo(() => {
        if (!post?.id) return "";

        return `${getServerBaseUrl()}/post/${post.id}`;
    }, [post?.id]);

    const shareLinks = useMemo(() => ({
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
        twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
    }), [shareUrl]);

    const handleShare = async (platform) => {
        try {
            const url = shareLinks[platform];

            if (url) {
                await Linking.openURL(url);
            } else {
                await Share.share({
                    message: shareUrl,
                    url: shareUrl,
                });
            }

            await api.post(`/api/post/${post.id}/share`);
        } catch (error) {
            console.error("Share failed:", error);
            showNotification("Unable to share post.", "error");
        }
    };

    // --------------------------------------------------
    // SHARE TO CHAT
    // --------------------------------------------------

    const shareToChat = async (chatId) => {
        await api.post(`/api/chats/${chatId}/messages`, {
            type: "link",
            message: shareUrl,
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

            showNotification("Post shared successfully.");
        } catch (error) {
            console.error(
                "Unable to share to chats:",
                error.response?.data || error
            );

            showNotification("Unable to share post to chats.", "error");
        } finally {
            setSending(false);
        }
    };

    // --------------------------------------------------
    // REACTIONS
    // --------------------------------------------------

    const reactionList = [
        "❤️",
        "👍",
        "😂",
        "😮",
        "😢",
        "🔥",
    ];

    const toggleReaction = async (emoji) => {
        if (!currentUser) {
            showNotification("Please log in to react.", "error");
            return;
        }

        if (reactionLoading || !post?.id) return;

        setReactionLoading(true);

        try {
            if (myReaction === emoji) {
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
                    previous.filter(
                        (item) => item.id !== currentUser.id
                    )
                );

                await api.delete(`/api/post/${post.id}/reaction`);

                return;
            }

            setCounts((previous) => {
                const copy = { ...previous };

                if (myReaction) {
                    copy[myReaction] = Number(
                        copy[myReaction] || 1
                    ) - 1;

                    if (copy[myReaction] <= 0) {
                        delete copy[myReaction];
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
                setUsersPreview(
                    response.data.users.slice(0, 6)
                );
            }

            if (response?.data?.my_reaction !== undefined) {
                setMyReaction(response.data.my_reaction);
            }
        } catch (error) {
            console.error("Reaction error:", error);

            showNotification("Reaction error.", "error");
        } finally {
            setReactionLoading(false);
            setShowReactions(false);
        }
    };

    const onLikeClick = () => {
        toggleReaction(myReaction || "👍");
    };

    // --------------------------------------------------
    // LOAD REACTIONS
    // --------------------------------------------------

    useEffect(() => {
        if (!post) return;

        setCounts(post.reaction_counts || {});
        setMyReaction(post.my_reaction || null);

        setUsersPreview(
            post.reacted_users?.slice(0, 6) || []
        );
    }, [post]);

    useEffect(() => {
        if (!post?.id) return;

        let cancelled = false;

        api.get(`/api/post/${post.id}/reactions`)
            .then((response) => {
                if (cancelled) return;

                setCounts(response.data.counts || []);

                setUsersPreview(
                    response.data.users?.slice(0, 6) || []
                );

                setMyReaction(
                    response.data.my_reaction || null
                );
            })
            .catch((error) => {
                console.error("Unable to fetch reactions:", error);
            });

        return () => {
            cancelled = true;
        };
    }, [post?.id]);

    // --------------------------------------------------
    // REACTION COUNTS
    // --------------------------------------------------

    const total = Object.values(counts || {}).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    const me = usersPreview.find(
        (item) => item.id === currentUser?.id
    );

    const uniqueUsers = Array.from(
        new Map(
            usersPreview.map((item) => [item.id, item])
        ).values()
    );

    const others = uniqueUsers.filter(
        (item) => item.id !== currentUser?.id
    );

    const firstUser = others[0];
    const lastUser = others[others.length - 1];

    const othersCount = Math.max(
        0,
        total -
        (me ? 1 : 0) -
        (others.length > 1 ? 2 : others.length)
    );

    const allUsers = uniqueUsers;

    // --------------------------------------------------
    // AVATAR COLORS
    // --------------------------------------------------

    const colors = [
        "bg-red-400",
        "bg-blue-400",
        "bg-green-400",
        "bg-purple-400",
        "bg-pink-400",
        "bg-yellow-400",
        "bg-orange-400",
        "bg-indigo-400",
        "bg-teal-400",
        "bg-cyan-400",
        "bg-emerald-400",
        "bg-lime-400",
        "bg-amber-400",
        "bg-rose-400",
        "bg-fuchsia-400",
        "bg-violet-400",
        "bg-sky-400",
        "bg-slate-400",
        "bg-gray-400",
        "bg-zinc-400",
        "bg-stone-400",
        "bg-neutral-400",
        "bg-red-500",
        "bg-blue-500",
    ];

    const getColor = (value) => {
        if (!value) return "bg-gray-400";

        const stringValue = String(value);

        let hash = 0;

        for (let index = 0; index < stringValue.length; index++) {
            hash =
                stringValue.charCodeAt(index) +
                ((hash << 5) - hash);
        }

        return colors[Math.abs(hash) % colors.length];
    };

    const getInitial = (name) => {
        if (!name) return "?";

        return name.trim().charAt(0).toUpperCase();
    };

    // --------------------------------------------------
    // COMMENT HELPERS
    // --------------------------------------------------

    const focusCommentInput = () => {
        setTimeout(() => {
            commentInputRef.current?.focus?.();
        }, 250);
    };

    const handleCommentPop = () => {
        setShowCommentPop((previous) => !previous);

        if (!showCommentPop) {
            focusCommentInput();
        }
    };

    const addReplyToComment = (
        comments,
        parentId,
        reply
    ) => {
        return comments.map((comment) => {
            if (comment.id === parentId) {
                return {
                    ...comment,
                    replies: [
                        ...(comment.replies || []),
                        reply,
                    ],
                };
            }

            if (comment.replies?.length) {
                return {
                    ...comment,
                    replies: addReplyToComment(
                        comment.replies,
                        parentId,
                        reply
                    ),
                };
            }

            return comment;
        });
    };

    // --------------------------------------------------
    // COMMENT SUBMISSION
    // --------------------------------------------------

    const postComment = async (
        emoji = null,
        imageFile = null,
        parentId = null
    ) => {
        const commentText = newComment?.trim() || "";

        if (!commentText && !emoji && !imageFile) {
            return;
        }

        if (!postId && !post?.id) {
            showNotification("Post not found.", "error");
            return;
        }

        const formData = new FormData();

        if (emoji) {
            formData.append("body", emoji);
        } else if (commentText) {
            formData.append("body", commentText);
        }

        if (imageFile) {
            const uploadFile = {
                uri: imageFile.uri,
                name:
                    imageFile.fileName ||
                    imageFile.name ||
                    `comment-${Date.now()}.jpg`,
                type:
                    imageFile.mimeType ||
                    imageFile.type ||
                    "image/jpeg",
            };

            formData.append("image", uploadFile);
        }

        try {
            setLoading(true);

            const response = await api.post(
                `/api/posts/${postId || post.id}/comments`,
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            setPostComments((previous) =>
                parentId
                    ? addReplyToComment(
                        previous,
                        parentId,
                        response.data.comment
                    )
                    : [
                        response.data.comment,
                        ...previous,
                    ]
            );

            setNewComment("");
            setImage(null);
            setShowEmoji(false);

            if (setVideo) {
                setVideo(null);
            }
        } catch (error) {
            console.error(
                "Comment submission failed:",
                error.response?.data || error
            );

            showNotification("Unable to post comment.", "error");
        } finally {
            setLoading(false);
        }
    };

    // --------------------------------------------------
    // POST TEXT AND IMAGE
    // --------------------------------------------------

    const text = post?.content || "";

    const hasLongText = text.length > 200;

    const shortText = hasLongText
        ? `${text.substring(0, 200)}...`
        : text;

    const imageMedia = post?.media?.find(
        (mediaItem) => mediaItem.type === "image"
    );

    const imageUrl = getMediaUrl(
        imageMedia?.url ||
        imageMedia?.media_url ||
        imageMedia?.path
    );

    const postImages = useMemo(() => {
        return (post?.media || [])
            .filter((mediaItem) => mediaItem.type === "image")
            .map((mediaItem) => ({
                ...mediaItem,
                url: getMediaUrl(
                    mediaItem.url ||
                    mediaItem.media_url ||
                    mediaItem.path
                ),
            }));
    }, [post?.media]);

    // --------------------------------------------------
    // PROFILE NAVIGATION
    // --------------------------------------------------

    const openProfile = (userId) => {
        if (!userId) return;

        if (onOpenProfile) {
            onOpenProfile(userId);
        }
    };

    // --------------------------------------------------
    // CLOSE PAGE
    // --------------------------------------------------

    const goBack = () => {
        if (onClose) {
            onClose();
            return;
        }

        if (navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate("Home");
        }
    };

    // --------------------------------------------------
    // CHAT AVATAR
    // --------------------------------------------------

    const getChatUser = (chat) => {
        return (
            chat.other_user ||
            chat.other ||
            chat.teacher ||
            chat.student ||
            {}
        );
    };

    const getChatName = (chat) => {
        const chatUser = getChatUser(chat);

        const name = [
            chatUser.first_name,
            chatUser.last_name,
        ].filter(Boolean).join(" ").trim();

        return (
            name ||
            chatUser.name ||
            chat.name ||
            "Unknown User"
        );
    };

    const getChatAvatar = (chat) => {
        const chatUser = getChatUser(chat);

        return getMediaUrl(
            chatUser.profile_image ||
            chatUser.profile_picture ||
            chatUser.avatar ||
            chat.image
        );
    };

    // --------------------------------------------------
    // LOADING
    // --------------------------------------------------

    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-neutral-950">
                <ActivityIndicator
                    size="large"
                    color="#ffffff"
                />

                <Text className="mt-4 text-sm text-white/70">
                    Loading Image
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // NO IMAGE
    // --------------------------------------------------

    if (!imageUrl) {
        return (
            <View className="flex-1 items-center justify-center bg-neutral-950 px-6">
                <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-white/10">
                    <Ionicons
                        name="image-outline"
                        size={32}
                        color="#ffffff"
                    />
                </View>

                <Text className="text-lg font-semibold text-white">
                    No Image available
                </Text>

                <Pressable
                    onPress={goBack}
                    className="mt-5 rounded-full bg-white px-6 py-3"
                >
                    <Text className="text-sm font-semibold text-black">
                        Go back
                    </Text>
                </Pressable>
            </View>
        );
    }

    // --------------------------------------------------
    // COMMENT SCREEN
    // --------------------------------------------------

    const commentScreen = (
        <KeyboardAvoidingView
            className="flex-1 bg-white dark:bg-black"
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
        >
            {/* HEADER */}

            <View className="flex-row items-center justify-between border-b border-gray-200 p-4 dark:border-gray-800">
                <Pressable
                    onPress={() => openProfile(post?.user?.id)}
                    className="flex-1 flex-row items-center gap-3"
                >
                    <View
                        className={`h-12 w-12 items-center justify-center rounded-full ${getColor(post?.user?.name)}`}
                    >
                        <Text className="text-xl font-bold text-white">
                            {getInitial(post?.user?.first_name)}
                        </Text>
                    </View>

                    <View className="flex-1">
                        <Text className="font-semibold text-gray-900 dark:text-white">
                            {post?.user?.first_name || "Unknown"}{" "}
                            {post?.user?.last_name || ""}
                        </Text>

                        <Text className="text-xs text-gray-500">
                            {formatPostTime(post?.created_at)}
                        </Text>
                    </View>
                </Pressable>

                <View className="flex-row items-center gap-3">
                    <PostOptionsId
                        post={post}
                        chats={chats}
                    />

                    <Pressable
                        onPress={handleCommentPop}
                        className="h-10 w-10 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800"
                    >
                        <Ionicons
                            name="close"
                            size={23}
                            color="#111827"
                        />
                    </Pressable>
                </View>
            </View>

            {/* POST TEXT */}

            {post?.content ? (
                <View className="max-h-32 px-5 py-3">
                    <ScrollView nestedScrollEnabled>
                        <Text className="text-xs leading-6 text-gray-800 dark:text-gray-200">
                            {showMore ? text : shortText}

                            {hasLongText && (
                                <Text
                                    onPress={() =>
                                        setShowMore((previous) => !previous)
                                    }
                                    className="font-semibold text-blue-600"
                                >
                                    {showMore ? " See less" : " See more"}
                                </Text>
                            )}
                        </Text>
                    </ScrollView>
                </View>
            ) : null}

            {/* POST IMAGES / INTERACTIONS */}

            {postImages.length > 0 && (
                <View className="w-full">
                    <ImageFlex
                        media={postImages}
                        postId={post.id}
                        post={post}
                        setShowCommentPop={setShowCommentPop}
                        counts={counts}
                        total={total}
                        me={me}
                        firstUser={firstUser}
                        others={others}
                        allUsers={allUsers}
                        myReaction={myReaction}
                        reactionList={reactionList}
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
                        commentInputRef={commentInputRef}
                        focusCommentInput={focusCommentInput}
                        newComment={newComment}
                        setNewComment={setNewComment}
                        commentsByPost={commentsByPost}
                        setCommentsByPost={setCommentsByPost}
                        loading={loadingComment}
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
                        user={user}
                        image={image}
                        usersPreview={usersPreview}
                        setImage={setImage}
                        video={video}
                        setVideo={setVideo}
                    />
                </View>
            )}

            {/* COUNTS */}

            <View className="mx-4 flex-row items-center justify-between border-t border-gray-200 py-3 dark:border-gray-800">
                <Pressable
                    onPress={() => setShowUsersPopup(true)}
                    className="flex-1 flex-row items-center gap-2"
                >
                    <View className="flex-row">
                        {Object.keys(counts).map((emoji) => (
                            <Text
                                key={emoji}
                                className="mr-1 text-xs"
                            >
                                {emoji}
                            </Text>
                        ))}
                    </View>

                    {total > 0 && (
                        <Text className="text-xs text-gray-800 dark:text-gray-200">
                            {me ? "You" : ""}

                            {me && othersCount > 0 ? " and " : ""}

                            {othersCount > 0
                                ? `${othersCount} other${othersCount > 1 ? "s" : ""}`
                                : ""}
                        </Text>
                    )}
                </Pressable>

                <View className="flex-row items-center gap-3">
                    <View className="flex-row items-center gap-1">
                        <Text className="text-xs text-gray-800 dark:text-gray-200">
                            {post?.comments_count || 0}
                        </Text>

                        <Ionicons
                            name="chatbubble-outline"
                            size={16}
                            color="#64748b"
                        />
                    </View>

                    <View className="flex-row items-center gap-1">
                        <Text className="text-xs text-gray-800 dark:text-gray-200">
                            {post?.shares_count || 0}
                        </Text>

                        <Ionicons
                            name="share-social-outline"
                            size={18}
                            color="#64748b"
                        />
                    </View>
                </View>
            </View>

            {/* REACTION OPTIONS */}

            {showReactions && (
                <View className="mx-3 mb-2 flex-row items-center justify-center gap-3 rounded-full bg-gray-100 py-3 dark:bg-gray-800">
                    {reactionList.map((emoji) => (
                        <Pressable
                            key={emoji}
                            disabled={reactionLoading}
                            onPress={() => toggleReaction(emoji)}
                        >
                            <Text className="text-2xl">
                                {emoji}
                            </Text>
                        </Pressable>
                    ))}

                    <Pressable
                        onPress={() => {
                            setShowReactions(false);
                            setShowEmoji(true);
                        }}
                        className="h-8 w-8 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700"
                    >
                        <Text className="text-xl font-bold text-gray-700 dark:text-white">
                            +
                        </Text>
                    </Pressable>
                </View>
            )}

            {/* ACTION BUTTONS */}

            <View className="flex-row items-center justify-around border-t border-gray-200 px-2 py-3 dark:border-gray-800">
                <Pressable
                    onPress={onLikeClick}
                    onLongPress={() => setShowReactions((previous) => !previous)}
                    className="flex-row items-center gap-2"
                >
                    <Ionicons
                        name={myReaction ? "thumbs-up" : "thumbs-up-outline"}
                        size={22}
                        color={myReaction ? "#2563eb" : "#64748b"}
                    />

                    <Text className="font-semibold text-gray-800 dark:text-white">
                        Like
                    </Text>
                </Pressable>

                <Pressable
                    onPress={handleCommentPop}
                    className="flex-row items-center gap-2"
                >
                    <Ionicons
                        name="chatbubble-outline"
                        size={22}
                        color="#64748b"
                    />

                    <Text className="font-semibold text-gray-800 dark:text-white">
                        Comment
                    </Text>
                </Pressable>

                <Pressable
                    onPress={() => setShares(true)}
                    className="flex-row items-center gap-2"
                >
                    <Ionicons
                        name="share-social-outline"
                        size={22}
                        color="#64748b"
                    />

                    <Text className="font-semibold text-gray-800 dark:text-white">
                        Share
                    </Text>
                </Pressable>
            </View>

            {/* COMMENTS LIST */}

            <View className="min-h-0 flex-1">
                {post && (
                    <PostComment
                        postId={post.id}
                        image={image}
                        post={post}
                        postComments={postComments}
                        setPostComments={setPostComments}
                        commentsByPost={commentsByPost}
                        setCommentsByPost={setCommentsByPost}
                    />
                )}
            </View>

            {/* COMMENT INPUT */}

            <View className="border-t border-gray-200 p-2 dark:border-gray-800">
                <PostCommentInput
                    newComment={newComment}
                    loading={loadingComment}
                    setNewComment={setNewComment}
                    setImage={setImage}
                    video={video}
                    setVideo={setVideo}
                    image={image}
                    showEmoji={showEmoji}
                    setShowEmoji={setShowEmoji}
                    emojiList={emojiList}
                    postComment={postComment}
                    commentInputRef={commentInputRef}
                />
            </View>
        </KeyboardAvoidingView>
    );

    // --------------------------------------------------
    // MAIN PAGE
    // --------------------------------------------------

    return (
        <View className="flex-1 bg-neutral-950">
            {/* TOP BAR */}

            <View className="absolute left-4 right-4 top-3 z-50 flex-row items-center gap-4">
                <Pressable
                    onPress={goBack}
                    className="h-10 w-10 items-center justify-center rounded-full bg-white"
                >
                    <Ionicons
                        name="close"
                        size={25}
                        color="#000000"
                    />
                </Pressable>

                <Pressable onPress={goBack}>
                    <Image
                        source={require("../../../../assets/favicon.png")}
                        className="h-10 w-10 rounded-full bg-white"
                        resizeMode="contain"
                    />
                </Pressable>
            </View>

            {/* IMAGE VIEWER */}

            <View className="flex-1 items-center justify-center">
                {postImages.length > 0 && (
                    <ReplyImageSlider
                        images={postImages.map((item) => item.url)}
                        post={post}
                        chats={chats}
                        showOverlay={showOverlay}
                        showMore={showMore}
                        text={text}
                        shortText={shortText}
                        hasLongText={hasLongText}
                        showReactions={showReactions}
                        setShowReactions={setShowReactions}
                        handleCommentPop={handleCommentPop}
                        setShowMore={setShowMore}
                        reactionList={reactionList}
                        reactionLoading={reactionLoading}
                        toggleReaction={toggleReaction}
                        setShowEmoji={setShowEmoji}
                        total={total}
                        myReaction={myReaction}
                        setShares={setShares}
                        setShowOverlay={setShowOverlay}
                        getColor={getColor}
                        getInitial={getInitial}
                    />
                )}
            </View>

            {/* COMMENT MODAL */}

            <Modal
                visible={showCommentPop}
                animationType="slide"
                presentationStyle="pageSheet"
                onRequestClose={() => setShowCommentPop(false)}
            >
                <View className="flex-1 bg-white dark:bg-black">
                    {commentScreen}
                </View>
            </Modal>

            {/* SHARE MODAL */}

            <Modal
                visible={shares}
                transparent
                animationType="fade"
                onRequestClose={() => setShares(false)}
            >
                <View className="flex-1 items-center justify-center bg-black/70 px-4">
                    <View className="w-full max-w-sm rounded-2xl border border-gray-200/20 bg-white p-5 dark:bg-gray-950">
                        {/* CLOSE */}

                        <Pressable
                            onPress={() => setShares(false)}
                            className="absolute right-3 top-3 z-10 h-9 w-9 items-center justify-center rounded-full bg-gray-800"
                        >
                            <Ionicons
                                name="close"
                                size={19}
                                color="#ffffff"
                            />
                        </Pressable>

                        {/* TITLE */}

                        <View className="mb-5 items-center">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Share
                            </Text>

                            <Text className="mt-1 text-xs text-gray-500">
                                Choose how you want to share this
                            </Text>
                        </View>

                        {/* CHAT LIST */}

                        <Pressable
                            onPress={() => {
                                setShares(false);
                                setMessageOpenShare(true);
                            }}
                            className="mb-4 flex-row items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                        >
                            <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-100">
                                <Ionicons
                                    name="chatbubbles"
                                    size={23}
                                    color="#2563eb"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-sm font-semibold text-gray-900 dark:text-white">
                                    Chat List
                                </Text>

                                <Text className="text-xs text-gray-500">
                                    Share with your chats
                                </Text>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={18}
                                color="#64748b"
                            />
                        </Pressable>

                        {/* SOCIAL SHARE */}

                        <View className="border-t border-gray-200 pt-4 dark:border-gray-800">
                            <View className="flex-row justify-around">
                                <Pressable
                                    onPress={() => handleShare("facebook")}
                                    className="items-center gap-2"
                                >
                                    <FontAwesome
                                        name="facebook"
                                        size={27}
                                        color="#1877F2"
                                    />

                                    <Text className="text-[11px] text-gray-700 dark:text-gray-300">
                                        Facebook
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("whatsapp")}
                                    className="items-center gap-2"
                                >
                                    <FontAwesome
                                        name="whatsapp"
                                        size={27}
                                        color="#25D366"
                                    />

                                    <Text className="text-[11px] text-gray-700 dark:text-gray-300">
                                        WhatsApp
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("twitter")}
                                    className="items-center gap-2"
                                >
                                    <FontAwesome
                                        name="twitter"
                                        size={27}
                                        color="#1DA1F2"
                                    />

                                    <Text className="text-[11px] text-gray-700 dark:text-gray-300">
                                        Twitter
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("telegram")}
                                    className="items-center gap-2"
                                >
                                    <FontAwesome
                                        name="telegram"
                                        size={27}
                                        color="#229ED9"
                                    />

                                    <Text className="text-[11px] text-gray-700 dark:text-gray-300">
                                        Telegram
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </View>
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
                <View className="flex-1 justify-center bg-black/70 px-3 py-8">
                    <View className="max-h-[85%] flex-1 rounded-2xl border border-gray-200/20 bg-white p-5 dark:bg-gray-950">
                        {/* HEADER */}

                        <View className="mb-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                    Share to chat
                                </Text>

                                <Text className="mt-1 text-xs text-gray-500">
                                    Select one or more chats
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => {
                                    setMessageOpenShare(false);
                                    setSelectedChats([]);
                                }}
                                className="h-9 w-9 items-center justify-center rounded-full bg-gray-800"
                            >
                                <Ionicons
                                    name="close"
                                    size={19}
                                    color="#ffffff"
                                />
                            </Pressable>
                        </View>

                        {/* SELECTED COUNT */}

                        <View className="mb-3 flex-row items-center justify-between">
                            <Text className="text-xs text-gray-500">
                                {selectedChats.length === 0
                                    ? "No chat selected"
                                    : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                            </Text>

                            {selectedChats.length > 0 && (
                                <Pressable
                                    onPress={() => setSelectedChats([])}
                                >
                                    <Text className="text-xs font-semibold text-red-500">
                                        Clear
                                    </Text>
                                </Pressable>
                            )}
                        </View>

                        {/* CHAT LIST */}

                        <FlatList
                            data={chats || []}
                            keyExtractor={(item, index) =>
                                String(item.id ?? index)
                            }
                            showsVerticalScrollIndicator={false}
                            renderItem={({ item: chat }) => {
                                const isSelected =
                                    selectedChats.includes(chat.id);

                                const fullName = getChatName(chat);
                                const avatar = getChatAvatar(chat);

                                return (
                                    <Pressable
                                        onPress={() => {
                                            setSelectedChats((previous) =>
                                                previous.includes(chat.id)
                                                    ? previous.filter(
                                                        (chatId) => chatId !== chat.id
                                                    )
                                                    : [
                                                        ...previous,
                                                        chat.id,
                                                    ]
                                            );
                                        }}
                                        className={`mb-2 flex-row items-center gap-3 rounded-xl border p-3 ${
                                            isSelected
                                                ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                                                : "border-gray-200 dark:border-gray-800"
                                        }`}
                                    >
                                        {avatar ? (
                                            <Image
                                                source={{ uri: avatar }}
                                                className="h-11 w-11 rounded-full"
                                            />
                                        ) : (
                                            <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-600">
                                                <Text className="font-bold text-white">
                                                    {fullName.charAt(0).toUpperCase()}
                                                </Text>
                                            </View>
                                        )}

                                        <View className="flex-1">
                                            <Text
                                                numberOfLines={1}
                                                className={`text-sm font-medium ${
                                                    isSelected
                                                        ? "text-blue-600"
                                                        : "text-gray-900 dark:text-white"
                                                }`}
                                            >
                                                {fullName}
                                            </Text>

                                            <Text className="mt-1 text-[11px] text-gray-500">
                                                {chat.type === "group"
                                                    ? "Group"
                                                    : "Chat"}
                                            </Text>
                                        </View>

                                        <View
                                            className={`h-7 w-7 items-center justify-center rounded-full ${
                                                isSelected
                                                    ? "bg-blue-600"
                                                    : "border-2 border-gray-300"
                                            }`}
                                        >
                                            {isSelected && (
                                                <Ionicons
                                                    name="checkmark"
                                                    size={17}
                                                    color="#ffffff"
                                                />
                                            )}
                                        </View>
                                    </Pressable>
                                );
                            }}
                            ListEmptyComponent={
                                <View className="items-center py-10">
                                    <Ionicons
                                        name="chatbubbles-outline"
                                        size={35}
                                        color="#9ca3af"
                                    />

                                    <Text className="mt-2 text-sm text-gray-500">
                                        No chats available
                                    </Text>
                                </View>
                            }
                        />

                        {/* SEND */}

                        <Pressable
                            disabled={
                                sending ||
                                selectedChats.length === 0
                            }
                            onPress={handleSendToChats}
                            className={`mt-4 flex-row items-center justify-center gap-2 rounded-xl py-3 ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {sending ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#ffffff"
                                />
                            ) : (
                                <Ionicons
                                    name="send"
                                    size={18}
                                    color="#ffffff"
                                />
                            )}

                            <Text className="font-semibold text-white">
                                {sending
                                    ? "Sending..."
                                    : `Send${selectedChats.length > 0 ? ` (${selectedChats.length})` : ""}`}
                            </Text>
                        </Pressable>

                        {/* CANCEL */}

                        <Pressable
                            onPress={() => {
                                setMessageOpenShare(false);
                                setSelectedChats([]);
                            }}
                            disabled={sending}
                            className="mt-2 items-center rounded-xl bg-gray-200 py-3 dark:bg-gray-800"
                        >
                            <Text className="font-semibold text-gray-700 dark:text-white">
                                Cancel
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* NOTIFICATION */}

            {notify.message ? (
                <View className="absolute bottom-8 left-4 right-4 z-[100] rounded-xl bg-gray-900 px-4 py-3">
                    <Text
                        className={`text-center text-sm font-medium ${
                            notify.type === "error"
                                ? "text-red-400"
                                : "text-green-400"
                        }`}
                    >
                        {notify.message}
                    </Text>
                </View>
            ) : null}
        </View>
    );
}
