
import React, { useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    Modal,
    ActivityIndicator,
    Linking,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import axios from "axios";

import PostCommentImage from "./PostCommentImage";
import PostCommentCopyText from "./PostCommentCopyText";
import PostReplyListMap from "./PostReplyListMap";
import { useAuth } from "../../layout/AuthProvider";
import { PostReplyInput } from "./PostReplyInput";
import { CommentReportModal } from "./report/CommentReportModal";
import PostCommentVideo from "./PostCommentVideo";
import api from "../../Api/axios";

const REPLY_EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const MORE_EMOJIS = [
    "😍", "🥰", "😘", "😊", "😁", "🤣",
    "😭", "🥹", "😎", "🤔", "👏", "🙌",
    "🙏", "💯", "❤️", "💕", "💖", "🔥",
    "🎉", "👍", "👎", "💔", "🤝", "✨",
];

function timeAgo(dateString) {
    if (!dateString) return "";

    const seconds = Math.floor(
        (Date.now() - new Date(dateString).getTime()) / 1000
    );

    if (Number.isNaN(seconds)) return "";
    if (seconds < 5) return "now";
    if (seconds < 60) return `${seconds}s`;

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d`;

    const weeks = Math.floor(days / 7);
    if (weeks < 52) return `${weeks}w`;

    return `${Math.floor(days / 365)}y`;
}

function LinkedText({ text }) {
    if (!text) return null;

    const parts = text.split(/(https?:\/\/[^\s]+)/g);

    return (
        <Text className="text-sm text-black leading-5">
            {parts.map((part, index) => {
                if (/^https?:\/\//i.test(part)) {
                    return (
                        <Text
                            key={index}
                            className="text-blue-600 underline"
                            onPress={() => Linking.openURL(part).catch(() => {})}
                        >
                            {part}
                        </Text>
                    );
                }

                return <Text key={index}>{part}</Text>;
            })}
        </Text>
    );
}

export default function PostCommentReplyItem({
    image,
    handleReplyToComment,
    loading,
    loadingEmoji,
    replyInputRef,
    handleDelete,
    handleUpdate,
    isEditing,
    postComments,
    isDeleting,
    toggleReaction,
    uniqueEmojisr = [],
    totalReaction = 0,
    onEdit,
    closeReply,
    onDelete,
    onReact,
    post,
    replyText,
    setReplyText,
    comment,
    onReplyAdded,
    replyTo,
    focusReplyInput,
    setReplyTo,
    replyImage,
    setReplyImage,
    emojiClick,
    setEmojiClick,
    onLoadReplies,
    onLoadMoreReplies,
    loadingReplies,
    onOpenProfile,
}) {
    const auth = useAuth();
    const authUser = auth?.authUser ?? auth?.currentUser ?? auth?.user ?? auth;
    const currentUser = authUser?.user ?? authUser;

    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(comment?.body || "");
    const [showReactions, setShowReactions] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isEditingComment, setIsEditingComment] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [openReport, setOpenReport] = useState(false);
    const [showCommentMenu, setShowCommentMenu] = useState(false);
    const [selectedComment, setSelectedComment] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [translatedComments, setTranslatedComments] = useState({});
    const [translatingComments, setTranslatingComments] = useState({});
    const [commentLanguages, setCommentLanguages] = useState({});
    const [translatableComments, setTranslatableComments] = useState({});

    const commentPressTimer = useRef(null);
    const commentLongPressTriggered = useRef(false);

    const isOwner = currentUser?.id === comment?.user?.id;
    const hasText = !!comment?.body;

    useEffect(() => {
        setEditText(comment?.body || "");
    }, [comment?.body]);

    useEffect(() => {
        return () => {
            if (commentPressTimer.current) {
                clearTimeout(commentPressTimer.current);
            }
        };
    }, []);

    const handleCommentLongPress = () => {
        commentLongPressTriggered.current = true;
        setSelectedComment(comment);
        setShowCommentMenu(true);
    };

    const detectCommentLanguage = async (text = "") => {
        try {
            if (!text.trim()) return null;

            const response = await axios.post(
                "https://python-translate.onrender.com/detect-language",
                { text: text.trim() },
                {
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.data?.detected) return null;

            return response.data.language;
        } catch (error) {
            console.error(
                "Language detection failed:",
                error.response?.data || error.message
            );

            return null;
        }
    };

    const canTranslateComment = async (sourceLanguage) => {
        try {
            const response = await axios.get(
                "https://python-translate.onrender.com/can-translate",
                {
                    params: {
                        source_language: sourceLanguage,
                        target_language: "english",
                    },
                }
            );

            return response.data?.supported === true;
        } catch (error) {
            console.error("Translation support check failed:", error);
            return false;
        }
    };

    useEffect(() => {
        if (!postComments?.length) return;

        let cancelled = false;

        const checkComments = async () => {
            for (const item of postComments) {
                if (!item?.body?.trim()) continue;

                const key = `comment-${item.id}`;

                if (commentLanguages[key] !== undefined) continue;

                const language = await detectCommentLanguage(item.body);

                if (cancelled) return;

                setCommentLanguages((prev) => ({
                    ...prev,
                    [key]: language,
                }));

                if (
                    !language ||
                    language.toLowerCase() === "en" ||
                    language.toLowerCase() === "english"
                ) {
                    setTranslatableComments((prev) => ({
                        ...prev,
                        [key]: false,
                    }));

                    continue;
                }

                const supported = await canTranslateComment(language);

                if (cancelled) return;

                setTranslatableComments((prev) => ({
                    ...prev,
                    [key]: supported,
                }));
            }
        };

        checkComments();

        return () => {
            cancelled = true;
        };
    }, [postComments]);

    const handleTranslateComment = async (commentId, text) => {
        const translationKey = `comment-${commentId}`;

        try {
            if (!text?.trim()) {
                Alert.alert("Translation", "There is no text to translate.");
                return;
            }

            setTranslatingComments((prev) => ({
                ...prev,
                [translationKey]: true,
            }));

            const sourceLanguage = await detectCommentLanguage(text);

            if (!sourceLanguage) {
                throw new Error("Unable to detect the comment language.");
            }

            setCommentLanguages((prev) => ({
                ...prev,
                [translationKey]: sourceLanguage,
            }));

            if (sourceLanguage.toLowerCase() === "en") {
                setTranslatableComments((prev) => ({
                    ...prev,
                    [translationKey]: false,
                }));

                Alert.alert("Translation", "This comment is already in English.");
                return;
            }

            const supported = await canTranslateComment(sourceLanguage);

            if (!supported) {
                throw new Error(
                    `Translation from ${sourceLanguage} to English is not currently supported.`
                );
            }

            const response = await api.post("/api/translate", {
                text: text.trim(),
                source_language: sourceLanguage,
                target_language: "english",
            });

            if (!response.data?.success) {
                throw new Error(response.data?.message || "Translation failed.");
            }

            const translatedText =
                response.data.translated_text ||
                response.data.translation;

            if (!translatedText) {
                throw new Error("No translated text was returned.");
            }

            setTranslatedComments((prev) => ({
                ...prev,
                [translationKey]: translatedText,
            }));

            setTranslatableComments((prev) => ({
                ...prev,
                [translationKey]: true,
            }));
        } catch (error) {
            console.error("Comment translation error:", error);

            Alert.alert(
                "Translation failed",
                error.response?.data?.message ||
                    error.response?.data?.detail ||
                    error.message ||
                    "Unable to translate comment."
            );
        } finally {
            setTranslatingComments((prev) => ({
                ...prev,
                [translationKey]: false,
            }));
        }
    };

    const sendTextReply = async () => {
        const text = replyText.trim();

        if (!text || isSubmitting) return;

        const currentReplyTo = replyTo;

        setIsSubmitting(true);
        setReplyText("");
        setReplyTo(null);

        try {
            await onReplyAdded(
                comment.id,
                text,
                null,
                null,
                null,
                currentReplyTo
            );
        } catch (error) {
            console.error("Failed to send reply:", error);
            setReplyText(text);
            setReplyTo(currentReplyTo);
        } finally {
            setIsSubmitting(false);
        }
    };

    const sendImageReply = async (file) => {
        if (!file || isSubmitting) return;

        const text = replyText;
        const currentReplyTo = replyTo;

        setIsSubmitting(true);
        setReplyText("");
        setReplyTo(null);

        try {
            await onReplyAdded(
                comment.id,
                text,
                file,
                null,
                null,
                currentReplyTo
            );
        } catch (error) {
            console.error("Failed to send image reply:", error);
            setReplyText(text);
            setReplyTo(currentReplyTo);
        } finally {
            setIsSubmitting(false);
        }
    };

    const sendVideoReply = async (file) => {
        if (!file || isSubmitting) return;

        const text = replyText;
        const currentReplyTo = replyTo;

        setIsSubmitting(true);
        setReplyText("");
        setReplyTo(null);

        try {
            await onReplyAdded(
                comment.id,
                text,
                null,
                null,
                file,
                currentReplyTo
            );
        } catch (error) {
            console.error("Failed to send video reply:", error);
            setReplyText(text);
            setReplyTo(currentReplyTo);
        } finally {
            setIsSubmitting(false);
        }
    };

    const sendEmojiReply = async (emoji) => {
        if (isSubmitting) return;

        const text = replyText + emoji;
        const currentReplyTo = replyTo;

        setIsSubmitting(true);
        setReplyText("");
        setReplyTo(null);
        setEmojiClick(false);

        try {
            await onReplyAdded(
                comment.id,
                text,
                null,
                emoji,
                null,
                currentReplyTo
            );
        } catch (error) {
            console.error("Failed to send emoji reply:", error);
            setReplyText(text);
            setReplyTo(currentReplyTo);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReport = () => {
        setOpenReport((prev) => !prev);
    };

    const handleDeleteComment = async () => {
        try {
            await handleDelete?.();
            setShowDeleteConfirm(false);
        } catch (error) {
            console.error("Failed to delete comment:", error);
        }
    };

    const openProfile = () => {
        if (onOpenProfile && comment?.user?.id) {
            onOpenProfile(comment.user.id);
        }
    };

    const translationKey = `comment-${comment?.id}`;
    const translatedText = translatedComments[translationKey];
    const isTranslating = translatingComments[translationKey];
    const sourceLanguage = commentLanguages[translationKey];
    const canTranslate = translatableComments[translationKey] === true;

    return (
        <Modal
            visible
            animationType="slide"
            transparent
            onRequestClose={closeReply}
        >
            <KeyboardAvoidingView
                className="flex-1 bg-black/70 justify-center px-2"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View className="flex-1 max-h-[95%] mt-8 mb-4 bg-white dark:bg-gray-900 rounded-2xl overflow-hidden">
                    {/* Header */}
                    <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-gray-700">
                        <View className="flex-1">
                            <Text className="text-base font-bold text-gray-900 dark:text-white text-center">
                                {post?.user?.name || "User"}'s Post
                            </Text>
                        </View>

                        <Pressable
                            onPress={closeReply}
                            className="ml-3 p-2 rounded-full bg-gray-100 dark:bg-gray-800"
                        >
                            <Ionicons
                                name="close"
                                size={22}
                                color="#64748b"
                            />
                        </Pressable>
                    </View>

                    {/* Scrollable comments and replies */}
                    <ScrollView
                        className="flex-1"
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        <View className="px-4 pt-3">
                            <Text className="text-sm font-bold text-gray-900 dark:text-white mb-3">
                                Replies {comment?.replies?.length || 0}
                            </Text>

                            {/* Original comment */}
                            <View className="flex-row items-start">
                                <Pressable
                                    onPress={openProfile}
                                    className="w-9 h-9 rounded-full bg-blue-800 items-center justify-center mr-2"
                                >
                                    <Text className="text-white text-lg font-bold">
                                        {comment?.user?.first_name?.charAt(0)?.toUpperCase() || "A"}
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onLongPress={handleCommentLongPress}
                                    delayLongPress={500}
                                    className="flex-1 bg-blue-100 rounded-xl p-3"
                                >
                                    <View className="flex-row items-center justify-between mb-1">
                                        <Pressable onPress={openProfile} className="flex-1">
                                            <Text className="font-bold text-black">
                                                {comment?.user?.first_name} {comment?.user?.last_name}
                                            </Text>
                                        </Pressable>

                                        <Pressable
                                            onPress={() => {
                                                setSelectedComment(comment);
                                                setShowCommentMenu(true);
                                            }}
                                            className="p-1"
                                        >
                                            <Ionicons
                                                name="ellipsis-vertical"
                                                size={19}
                                                color="#111827"
                                            />
                                        </Pressable>
                                    </View>

                                    {!!comment?.body && (
                                        <View>
                                            <LinkedText
                                                text={translatedText || comment.body}
                                            />

                                            {!translatedText &&
                                                canTranslate &&
                                                sourceLanguage &&
                                                sourceLanguage !== "en" &&
                                                sourceLanguage !== "english" && (
                                                    <Pressable
                                                        onPress={() =>
                                                            handleTranslateComment(
                                                                comment.id,
                                                                comment.body
                                                            )
                                                        }
                                                        disabled={isTranslating}
                                                        className="mt-2"
                                                    >
                                                        <Text className="text-xs font-semibold text-blue-700">
                                                            {isTranslating
                                                                ? "Translating..."
                                                                : "Translate"}
                                                        </Text>
                                                    </Pressable>
                                                )}

                                            {translatedText && (
                                                <Pressable
                                                    onPress={() => {
                                                        setTranslatedComments((prev) => {
                                                            const updated = { ...prev };
                                                            delete updated[translationKey];
                                                            return updated;
                                                        });
                                                    }}
                                                    className="mt-2"
                                                >
                                                    <Text className="text-xs font-semibold text-blue-700">
                                                        Show original
                                                    </Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    )}

                                    {comment?.image && (
                                        <PostCommentImage image={comment.image} />
                                    )}

                                    {comment?.video && (
                                        <View className="mt-2">
                                            <PostCommentVideo video={comment.video} />
                                        </View>
                                    )}

                                    {/* Time and reactions */}
                                    <View className="flex-row items-center flex-wrap mt-3">
                                        <Text className="text-xs text-gray-600 mr-3">
                                            {timeAgo(comment?.created_at)}
                                        </Text>

                                        {uniqueEmojisr.map((emoji) => (
                                            <Text key={emoji} className="text-sm">
                                                {emoji}
                                            </Text>
                                        ))}

                                        <Pressable
                                            onPress={() => setShowEmojiPicker(true)}
                                            className="flex-row items-center ml-2"
                                        >
                                            <Text className="text-xs text-gray-700 font-semibold">
                                                Like
                                            </Text>

                                            {totalReaction > 0 && (
                                                <Text className="text-xs text-gray-700 font-semibold ml-1">
                                                    {totalReaction}
                                                </Text>
                                            )}
                                        </Pressable>

                                        <Pressable
                                            onPress={() => setShowEmojiPicker(true)}
                                            className="ml-2 p-1"
                                        >
                                            <Ionicons
                                                name="add-circle-outline"
                                                size={20}
                                                color="#2563eb"
                                            />
                                        </Pressable>
                                    </View>

                                    {/* Quick reactions */}
                                    <View className="flex-row items-center flex-wrap mt-2">
                                        {REPLY_EMOJIS.map((emoji) => (
                                            <Pressable
                                                key={emoji}
                                                onPress={() => toggleReaction(emoji)}
                                                disabled={loadingEmoji !== null}
                                                className="mr-3 py-1"
                                            >
                                                {loadingEmoji === emoji ? (
                                                    <ActivityIndicator size="small" color="#2563eb" />
                                                ) : (
                                                    <Text className="text-xl">{emoji}</Text>
                                                )}
                                            </Pressable>
                                        ))}
                                    </View>
                                </Pressable>
                            </View>

                            {/* Replies */}
                            {(comment?.replies || []).map((reply) => (
                                <PostReplyListMap
                                    key={reply.id}
                                    reply={reply}
                                    comment={comment}
                                    postComments={postComments}
                                    editing={editing}
                                    setEditing={setEditing}
                                    setShowDeleteConfirm={setShowDeleteConfirm}
                                    setShowReactions={setShowReactions}
                                    timeAgo={timeAgo}
                                    showReactions={showReactions}
                                    editText={editText}
                                    setEditText={setEditText}
                                    onEdit={onEdit}
                                    onDelete={onDelete}
                                    isDeleting={isDeleting}
                                    isEditing={isEditing}
                                    showDeleteConfirm={showDeleteConfirm}
                                    onReact={onReact}
                                    authUser={authUser ?? null}
                                    totalReaction={totalReaction}
                                    toggleReaction={toggleReaction}
                                    uniqueEmojisr={uniqueEmojisr}
                                    replyTo={replyTo}
                                    setReplyTo={setReplyTo}
                                    setReplyText={setReplyText}
                                    handleReplyToComment={handleReplyToComment}
                                    focusReplyInput={focusReplyInput}
                                    setEmojiClick={setEmojiClick}
                                    setReplyImage={setReplyImage}
                                    emojiClick={emojiClick}
                                    replyImage={replyImage}
                                    onLoadReplies={onLoadReplies}
                                    onLoadMoreReplies={onLoadMoreReplies}
                                    loadingReplies={loadingReplies}
                                />
                            ))}

                            {/* Load more */}
                            {comment?.replies_has_more && (
                                <Pressable
                                    onPress={() => onLoadMoreReplies?.(comment.id)}
                                    disabled={loadingReplies?.[comment.id]}
                                    className="items-center py-3"
                                >
                                    {loadingReplies?.[comment.id] ? (
                                        <View className="flex-row items-center">
                                            <ActivityIndicator size="small" color="#3b82f6" />
                                            <Text className="text-xs text-blue-500 ml-2">
                                                Loading more replies...
                                            </Text>
                                        </View>
                                    ) : (
                                        <Text className="text-xs font-semibold text-blue-500">
                                            Load more replies (
                                            {(comment.replies_count || 0) -
                                                (comment.replies?.length || 0)}{" "}
                                            remaining)
                                        </Text>
                                    )}
                                </Pressable>
                            )}
                        </View>
                    </ScrollView>

                    {/* Reply composer */}
                    <View className="border-t border-gray-200 dark:border-gray-700">
                        <PostReplyInput
                            image={image}
                            isSubmitting={isSubmitting}
                            sendImageReply={sendImageReply}
                            replyInputRef={replyInputRef}
                            sendTextReply={sendTextReply}
                            setEmojiClick={setEmojiClick}
                            sendEmojiReply={sendEmojiReply}
                            setReplyTo={setReplyTo}
                            REPLY_EMOJIS={REPLY_EMOJIS}
                            emojiClick={emojiClick}
                            replyText={replyText}
                            setReplyText={setReplyText}
                            replyTo={replyTo}
                            sendVideoReply={sendVideoReply}
                        />
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* Emoji picker */}
            <Modal
                visible={showEmojiPicker}
                transparent
                animationType="fade"
                onRequestClose={() => setShowEmojiPicker(false)}
            >
                <Pressable
                    onPress={() => setShowEmojiPicker(false)}
                    className="flex-1 bg-black/50 justify-end"
                >
                    <Pressable
                        onPress={() => {}}
                        className="bg-white dark:bg-gray-900 rounded-t-2xl p-5"
                    >
                        <View className="flex-row justify-between items-center mb-4">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Choose a reaction
                            </Text>

                            <Pressable onPress={() => setShowEmojiPicker(false)}>
                                <Ionicons name="close" size={24} color="#64748b" />
                            </Pressable>
                        </View>

                        <View className="flex-row flex-wrap justify-center">
                            {MORE_EMOJIS.map((emoji, index) => (
                                <Pressable
                                    key={`${emoji}-${index}`}
                                    onPress={() => {
                                        toggleReaction(emoji);
                                        setShowEmojiPicker(false);
                                    }}
                                    className="w-12 h-12 items-center justify-center"
                                >
                                    <Text className="text-2xl">{emoji}</Text>
                                </Pressable>
                            ))}
                        </View>
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Comment options */}
            <Modal
                visible={showCommentMenu && !!selectedComment}
                transparent
                animationType="fade"
                onRequestClose={() => setShowCommentMenu(false)}
            >
                <Pressable
                    onPress={() => setShowCommentMenu(false)}
                    className="flex-1 bg-black/50 justify-center px-6"
                >
                    <Pressable
                        onPress={() => {}}
                        className="bg-white dark:bg-gray-900 rounded-2xl p-4"
                    >
                        <View className="flex-row items-center justify-between mb-3">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Comment Options
                            </Text>

                            <Pressable onPress={() => setShowCommentMenu(false)}>
                                <Ionicons name="close" size={22} color="#64748b" />
                            </Pressable>
                        </View>

                        {isOwner && hasText && (
                            <Pressable
                                onPress={() => {
                                    setEditText(comment?.body || "");
                                    setIsEditingComment(true);
                                    setShowCommentMenu(false);
                                }}
                                className="flex-row items-center p-3"
                            >
                                <Ionicons name="create-outline" size={21} color="#2563eb" />
                                <Text className="ml-3 text-gray-900 dark:text-white">
                                    Edit Comment
                                </Text>
                            </Pressable>
                        )}

                        {isOwner && (
                            <Pressable
                                onPress={() => {
                                    setShowCommentMenu(false);
                                    setShowDeleteConfirm(true);
                                }}
                                className="flex-row items-center p-3"
                            >
                                <Ionicons name="trash-outline" size={21} color="#dc2626" />
                                <Text className="ml-3 text-red-600">
                                    Delete Comment
                                </Text>
                            </Pressable>
                        )}

                        <View className="p-3">
                            <PostCommentCopyText comment={selectedComment} />
                        </View>

                        {!isOwner && (
                            <>
                                <Pressable
                                    onPress={() => {
                                        setShowCommentMenu(false);
                                        setOpenReport(true);
                                    }}
                                    className="flex-row items-center p-3"
                                >
                                    <Ionicons name="flag-outline" size={21} color="#64748b" />
                                    <Text className="ml-3 text-gray-900 dark:text-white">
                                        Report
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => {
                                        setShowCommentMenu(false);
                                        handleReplyToComment?.(selectedComment);
                                    }}
                                    className="flex-row items-center p-3"
                                >
                                    <Ionicons name="return-up-forward-outline" size={21} color="#64748b" />
                                    <Text className="ml-3 text-gray-900 dark:text-white">
                                        Reply To
                                    </Text>
                                </Pressable>
                            </>
                        )}
                    </Pressable>
                </Pressable>
            </Modal>

            {/* Edit comment */}
            <Modal
                visible={isEditingComment}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setIsEditingComment(false);
                    setEditText(comment?.body || "");
                }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    className="flex-1 bg-black/60 justify-center px-4"
                >
                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
                        <View className="flex-row items-center justify-between mb-4">
                            <View className="flex-row items-center">
                                <View className="w-10 h-10 rounded-xl bg-blue-100 items-center justify-center">
                                    <Ionicons name="create-outline" size={22} color="#2563eb" />
                                </View>

                                <View className="ml-3">
                                    <Text className="text-base font-bold text-gray-900 dark:text-white">
                                        Edit Comment
                                    </Text>
                                    <Text className="text-xs text-gray-500">
                                        Make changes to your comment
                                    </Text>
                                </View>
                            </View>

                            <Pressable
                                onPress={() => {
                                    setIsEditingComment(false);
                                    setEditText(comment?.body || "");
                                }}
                            >
                                <Ionicons name="close" size={24} color="#64748b" />
                            </Pressable>
                        </View>

                        <Text className="text-xs font-semibold text-gray-500 mb-2">
                            Your comment
                        </Text>

                        <TextInput
                            value={editText}
                            onChangeText={setEditText}
                            multiline
                            maxLength={700}
                            textAlignVertical="top"
                            placeholder="Edit your comment"
                            placeholderTextColor="#9ca3af"
                            className="min-h-32 border border-gray-300 dark:border-gray-700 rounded-xl p-3 text-sm text-gray-900 dark:text-white"
                        />

                        <Text className="text-right text-xs text-gray-400 mt-2">
                            {editText.length}/700 characters
                        </Text>

                        <View className="flex-row justify-end items-center mt-5">
                            <Pressable
                                onPress={() => {
                                    setIsEditingComment(false);
                                    setEditText(comment?.body || "");
                                }}
                                className="p-3 mr-2 rounded-xl bg-gray-100 dark:bg-gray-800"
                            >
                                <Text className="text-gray-700 dark:text-gray-200">
                                    Cancel
                                </Text>
                            </Pressable>

                            <Pressable
                                disabled={!editText.trim()}
                                onPress={async () => {
                                    await handleUpdate?.(comment?.id, editText);
                                    setIsEditingComment(false);
                                }}
                                className={`flex-row items-center p-3 rounded-xl ${
                                    editText.trim()
                                        ? "bg-blue-600"
                                        : "bg-blue-300"
                                }`}
                            >
                                <Ionicons name="checkmark" size={19} color="#fff" />
                                <Text className="text-white font-semibold ml-1">
                                    Save
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* Delete confirmation */}
            <Modal
                visible={showDeleteConfirm}
                transparent
                animationType="fade"
                onRequestClose={() => setShowDeleteConfirm(false)}
            >
                <View className="flex-1 bg-black/50 justify-center items-center px-6">
                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full">
                        <Text className="text-center font-semibold text-gray-900 dark:text-white text-base">
                            Are you sure you want to delete this comment?
                        </Text>

                        <View className="flex-row justify-center mt-5">
                            <Pressable
                                onPress={() => setShowDeleteConfirm(false)}
                                className="bg-gray-400 rounded-lg p-3 mr-3"
                            >
                                <Ionicons name="close" size={21} color="#fff" />
                            </Pressable>

                            <Pressable
                                onPress={handleDeleteComment}
                                disabled={loading || isDeleting}
                                className="bg-red-600 rounded-lg p-3"
                            >
                                {loading || isDeleting ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Ionicons name="trash-outline" size={21} color="#fff" />
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Report */}
            <Modal
                visible={openReport}
                transparent
                animationType="fade"
                onRequestClose={handleReport}
            >
                <View className="flex-1 bg-black/50 justify-center px-4">
                    <CommentReportModal
                        comment={selectedComment || comment}
                        onClose={handleReport}
                    />
                </View>
            </Modal>
        </Modal>
    );
}
