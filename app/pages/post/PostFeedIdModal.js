
import React, { useState, useCallback } from "react";

import {
    View,
    Text,
    Modal,
    Pressable,
    TouchableOpacity,
    ScrollView,
    FlatList,
    Image,
    ActivityIndicator,
    Linking,
    Share,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import { Ionicons, FontAwesome } from "@expo/vector-icons";

import PostComment from "./PostComment";
import api from "../../Api/axios";
import { PostCommentInput } from "./PostCommentInput";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getServerBaseUrl = () => {
    const apiUrl =
        api.defaults.baseURL || "http://127.0.0.1:8000/api";

    return apiUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

const getMediaUrl = (path) => {
    if (!path) return null;

    if (
        path.startsWith("http://") ||
        path.startsWith("https://") ||
        path.startsWith("file://") ||
        path.startsWith("content://")
    ) {
        return path;
    }

    return `${getServerBaseUrl()}/${path.replace(/^\/+/, "")}`;
};

// Convert Expo ImagePicker assets into uploadable FormData values.
const getUploadFile = (file, fallbackName, fallbackType) => {
    if (!file) return null;

    if (typeof file === "string") {
        return {
            uri: file,
            name: fallbackName,
            type: fallbackType,
        };
    }

    if (!file.uri) return null;

    return {
        uri: file.uri,
        name: file.fileName || file.name || fallbackName,
        type: file.mimeType || file.type || fallbackType,
    };
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export function PostFeedIdModal({
    postId,
    post,
    onClose,
    commentsByPost,
    setCommentsByPost,
    postComments,
    setPostComments,
    commentInputRef,
    image,
    setImage,
    loading,
    currentUser,
    newComment,
    setNewComment,
    emojiList,
    showEmoji,
    setShowEmoji,
    chats,
    video,
    setVideo,
}) {
    const [messageOpenShare, setMessageOpenShare] = useState(false);
    const [shares, setShares] = useState(false);
    const [selectedChats, setSelectedChats] = useState([]);
    const [sending, setSending] = useState(false);
    const [commentsMetaByPost, setCommentsMetaByPost] = useState({});
    const [commentLoading, setCommentLoading] = useState(false);

    const shareUrl = `${getServerBaseUrl()}/post/${post?.id}`;

    // --------------------------------------------------
    // REPLACE OPTIMISTIC COMMENT
    // --------------------------------------------------

    const replaceCommentById = useCallback(
        (comments, tempId, savedComment) => {
            return comments.map((comment) => {
                if (comment.id === tempId) {
                    return savedComment;
                }

                if (comment.replies?.length) {
                    return {
                        ...comment,
                        replies: replaceCommentById(
                            comment.replies,
                            tempId,
                            savedComment
                        ),
                    };
                }

                return comment;
            });
        },
        []
    );

    // --------------------------------------------------
    // REMOVE OPTIMISTIC COMMENT
    // --------------------------------------------------

    const removeCommentById = useCallback(
        (comments, tempId) => {
            return comments
                .filter((comment) => comment.id !== tempId)
                .map((comment) => ({
                    ...comment,
                    replies: comment.replies?.length
                        ? removeCommentById(
                            comment.replies,
                            tempId
                        )
                        : comment.replies,
                }));
        },
        []
    );

    // --------------------------------------------------
    // ADD REPLY TO COMMENT
    // --------------------------------------------------

    const addReplyToComment = useCallback(
        (comments, parentId, reply) => {
            return comments.map((comment) => {
                if (String(comment.id) === String(parentId)) {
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
        },
        []
    );

    // --------------------------------------------------
    // SUBMIT COMMENT
    // --------------------------------------------------

    const postComment = async (
        emoji = null,
        imageFile = null,
        parentId = null,
        videoFile = null
    ) => {
        const commentBody =
            emoji || newComment?.trim() || "";

        if (!commentBody && !imageFile && !videoFile) {
            return;
        }

        const tempId = `temp-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`;

        // Expo ImagePicker assets already provide local URIs.
        const imagePreview =
            imageFile?.uri ||
            (typeof imageFile === "string" ? imageFile : null);

        const videoPreview =
            videoFile?.uri ||
            (typeof videoFile === "string" ? videoFile : null);

        const temporaryComment = {
            id: tempId,
            body: commentBody,
            image: imagePreview,
            video: videoPreview,
            user: currentUser,
            user_id: currentUser?.id,
            created_at: new Date().toISOString(),
            is_pending: true,
        };

        setPostComments((prev) => {
            const updated = parentId
                ? addReplyToComment(
                    prev,
                    parentId,
                    temporaryComment
                )
                : [temporaryComment, ...prev];

            setCommentsByPost((cache) => ({
                ...cache,
                [postId]: updated,
            }));

            return updated;
        });

        setNewComment("");
        setImage(null);
        setVideo(null);
        setShowEmoji(false);

        const formData = new FormData();

        if (commentBody) {
            formData.append("body", commentBody);
        }

        if (parentId) {
            formData.append("parent_id", String(parentId));
        }

        const imageUpload = getUploadFile(
            imageFile,
            "comment-image.jpg",
            "image/jpeg"
        );

        const videoUpload = getUploadFile(
            videoFile,
            "comment-video.mp4",
            "video/mp4"
        );

        if (imageUpload) {
            formData.append("image", imageUpload);
        }

        if (videoUpload) {
            formData.append("video", videoUpload);
        }

        try {
            const response = await api.post(
                `/api/posts/${postId}/comments`,
                formData,
                {
                    headers: {
                        Accept: "application/json",
                    },
                }
            );

            const savedComment = response.data.comment;

            setPostComments((prev) => {
                const updated = replaceCommentById(
                    prev,
                    tempId,
                    savedComment
                );

                setCommentsByPost((cache) => ({
                    ...cache,
                    [postId]: updated,
                }));

                return updated;
            });
        } catch (err) {
            console.error(
                "Comment submission failed:",
                err?.response?.data || err
            );

            setPostComments((prev) => {
                const updated = removeCommentById(
                    prev,
                    tempId
                );

                setCommentsByPost((cache) => ({
                    ...cache,
                    [postId]: updated,
                }));

                return updated;
            });
        }
    };

    // --------------------------------------------------
    // SOCIAL SHARE
    // --------------------------------------------------

    const shareLinks = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
        whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
        twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
        telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
    };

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
        } catch (err) {
            console.error("Share failed:", err);
        }
    };

    // --------------------------------------------------
    // SHARE TO CHAT
    // --------------------------------------------------

    const shareToChat = async (chatId) => {
        await api.post(`/api/chats/${chatId}/messages`, {
            type: "link",
            message: shareUrl,
            post_id: post.id,
        });

        await api.post(`/api/post/${post.id}/share`);
    };

    // --------------------------------------------------
    // SELECT CHAT
    // --------------------------------------------------

    const toggleChatSelection = (chatId) => {
        setSelectedChats((prev) =>
            prev.includes(chatId)
                ? prev.filter((id) => id !== chatId)
                : [...prev, chatId]
        );
    };

    const closeChatShare = () => {
        if (sending) return;

        setMessageOpenShare(false);
        setSelectedChats([]);
    };

    // --------------------------------------------------
    // SEND TO SELECTED CHATS
    // --------------------------------------------------

    const handleSendToChats = async () => {
        if (!selectedChats.length || sending) return;

        setSending(true);

        try {
            for (const chatId of selectedChats) {
                await shareToChat(chatId);
            }

            setSelectedChats([]);
            setMessageOpenShare(false);
        } catch (err) {
            console.error(
                "Unable to share post to chats:",
                err?.response?.data || err
            );
        } finally {
            setSending(false);
        }
    };

    if (!post) return null;

    // --------------------------------------------------
    // CHAT ROW
    // --------------------------------------------------

    const renderChat = ({ item: chat }) => {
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

        const avatarUrl = getMediaUrl(avatar);

        return (
            <Pressable
                onPress={() => toggleChatSelection(chat.id)}
                className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                    isSelected
                        ? "bg-blue-50 dark:bg-blue-900/20 border-blue-500"
                        : "border-gray-200 dark:border-gray-700"
                }`}
            >
                {avatarUrl ? (
                    <Image
                        source={{ uri: avatarUrl }}
                        className="w-11 h-11 rounded-full"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                            {fullName.charAt(0).toUpperCase()}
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

                    <Text className="text-xs text-gray-500 mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                    </Text>
                </View>

                <View
                    className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                            ? "bg-blue-600"
                            : "border-2 border-gray-300 dark:border-gray-600"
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
    };

    // --------------------------------------------------
    // MAIN UI
    // --------------------------------------------------

    return (
        <>
            {/* ==========================================
                POST COMMENTS MODAL
            ========================================== */}

            <Modal
                visible={true}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={onClose}
            >
                <KeyboardAvoidingView
                    behavior={
                        Platform.OS === "ios"
                            ? "padding"
                            : undefined
                    }
                    className="flex-1 justify-end bg-black/70"
                >
                    <View className="w-full h-[85%] bg-white dark:bg-gray-900 rounded-t-2xl overflow-hidden">
                        {/* HEADER */}
                        <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
                            <View className="w-9" />

                            <Text
                                numberOfLines={1}
                                className="flex-1 text-center text-lg font-semibold text-gray-900 dark:text-white"
                            >
                                {post.user?.name || "User"}'s Post
                            </Text>

                            <Pressable
                                onPress={onClose}
                                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#111827"
                                />
                            </Pressable>
                        </View>

                        {/* COMMENTS */}
                        <View className="flex-1">
                            <PostComment
                                postId={post.id}
                                image={image}
                                post={post}
                                postComments={postComments}
                                setPostComments={setPostComments}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                commentsMetaByPost={commentsMetaByPost}
                                setCommentsMetaByPost={setCommentsMetaByPost}
                                commentLoading={commentLoading}
                                setCommentLoading={setCommentLoading}
                            />
                        </View>

                        {/* COMMENT INPUT */}
                        <View className="border-t border-gray-200 dark:border-gray-700">
                            <PostCommentInput
                                newComment={newComment}
                                loading={loading}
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
                                commentLoading={commentLoading}
                                setCommentLoading={setCommentLoading}
                            />
                        </View>

                        {/* SHARE BUTTON */}
                        <Pressable
                            onPress={() => setShares(true)}
                            className="absolute right-16 top-2 w-9 h-9 items-center justify-center"
                        >
                            <Ionicons
                                name="share-social-outline"
                                size={21}
                                color="#2563eb"
                            />
                        </Pressable>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* ==========================================
                SHARE OPTIONS MODAL
            ========================================== */}

            <Modal
                visible={shares}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => setShares(false)}
            >
                <View className="flex-1 bg-black/70 justify-center items-center px-4">
                    <View className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
                        {/* CLOSE */}
                        <Pressable
                            onPress={() => setShares(false)}
                            className="absolute right-3 top-3 z-10 w-8 h-8 rounded-full bg-gray-800 items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={18}
                                color="#ffffff"
                            />
                        </Pressable>

                        {/* TITLE */}
                        <View className="items-center mb-5">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Share
                            </Text>

                            <Text className="text-xs text-gray-500 mt-1">
                                Choose how you want to share this
                            </Text>
                        </View>

                        {/* CHAT SHARE */}
                        <Pressable
                            onPress={() => {
                                setMessageOpenShare(true);
                                setShares(false);
                            }}
                            className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-4"
                        >
                            <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                                <Ionicons
                                    name="chatbubble-ellipses"
                                    size={23}
                                    color="#2563eb"
                                />
                            </View>

                            <View className="flex-1 ml-3">
                                <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                    Chat List
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Share with your chats
                                </Text>
                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={19}
                                color="#9ca3af"
                            />
                        </Pressable>

                        {/* SOCIAL SHARE */}
                        <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
                            <View className="flex-row justify-between">
                                <Pressable
                                    onPress={() => handleShare("facebook")}
                                    className="flex-1 items-center py-2"
                                >
                                    <FontAwesome
                                        name="facebook"
                                        size={26}
                                        color="#1877F2"
                                    />
                                    <Text className="text-xs text-gray-700 dark:text-gray-300 mt-2">
                                        Facebook
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("whatsapp")}
                                    className="flex-1 items-center py-2"
                                >
                                    <FontAwesome
                                        name="whatsapp"
                                        size={26}
                                        color="#25D366"
                                    />
                                    <Text className="text-xs text-gray-700 dark:text-gray-300 mt-2">
                                        WhatsApp
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("twitter")}
                                    className="flex-1 items-center py-2"
                                >
                                    <FontAwesome
                                        name="twitter"
                                        size={26}
                                        color="#1DA1F2"
                                    />
                                    <Text className="text-xs text-gray-700 dark:text-gray-300 mt-2">
                                        Twitter
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => handleShare("telegram")}
                                    className="flex-1 items-center py-2"
                                >
                                    <FontAwesome
                                        name="telegram"
                                        size={26}
                                        color="#229ED9"
                                    />
                                    <Text className="text-xs text-gray-700 dark:text-gray-300 mt-2">
                                        Telegram
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ==========================================
                SHARE TO CHAT MODAL
            ========================================== */}

            <Modal
                visible={messageOpenShare}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={closeChatShare}
            >
                <View className="flex-1 bg-black/70 justify-center px-4 py-8">
                    <View className="w-full max-h-[85%] flex-1 bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">
                        {/* HEADER */}
                        <View className="flex-row items-center justify-between mb-4">
                            <View className="flex-1">
                                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                    Share to chat
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Select one or more chats
                                </Text>
                            </View>

                            <Pressable
                                onPress={closeChatShare}
                                className="w-8 h-8 rounded-full bg-gray-800 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={18}
                                    color="#ffffff"
                                />
                            </Pressable>
                        </View>

                        {/* SELECTED COUNT */}
                        <View className="flex-row items-center justify-between mb-3">
                            <Text className="text-xs text-gray-500">
                                {selectedChats.length === 0
                                    ? "No chat selected"
                                    : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                            </Text>

                            {selectedChats.length > 0 && (
                                <Pressable
                                    onPress={() => setSelectedChats([])}
                                >
                                    <Text className="text-xs text-red-500">
                                        Clear
                                    </Text>
                                </Pressable>
                            )}
                        </View>

                        {/* CHAT LIST */}
                        <FlatList
                            data={chats || []}
                            keyExtractor={(item) => String(item.id)}
                            renderItem={renderChat}
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            ListEmptyComponent={
                                <View className="items-center py-10">
                                    <Ionicons
                                        name="chatbubbles-outline"
                                        size={38}
                                        color="#9ca3af"
                                    />

                                    <Text className="text-sm text-gray-500 mt-3">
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
                            className={`mt-4 w-full rounded-xl py-3 flex-row items-center justify-center ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {sending ? (
                                <>
                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />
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
                                        Send
                                        {selectedChats.length > 0
                                            ? ` (${selectedChats.length})`
                                            : ""}
                                    </Text>
                                </>
                            )}
                        </Pressable>

                        {/* CANCEL */}
                        <Pressable
                            onPress={closeChatShare}
                            disabled={sending}
                            className="mt-2 w-full rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
                        >
                            <Text className="font-semibold text-gray-700 dark:text-white">
                                Cancel
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </>
    );
}
