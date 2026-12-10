
import React, { useState } from "react";
import {
    View,
    Text,
    Pressable,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import { PostReportModal } from "../post/report/PostReportModal";

export default function ReelOptionPreview({
    post,
    chats = [],
    open,
    setOpen,

    messageOpenShare,
    setMessageOpenShare,

    openReport,
    setOpenReport,

    currentItem = null,

    onOpenProfile,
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

    const selectedPostId = Number(postId || 0);

    const selectedMediaId =
        currentItem?.type === "content"
            ? null
            : Number(
                currentItem?.mediaId ||
                (
                    typeof currentItem?.id === "number"
                        ? currentItem.id
                        : 0
                ) ||
                0
            );

    const mediaId =
        currentItem?.type === "content"
            ? null
            : currentItem?.mediaId
                ? Number(currentItem.mediaId)
                : null;

    const currentType = currentItem?.type ?? null;

    const isContent = currentType === "content";
    const isImage = currentType === "image";
    const isVideo = currentType === "video";

    const copyableText =
        currentItem?.type === "content"
            ? currentItem?.content
            : currentItem?.description?.content ||
              (
                  typeof currentItem?.description === "string"
                      ? currentItem.description
                      : ""
              ) ||
              post?.content ||
              "";

    const hasCopyableText = Boolean(copyableText?.trim());

    const notify = (title, message) => {
        Alert.alert(title, message);
    };

    const closeOptions = () => {
        if (loading) return;
        setOpen?.(false);
    };

    // ------------------------------------------------
    // AUTH AND DOWNLOAD HELPERS
    // ------------------------------------------------

    const getApiOrigin = () => {
        const baseURL = api.defaults.baseURL;

        if (!baseURL) {
            throw new Error("API base URL is not configured.");
        }

        return baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");
    };

    const getAuthToken = () => {
        const authorization =
            api.defaults.headers?.common?.Authorization ||
            api.defaults.headers?.common?.authorization;

        return (
            auth?.token ||
            auth?.accessToken ||
            auth?.access_token ||
            auth?.user?.token ||
            auth?.user?.access_token ||
            auth?.user?.accessToken ||
            (
                typeof authorization === "string"
                    ? authorization.replace(/^Bearer\s+/i, "")
                    : null
            ) ||
            null
        );
    };

    const downloadToGallery = async (url, fileName) => {
        const permission =
            await MediaLibrary.requestPermissionsAsync();

        if (!permission.granted) {
            throw new Error(
                "Gallery permission was not granted."
            );
        }

        const directory =
            FileSystem.cacheDirectory ||
            FileSystem.documentDirectory;

        if (!directory) {
            throw new Error("Device storage is unavailable.");
        }

        const token = getAuthToken();

        const headers = token
            ? { Authorization: `Bearer ${token}` }
            : {};

        const result = await FileSystem.downloadAsync(
            url,
            `${directory}${fileName}`,
            { headers }
        );

        if (result.status < 200 || result.status >= 300) {
            throw new Error(
                `Download failed: ${result.status}`
            );
        }

        const asset = await MediaLibrary.createAssetAsync(
            result.uri
        );

        try {
            const album = await MediaLibrary.getAlbumAsync(
                "Al-Islami"
            );

            if (album) {
                await MediaLibrary.addAssetsToAlbumAsync(
                    [asset],
                    album,
                    false
                );
            } else {
                await MediaLibrary.createAlbumAsync(
                    "Al-Islami",
                    asset,
                    false
                );
            }
        } catch (error) {
            console.warn("Gallery album error:", error);
        }

        return asset;
    };

    // ------------------------------------------------
    // DOWNLOAD VIDEO
    // ------------------------------------------------

    const handleDownloadVideo = async () => {
        if (!mediaId) {
            notify("Download", "Video not found.");
            return;
        }

        try {
            setLoading("video");

            const url =
                `${getApiOrigin()}/api/download/video/${mediaId}`;

            await downloadToGallery(
                url,
                `reel-video-${mediaId}.mp4`
            );

            notify(
                "Download complete",
                "Video saved to your gallery."
            );

            setOpen?.(false);
        } catch (error) {
            console.error("VIDEO DOWNLOAD ERROR:", error);

            notify(
                "Download failed",
                error.message || "Failed to download video."
            );
        } finally {
            setLoading("");
        }
    };

    // ------------------------------------------------
    // DOWNLOAD IMAGE
    // ------------------------------------------------

    const handleDownloadImage = async () => {
        if (!selectedMediaId) {
            notify("Download", "No image selected.");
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

            const url =
                `${getApiOrigin()}/api/download/image/${selectedMediaId}`;

            await downloadToGallery(
                url,
                `reel-image-${selectedMediaId}${extension}`
            );

            notify(
                "Download complete",
                "Image saved to your gallery."
            );

            setOpen?.(false);
        } catch (error) {
            console.error("IMAGE DOWNLOAD ERROR:", error);

            notify(
                "Download failed",
                error.message || "Failed to download image."
            );
        } finally {
            setLoading("");
        }
    };

    // ------------------------------------------------
    // SAVE TO LIBRARY
    // ------------------------------------------------

    const handleSaveToLibrary = async () => {
        if (!postId) {
            notify("Error", "Reel not found.");
            return;
        }

        try {
            setLoading("save");

            await api.post(
                `/api/post/${postId}/save-to-library`
            );

            notify(
                "Saved",
                "Reel saved to your library."
            );

            setOpen?.(false);
        } catch (error) {
            console.error("SAVE ERROR:", error);

            notify(
                "Error",
                error.response?.data?.message ||
                "Failed to save to library."
            );
        } finally {
            setLoading("");
        }
    };

    // ------------------------------------------------
    // COPY TEXT
    // ------------------------------------------------

    const handleCopyText = async () => {
        try {
            setLoading("copy");

            let text = "";

            if (currentItem?.type === "content") {
                text =
                    currentItem?.content ||
                    post?.content ||
                    "";
            } else if (currentItem?.description) {
                text =
                    typeof currentItem.description === "string"
                        ? currentItem.description
                        : currentItem.description?.content || "";
            } else if (post?.content) {
                text = post.content;
            }

            if (!text.trim()) {
                notify(
                    "Nothing to copy",
                    "There is no text to copy."
                );
                return;
            }

            await Clipboard.setStringAsync(text);

            setCopied(true);

            notify(
                "Copied",
                "Text copied successfully."
            );

            setOpen?.(false);
        } catch (error) {
            console.error("COPY ERROR:", error);

            notify(
                "Error",
                "Failed to copy text."
            );
        } finally {
            setLoading("");
        }
    };

    // ------------------------------------------------
    // SHARE TO CHAT
    // ------------------------------------------------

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
                throw new Error(
                    "This reel has no text content."
                );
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
        if (sending || selectedChats.length === 0) {
            return;
        }

        try {
            setSending(true);

            for (const chatId of selectedChats) {
                await shareToChat(chatId);
            }

            notify(
                "Shared successfully",
                `Shared successfully to ${selectedChats.length} ${
                    selectedChats.length === 1
                        ? "chat"
                        : "chats"
                }.`
            );

            setSelectedChats([]);
            setMessageOpenShare?.(false);
            setOpen?.(false);
        } catch (error) {
            console.error("CHAT SHARE ERROR:", error);

            notify(
                "Sharing failed",
                error.response?.data?.message ||
                error.message ||
                "Unable to share to one or more chats."
            );
        } finally {
            setSending(false);
        }
    };

    // ------------------------------------------------
    // REPORT
    // ------------------------------------------------

    const handleReport = () => {
        if (!postId) {
            notify("Error", "Reel not found.");
            return;
        }

        setOpenReport?.(true);
    };

    // ------------------------------------------------
    // VIEW PROFILE
    // ------------------------------------------------

    const handleViewProfile = () => {
        const userId =
            post?.user_id ??
            post?.user?.id ??
            currentItem?.user_id ??
            currentItem?.user?.id;

        if (!userId) {
            notify("Error", "User profile not found.");
            return;
        }

        setOpen?.(false);
        onOpenProfile?.(userId);
    };

    // ------------------------------------------------
    // CHAT HELPERS
    // ------------------------------------------------

    const getChatName = (chat) => {
        const user =
            chat.other_user ||
            chat.teacher ||
            chat.student;

        if (!user) return "Unknown User";

        return (
            [
                user.first_name,
                user.last_name,
            ].filter(Boolean).join(" ") ||
            user.name ||
            "Unknown User"
        );
    };

    const toggleChat = (chatId) => {
        setSelectedChats((previous) =>
            previous.includes(chatId)
                ? previous.filter((id) => id !== chatId)
                : [...previous, chatId]
        );
    };

    const OptionItem = ({
        icon,
        label,
        onPress,
        disabled = false,
    }) => (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            className="flex-row items-center px-3 py-3.5 rounded-xl"
            style={{
                opacity: disabled ? 0.5 : 1,
            }}
        >
            <Ionicons
                name={icon}
                size={21}
                color="#9CA3AF"
            />

            <Text className="ml-3 text-sm font-medium text-gray-900 dark:text-white">
                {label}
            </Text>
        </Pressable>
    );

    return (
        <View className="relative">

            {/* OPTION BUTTON */}
            <Pressable
                onPress={() => {
                    if (loading) return;
                    setOpen?.(!open);
                }}
                disabled={Boolean(loading)}
                className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
            >
                <Ionicons
                    name="ellipsis-vertical"
                    size={22}
                    color="white"
                />
            </Pressable>

            {/* OPTIONS MODAL */}
            <Modal
                visible={Boolean(open)}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={closeOptions}
            >
                <View className="flex-1 justify-end bg-black/70">
                    <Pressable
                        onPress={closeOptions}
                        className="flex-1"
                    />

                    <View className="bg-white dark:bg-gray-900 rounded-t-3xl max-h-[75%] px-4 pt-5 pb-8">
                        <View className="flex-row items-center justify-between mb-4">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Reel options
                            </Text>

                            <Pressable
                                onPress={closeOptions}
                                disabled={Boolean(loading)}
                                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-800 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#9CA3AF"
                                />
                            </Pressable>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={false}
                        >
                            {isVideo && (
                                <OptionItem
                                    icon="download-outline"
                                    label={
                                        loading === "video"
                                            ? "Downloading video..."
                                            : "Download Video"
                                    }
                                    disabled={Boolean(loading)}
                                    onPress={handleDownloadVideo}
                                />
                            )}

                            {isImage && (
                                <OptionItem
                                    icon="download-outline"
                                    label={
                                        loading === "image"
                                            ? "Downloading image..."
                                            : "Download Image"
                                    }
                                    disabled={Boolean(loading)}
                                    onPress={handleDownloadImage}
                                />
                            )}

                            <OptionItem
                                icon="bookmark-outline"
                                label={
                                    loading === "save"
                                        ? "Saving to Library..."
                                        : "Save to Library"
                                }
                                disabled={Boolean(loading)}
                                onPress={handleSaveToLibrary}
                            />

                            {hasCopyableText && (
                                <OptionItem
                                    icon="copy-outline"
                                    label={
                                        loading === "copy"
                                            ? "Copying..."
                                            : copied
                                                ? "Copied!"
                                                : "Copy Text"
                                    }
                                    disabled={Boolean(loading)}
                                    onPress={handleCopyText}
                                />
                            )}

                            {!isOwner && (
                                <OptionItem
                                    icon="flag-outline"
                                    label="Report"
                                    disabled={Boolean(loading)}
                                    onPress={handleReport}
                                />
                            )}

                            <OptionItem
                                icon="share-social-outline"
                                label="Forward to"
                                disabled={Boolean(loading)}
                                onPress={() =>
                                    setMessageOpenShare?.(true)
                                }
                            />

                            {!isOwner && (
                                <OptionItem
                                    icon="person-outline"
                                    label="View Profile"
                                    disabled={Boolean(loading)}
                                    onPress={handleViewProfile}
                                />
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* SHARE TO CHAT */}
            <Modal
                visible={Boolean(messageOpenShare)}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    if (!sending) {
                        setMessageOpenShare?.(false);
                    }
                }}
            >
                <View className="flex-1 bg-black/70 justify-center px-4">
                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 max-h-[80%]">

                        <View className="flex-row items-center justify-between mb-3">
                            <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                Share to chat
                            </Text>

                            <Pressable
                                onPress={() =>
                                    setMessageOpenShare?.(false)
                                }
                                disabled={sending}
                                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={20}
                                    color="#9CA3AF"
                                />
                            </Pressable>
                        </View>

                        <Text className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                            {isContent && "Sharing text content"}
                            {isImage && `Sharing image ${selectedMediaId}`}
                            {isVideo && `Sharing video ${selectedMediaId}`}
                        </Text>

                        <ScrollView
                            className="max-h-[400px]"
                            showsVerticalScrollIndicator={false}
                        >
                            {chats.map((chat) => {
                                const selected =
                                    selectedChats.includes(chat.id);

                                return (
                                    <Pressable
                                        key={chat.id}
                                        onPress={() =>
                                            toggleChat(chat.id)
                                        }
                                        className={`flex-row items-center p-3 my-1 rounded-xl ${
                                            selected
                                                ? "bg-blue-600"
                                                : "bg-gray-100 dark:bg-gray-800"
                                        }`}
                                    >
                                        <Ionicons
                                            name={
                                                selected
                                                    ? "checkbox"
                                                    : "square-outline"
                                            }
                                            size={22}
                                            color={
                                                selected
                                                    ? "white"
                                                    : "#9CA3AF"
                                            }
                                        />

                                        <Text
                                            className={`ml-3 flex-1 text-sm font-medium ${
                                                selected
                                                    ? "text-white"
                                                    : "text-gray-900 dark:text-white"
                                            }`}
                                        >
                                            {getChatName(chat)}
                                        </Text>
                                    </Pressable>
                                );
                            })}

                            {chats.length === 0 && (
                                <Text className="text-gray-500 text-center py-8">
                                    No chats available.
                                </Text>
                            )}
                        </ScrollView>

                        <Pressable
                            onPress={handleSendToChats}
                            disabled={
                                sending ||
                                selectedChats.length === 0
                            }
                            className={`mt-4 w-full py-3 rounded-xl items-center justify-center flex-row ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {sending ? (
                                <>
                                    <ActivityIndicator
                                        color="white"
                                        size="small"
                                    />
                                    <Text className="text-white font-semibold ml-2">
                                        Forwarding...
                                    </Text>
                                </>
                            ) : (
                                <Text className="text-white font-semibold">
                                    Forward ({selectedChats.length})
                                </Text>
                            )}
                        </Pressable>

                        <Pressable
                            onPress={() =>
                                setMessageOpenShare?.(false)
                            }
                            disabled={sending}
                            className="mt-2 w-full py-3 rounded-xl bg-gray-200 dark:bg-gray-800 items-center"
                        >
                            <Text className="text-gray-800 dark:text-white font-semibold">
                                Cancel
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>

            {/* REPORT MODAL */}
            <Modal
                visible={Boolean(openReport)}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() =>
                    setOpenReport?.(false)
                }
            >
                <View className="flex-1 bg-black/70 justify-center">
                    <PostReportModal
                        post={post}
                        onClose={() =>
                            setOpenReport?.(false)
                        }
                    />
                </View>
            </Modal>
        </View>
    );
}
