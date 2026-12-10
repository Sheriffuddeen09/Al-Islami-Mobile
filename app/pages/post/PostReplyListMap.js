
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
  Modal,
  ScrollView,
  ActivityIndicator,
  Linking,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import axios from "axios";

import ReplyImage from "./PostReplyImage";
import PostReplyCopyText from "./PostReplyCopyText";
import PostReplyVideo from "./PostReplyVideo";
import { useAuth } from "../../layout/AuthProvider";
import { ReplyReportModal } from "./report/ReplyReportModal";
import api from "../../Api/axios";

const QUICK_REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const EXTRA_EMOJIS = [
  "😍", "🥰", "😘", "😊", "😁", "🤣",
  "😭", "😡", "🥳", "👏", "🙏", "💯",
  "🎉", "🤔", "🤗", "💔", "❤️‍🔥", "✨",
];

export default function PostReplyListMap({
  authUser,
  reply,
  timeAgo,
  editText,
  setEditText,
  onEdit,
  onDelete,
  isDeleting,
  setReplyTo,
  setReplyText,
  focusReplyInput,
  postComments,
  onOpenProfile,
}) {
  const { currentUser } = useAuth();

  const [editingReplyId, setEditingReplyId] = useState(null);
  const [deletingReplyId, setDeletingReplyId] = useState(null);

  const [reactions, setReactions] = useState(
    reply?.reactions || []
  );

  const [loadingEmoji, setLoadingEmoji] = useState(null);
  const [selectedReaction, setSelectedReaction] = useState(null);

  const [openReport, setOpenReport] = useState(false);
  const [showReplyMenu, setShowReplyMenu] = useState(false);
  const [selectedReply, setSelectedReply] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [expandedReplies, setExpandedReplies] = useState({});
  const [translatedReplies, setTranslatedReplies] = useState({});
  const [translatingReplies, setTranslatingReplies] = useState({});
  const [replyLanguages, setReplyLanguages] = useState({});
  const [translatableReplies, setTranslatableReplies] = useState({});

  const replyUser = reply?.user || (
    reply?.is_optimistic ? authUser : null
  );

  const isOwner = authUser?.user?.id === reply?.user?.id;

  const reactionArray = Array.isArray(reactions)
    ? reactions
    : Object.entries(reactions || {}).flatMap(
        ([emoji, users]) =>
          Array.isArray(users)
            ? users.map((user) => ({ emoji, user }))
            : []
      );

  const uniqueEmojis = [
    ...new Set(reactionArray.map((item) => item.emoji)),
  ];

  const totalReaction = reactionArray.length;

  const userReaction =
    reactionArray.find(
      (item) => item.user?.id === currentUser?.id
    )?.emoji || null;

  useEffect(() => {
    setReactions(reply?.reactions || []);
  }, [reply?.reactions]);

  useEffect(() => {
    setSelectedReaction(userReaction);
  }, [userReaction]);

  // --------------------------------------------------
  // Profile navigation
  // --------------------------------------------------

  const openProfile = (userId) => {
    if (!userId) return;

    if (onOpenProfile) {
      onOpenProfile(userId);
    } else {
      console.warn(
        "Pass onOpenProfile(userId) to enable profile navigation."
      );
    }
  };

  // --------------------------------------------------
  // Translation and language detection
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

    const checkReplies = async () => {
      for (const item of postComments) {
        if (!item?.body?.trim()) continue;

        const key = `reply-${item.id}`;

        if (replyLanguages[key] !== undefined) continue;

        const language = await detectCommentLanguage(item.body);

        if (cancelled) return;

        setReplyLanguages((previous) => ({
          ...previous,
          [key]: language,
        }));

        if (
          !language ||
          language === "en" ||
          language === "english"
        ) {
          setTranslatableReplies((previous) => ({
            ...previous,
            [key]: false,
          }));

          continue;
        }

        const supported = await canTranslateComment(language);

        if (cancelled) return;

        setTranslatableReplies((previous) => ({
          ...previous,
          [key]: supported,
        }));
      }
    };

    checkReplies();

    return () => {
      cancelled = true;
    };
  }, [postComments]);

  const handleTranslateReply = async (replyId, text) => {
    const key = `reply-${replyId}`;

    try {
      setTranslatingReplies((previous) => ({
        ...previous,
        [key]: true,
      }));

      const response = await api.post("/api/translate", {
        text,
        target_language: "english",
      });

      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Translation failed."
        );
      }

      const language = response.data.language;

      setReplyLanguages((previous) => ({
        ...previous,
        [key]: language,
      }));

      if (
        response.data.is_english ||
        language === "en" ||
        language === "english"
      ) {
        setTranslatableReplies((previous) => ({
          ...previous,
          [key]: false,
        }));

        Alert.alert(
          "Translation",
          "This reply is already in English."
        );

        return;
      }

      if (!response.data.translation) {
        throw new Error("No translated text was returned.");
      }

      setTranslatedReplies((previous) => ({
        ...previous,
        [key]: response.data.translation,
      }));
    } catch (error) {
      console.error("Reply translation error:", error);

      Alert.alert(
        "Translation failed",
        error.response?.data?.message ||
          error.response?.data?.detail ||
          error.message ||
          "Unable to translate reply."
      );
    } finally {
      setTranslatingReplies((previous) => ({
        ...previous,
        [key]: false,
      }));
    }
  };

  // --------------------------------------------------
  // Reply expansion and reply-to-reply
  // --------------------------------------------------

  const toggleReplyText = (replyId) => {
    setExpandedReplies((previous) => ({
      ...previous,
      [replyId]: !previous[replyId],
    }));
  };

  const handleReplyToReply = (selected) => {
    const user = selected?.user ?? selected;

    if (!user?.first_name) {
      console.warn("User data missing", selected);
      return;
    }

    const name = `${user.first_name} ${user.last_name ?? ""}`.trim();

    setReplyTo({
      id: user.id ?? null,
      name,
    });

    setReplyText(`@${name} `);
    focusReplyInput?.();
  };

  // --------------------------------------------------
  // Reply menu and report
  // --------------------------------------------------

  const openReplyMenu = (selected) => {
    setSelectedReply(selected);
    setShowReplyMenu(true);
  };

  const closeReplyMenu = () => {
    setShowReplyMenu(false);
  };

  const handleReport = () => {
    setOpenReport((previous) => !previous);
  };

  // --------------------------------------------------
  // Reactions
  // --------------------------------------------------

  const toggleReaction = async (emoji) => {
    if (!reply?.id || loadingEmoji) return;

    setLoadingEmoji(emoji);

    try {
      const response = await api.post(
        `/api/comments/${reply.id}/reaction`,
        { emoji }
      );

      const apiReactions = response.data.reactions || {};

      const normalized = Array.isArray(apiReactions)
        ? apiReactions
        : Object.entries(apiReactions).flatMap(
            ([reactionEmoji, users]) =>
              Array.isArray(users)
                ? users.map((user) => ({
                    emoji: reactionEmoji,
                    user,
                  }))
                : []
          );

      setReactions(normalized);
    } catch (error) {
      console.error("Failed to update reaction:", error);

      Alert.alert(
        "Reaction",
        "Unable to update your reaction. Please try again."
      );
    } finally {
      setLoadingEmoji(null);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const loadReactions = async () => {
      if (!reply?.id) return;

      if (
        typeof reply.id === "string" &&
        reply.id.startsWith("temp")
      ) {
        return;
      }

      try {
        const response = await api.get(
          `/api/comments/${reply.id}/reactions`
        );

        if (cancelled) return;

        const apiReactions = response.data.reactions || {};

        const normalized = Array.isArray(apiReactions)
          ? apiReactions
          : Object.entries(apiReactions).flatMap(
              ([emoji, users]) =>
                Array.isArray(users)
                  ? users.map((user) => ({ emoji, user }))
                  : []
            );

        setReactions(normalized);
      } catch (error) {
        console.error("Failed to load reply reactions:", {
          replyId: reply.id,
          url: error.config?.url,
          status: error.response?.status,
          response: error.response?.data,
        });
      }
    };

    loadReactions();

    return () => {
      cancelled = true;
    };
  }, [reply?.id]);

  // --------------------------------------------------
  // Mentions and links
  // --------------------------------------------------

  const renderReplyText = (text) => {
    if (!text) return null;

    const pattern =
      /(@\{[^}]+\}|@[a-zA-Z]+\s[a-zA-Z]+|https?:\/\/[^\s]+|www\.[^\s]+)/g;

    const parts = text.split(pattern);

    return parts.map((part, index) => {
      if (!part) return null;

      if (part.startsWith("@")) {
        const clean = part.startsWith("@{")
          ? part.slice(2, -1)
          : part.slice(1);

        return (
          <Text
            key={index}
            className="text-blue-700 font-bold"
            onPress={() => openProfile(clean)}
          >
            {part}
          </Text>
        );
      }

      if (
        part.startsWith("http://") ||
        part.startsWith("https://") ||
        part.startsWith("www.")
      ) {
        const url = part.startsWith("www.")
          ? `https://${part}`
          : part;

        return (
          <Text
            key={index}
            className="text-blue-600 underline"
            onPress={() =>
              Linking.openURL(url).catch((error) =>
                console.error("Unable to open link:", error)
              )
            }
          >
            {part}
          </Text>
        );
      }

      return <Text key={index}>{part}</Text>;
    });
  };

  // --------------------------------------------------
  // Edit helpers
  // --------------------------------------------------

  const closeEditModal = () => {
    setEditingReplyId(null);
    setEditText(reply?.body || "");
  };

  const saveEdit = async () => {
    if (!editText?.trim()) return;

    try {
      await onEdit(reply.id, editText);
      setEditingReplyId(null);
      setEditText(reply?.body || "");
    } catch (error) {
      console.error("Failed to edit reply:", error);
    }
  };

  // --------------------------------------------------
  // Delete
  // --------------------------------------------------

  const confirmDelete = async () => {
    try {
      await onDelete(reply.id);
      setDeletingReplyId(null);
    } catch (error) {
      console.error("Failed to delete reply:", error);
    }
  };

  const words = reply?.body?.trim().split(/\s+/) || [];
  const isLongReply = words.length > 20;
  const translationKey = `reply-${reply?.id}`;

  const translatedText = translatedReplies[translationKey];
  const isTranslating = translatingReplies[translationKey];
  const replyLanguage = replyLanguages[translationKey];
  const canTranslate =
    translatableReplies[translationKey] === true;

  const isExpanded = expandedReplies[reply?.id];

  const displayedText = translatedText
    ? translatedText
    : isLongReply && !isExpanded
      ? `${words.slice(0, 20).join(" ")}...`
      : reply?.body;

  return (
    <View className="px-4 py-2">
      {/* ================================================= */}
      {/* REPLY BUBBLE */}
      {/* ================================================= */}

      <View className="flex-row gap-2 items-start justify-end">
        <Pressable
          onLongPress={() => openReplyMenu(reply)}
          delayLongPress={500}
          className="bg-blue-100 rounded-2xl max-w-[82%] px-4 py-3"
        >
          {/* User name and options */}
          <View className="flex-row justify-between items-center">
            <Pressable
              onPress={() => openProfile(replyUser?.id)}
              className="mr-5"
            >
              <Text className="text-black font-bold">
                {replyUser?.first_name || "User"}{" "}
                {replyUser?.last_name || ""}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => openReplyMenu(reply)}
              hitSlop={8}
              className="p-1"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={19}
                color="#111827"
              />
            </Pressable>
          </View>

          {/* Reply body */}
          {reply?.body ? (
            <View className="my-2">
              <Text className="text-sm text-black leading-5">
                {renderReplyText(displayedText)}
              </Text>

              {/* Translate */}
              {!translatedText &&
                canTranslate &&
                replyLanguage &&
                replyLanguage !== "en" &&
                replyLanguage !== "english" && (
                  <Pressable
                    onPress={() =>
                      handleTranslateReply(reply.id, reply.body)
                    }
                    disabled={isTranslating}
                    className="mt-2"
                  >
                    <Text className="text-xs font-semibold text-blue-600">
                      {isTranslating
                        ? "Translating..."
                        : "Translate"}
                    </Text>
                  </Pressable>
                )}

              {/* Show original */}
              {translatedText && (
                <Pressable
                  onPress={() => {
                    setTranslatedReplies((previous) => {
                      const updated = { ...previous };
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

              {/* Show more / less */}
              {isLongReply && !translatedText && (
                <Pressable
                  onPress={() => toggleReplyText(reply.id)}
                  className="mt-2"
                >
                  <Text className="text-sm font-semibold text-blue-600">
                    {isExpanded ? "Show less" : "Show more"}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}

          {/* Image */}
          {reply?.image ? (
            <ReplyImage image={reply.image} />
          ) : null}

          {/* Video */}
          {reply?.video ? (
            <PostReplyVideo video={reply.video} />
          ) : null}

          {/* Time and reactions */}
          <View className="flex-row flex-wrap items-center gap-3 mt-2">
            {reply?.is_pending && (
              <Text className="text-xs text-gray-600">
                Sending...
              </Text>
            )}

            <Text className="text-xs text-gray-700">
              {timeAgo(reply?.created_at)}
            </Text>

            {uniqueEmojis.map((emoji) => (
              <Text key={emoji} className="text-sm">
                {emoji}
              </Text>
            ))}

            <Pressable
              onPress={() => setShowEmojiPicker(true)}
              className="flex-row items-center gap-1"
            >
              <Text className="text-sm text-gray-800">
                {selectedReaction ? "Reacted" : "Like"}
              </Text>

              {totalReaction > 0 && (
                <Text className="text-sm font-semibold text-gray-800">
                  {totalReaction}
                </Text>
              )}
            </Pressable>
          </View>

          {/* Quick reaction buttons */}
          <View className="flex-row items-center flex-wrap gap-3 mt-3 border-t border-blue-200 pt-2">
            {QUICK_REACTIONS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => toggleReaction(emoji)}
                disabled={loadingEmoji !== null}
                className="items-center justify-center min-w-7 min-h-8"
              >
                {loadingEmoji === emoji ? (
                  <ActivityIndicator
                    size="small"
                    color="#2563eb"
                  />
                ) : (
                  <Text className="text-xl">{emoji}</Text>
                )}
              </Pressable>
            ))}

            <Pressable
              onPress={() => setShowEmojiPicker(true)}
              className="w-8 h-8 rounded-full bg-white items-center justify-center"
            >
              <Ionicons
                name="add"
                size={21}
                color="#4b5563"
              />
            </Pressable>
          </View>
        </Pressable>

        {/* User avatar */}
        <Pressable
          onPress={() => openProfile(replyUser?.id)}
          className="w-8 h-8 rounded-full bg-blue-800 items-center justify-center"
        >
          <Text className="text-white text-base font-bold">
            {replyUser?.first_name?.charAt(0)?.toUpperCase() || "A"}
          </Text>
        </Pressable>
      </View>

      {/* ================================================= */}
      {/* EDIT REPLY MODAL */}
      {/* ================================================= */}

      <Modal
        visible={editingReplyId === reply.id}
        transparent
        animationType="fade"
        onRequestClose={closeEditModal}
      >
        <View className="flex-1 bg-black/60 justify-center items-center p-4">
          <View className="w-full max-w-md rounded-2xl bg-white overflow-hidden">
            {/* Header */}
            <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-blue-100 items-center justify-center">
                  <Ionicons
                    name="pencil"
                    size={19}
                    color="#3b82f6"
                  />
                </View>

                <View>
                  <Text className="text-base font-bold text-gray-900">
                    Edit Reply
                  </Text>
                  <Text className="text-xs text-gray-500 mt-1">
                    Make changes to your reply
                  </Text>
                </View>
              </View>

              <Pressable onPress={closeEditModal}>
                <Ionicons
                  name="close"
                  size={23}
                  color="#6b7280"
                />
              </Pressable>
            </View>

            {/* Body */}
            <View className="p-5">
              <Text className="text-xs font-semibold text-gray-600 mb-2">
                Your reply
              </Text>

              <View className="rounded-xl border border-gray-200 bg-gray-50">
                <TextInput
                  autoFocus
                  value={editText}
                  onChangeText={setEditText}
                  multiline
                  maxLength={700}
                  placeholder="Edit your reply"
                  placeholderTextColor="#9ca3af"
                  textAlignVertical="top"
                  className="px-4 py-3 text-sm text-gray-900 min-h-[120px]"
                />

                <View className="items-end px-4 pb-2">
                  <Text className="text-[10px] text-gray-500">
                    {editText.length}/700 characters
                  </Text>
                </View>
              </View>

              <Text className="text-xs text-gray-500 mt-2">
                Edit your reply and save your changes.
              </Text>
            </View>

            {/* Footer */}
            <View className="flex-row justify-end items-center gap-3 px-5 py-4 border-t border-gray-200">
              <Pressable
                onPress={closeEditModal}
                className="w-10 h-10 rounded-xl bg-gray-100 items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="#4b5563"
                />
              </Pressable>

              <Pressable
                onPress={saveEdit}
                disabled={!editText?.trim()}
                className={`min-w-[105px] h-10 px-4 rounded-xl bg-blue-500 flex-row items-center justify-center gap-2 ${
                  !editText?.trim() ? "opacity-40" : ""
                }`}
              >
                <Ionicons
                  name="checkmark"
                  size={19}
                  color="#ffffff"
                />
                <Text className="text-white text-sm font-semibold">
                  Save
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================================================= */}
      {/* REPLY OPTIONS MODAL */}
      {/* ================================================= */}

      <Modal
        visible={showReplyMenu && !!selectedReply}
        transparent
        animationType="fade"
        onRequestClose={closeReplyMenu}
      >
        <Pressable
          onPress={closeReplyMenu}
          className="flex-1 bg-black/50 justify-center items-center p-4"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="w-full max-w-xs bg-white rounded-2xl p-4"
          >
            <View className="flex-row justify-between items-center mb-3">
              <Text className="font-bold text-lg text-gray-900">
                Reply Options
              </Text>

              <Pressable onPress={closeReplyMenu}>
                <Ionicons
                  name="close"
                  size={22}
                  color="#374151"
                />
              </Pressable>
            </View>

            {/* Owner options */}
            {isOwner && (
              <>
                {!selectedReply?.image &&
                  selectedReply?.body && (
                    <Pressable
                      onPress={() => {
                        setEditingReplyId(selectedReply.id);
                        setEditText(selectedReply.body);
                        closeReplyMenu();
                      }}
                      className="flex-row items-center gap-3 p-3 rounded-lg"
                    >
                      <Ionicons
                        name="create-outline"
                        size={21}
                        color="#374151"
                      />
                      <Text className="text-sm text-gray-900">
                        Edit Reply
                      </Text>
                    </Pressable>
                  )}

                <Pressable
                  onPress={() => {
                    setDeletingReplyId(selectedReply.id);
                    closeReplyMenu();
                  }}
                  className="flex-row items-center gap-3 p-3 rounded-lg"
                >
                  <Ionicons
                    name="trash-outline"
                    size={21}
                    color="#dc2626"
                  />
                  <Text className="text-sm text-red-600">
                    Delete Reply
                  </Text>
                </Pressable>

                <View className="p-3 rounded-lg">
                  <PostReplyCopyText reply={selectedReply} />
                </View>
              </>
            )}

            {/* Non-owner options */}
            {!isOwner && (
              <>
                <View className="p-3 rounded-lg">
                  <PostReplyCopyText reply={selectedReply} />
                </View>

                <Pressable
                  onPress={() => {
                    closeReplyMenu();
                    handleReplyToReply(selectedReply);
                  }}
                  className="flex-row items-center gap-3 p-3 rounded-lg"
                >
                  <Ionicons
                    name="return-up-back-outline"
                    size={21}
                    color="#374151"
                  />
                  <Text className="text-sm text-gray-900">
                    Reply To
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    closeReplyMenu();
                    setOpenReport(true);
                  }}
                  className="flex-row items-center gap-3 p-3 rounded-lg"
                >
                  <Ionicons
                    name="flag-outline"
                    size={21}
                    color="#374151"
                  />
                  <Text className="text-sm text-gray-900">
                    Report
                  </Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ================================================= */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ================================================= */}

      <Modal
        visible={deletingReplyId === reply.id}
        transparent
        animationType="fade"
        onRequestClose={() => setDeletingReplyId(null)}
      >
        <View className="flex-1 bg-black/40 justify-center items-center p-5">
          <View className="w-full max-w-xs bg-white rounded-2xl p-6 items-center">
            <Ionicons
              name="trash-outline"
              size={32}
              color="#dc2626"
            />

            <Text className="text-gray-900 font-semibold text-center mt-3">
              Are you sure you want to delete this reply?
            </Text>

            <View className="flex-row gap-3 mt-5">
              <Pressable
                onPress={confirmDelete}
                disabled={isDeleting}
                className="px-5 py-2 rounded-lg bg-red-600 min-w-[90px] items-center"
              >
                {isDeleting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold">
                    Delete
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => setDeletingReplyId(null)}
                disabled={isDeleting}
                className="px-5 py-2 rounded-lg bg-gray-400 min-w-[90px] items-center"
              >
                <Text className="text-white font-semibold">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ================================================= */}
      {/* REACTION EMOJI PICKER */}
      {/* ================================================= */}

      <Modal
        visible={showEmojiPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmojiPicker(false)}
      >
        <Pressable
          onPress={() => setShowEmojiPicker(false)}
          className="flex-1 bg-black/40 justify-center items-center p-5"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-2xl p-4"
          >
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-gray-900">
                Choose a reaction
              </Text>

              <Pressable
                onPress={() => setShowEmojiPicker(false)}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#374151"
                />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap justify-center">
              {EXTRA_EMOJIS.map((emoji, index) => (
                <Pressable
                  key={`${emoji}-${index}`}
                  onPress={() => {
                    setShowEmojiPicker(false);
                    toggleReaction(emoji);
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

      {/* ================================================= */}
      {/* REPORT MODAL */}
      {/* ================================================= */}

      <Modal
        visible={openReport}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenReport(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center">
          <ReplyReportModal
            reply={selectedReply || reply}
            onClose={() => setOpenReport(false)}
          />
        </View>
      </Modal>
    </View>
  );
}
