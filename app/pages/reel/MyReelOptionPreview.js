
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import { PostReportModal } from "../post/report/PostReportModal";

export default function MyReelOptionPreview({
  post,
  chats = [],
  open,
  setOpen,
  messageOpenShare,
  setMessageOpenShare,
  openReport,
  setOpenReport,
  currentItem = null,
  onReelDeleted,
  onViewProfile,
}) {
  const auth = useAuth();

  const authUser =
    auth?.user?.user ??
    auth?.user ??
    auth ??
    null;

  const currentUserId = authUser?.id ?? null;

  const ownerId =
    currentItem?.user_id ??
    currentItem?.user?.id ??
    post?.user_id ??
    post?.user?.id ??
    null;

  const isOwner =
    ownerId != null &&
    currentUserId != null &&
    Number(ownerId) === Number(currentUserId);

  const [loading, setLoading] = useState("");
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  const postId =
    currentItem?.reelId ??
    post?.id ??
    post?.post_id ??
    null;

  const selectedPostId = Number(
    currentItem?.reelId || post?.id || 0
  );

  const selectedMediaId =
    currentItem?.type === "content"
      ? null
      : Number(
          currentItem?.mediaId ||
          (typeof currentItem?.id === "number"
            ? currentItem.id
            : 0)
        ) || null;

  const currentType = currentItem?.type ?? null;
  const isContent = currentType === "content";
  const isImage = currentType === "image";
  const isVideo = currentType === "video";

  const closeOptions = () => {
    if (loading) return;
    setOpen(false);
  };

  const getDownloadUrl = (path) => {
    const baseURL = String(api.defaults.baseURL || "").replace(/\/+$/, "");
    const base = baseURL.replace(/\/api$/, "");
    return `${base}${path}`;
  };

  const getAuthHeaders = () => {
    const authorization =
      api.defaults.headers?.common?.Authorization ||
      api.defaults.headers?.common?.authorization;

    const token =
      auth?.token ||
      auth?.accessToken ||
      authUser?.token ||
      (typeof authorization === "string"
        ? authorization.replace(/^Bearer\s+/i, "")
        : null);

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  };

  const downloadFile = async (url, filename) => {
    if (!FileSystem.cacheDirectory) {
      throw new Error("File storage is unavailable.");
    }

    const destination = `${FileSystem.cacheDirectory}${filename}`;

    const result = await FileSystem.downloadAsync(
      url,
      destination,
      {
        headers: getAuthHeaders(),
      }
    );

    if (result.status < 200 || result.status >= 300) {
      throw new Error(`Download failed: ${result.status}`);
    }

    const info = await FileSystem.getInfoAsync(result.uri);

    if (!info.exists || !info.size) {
      throw new Error("Downloaded file is empty.");
    }

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(result.uri);
    } else {
      Alert.alert(
        "Download complete",
        "The file was downloaded, but sharing is not available on this device."
      );
    }
  };

  const handleDownloadVideo = async () => {
    if (!selectedMediaId) {
      Alert.alert("Download", "Video not found.");
      return;
    }

    try {
      setLoading("video");

      await downloadFile(
        getDownloadUrl(`/api/download/video/${selectedMediaId}`),
        `reel-video-${selectedMediaId}.mp4`
      );

      setOpen(false);
    } catch (error) {
      console.error("VIDEO DOWNLOAD ERROR:", error);
      Alert.alert("Download failed", error.message || "Failed to download video.");
    } finally {
      setLoading("");
    }
  };

  const handleDownloadImage = async () => {
    if (!selectedMediaId) {
      Alert.alert("Download", "No image selected.");
      return;
    }

    try {
      setLoading("image");

      const originalName =
        currentItem?.url
          ?.split("/")
          .pop()
          ?.split("?")[0];

      const extension =
        originalName?.match(/\.(jpg|jpeg|png|webp|gif)$/i)?.[0] ||
        ".jpg";

      await downloadFile(
        getDownloadUrl(`/api/download/image/${selectedMediaId}`),
        `reel-image-${selectedMediaId}${extension}`
      );

      setOpen(false);
    } catch (error) {
      console.error("IMAGE DOWNLOAD ERROR:", error);
      Alert.alert("Download failed", error.message || "Failed to download image.");
    } finally {
      setLoading("");
    }
  };

  const handleSaveToLibrary = async () => {
    if (!postId) {
      Alert.alert("Error", "Reel not found.");
      return;
    }

    try {
      setLoading("save");

      await api.post(
        `/api/post/${postId}/save-to-library`
      );

      Alert.alert("Saved", "Saved to your library.");
      setOpen(false);
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to save to library.");
    } finally {
      setLoading("");
    }
  };

  const handleCopyText = async () => {
    try {
      setLoading("copy");

      let text = "";

      if (currentItem?.type === "content") {
        text = currentItem?.content || post?.content || "";
      } else if (currentItem?.description) {
        text =
          typeof currentItem.description === "string"
            ? currentItem.description
            : currentItem.description?.content || "";
      } else if (post?.content) {
        text = post.content;
      }

      if (!text.trim()) {
        Alert.alert("Copy text", "There is no text to copy.");
        return;
      }

      await Clipboard.setStringAsync(text);

      setCopied(true);
      Alert.alert("Copied", "Text copied successfully.");

      setOpen(false);

      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      console.error("COPY ERROR:", error);
      Alert.alert("Error", "Failed to copy text.");
    } finally {
      setLoading("");
    }
  };

  const handleDeleteReel = () => {
    if (!postId) {
      Alert.alert("Error", "Reel not found.");
      return;
    }

    if (!isOwner) {
      Alert.alert("Permission denied", "You can only delete your own reel.");
      return;
    }

    Alert.alert(
      "Delete status",
      "Are you sure you want to delete this status?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: confirmDeleteReel,
        },
      ]
    );
  };

  const confirmDeleteReel = async () => {
    try {
      setLoading("delete");

      if (
        currentItem &&
        currentItem.type !== "content" &&
        currentItem.mediaId
      ) {
        await api.delete(
          `/api/reels/${postId}/media/${currentItem.mediaId}`
        );

        Alert.alert("Deleted", "Media deleted successfully.");

        onReelDeleted?.({
          postId,
          mediaId: currentItem.mediaId,
        });
      } else if (currentItem?.type === "content") {
        await api.delete(`/api/reels/${postId}/content`);

        Alert.alert("Deleted", "Content deleted successfully.");

        onReelDeleted?.({
          postId,
          content: true,
        });
      } else {
        await api.delete(`/api/reels/${postId}`);

        Alert.alert("Deleted", "Reel deleted successfully.");

        onReelDeleted?.({
          postId,
          deletedReel: true,
        });
      }

      setOpen(false);
      setMessageOpenShare?.(false);
      setOpenReport?.(false);
    } catch (error) {
      console.error(
        "DELETE REEL ERROR:",
        error.response?.data || error
      );

      Alert.alert(
        "Delete failed",
        error.response?.data?.message || "Failed to delete reel."
      );
    } finally {
      setLoading("");
    }
  };

  const shareToChat = async (chatId) => {
    if (!selectedPostId) {
      throw new Error("No reel selected.");
    }

    if (!currentItem) {
      throw new Error("No reel content selected.");
    }

    let type;
    let message = null;

    if (currentItem.type === "content") {
      type = "text";
      message = currentItem.content?.trim() || null;

      if (!message) {
        throw new Error("This reel has no text content.");
      }
    } else if (currentItem.type === "image") {
      type = "image";

      if (!selectedMediaId) {
        throw new Error("No image media selected.");
      }
    } else if (currentItem.type === "video") {
      type = "video";

      if (!selectedMediaId) {
        throw new Error("No video media selected.");
      }
    } else {
      throw new Error("Unsupported reel type.");
    }

    const payload = {
      type,
      message,
      post_id: Number(selectedPostId),
      post_media_id: selectedMediaId
        ? Number(selectedMediaId)
        : null,
    };

    await api.post(
      `/api/chats/${chatId}/share-reel`,
      payload
    );
  };

  const handleSendToChats = async () => {
    if (sending || selectedChats.length === 0) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      Alert.alert(
        "Shared",
        `Shared successfully to ${selectedChats.length} ${
          selectedChats.length === 1 ? "chat" : "chats"
        }.`
      );

      setSelectedChats([]);
      setMessageOpenShare(false);
      setOpen(false);
    } catch (error) {
      console.error("CHAT SHARE ERROR:", error);

      Alert.alert(
        "Share failed",
        error.response?.data?.message ||
          error.message ||
          "Unable to share to one or more chats."
      );
    } finally {
      setSending(false);
    }
  };

  const handleReport = () => {
    if (!postId) {
      Alert.alert("Error", "Reel not found.");
      return;
    }

    setOpenReport(true);
  };

  const handleViewProfile = () => {
    const userId =
      post?.user_id ??
      post?.user?.id ??
      currentItem?.user_id ??
      currentItem?.user?.id;

    if (!userId) {
      Alert.alert("Error", "User profile not found.");
      return;
    }

    setOpen(false);
    onViewProfile?.(userId);
  };

  const copyableText =
    currentItem?.type === "content"
      ? currentItem?.content
      : currentItem?.description?.content ||
        post?.content ||
        "";

  const hasCopyableText = Boolean(copyableText?.trim());

  const getChatName = (chat) => {
    const user =
      chat.other_user ||
      chat.teacher ||
      chat.student;

    if (!user) return "Unknown User";

    return [
      user.first_name,
      user.last_name,
    ]
      .filter(Boolean)
      .join(" ") || "Unknown User";
  };

  const toggleChat = (chatId) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const renderOption = ({
    icon,
    label,
    onPress,
    disabled = false,
    danger = false,
  }) => (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className="flex-row items-center gap-4 px-3 py-4 rounded-xl active:bg-gray-100 dark:active:bg-gray-800"
    >
      <View className="w-7 items-center">
        {icon}
      </View>

      <Text
        className={`flex-1 text-base ${
          danger
            ? "text-red-500"
            : "text-gray-900 dark:text-white"
        }`}
      >
        {label}
      </Text>

      {disabled && loading !== "" && (
        <ActivityIndicator size="small" color="#2563eb" />
      )}
    </Pressable>
  );

  return (
    <View className="relative z-50">
      {/* Options button */}
      <Pressable
        onPress={() => {
          if (loading) return;
          setOpen(!open);
        }}
        className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
      >
        <Ionicons
          name="ellipsis-vertical"
          size={22}
          color="#ffffff"
        />
      </Pressable>

      {/* Options modal */}
      <Modal
        visible={Boolean(open)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeOptions}
      >
        <View className="flex-1 justify-end bg-black/70">
          <Pressable
            className="flex-1"
            onPress={closeOptions}
            disabled={Boolean(loading)}
          />

          <View className="max-h-[75%] rounded-t-3xl bg-white dark:bg-gray-900 px-4 pt-5 pb-8">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Status options
              </Text>

              <Pressable
                disabled={Boolean(loading)}
                onPress={closeOptions}
                className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={21}
                  color="#9ca3af"
                />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {isVideo &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="download-outline"
                      size={22}
                      color="#64748b"
                    />
                  ),
                  label:
                    loading === "video"
                      ? "Downloading video..."
                      : "Download Video",
                  onPress: handleDownloadVideo,
                  disabled: Boolean(loading),
                })}

              {isImage &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="download-outline"
                      size={22}
                      color="#64748b"
                    />
                  ),
                  label:
                    loading === "image"
                      ? "Downloading image..."
                      : "Download Image",
                  onPress: handleDownloadImage,
                  disabled: Boolean(loading),
                })}

              {renderOption({
                icon: (
                  <Ionicons
                    name="bookmark-outline"
                    size={22}
                    color="#64748b"
                  />
                ),
                label:
                  loading === "save"
                    ? "Saving to Library..."
                    : "Save to Library",
                onPress: handleSaveToLibrary,
                disabled: Boolean(loading),
              })}

              {hasCopyableText &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="copy-outline"
                      size={21}
                      color="#64748b"
                    />
                  ),
                  label:
                    loading === "copy"
                      ? "Copying..."
                      : copied
                      ? "Copied!"
                      : "Copy Text",
                  onPress: handleCopyText,
                  disabled: Boolean(loading),
                })}

              {isOwner &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="trash-outline"
                      size={22}
                      color="#ef4444"
                    />
                  ),
                  label:
                    loading === "delete"
                      ? "Deleting..."
                      : "Delete",
                  onPress: handleDeleteReel,
                  disabled: Boolean(loading),
                  danger: true,
                })}

              {!isOwner &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="flag-outline"
                      size={22}
                      color="#64748b"
                    />
                  ),
                  label: "Report",
                  onPress: handleReport,
                  disabled: Boolean(loading),
                })}

              {renderOption({
                icon: (
                  <Ionicons
                    name="share-social-outline"
                    size={22}
                    color="#64748b"
                  />
                ),
                label: "Forward to",
                onPress: () => setMessageOpenShare(true),
                disabled: Boolean(loading),
              })}

              {!isOwner &&
                renderOption({
                  icon: (
                    <Ionicons
                      name="person-outline"
                      size={22}
                      color="#64748b"
                    />
                  ),
                  label: "View Profile",
                  onPress: handleViewProfile,
                  disabled: Boolean(loading),
                })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Share to chat modal */}
      <Modal
        visible={Boolean(messageOpenShare)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!sending) setMessageOpenShare(false);
        }}
      >
        <View className="flex-1 justify-center bg-black/70 px-4 py-8">
          <View className="max-h-[80%] rounded-2xl bg-white dark:bg-gray-900 p-5">
            <View className="flex-row justify-between items-center">
              <Text className="font-bold text-lg text-gray-900 dark:text-white">
                Share to chat
              </Text>

              <Pressable
                disabled={sending}
                onPress={() => setMessageOpenShare(false)}
                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={19}
                  color="#64748b"
                />
              </Pressable>
            </View>

            <Text className="text-sm my-3 text-gray-600 dark:text-gray-300">
              {isContent && "Sharing text content"}
              {isImage && `Sharing image ${selectedMediaId}`}
              {isVideo && `Sharing video ${selectedMediaId}`}
            </Text>

            <ScrollView
              className="max-h-80"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const selected = selectedChats.includes(chat.id);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleChat(chat.id)}
                    disabled={sending}
                    className={`flex-row items-center gap-3 p-3 my-1 rounded-xl border ${
                      selected
                        ? "bg-blue-50 dark:bg-blue-950 border-blue-500"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    <Ionicons
                      name={
                        selected
                          ? "checkbox"
                          : "square-outline"
                      }
                      size={23}
                      color={selected ? "#2563eb" : "#9ca3af"}
                    />

                    <Text className="flex-1 text-sm text-gray-900 dark:text-white">
                      {getChatName(chat)}
                    </Text>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <Text className="text-center py-8 text-gray-500">
                  No chats available.
                </Text>
              )}
            </ScrollView>

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={handleSendToChats}
              className={`mt-4 w-full rounded-xl py-3 items-center justify-center ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator color="#ffffff" />
                  <Text className="text-white font-semibold">
                    Forwarding {selectedChats.length}...
                  </Text>
                </View>
              ) : (
                <Text className="text-white font-semibold">
                  Forward ({selectedChats.length})
                </Text>
              )}
            </Pressable>

            <Pressable
              disabled={sending}
              onPress={() => setMessageOpenShare(false)}
              className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-xl py-3 items-center"
            >
              <Text className="font-semibold text-gray-800 dark:text-white">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Report modal */}
      <Modal
        visible={Boolean(openReport)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpenReport(false)}
      >
        <View className="flex-1 bg-black/70 justify-center px-3">
          <PostReportModal
            post={post}
            onClose={() => setOpenReport(false)}
          />
        </View>
      </Modal>
    </View>
  );
}
