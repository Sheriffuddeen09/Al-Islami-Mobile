
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import axios from "axios";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import PostCommentImage from "./PostCommentImage";
import PostCommentCopyText from "./PostCommentCopyText";
import PostCommentReply from "./PostCommentReply";
import PostCommentVideo from "./PostCommentVideo";
import { CommentReportModal } from "./report/CommentReportModal";

const EMOJIS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

export default function PostCommentItem({
  postComments,
  image,
  setIsDeleting,
  setIsEdit,
  isEdit,
  isDeleting,
  post,
  comment,
  onReplyAdded,
  onDelete,
  handleEditReply,
  handleDeleteReply,
  updateCommentTree,
  setPostComments,
  onLoadReplies,
  onLoadMoreReplies,
  loadingReplies,

  // Optional callback from your React Navigation screen.
  onOpenProfile,
}) {
  const { authUser, user: currentUser } = useAuth();

  const loggedInUser = authUser?.user ?? authUser ?? currentUser;

  const [showReplies, setShowReplies] = useState(false);
  const [editText, setEditText] = useState(comment.body || "");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [selectedReaction, setSelectedReaction] = useState(null);
  const [reactions, setReactions] = useState(
    comment.reactions || []
  );

  const [hoverReactions, setHoverReactions] = useState(false);
  const [openReport, setOpenReport] = useState(false);
  const [loadingEmoji, setLoadingEmoji] = useState(null);

  const [replyText, setReplyText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [replyImage, setReplyImage] = useState(null);
  const [emojiClick, setEmojiClick] = useState(false);

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showCommentMenu, setShowCommentMenu] = useState(false);
  const [selectedComment, setSelectedComment] = useState(null);

  const [translatedComments, setTranslatedComments] = useState({});
  const [translatingComments, setTranslatingComments] = useState({});
  const [commentLanguages, setCommentLanguages] = useState({});
  const [translatableComments, setTranslatableComments] = useState({});

  const [showFullText, setShowFullText] = useState(false);

  const replyInputRef = useRef(null);

  const isOwner =
    Number(loggedInUser?.id) === Number(comment?.user?.id);

  // --------------------------------------------------
  // Profile navigation
  // --------------------------------------------------

  const openProfile = (userId) => {
    if (!userId) return;

    if (onOpenProfile) {
      onOpenProfile(userId);
    } else {
      console.warn(
        "Pass onOpenProfile={(userId) => navigation.navigate(...)} to PostCommentItem."
      );
    }
  };

  // --------------------------------------------------
  // Notification helper
  // --------------------------------------------------

  const showMessage = (message) => {
    Alert.alert("Al-Islami", message);
  };

  // --------------------------------------------------
  // Detect comment language
  // --------------------------------------------------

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

  // --------------------------------------------------
  // Check translation support
  // --------------------------------------------------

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
      console.error(
        "Translation support check failed:",
        error
      );

      return false;
    }
  };

  // --------------------------------------------------
  // Translate comment
  // --------------------------------------------------

  const handleTranslateComment = async (commentId, text) => {
    const translationKey = `comment-${commentId}`;

    try {
      if (!text?.trim()) {
        showMessage("There is no text to translate.");
        return;
      }

      setTranslatingComments((prev) => ({
        ...prev,
        [translationKey]: true,
      }));

      const sourceLanguage =
        commentLanguages[translationKey] ||
        await detectCommentLanguage(text);

      if (!sourceLanguage) {
        throw new Error(
          "Unable to detect the comment language."
        );
      }

      setCommentLanguages((prev) => ({
        ...prev,
        [translationKey]: sourceLanguage,
      }));

      if (
        sourceLanguage.toLowerCase() === "en" ||
        sourceLanguage.toLowerCase() === "english"
      ) {
        setTranslatableComments((prev) => ({
          ...prev,
          [translationKey]: false,
        }));

        showMessage("This comment is already in English.");
        return;
      }

      const supported =
        await canTranslateComment(sourceLanguage);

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
        throw new Error(
          response.data?.message || "Translation failed."
        );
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

      showMessage(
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

  // --------------------------------------------------
  // Automatically check translation availability
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const checkComment = async () => {
      if (!comment?.body?.trim()) return;

      const key = `comment-${comment.id}`;

      if (commentLanguages[key] !== undefined) return;

      const language = await detectCommentLanguage(
        comment.body
      );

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

        return;
      }

      const supported = await canTranslateComment(language);

      if (cancelled) return;

      setTranslatableComments((prev) => ({
        ...prev,
        [key]: supported,
      }));
    };

    checkComment();

    return () => {
      cancelled = true;
    };
  }, [comment?.id, comment?.body]);

  // --------------------------------------------------
  // Reply input
  // --------------------------------------------------

  const focusReplyInput = () => {
    setTimeout(() => {
      replyInputRef.current?.focus?.();
    }, 100);
  };

  const handleReplyToComment = () => {
    const firstName = comment?.user?.first_name || "";
    const lastName = comment?.user?.last_name || "";

    const name = `${firstName} ${lastName}`.trim();

    setReplyTo({
      id: comment?.user?.id,
      name,
    });

    setReplyText(`@${name} `);

    focusReplyInput();
  };

  const handleReplyToggle = () => {
    setShowReplies((prev) => !prev);
  };

  // --------------------------------------------------
  // Normalize reactions
  // --------------------------------------------------

  const normalizeReactions = (input) => {
    if (Array.isArray(input)) return input;

    if (!input || typeof input !== "object") return [];

    return Object.entries(input).flatMap(
      ([emoji, users]) =>
        Array.isArray(users)
          ? users.map((u) => ({
              emoji,
              user: u,
            }))
          : []
    );
  };

  useEffect(() => {
    setReactions(
      normalizeReactions(comment?.reactions)
    );
  }, [comment?.reactions]);

  const reactionArray = normalizeReactions(reactions);

  const uniqueEmojis = [
    ...new Set(
      reactionArray
        .map((reaction) => reaction.emoji)
        .filter(Boolean)
    ),
  ];

  const userReaction =
    reactionArray.find(
      (reaction) =>
        Number(reaction.user?.id) ===
        Number(loggedInUser?.id)
    )?.emoji || null;

  const totalReactions = reactionArray.length;

  useEffect(() => {
    setSelectedReaction(userReaction);
  }, [userReaction]);

  // --------------------------------------------------
  // Load reactions
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadReactions = async () => {
      if (!comment?.id) return;

      if (
        typeof comment.id === "string" &&
        comment.id.startsWith("temp")
      ) {
        return;
      }

      try {
        const res = await api.get(
          `/api/comments/${comment.id}/reactions`
        );

        if (cancelled) return;

        setReactions(
          normalizeReactions(res.data.reactions || {})
        );
      } catch (error) {
        console.error(
          "Failed to load comment reactions:",
          error.response?.status,
          error.config?.url,
          error.response?.data
        );
      }
    };

    loadReactions();

    return () => {
      cancelled = true;
    };
  }, [comment?.id]);

  // --------------------------------------------------
  // Toggle reaction
  // --------------------------------------------------

  const toggleReaction = async (emoji) => {
    if (!comment?.id) return;

    if (
      typeof comment.id === "string" &&
      comment.id.startsWith("temp-")
    ) {
      return;
    }

    setLoadingEmoji(emoji);

    try {
      const res = await api.post(
        `/api/comments/${comment.id}/reaction`,
        { emoji }
      );

      setReactions(
        normalizeReactions(res.data.reactions || {})
      );

      setSelectedReaction(emoji);
      setHoverReactions(false);
      setShowEmojiPicker(false);
    } catch (err) {
      console.error("Comment reaction error:", err);

      showMessage("Unable to update your reaction.");
    } finally {
      setLoadingEmoji(null);
    }
  };

  // --------------------------------------------------
  // Update comment
  // --------------------------------------------------

  const handleUpdate = async (commentId, body) => {
    if (!body?.trim()) return;

    try {
      const res = await api.put(
        `/api/posts/${commentId}/comment`,
        {
          body: body.trim(),
        }
      );

      setPostComments((prev) =>
        updateCommentTree(prev, res.data.comment)
      );

      setIsEditing(false);
    } catch (err) {
      console.error(
        err.response?.data || err
      );

      showMessage("Unable to update comment.");
    }
  };

  // --------------------------------------------------
  // Delete comment
  // --------------------------------------------------

  const handleDelete = async () => {
    setLoading(true);

    try {
      await onDelete(comment.id);

      setShowDeleteConfirm(false);
    } catch (err) {
      console.error(err);

      showMessage("Unable to delete comment.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // Report comment
  // --------------------------------------------------

  const handleReport = () => {
    setOpenReport((prev) => !prev);
  };

  // --------------------------------------------------
  // Time ago
  // --------------------------------------------------

  const timeAgo = (dateString) => {
    if (!dateString) return "now";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) return "now";

    const seconds = Math.max(
      0,
      Math.floor((Date.now() - date.getTime()) / 1000)
    );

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
  };

  // --------------------------------------------------
  // Comment text and translation
  // --------------------------------------------------

  const translationKey = `comment-${comment.id}`;

  const sourceLanguage = commentLanguages[translationKey];
  const canTranslate =
    translatableComments[translationKey] === true;

  const translatedText =
    translatedComments[translationKey];

  const isTranslating =
    translatingComments[translationKey];

  const words = (comment.body || "")
    .trim()
    .split(/\s+/);

  const isLongComment = words.length > 20;

  const originalText = showFullText
    ? comment.body
    : isLongComment
      ? `${words.slice(0, 20).join(" ")}...`
      : comment.body;

  const displayedText =
    translatedText || originalText;

  // --------------------------------------------------
  // Basic URL detection for native text
  // --------------------------------------------------

  const renderCommentText = (text) => {
    if (!text) return null;

    const parts = text.split(
      /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
    );

    return parts.map((part, index) => {
      const isUrl =
        /^https?:\/\//i.test(part) ||
        /^www\./i.test(part);

      if (!isUrl) {
        return (
          <Text key={index}>
            {part}
          </Text>
        );
      }

      const url = part.startsWith("www.")
        ? `https://${part}`
        : part;

      return (
        <Text
          key={index}
          className="text-blue-600 underline"
          onPress={() => Linking.openURL(url)}
        >
          {part}
        </Text>
      );
    });
  };

  // --------------------------------------------------
  // Long press comment options
  // --------------------------------------------------

  const handleLongPress = () => {
    setSelectedComment(comment);
    setShowCommentMenu(true);
  };

  const closeEditModal = () => {
    setIsEditing(false);
    setEditText(comment.body || "");
    setSelectedReaction(userReaction);
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <View className="w-full flex-row gap-3">

      {/* User avatar */}
      <Pressable
        onPress={() => openProfile(comment?.user?.id)}
        className="h-8 w-8 items-center justify-center rounded-full bg-blue-800"
      >
        <Text className="text-lg font-bold text-white">
          {comment?.user?.first_name
            ?.charAt(0)
            ?.toUpperCase() || "A"}
        </Text>
      </Pressable>

      <View className="min-w-0 flex-1">

        {/* Comment bubble */}
        <Pressable
          onLongPress={handleLongPress}
          delayLongPress={500}
          className="max-w-full self-start rounded-xl bg-blue-100 p-3 dark:bg-gray-800"
        >

          {/* Header */}
          <View className="mb-1 flex-row items-center justify-between gap-2">

            <Pressable
              onPress={() => openProfile(comment?.user?.id)}
              className="flex-1"
            >
              <Text className="font-semibold text-black dark:text-white">
                {comment?.user?.first_name || "Anonymous"}{" "}
                {comment?.user?.last_name || ""}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setSelectedComment(comment);
                setShowCommentMenu(true);
              }}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={18}
                color="#374151"
              />
            </Pressable>
          </View>

          {/* Comment body */}
          {!!comment.body && (
            <View>
              <Text className="text-sm leading-5 text-black dark:text-gray-100">
                {renderCommentText(displayedText)}
              </Text>

              {/* Translate */}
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
                    <Text className="text-xs font-semibold text-blue-600">
                      {isTranslating
                        ? "Translating..."
                        : "See Translate"}
                    </Text>
                  </Pressable>
                )}

              {/* Show original */}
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
                  <Text className="text-xs font-semibold text-blue-600">
                    Show original
                  </Text>
                </Pressable>
              )}

              {/* Show more */}
              {isLongComment && !translatedText && (
                <Pressable
                  onPress={() =>
                    setShowFullText((prev) => !prev)
                  }
                  className="mt-2"
                >
                  <Text className="text-sm font-semibold text-blue-600">
                    {showFullText ? "Show less" : "Show more"}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          {/* Image */}
          {!!comment.image && (
            <View className="mt-2">
              <PostCommentImage image={comment.image} />
            </View>
          )}

          {/* Video */}
          {!!comment.video && (
            <View className="mt-2">
              <PostCommentVideo video={comment.video} />
            </View>
          )}

          {/* Pending */}
          {comment.is_pending && (
            <Text className="mt-2 text-xs text-gray-500">
              Sending...
            </Text>
          )}
        </Pressable>

        {/* ------------------------------------------------
            Comment options modal
        ------------------------------------------------ */}

        <Modal
          visible={showCommentMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowCommentMenu(false)}
        >
          <Pressable
            onPress={() => setShowCommentMenu(false)}
            className="flex-1 items-center justify-center bg-black/50 px-5"
          >
            <Pressable
              onPress={() => {}}
              className="w-full max-w-sm rounded-2xl bg-white p-4 dark:bg-gray-900"
            >
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-lg font-bold text-black dark:text-white">
                  Comment Options
                </Text>

                <Pressable
                  onPress={() => setShowCommentMenu(false)}
                  className="p-2"
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color="#9CA3AF"
                  />
                </Pressable>
              </View>

              {/* Edit */}
              {isOwner && selectedComment?.body && (
                <Pressable
                  onPress={() => {
                    setEditText(selectedComment.body);
                    setIsEditing(true);
                    setShowCommentMenu(false);
                  }}
                  className="mb-2 flex-row items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700"
                >
                  <Ionicons
                    name="create-outline"
                    size={21}
                    color="#2563EB"
                  />

                  <Text className="text-sm text-black dark:text-white">
                    Edit Comment
                  </Text>
                </Pressable>
              )}

              {/* Delete */}
              {isOwner && (
                <Pressable
                  onPress={() => {
                    setShowCommentMenu(false);
                    setShowDeleteConfirm(true);
                  }}
                  className="mb-2 flex-row items-center gap-3 rounded-xl border border-red-200 p-3"
                >
                  <Ionicons
                    name="trash-outline"
                    size={21}
                    color="#DC2626"
                  />

                  <Text className="text-sm text-red-600">
                    Delete Comment
                  </Text>
                </Pressable>
              )}

              {/* Copy */}
              <View className="mb-2 rounded-xl border border-gray-200 p-2 dark:border-gray-700">
                <PostCommentCopyText
                  comment={selectedComment || comment}
                />
              </View>

              {/* Report */}
              {!isOwner && (
                <Pressable
                  onPress={() => {
                    setShowCommentMenu(false);
                    setOpenReport(true);
                  }}
                  className="flex-row items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-gray-700"
                >
                  <Ionicons
                    name="flag-outline"
                    size={21}
                    color="#6B7280"
                  />

                  <Text className="text-sm text-black dark:text-white">
                    Report
                  </Text>
                </Pressable>
              )}
            </Pressable>
          </Pressable>
        </Modal>

        {/* ------------------------------------------------
            Edit comment modal
        ------------------------------------------------ */}

        <Modal
          visible={isEditing}
          transparent
          animationType="slide"
          onRequestClose={closeEditModal}
        >
          <View className="flex-1 justify-center bg-black/60 px-4">
            <View className="overflow-hidden rounded-2xl bg-white dark:bg-gray-900">

              {/* Header */}
              <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-900">
                    <Ionicons
                      name="create-outline"
                      size={21}
                      color="#3B82F6"
                    />
                  </View>

                  <View>
                    <Text className="text-base font-bold text-black dark:text-white">
                      Edit Comment
                    </Text>

                    <Text className="text-xs text-gray-500">
                      Make changes to your comment
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={closeEditModal}
                  className="p-2"
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color="#9CA3AF"
                  />
                </Pressable>
              </View>

              {/* Body */}
              <View className="p-5">
                <Text className="mb-2 text-xs font-semibold text-gray-500">
                  Your comment
                </Text>

                <TextInput
                  value={editText}
                  onChangeText={setEditText}
                  multiline
                  maxLength={700}
                  placeholder="Edit your comment"
                  placeholderTextColor="#9CA3AF"
                  textAlignVertical="top"
                  autoFocus
                  className="min-h-32 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />

                <Text className="mt-2 text-right text-xs text-gray-400">
                  {editText.length}/700 characters
                </Text>

                <Text className="mt-2 text-xs text-gray-400">
                  Edit your comment and save your changes.
                </Text>
              </View>

              {/* Footer */}
              <View className="flex-row justify-end gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-700">
                <Pressable
                  onPress={closeEditModal}
                  className="h-10 w-11 items-center justify-center rounded-xl bg-gray-200 dark:bg-gray-700"
                >
                  <Ionicons
                    name="close"
                    size={20}
                    color="#6B7280"
                  />
                </Pressable>

                <Pressable
                  onPress={() =>
                    handleUpdate(comment.id, editText)
                  }
                  disabled={!editText.trim()}
                  className={`h-10 flex-row items-center justify-center gap-2 rounded-xl px-5 ${
                    editText.trim()
                      ? "bg-blue-600"
                      : "bg-blue-300"
                  }`}
                >
                  <Ionicons
                    name="checkmark"
                    size={19}
                    color="#FFFFFF"
                  />

                  <Text className="text-sm font-semibold text-white">
                    Save
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* ------------------------------------------------
            Delete confirmation
        ------------------------------------------------ */}

        <Modal
          visible={showDeleteConfirm}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteConfirm(false)}
        >
          <View className="flex-1 items-center justify-center bg-black/50 px-5">
            <View className="w-full max-w-xs rounded-2xl bg-white p-6 dark:bg-gray-900">
              <Ionicons
                name="alert-circle-outline"
                size={35}
                color="#DC2626"
                style={{ alignSelf: "center" }}
              />

              <Text className="mt-3 text-center font-semibold text-black dark:text-white">
                Are you sure you want to delete this comment?
              </Text>

              <View className="mt-5 flex-row justify-center gap-3">
                <Pressable
                  onPress={handleDelete}
                  disabled={loading}
                  className="min-w-24 items-center justify-center rounded-lg bg-red-600 px-4 py-3"
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="font-semibold text-white">
                      Delete
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => setShowDeleteConfirm(false)}
                  className="min-w-24 items-center justify-center rounded-lg bg-gray-400 px-4 py-3"
                >
                  <Text className="font-semibold text-white">
                    Cancel
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* ------------------------------------------------
            Report modal
        ------------------------------------------------ */}

        <Modal
          visible={openReport}
          transparent
          animationType="slide"
          onRequestClose={() => setOpenReport(false)}
        >
          <View className="flex-1 justify-center bg-black/50">
            <CommentReportModal
              comment={comment}
              onClose={() => setOpenReport(false)}
            />
          </View>
        </Modal>

        {/* ------------------------------------------------
            Reactions and reply actions
        ------------------------------------------------ */}

        <View className="mt-2 flex-row flex-wrap items-center gap-3">

          <Text className="text-xs text-gray-500">
            {timeAgo(comment.created_at)}
          </Text>

          {/* Reaction selector */}
          <Pressable
            onPress={() =>
              setHoverReactions((prev) => !prev)
            }
            className="flex-row items-center gap-1"
          >
            {uniqueEmojis.map((emoji) => (
              <Text
                key={emoji}
                className="text-sm"
              >
                {emoji}
              </Text>
            ))}

            <Text
              className={`text-xs font-semibold ${
                userReaction
                  ? "text-blue-600"
                  : "text-gray-700 dark:text-gray-300"
              }`}
            >
              Like
            </Text>

            {totalReactions > 0 && (
              <Text className="text-xs text-gray-500">
                {totalReactions}
              </Text>
            )}
          </Pressable>

          {/* Reply */}
          <Pressable
            onPress={() => {
              handleReplyToggle();
              handleReplyToComment();
            }}
          >
            <Text className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Reply
            </Text>
          </Pressable>

          {comment.is_pending && (
            <Text className="text-xs text-gray-500">
              Sending
            </Text>
          )}
        </View>

        {/* ------------------------------------------------
            Reaction picker
        ------------------------------------------------ */}

        <Modal
          visible={hoverReactions}
          transparent
          animationType="fade"
          onRequestClose={() => setHoverReactions(false)}
        >
          <Pressable
            onPress={() => setHoverReactions(false)}
            className="flex-1 justify-end bg-black/20 pb-10"
          >
            <View className="mx-5 rounded-2xl bg-white p-4 dark:bg-gray-900">
              <Text className="mb-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-200">
                React to comment
              </Text>

              <View className="flex-row flex-wrap justify-center gap-4">
                {EMOJIS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => toggleReaction(emoji)}
                    disabled={loadingEmoji !== null}
                    className="h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800"
                  >
                    {loadingEmoji === emoji ? (
                      <ActivityIndicator
                        size="small"
                        color="#2563EB"
                      />
                    ) : (
                      <Text className="text-2xl">
                        {emoji}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>

              <Pressable
                onPress={() => setShowEmojiPicker(true)}
                className="mt-4 items-center rounded-xl bg-blue-50 py-3 dark:bg-blue-950"
              >
                <Text className="font-semibold text-blue-600">
                  More emojis
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        {/* ------------------------------------------------
            More emoji picker
        ------------------------------------------------ */}

        <Modal
          visible={showEmojiPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowEmojiPicker(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <View className="max-h-[65%] rounded-t-3xl bg-white p-5 dark:bg-gray-900">
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-lg font-bold text-black dark:text-white">
                  Choose an emoji
                </Text>

                <Pressable
                  onPress={() => setShowEmojiPicker(false)}
                >
                  <Ionicons
                    name="close"
                    size={24}
                    color="#9CA3AF"
                  />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
              >
                <View className="flex-row flex-wrap justify-center gap-3">
                  {[
                    "😀", "😃", "😄", "😁", "😆", "😅",
                    "😂", "🤣", "😊", "😍", "🥰", "😘",
                    "😎", "🤔", "😮", "😢", "😭", "😡",
                    "👍", "👎", "👏", "🙏", "❤️", "💕",
                    "🔥", "🎉", "💯", "✨", "💪", "🤝",
                    "🌹", "🥳", "😇", "🤗", "💖", "🙌",
                  ].map((emoji, index) => (
                    <Pressable
                      key={`${emoji}-${index}`}
                      onPress={() => toggleReaction(emoji)}
                      className="h-11 w-11 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800"
                    >
                      <Text className="text-2xl">
                        {emoji}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* ------------------------------------------------
            Replies
        ------------------------------------------------ */}

        {showReplies && (
          <View className="mt-3">
            <PostCommentReply
              onLoadReplies={onLoadReplies}
              onLoadMoreReplies={onLoadMoreReplies}
              loadingReplies={loadingReplies}
              postComments={postComments}
              image={image}
              emojiClick={emojiClick}
              setEmojiClick={setEmojiClick}
              replyImage={replyImage}
              setReplyImage={setReplyImage}
              loading={loading}
              replyInputRef={replyInputRef}
              replyText={replyText}
              replyTo={replyTo}
              setReplyTo={setReplyTo}
              setReplyText={setReplyText}
              handleReplyToComment={handleReplyToComment}
              focusReplyInput={focusReplyInput}
              closeReply={handleReplyToggle}
              post={post}
              comment={comment}
              onReplyAdded={onReplyAdded}
              handleDeleteReply={handleDeleteReply}
              onEdit={handleEditReply}
              totalReaction={totalReactions}
              userReaction={userReaction}
              uniqueEmojisr={uniqueEmojis}
              hoverReactions={hoverReactions}
              EMOJIS={EMOJIS}
              toggleReaction={toggleReaction}
              isDeleting={isDeleting}
              isEditing={isEdit}
              setIsEditing={setIsEdit}
              setIsDeleting={setIsDeleting}
              handleDelete={handleDelete}
              handleUpdate={handleUpdate}
              reactions={reactions}
              setHoverReactions={setHoverReactions}
              uniqueEmojis={uniqueEmojis}
              totalReactions={totalReactions}
              loadingEmoji={loadingEmoji}
            />
          </View>
        )}

        {/* ------------------------------------------------
            Reply count / latest reply
        ------------------------------------------------ */}

        {comment.replies_count > 0 && (
          <Pressable
            onPress={() => {
              handleReplyToggle();

              if (!showReplies) {
                onLoadReplies?.(comment.id);
              }
            }}
            className="mt-2 self-end"
          >
            <Text className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              {comment.latest_reply?.user ? (
                Number(comment.latest_reply.user.id) ===
                Number(loggedInUser?.id) ? (
                  "You replied to this comment"
                ) : (
                  `${comment.latest_reply.user.first_name || "User"} ${
                    comment.latest_reply.user.last_name || ""
                  } replied to this comment`
                )
              ) : (
                `${comment.replies_count} ${
                  comment.replies_count === 1
                    ? "reply"
                    : "replies"
                }`
              )}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
