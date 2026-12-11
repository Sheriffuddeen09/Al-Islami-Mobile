
import React, { useEffect, useRef, useState } from "react";

import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import ImageGridCommentReactionShare from "../../pages/post/previewimagevideo/ImageGridCommentReactionShare";
import { useAuth } from "../../layout/AuthProvider";
import { PostFeedIdModalProfile } from "./PostFeedIdModalProfile";

export default function ImageGridProfile({
    media = [],
    post,
    chats = [],
    setPosts,
    loading,
    setNewComment,
    emojiList,
    setEmojiList,
    newComment,
    postComments,
    setPostComments,
    setLoading,
    showEmoji,
    setShowEmoji,
    user,
    image,
    setImage,
    commentsByPost,
    setCommentsByPost,
    video,
    setVideo,
}) {
    const [openOptionId, setOpenOptionId] = useState(null);
    const [messageOpenShare, setMessageOpenShare] = useState(false);
    const [selectedChats, setSelectedChats] = useState([]);
    const [shares, setShares] = useState(false);
    const [sending, setSending] = useState(false);
    const [loadingProfile, setLoadingProfile] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [openPreview, setOpenPreview] = useState(false);
    const [previewIndex, setPreviewIndex] = useState(0);
    const [previewMenuVisible, setPreviewMenuVisible] = useState(false);

    const { user: currentUser } = useAuth();

    const [showUsersPopup, setShowUsersPopup] = useState(false);
    const [showReactions, setShowReactions] = useState(false);

    const [counts, setCounts] = useState(post?.reaction_counts || {});
    const [myReaction, setMyReaction] = useState(post?.my_reaction || null);
    const [usersPreview, setUsersPreview] = useState([]);

    const [postIdModal, setPostIdModal] = useState(null);
    const [reactionLoading, setReactionLoading] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const commentInputRef = useRef(null);
    const [hasViewed, setHasViewed] = useState(false);

    const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

    const shareUrl = `https://your-domain.com/post/${post?.id}`;

    const shareLinks = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
        twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
    };

    // --------------------------------------------------
    // Record post view
    // --------------------------------------------------

    useEffect(() => {
        if (!post?.id || hasViewed) return;

        let cancelled = false;

        const recordView = async () => {
            try {
                await api.post(`/api/posts/${post.id}/view`);

                if (!cancelled) {
                    setHasViewed(true);
                }
            } catch (error) {
                console.error("Post view error:", error);
            }
        };

        recordView();

        return () => {
            cancelled = true;
        };
    }, [post?.id, hasViewed]);

    // --------------------------------------------------
    // Fetch reactions
    // --------------------------------------------------

    useEffect(() => {
        if (!post?.id) return;

        let cancelled = false;

        const fetchReactions = async () => {
            try {
                const response = await api.get(
                    `/api/post/${post.id}/reactions`
                );

                if (cancelled) return;

                setCounts(response.data.counts || {});
                setUsersPreview(response.data.users || []);
                setMyReaction(response.data.my_reaction || null);
            } catch (error) {
                console.error("Fetch reactions error:", error);
            }
        };

        fetchReactions();

        return () => {
            cancelled = true;
        };
    }, [post?.id]);

    // --------------------------------------------------
    // Delete image
    // --------------------------------------------------

    const handleDelete = async () => {
        if (!deleteTarget) return;

        try {
            setLoadingProfile(true);

            const { mediaId, postId } = deleteTarget;

            const response = await api.delete(
                `/api/image/media/${mediaId}`
            );

            if (response.data.post_deleted) {
                setPosts?.((previous) =>
                    previous.filter((item) => item.id !== postId)
                );
            } else {
                setPosts?.((previous) =>
                    previous.map((item) =>
                        item.id === postId
                            ? {
                                ...item,
                                media: (item.media || []).filter(
                                    (mediaItem) => mediaItem.id !== mediaId
                                ),
                            }
                            : item
                    )
                );
            }

            setDeleteTarget(null);
            setOpenPreview(false);
            setPreviewIndex(0);
            setPreviewMenuVisible(false);
        } catch (error) {
            console.error("Delete image error:", error);

            Alert.alert(
                "Delete failed",
                error.response?.data?.message ||
                    "Unable to delete this image."
            );
        } finally {
            setLoadingProfile(false);
        }
    };

    // --------------------------------------------------
    // Sharing
    // --------------------------------------------------

    const handleShare = async (platform) => {
        try {
            const url = shareLinks[platform];

            if (url) {
                await Linking.openURL(url);
            } else {
                await Clipboard.setStringAsync(shareUrl);

                Alert.alert(
                    "Link copied",
                    "Paste the link into the app where you want to share it."
                );
            }

            await api.post(`/api/post/${post.id}/share`);
        } catch (error) {
            console.error("Share error:", error);

            Alert.alert(
                "Sharing failed",
                "Unable to share this post."
            );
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

            Alert.alert(
                "Shared",
                "Post shared successfully."
            );
        } catch (error) {
            console.error("Share to chat error:", error);

            Alert.alert(
                "Share failed",
                error.response?.data?.message ||
                    "Unable to share the post to all selected chats."
            );
        } finally {
            setSending(false);
        }
    };

    // --------------------------------------------------
    // Reactions
    // --------------------------------------------------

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

                setCounts((previous) => {
                    const updated = { ...previous };

                    updated[emoji] = Number(updated[emoji] || 0) - 1;

                    if (updated[emoji] <= 0) {
                        delete updated[emoji];
                    }

                    return updated;
                });

                setUsersPreview((previous) =>
                    previous.filter(
                        (item) => item.id !== currentUser.id
                    )
                );

                await api.delete(
                    `/api/post/${post.id}/reaction`
                );

                return;
            }

            setCounts((previous) => {
                const updated = { ...previous };

                if (myReaction) {
                    updated[myReaction] =
                        Number(updated[myReaction] || 1) - 1;

                    if (updated[myReaction] <= 0) {
                        delete updated[myReaction];
                    }
                }

                updated[emoji] = Number(updated[emoji] || 0) + 1;

                return updated;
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

            if (response?.data?.my_reaction) {
                setMyReaction(response.data.my_reaction);
            }
        } catch (error) {
            console.error("Reaction error:", error);

            Alert.alert(
                "Reaction error",
                "Unable to update your reaction."
            );
        } finally {
            setReactionLoading(false);
            setShowReactions(false);
        }
    };

    const onLikeClick = () => {
        toggleReaction(myReaction || "👍");
    };

    // --------------------------------------------------
    // Reaction users
    // --------------------------------------------------

    const total = Object.values(counts || {}).reduce(
        (sum, value) => sum + Number(value || 0),
        0
    );

    const uniqueUsers = Array.from(
        new Map(
            usersPreview.map((item) => [item.id, item])
        ).values()
    );

    const me = uniqueUsers.find(
        (item) => item.id === currentUser?.id
    );

    const others = uniqueUsers.filter(
        (item) => item.id !== currentUser?.id
    );

    const firstUser = others[0];

    const allUsers = uniqueUsers;

    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    const getInitial = (name) => {
        if (!name) return "?";

        return name.trim().charAt(0).toUpperCase();
    };

    const getColor = (value) => {
        const colors = [
            "#f87171",
            "#60a5fa",
            "#4ade80",
            "#c084fc",
            "#f472b6",
            "#facc15",
            "#fb923c",
            "#818cf8",
            "#2dd4bf",
            "#22d3ee",
            "#34d399",
            "#a3e635",
            "#fbbf24",
            "#fb7185",
            "#e879f9",
            "#a78bfa",
            "#38bdf8",
            "#94a3b8",
        ];

        if (!value) return "#9ca3af";

        const stringValue = String(value);

        let hash = 0;

        for (let i = 0; i < stringValue.length; i++) {
            hash =
                stringValue.charCodeAt(i) +
                ((hash << 5) - hash);
        }

        return colors[Math.abs(hash) % colors.length];
    };

    const focusCommentInput = () => {
        commentInputRef.current?.focus();
    };

    const closePreview = () => {
        setOpenPreview(false);
        setPreviewMenuVisible(false);
    };

    const closeChatShare = () => {
        if (sending) return;

        setMessageOpenShare(false);
        setSelectedChats([]);
    };

    if (!media || media.length === 0) {
        return null;
    }

    const currentMedia = media[
        Math.min(previewIndex, media.length - 1)
    ];

    // --------------------------------------------------
    // Chat item
    // --------------------------------------------------

    const renderChat = (chat) => {
        const isSelected = selectedChats.includes(chat.id);

        const chatUser =
            chat.other_user ||
            chat.other ||
            chat.teacher ||
            chat.student;

        const firstName = chatUser?.first_name || "";
        const lastName = chatUser?.last_name || "";

        const fullName =
            `${firstName} ${lastName}`.trim() ||
            chatUser?.name ||
            chat.name ||
            "Unknown User";

        const avatar =
            chatUser?.profile_image ||
            chatUser?.profile_picture ||
            chatUser?.avatar ||
            chat.image ||
            null;

        return (
            <Pressable
                key={chat.id}
                onPress={() => {
                    setSelectedChats((previous) =>
                        previous.includes(chat.id)
                            ? previous.filter((id) => id !== chat.id)
                            : [...previous, chat.id]
                    );
                }}
                className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                    isSelected
                        ? "bg-blue-50 border-blue-500"
                        : "border-gray-200 bg-white"
                }`}
            >
                {avatar ? (
                    <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full"
                    />
                ) : (
                    <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                            {getInitial(fullName)}
                        </Text>
                    </View>
                )}

                <View className="flex-1 ml-3">
                    <Text
                        numberOfLines={1}
                        className={`font-semibold text-sm ${
                            isSelected ? "text-blue-700" : "text-gray-900"
                        }`}
                    >
                        {fullName}
                    </Text>

                    <Text className="text-gray-500 text-xs mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                    </Text>
                </View>

                <View
                    className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected ? "bg-blue-600" : "border-2 border-gray-300"
                    }`}
                >
                    {isSelected && (
                        <Ionicons
                            name="checkmark"
                            size={18}
                            color="#ffffff"
                        />
                    )}
                </View>
            </Pressable>
        );
    };

    return (
        <View className="w-full px-3 mb-4">

            {/* ------------------------------------------------ */}
            {/* IMAGE GRID */}
            {/* ------------------------------------------------ */}

            <View className="flex-row flex-wrap justify-between">
                {media.slice(0, 4).map((item, index) => (
                    <View
                        key={item.id}
                        className={`relative mb-2 ${
                            media.length === 1
                                ? "w-full"
                                : "w-[48.5%]"
                        }`}
                    >
                        <Pressable
                            onPress={() => {
                                setPreviewIndex(index);
                                setOpenPreview(true);
                            }}
                        >
                            <Image
                                source={{ uri: item.url }}
                                resizeMode="cover"
                                className="w-full h-52 rounded-lg bg-gray-200"
                            />
                        </Pressable>

                        {/* Image options */}
                        <Pressable
                            onPress={() =>
                                setOpenOptionId(
                                    openOptionId === item.id
                                        ? null
                                        : item.id
                                )
                            }
                            className="absolute top-2 right-2 bg-black/60 w-9 h-9 rounded-full items-center justify-center"
                        >
                            <Ionicons
                                name="ellipsis-vertical"
                                size={20}
                                color="#ffffff"
                            />
                        </Pressable>

                        {openOptionId === item.id && (
                            <View className="absolute top-12 right-1 z-20 bg-white rounded-xl shadow-lg p-2 w-36">
                                <Pressable
                                    onPress={() => {
                                        setOpenOptionId(null);

                                        setDeleteTarget({
                                            mediaId: item.id,
                                            postId: post.id,
                                        });
                                    }}
                                    className="p-3"
                                >
                                    <Text className="text-red-600 font-semibold">
                                        Delete
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => {
                                        setOpenOptionId(null);
                                        setShares(true);
                                    }}
                                    className="p-3"
                                >
                                    <Text className="text-gray-800 font-semibold">
                                        Share
                                    </Text>
                                </Pressable>
                            </View>
                        )}
                    </View>
                ))}
            </View>

            {/* ------------------------------------------------ */}
            {/* IMAGE PREVIEW MODAL */}
            {/* ------------------------------------------------ */}

            <Modal
                visible={openPreview}
                transparent
                animationType="fade"
                onRequestClose={closePreview}
            >
                <View className="flex-1 bg-black justify-center items-center">

                    <View className="absolute top-12 right-4 z-30 flex-row items-center">
                        <Pressable
                            onPress={closePreview}
                            className="w-10 h-10 rounded-full bg-white items-center justify-center mr-3"
                        >
                            <Ionicons
                                name="close"
                                size={25}
                                color="#111827"
                            />
                        </Pressable>

                        <Pressable
                            onPress={() =>
                                setPreviewMenuVisible((previous) => !previous)
                            }
                            className="w-10 h-10 rounded-full bg-white items-center justify-center"
                        >
                            <Ionicons
                                name="ellipsis-vertical"
                                size={22}
                                color="#111827"
                            />
                        </Pressable>
                    </View>

                    {previewMenuVisible && currentMedia && (
                        <View className="absolute top-24 right-4 z-40 bg-white rounded-xl p-2 w-36">
                            <Pressable
                                onPress={() => {
                                    setPreviewMenuVisible(false);

                                    setDeleteTarget({
                                        mediaId: currentMedia.id,
                                        postId: post.id,
                                    });
                                }}
                                className="p-3"
                            >
                                <Text className="text-red-600 font-semibold">
                                    Delete
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => {
                                    setPreviewMenuVisible(false);
                                    setShares(true);
                                }}
                                className="p-3"
                            >
                                <Text className="text-gray-800 font-semibold">
                                    Share
                                </Text>
                            </Pressable>
                        </View>
                    )}

                    {currentMedia && (
                        <Image
                            source={{ uri: currentMedia.url }}
                            resizeMode="contain"
                            className="w-full h-[75%]"
                        />
                    )}

                    {/* Previous */}
                    <Pressable
                        disabled={previewIndex <= 0}
                        onPress={() =>
                            setPreviewIndex((previous) =>
                                Math.max(previous - 1, 0)
                            )
                        }
                        className="absolute left-3 top-1/2 w-10 h-10 rounded-full bg-black/50 items-center justify-center"
                    >
                        <Ionicons
                            name="chevron-back"
                            size={28}
                            color="#ffffff"
                        />
                    </Pressable>

                    {/* Next */}
                    <Pressable
                        disabled={previewIndex >= media.length - 1}
                        onPress={() =>
                            setPreviewIndex((previous) =>
                                Math.min(previous + 1, media.length - 1)
                            )
                        }
                        className="absolute right-3 top-1/2 w-10 h-10 rounded-full bg-black/50 items-center justify-center"
                    >
                        <Ionicons
                            name="chevron-forward"
                            size={28}
                            color="#ffffff"
                        />
                    </Pressable>

                    <Text className="absolute bottom-8 text-white text-sm">
                        {previewIndex + 1} / {media.length}
                    </Text>

                    {/* Reactions and comments */}
                    <View className="absolute right-2 top-1/3">
                        <ImageGridCommentReactionShare
                            post={post}
                            setOpen={closePreview}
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
                </View>
            </Modal>

            {/* ------------------------------------------------ */}
            {/* SHARE OPTIONS MODAL */}
            {/* ------------------------------------------------ */}

            <Modal
                visible={shares}
                transparent
                animationType="fade"
                onRequestClose={() => setShares(false)}
            >
                <View className="flex-1 bg-black/70 justify-center items-center px-5">
                    <View className="w-full max-w-sm rounded-2xl bg-white p-5">

                        <View className="flex-row items-center justify-between mb-5">
                            <Text className="text-xl font-bold text-gray-900">
                                Share
                            </Text>

                            <Pressable onPress={() => setShares(false)}>
                                <Ionicons
                                    name="close"
                                    size={25}
                                    color="#374151"
                                />
                            </Pressable>
                        </View>

                        <Text className="text-gray-500 text-sm mb-4">
                            Choose how you want to share this post.
                        </Text>

                        <Pressable
                            onPress={() => {
                                setShares(false);
                                setMessageOpenShare(true);
                            }}
                            className="flex-row items-center p-3 rounded-xl border border-gray-200 mb-4"
                        >
                            <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                                <Ionicons
                                    name="chatbubbles"
                                    size={24}
                                    color="#2563eb"
                                />
                            </View>

                            <View className="ml-3">
                                <Text className="font-semibold text-gray-900">
                                    Chat List
                                </Text>

                                <Text className="text-gray-500 text-xs mt-1">
                                    Share with your chats
                                </Text>
                            </View>
                        </Pressable>

                        <View className="border-t border-gray-200 pt-4">
                            <View className="flex-row justify-between">

                                <SocialButton
                                    label="Facebook"
                                    icon="logo-facebook"
                                    color="#1877F2"
                                    onPress={() => handleShare("facebook")}
                                />

                                <SocialButton
                                    label="WhatsApp"
                                    icon="logo-whatsapp"
                                    color="#25D366"
                                    onPress={() => handleShare("whatsapp")}
                                />

                                <SocialButton
                                    label="Twitter"
                                    icon="logo-twitter"
                                    color="#1DA1F2"
                                    onPress={() => handleShare("twitter")}
                                />

                                <SocialButton
                                    label="Telegram"
                                    icon="paper-plane"
                                    color="#229ED9"
                                    onPress={() => handleShare("telegram")}
                                />

                            </View>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ------------------------------------------------ */}
            {/* SHARE TO CHAT MODAL */}
            {/* ------------------------------------------------ */}

            <Modal
                visible={messageOpenShare}
                transparent
                animationType="slide"
                onRequestClose={closeChatShare}
            >
                <View className="flex-1 bg-black/70 justify-center px-4 py-8">
                    <View className="bg-white rounded-2xl p-5 flex-1 max-h-[85%]">

                        <View className="flex-row items-center justify-between mb-4">
                            <View>
                                <Text className="text-lg font-bold text-gray-900">
                                    Share to chat
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Select one or more chats
                                </Text>
                            </View>

                            <Pressable
                                onPress={closeChatShare}
                                disabled={sending}
                                className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={22}
                                    color="#374151"
                                />
                            </Pressable>
                        </View>

                        <View className="flex-row justify-between items-center mb-3">
                            <Text className="text-xs text-gray-500">
                                {selectedChats.length === 0
                                    ? "No chat selected"
                                    : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                            </Text>

                            {selectedChats.length > 0 && (
                                <Pressable
                                    onPress={() => setSelectedChats([])}
                                    disabled={sending}
                                >
                                    <Text className="text-red-500 text-xs font-semibold">
                                        Clear
                                    </Text>
                                </Pressable>
                            )}
                        </View>

                        <ScrollView
                            className="flex-1"
                            showsVerticalScrollIndicator={false}
                        >
                            {chats.map(renderChat)}

                            {chats.length === 0 && (
                                <View className="items-center py-12">
                                    <Ionicons
                                        name="chatbubbles-outline"
                                        size={38}
                                        color="#9ca3af"
                                    />

                                    <Text className="text-gray-500 mt-3">
                                        No chats available
                                    </Text>
                                </View>
                            )}
                        </ScrollView>

                        <Pressable
                            disabled={
                                sending || selectedChats.length === 0
                            }
                            onPress={sendToSelectedChats}
                            className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {sending ? (
                                <>
                                    <ActivityIndicator color="#ffffff" />

                                    <Text className="text-white font-semibold ml-2">
                                        Sending...
                                    </Text>
                                </>
                            ) : (
                                <>
                                    <Ionicons
                                        name="send"
                                        size={18}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-semibold ml-2">
                                        Send ({selectedChats.length})
                                    </Text>
                                </>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={closeChatShare}
                            disabled={sending}
                            className="mt-2 rounded-xl py-3 bg-gray-100 items-center"
                        >
                            <Text className="text-gray-700 font-semibold">
                                Cancel
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* ------------------------------------------------ */}
            {/* DELETE CONFIRMATION MODAL */}
            {/* ------------------------------------------------ */}

            <Modal
                visible={!!deleteTarget}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    if (!loadingProfile) setDeleteTarget(null);
                }}
            >
                <View className="flex-1 bg-black/60 justify-center items-center px-6">
                    <View className="bg-white rounded-2xl p-5 w-full max-w-sm">

                        <View className="items-center mb-3">
                            <View className="w-12 h-12 rounded-full bg-red-100 items-center justify-center">
                                <Ionicons
                                    name="trash-outline"
                                    size={25}
                                    color="#dc2626"
                                />
                            </View>
                        </View>

                        <Text className="text-gray-900 text-center font-bold text-lg">
                            Delete image?
                        </Text>

                        <Text className="text-gray-500 text-center text-sm mt-2">
                            Are you sure you want to delete this image?
                        </Text>

                        <View className="flex-row justify-end mt-5">
                            <Pressable
                                disabled={loadingProfile}
                                onPress={() => setDeleteTarget(null)}
                                className="px-4 py-3 rounded-lg bg-gray-200 mr-2"
                            >
                                <Text className="text-gray-800 font-semibold">
                                    Cancel
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={loadingProfile}
                                onPress={handleDelete}
                                className="px-4 py-3 rounded-lg bg-red-600 flex-row items-center"
                            >
                                {loadingProfile ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />
                                ) : (
                                    <Text className="text-white font-semibold">
                                        Delete
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ------------------------------------------------ */}
            {/* REACTION / POST USERS MODAL */}
            {/* ------------------------------------------------ */}

            {postIdModal && (
                <PostFeedIdModalProfile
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
                    reactionList={reactionList}
                    commentInputRef={commentInputRef}
                    toggleReaction={toggleReaction}
                    onLikeClick={onLikeClick}
                    focusCommentInput={focusCommentInput}
                    myReaction={myReaction}
                    postId={post.id}
                    post={postIdModal}
                    firstUser={firstUser}
                    onClose={() => setPostIdModal(null)}
                    getColor={getColor}
                    allUsers={allUsers}
                    newComment={newComment}
                    setNewComment={setNewComment}
                    showEmoji={showEmoji}
                    setShowEmoji={setShowEmoji}
                    emojiList={emojiList}
                    setEmojiList={setEmojiList}
                    chats={chats}
                    setPostIdModal={setPostIdModal}
                    postIdModal={postIdModal}
                    setShowEmojiPicker={setShowEmojiPicker}
                    showEmojiPicker={showEmojiPicker}
                />
            )}
        </View>
    );
}

// --------------------------------------------------
// Social share button
// --------------------------------------------------

function SocialButton({ label, icon, color, onPress }) {
    return (
        <Pressable
            onPress={onPress}
            className="items-center flex-1 py-2"
        >
            <Ionicons
                name={icon}
                size={27}
                color={color}
            />

            <Text className="text-gray-600 text-[10px] mt-1">
                {label}
            </Text>
        </Pressable>
    );
}
