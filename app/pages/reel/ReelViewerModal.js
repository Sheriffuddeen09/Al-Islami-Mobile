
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
    TextInput,
    ScrollView,
    Modal,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";

import api from "../../Api/axios";
import ReelOptionPreview from "./ReelOptionPreview";

const EMOJIS = [
    "😀", "😂", "🥰", "😍", "😘", "😊",
    "😎", "😭", "😢", "😡", "😮", "🤔",
    "❤️", "💕", "💖", "🔥", "👍", "👎",
    "👏", "🙏", "🎉", "🥳", "💯", "✨",
    "🤗", "😇", "🙌", "💔", "🤣", "😁",
];

const getApiOrigin = () => {
    const base = api.defaults.baseURL || "http://127.0.0.1:8000";

    return base
        .replace(/\/api\/?$/, "")
        .replace(/\/$/, "");
};

const resolveMediaUrl = (url) => {
    if (!url) return "";

    if (/^https?:\/\//i.test(url)) {
        return url;
    }

    const origin = getApiOrigin();

    if (url.startsWith("/")) {
        return `${origin}${url}`;
    }

    if (url.startsWith("storage/")) {
        return `${origin}/${url}`;
    }

    return `${origin}/storage/${url}`;
};

const formatInitial = (value) => {
    return String(value || "?").charAt(0).toUpperCase();
};

/**
 * Separate video component so useVideoPlayer is never
 * called conditionally inside the main component.
 */
function ReelVideoContent({
    uri,
    shouldPlay,
    onProgress,
    onEnded,
    onReady,
}) {
    const player = useVideoPlayer(uri, (instance) => {
        instance.loop = false;
        instance.muted = true;
        instance.timeUpdateEventInterval = 0.1;
        instance.play();
    });

    useEffect(() => {
        if (!player) return;

        if (shouldPlay) {
            player.play();
        } else {
            player.pause();
        }
    }, [player, shouldPlay]);

    useEffect(() => {
        if (!player) return;

        const timeSubscription = player.addListener(
            "timeUpdate",
            (event) => {
                const currentTime = event.currentTime ?? player.currentTime;
                const duration = event.duration ?? player.duration;

                if (!duration || !Number.isFinite(duration)) {
                    return;
                }

                onProgress?.(
                    Math.min((currentTime / duration) * 100, 100)
                );
            }
        );

        const endSubscription = player.addListener(
            "playToEnd",
            () => onEnded?.()
        );

        const statusSubscription = player.addListener(
            "statusChange",
            (event) => {
                if (event.status === "readyToPlay") {
                    onReady?.();
                }
            }
        );

        return () => {
            timeSubscription.remove();
            endSubscription.remove();
            statusSubscription.remove();
        };
    }, [player, onProgress, onEnded, onReady]);

    return (
        <VideoView
            player={player}
            style={{ width: "100%", height: "100%" }}
            contentFit="contain"
            nativeControls={false}
            allowsFullscreen
        />
    );
}

export default function ReelViewerModal({
    user,
    reel,
    onClose,
    onPrevious,
    chats,
    message,
    setMessage,
    sending,
    currentUserIndex,
    reelUsers,
    mediaIndex,
    setMediaIndex,
    progress,
    setProgress,
    setReaction,
    setReelUsers,
    nextReel,
    markReelViewed,
    setSending,
    selectedReel,
    setMyReels,
    open,
    setOpen,
    shares,
    setShares,
    showImagePicker,
    setShowImagePicker,
    messageOpenShare,
    setMessageOpenShare,
    openReport,
    setOpenReport,
    onOpenProfile,
}) {
    const timerRef = useRef(null);
    const timerStartRef = useRef(null);
    const elapsedBeforePauseRef = useRef(0);

    const messageRef = useRef(message || "");
    const openRef = useRef(open);
    const markedViewedRef = useRef(new Set());
    const previousUserIndexRef = useRef(null);

    const [createdTime, setCreatedTime] = useState("");
    const [mediaReady, setMediaReady] = useState(true);
    const [showFullDescription, setShowFullDescription] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    useEffect(() => {
        messageRef.current = message || "";
    }, [message]);

    useEffect(() => {
        openRef.current = open;
    }, [open]);

    const isProgressPaused =
        String(message || "").trim().length > 0 || open;

    const allUserReels =
        reelUsers?.[currentUserIndex]?.reels || [];

    const reelItems = useMemo(() => {
        const items = [];

        allUserReels
            .slice()
            .sort(
                (a, b) =>
                    new Date(a.created_at) - new Date(b.created_at)
            )
            .forEach((reelItem) => {
                if (
                    typeof reelItem.content === "string" &&
                    reelItem.content.trim()
                ) {
                    items.push({
                        type: "content",
                        id: `content-${reelItem.id}`,
                        mediaId: null,
                        reelId: reelItem.id,
                        content: reelItem.content,
                        created_at: reelItem.created_at,
                        user_reaction: reelItem.user_reaction || null,
                        has_viewed: reelItem.has_viewed === true,
                    });
                }

                if (Array.isArray(reelItem.media)) {
                    reelItem.media
                        .slice()
                        .sort(
                            (a, b) =>
                                Number(a.order || 0) -
                                Number(b.order || 0)
                        )
                        .forEach((mediaItem) => {
                            items.push({
                                ...mediaItem,
                                mediaId: Number(mediaItem.id),
                                reelId: Number(reelItem.id),
                                created_at: reelItem.created_at,
                                user_reaction:
                                    mediaItem.user_reaction || null,
                                has_viewed:
                                    mediaItem.has_viewed === true,
                                message_count:
                                    mediaItem.message_count || 0,
                            });
                        });
                }
            });

        return items;
    }, [allUserReels]);

    const currentItem = reelItems[mediaIndex] || null;
    const currentReaction = currentItem?.user_reaction || "";

    const getContentDuration = (content) => {
        if (!content) return 5;

        const seconds = Math.ceil(content.trim().length / 15);

        return Math.min(Math.max(seconds, 5), 30);
    };

    const currentItemDuration = useMemo(() => {
        if (!currentItem) return 5;

        if (currentItem.type === "content") {
            return getContentDuration(currentItem.content);
        }

        if (currentItem.type === "image") {
            return 30;
        }

        if (currentItem.type === "video") {
            return null;
        }

        return 5;
    }, [currentItem]);

    const handleNextMedia = useCallback(() => {
        if (!reelItems.length) {
            onClose?.();
            return;
        }

        const nextIndex = mediaIndex + 1;

        if (nextIndex < reelItems.length) {
            setProgress(0);
            setMediaIndex(nextIndex);
            return;
        }

        setProgress(100);

        const nextUserIndex = currentUserIndex + 1;

        if (nextUserIndex < (reelUsers?.length || 0)) {
            setMediaIndex(0);
            setProgress(0);
            nextReel?.();
            return;
        }

        onClose?.();
    }, [
        reelItems.length,
        mediaIndex,
        currentUserIndex,
        reelUsers?.length,
        nextReel,
        onClose,
        setMediaIndex,
        setProgress,
    ]);

    const handleVideoProgress = useCallback(
        (percent) => {
            if (messageRef.current?.trim()) return;

            setProgress(Math.min(percent, 100));
        },
        [setProgress]
    );

    const handleVideoEnded = useCallback(() => {
        setProgress(100);
        handleNextMedia();
    }, [setProgress, handleNextMedia]);

    const handleVideoReady = useCallback(() => {
        setProgress(0);
        setMediaReady(true);
    }, [setProgress]);

    // Reset readiness when the current item changes.
    useEffect(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        setProgress(0);
        setShowFullDescription(false);

        elapsedBeforePauseRef.current = 0;
        timerStartRef.current = null;

        if (!currentItem) {
            setMediaReady(false);
            return;
        }

        if (currentItem.type === "image") {
            setMediaReady(false);
            return;
        }

        setMediaReady(true);
    }, [
        currentItem?.id,
        currentItem?.type,
        setProgress,
    ]);

    // Timed progress for image and text items.
    useEffect(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }

        if (!currentItem || currentItem.type === "video") {
            return;
        }

        if (!mediaReady) {
            return;
        }

        const duration = currentItemDuration || 5;

        setProgress(0);
        elapsedBeforePauseRef.current = 0;
        timerStartRef.current = Date.now();

        timerRef.current = setInterval(() => {
            const shouldPause =
                messageRef.current?.trim().length > 0 ||
                openRef.current === true;

            if (shouldPause) {
                if (timerStartRef.current) {
                    elapsedBeforePauseRef.current +=
                        (Date.now() - timerStartRef.current) / 1000;

                    timerStartRef.current = null;
                }

                return;
            }

            if (!timerStartRef.current) {
                timerStartRef.current = Date.now();
            }

            const elapsed =
                elapsedBeforePauseRef.current +
                (Date.now() - timerStartRef.current) / 1000;

            const percent = Math.min(
                (elapsed / duration) * 100,
                100
            );

            setProgress(percent);

            if (percent >= 100) {
                clearInterval(timerRef.current);
                timerRef.current = null;
                timerStartRef.current = null;

                handleNextMedia();
            }
        }, 50);

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }

            timerStartRef.current = null;
        };
    }, [
        mediaIndex,
        currentItem?.id,
        currentItem?.type,
        currentItemDuration,
        mediaReady,
        handleNextMedia,
        setProgress,
    ]);

    // Created time label.
    useEffect(() => {
        if (!reel?.created_at) {
            setCreatedTime("");
            return;
        }

        const updateCreatedTime = () => {
            const created = new Date(reel.created_at).getTime();
            const difference = Math.max(0, Date.now() - created);
            const seconds = Math.floor(difference / 1000);

            if (seconds < 60) {
                setCreatedTime(`${seconds}s`);
                return;
            }

            const minutes = Math.floor(seconds / 60);

            if (minutes < 60) {
                setCreatedTime(`${minutes}m`);
                return;
            }

            setCreatedTime(`${Math.floor(minutes / 60)}h`);
        };

        updateCreatedTime();

        const interval = setInterval(updateCreatedTime, 1000);

        return () => clearInterval(interval);
    }, [reel?.created_at]);

    // Mark each content/media item as viewed only once per viewer session.
    useEffect(() => {
        if (!currentItem) return;

        const reelId = Number(currentItem.reelId);

        if (!reelId) return;

        if (currentItem.type === "content") {
            const key = `reel-content-${reelId}`;

            if (markedViewedRef.current.has(key)) return;

            markedViewedRef.current.add(key);
            markReelViewed?.(reelId, null);

            return;
        }

        const mediaId = Number(currentItem.mediaId);

        if (!mediaId) return;

        const key = `media-${mediaId}`;

        if (markedViewedRef.current.has(key)) return;

        markedViewedRef.current.add(key);
        markReelViewed?.(reelId, mediaId);
    }, [
        currentItem?.id,
        currentItem?.type,
        currentItem?.mediaId,
        currentItem?.reelId,
        markReelViewed,
    ]);

    const getFirstUnviewedIndex = useCallback(() => {
        if (!reelItems.length) return 0;

        const index = reelItems.findIndex(
            (item) => item.has_viewed !== true
        );

        return index >= 0 ? index : 0;
    }, [reelItems]);

    // Initialize the first unviewed item when switching users.
    useEffect(() => {
        if (
            currentUserIndex == null ||
            !reelItems.length ||
            previousUserIndexRef.current === currentUserIndex
        ) {
            return;
        }

        previousUserIndexRef.current = currentUserIndex;

        setMediaIndex(getFirstUnviewedIndex());
        setProgress(0);
    }, [
        currentUserIndex,
        reelItems,
        getFirstUnviewedIndex,
        setMediaIndex,
        setProgress,
    ]);

    const handlePreviousMedia = () => {
        if (mediaIndex > 0) {
            setProgress(0);
            setMediaIndex(mediaIndex - 1);
            return;
        }

        onPrevious?.();
    };

    // Update the current item reaction in both reel collections.
    const onReaction = async (value) => {
        if (!selectedReel || !currentItem) return;

        const reelId = Number(
            currentItem.reelId || selectedReel.id
        );

        const mediaId = currentItem.mediaId
            ? Number(currentItem.mediaId)
            : null;

        const previousReaction = currentReaction;

        setReaction?.(value || "");

        const updateReelGroup = (prev) =>
            (prev || []).map((userGroup) => ({
                ...userGroup,
                reels: Array.isArray(userGroup.reels)
                    ? userGroup.reels.map((item) => {
                        if (Number(item.id) !== reelId) {
                            return item;
                        }

                        if (!mediaId) {
                            return {
                                ...item,
                                user_reaction: value || null,
                            };
                        }

                        return {
                            ...item,
                            media: Array.isArray(item.media)
                                ? item.media.map((media) =>
                                    Number(media.id) === mediaId
                                        ? {
                                            ...media,
                                            user_reaction: value || null,
                                        }
                                        : media
                                )
                                : item.media,
                        };
                    })
                    : userGroup.reels,
            }));

        const updateMyReels = (prev) =>
            (prev || []).map((item) => {
                if (Number(item.id) !== reelId) return item;

                if (!mediaId) {
                    return {
                        ...item,
                        user_reaction: value || null,
                    };
                }

                return {
                    ...item,
                    media: Array.isArray(item.media)
                        ? item.media.map((media) =>
                            Number(media.id) === mediaId
                                ? {
                                    ...media,
                                    user_reaction: value || null,
                                }
                                : media
                        )
                        : item.media,
                };
            });

        setReelUsers?.(updateReelGroup);
        setMyReels?.(updateMyReels);

        try {
            await api.post(`/api/reels/${reelId}/reaction`, {
                reaction: value,
                media_id: mediaId,
            });
        } catch (error) {
            console.error("REACTION ERROR:", error);

            // Restore the previous reaction if the request fails.
            setReaction?.(previousReaction || "");

            const restoreGroup = (prev) =>
                (prev || []).map((userGroup) => ({
                    ...userGroup,
                    reels: Array.isArray(userGroup.reels)
                        ? userGroup.reels.map((item) => {
                            if (Number(item.id) !== reelId) return item;

                            if (!mediaId) {
                                return {
                                    ...item,
                                    user_reaction: previousReaction || null,
                                };
                            }

                            return {
                                ...item,
                                media: Array.isArray(item.media)
                                    ? item.media.map((media) =>
                                        Number(media.id) === mediaId
                                            ? {
                                                ...media,
                                                user_reaction:
                                                    previousReaction || null,
                                            }
                                            : media
                                    )
                                    : item.media,
                            };
                        })
                        : userGroup.reels,
                }));

            const restoreMine = (prev) =>
                (prev || []).map((item) => {
                    if (Number(item.id) !== reelId) return item;

                    if (!mediaId) {
                        return {
                            ...item,
                            user_reaction: previousReaction || null,
                        };
                    }

                    return {
                        ...item,
                        media: Array.isArray(item.media)
                            ? item.media.map((media) =>
                                Number(media.id) === mediaId
                                    ? {
                                        ...media,
                                        user_reaction:
                                            previousReaction || null,
                                    }
                                    : media
                            )
                            : item.media,
                    };
                });

            setReelUsers?.(restoreGroup);
            setMyReels?.(restoreMine);
        }
    };

    const onSendMessage = async () => {
        if (
            !String(message || "").trim() ||
            sending ||
            !currentItem
        ) {
            return;
        }

        try {
            setSending(true);

            const postId = Number(currentItem.reelId);

            const mediaId =
                currentItem.type === "content"
                    ? null
                    : Number(currentItem.mediaId);

            await api.post(`/api/reels/${postId}/message`, {
                message: message.trim(),
                post_media_id: mediaId,
            });

            setMessage("");
            setShowEmojiPicker(false);
        } catch (error) {
            console.error(
                "MESSAGE ERROR:",
                error.response?.data || error
            );
        } finally {
            setSending(false);
        }
    };

    const addEmoji = (emoji) => {
        setMessage((previous) => `${previous || ""}${emoji}`);
    };

    const description =
        typeof currentItem?.description === "object"
            ? currentItem.description?.content
            : currentItem?.description;

    const isLongDescription =
        typeof description === "string" && description.length > 80;

    const displayedDescription =
        isLongDescription && !showFullDescription
            ? `${description.slice(0, 80)}...`
            : description;

    const displayName =
        user?.first_name ||
        user?.name ||
        "Unknown";

    const profileImage =
        user?.profile_image ||
        user?.profile_picture ||
        user?.avatar;

    const shouldPlayVideo =
        currentItem?.type === "video" &&
        !String(message || "").trim() &&
        !open;

    if (!currentItem && !reelItems.length) {
        return (
            <Modal
                visible
                transparent
                animationType="fade"
                onRequestClose={onClose}
                statusBarTranslucent
            >
                <View className="flex-1 bg-black items-center justify-center px-6">
                    <Text className="text-white text-base mb-5">
                        No reel available.
                    </Text>

                    <Pressable
                        onPress={onClose}
                        className="bg-white/15 rounded-full px-6 py-3"
                    >
                        <Text className="text-white font-semibold">
                            Close
                        </Text>
                    </Pressable>
                </View>
            </Modal>
        );
    }

    return (
        <Modal
            visible
            transparent
            animationType="fade"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black">
                <View className="flex-1 bg-black overflow-hidden">

                    {/* Progress bars */}
                    <View className="absolute top-3 left-3 right-3 z-50 flex-row gap-1">
                        {reelItems.map((item, index) => {
                            let width = 0;

                            if (index < mediaIndex) {
                                width = 100;
                            } else if (index === mediaIndex) {
                                width = progress;
                            }

                            return (
                                <View
                                    key={`${item.reelId}-${item.id}`}
                                    className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
                                >
                                    <View
                                        className="h-full bg-white rounded-full"
                                        style={{ width: `${width}%` }}
                                    />
                                </View>
                            );
                        })}
                    </View>

                    {/* Header */}
                    <View className="absolute top-8 left-0 right-0 z-50 px-4 flex-row items-center justify-between">
                        <Pressable
                            onPress={() =>
                                onOpenProfile?.(user?.id)
                            }
                            className="flex-row items-center flex-1"
                        >
                            {profileImage ? (
                                <Image
                                    source={{
                                        uri: resolveMediaUrl(profileImage),
                                    }}
                                    className="w-10 h-10 rounded-full border border-white"
                                />
                            ) : (
                                <View className="w-10 h-10 rounded-full bg-blue-600 border border-white items-center justify-center">
                                    <Text className="text-white font-bold text-base">
                                        {user?.initial || formatInitial(displayName)}
                                    </Text>
                                </View>
                            )}

                            <View className="ml-3 flex-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-white font-semibold"
                                >
                                    {displayName}
                                </Text>

                                <Text className="text-white/70 text-xs">
                                    {createdTime}
                                </Text>
                            </View>
                        </Pressable>

                        <View className="flex-row items-center gap-2">
                            <ReelOptionPreview
                                chats={chats}
                                open={open}
                                setOpen={setOpen}
                                showImagePicker={showImagePicker}
                                setShowImagePicker={setShowImagePicker}
                                post={selectedReel}
                                currentItem={currentItem}
                                messageOpenShare={messageOpenShare}
                                setMessageOpenShare={setMessageOpenShare}
                                openReport={openReport}
                                setOpenReport={setOpenReport}
                                shares={shares}
                                setShares={setShares}
                            />

                            <Pressable
                                onPress={onClose}
                                className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={25}
                                    color="white"
                                />
                            </Pressable>
                        </View>
                    </View>

                    {/* Previous item */}
                    {(mediaIndex > 0 || currentUserIndex > 0) && (
                        <Pressable
                            onPress={handlePreviousMedia}
                            className="absolute left-2 top-1/2 z-30 w-10 h-10 rounded-full bg-black/40 items-center justify-center"
                        >
                            <Ionicons
                                name="chevron-back"
                                size={23}
                                color="white"
                            />
                        </Pressable>
                    )}

                    {/* Next item */}
                    {mediaIndex < reelItems.length - 1 && (
                        <Pressable
                            onPress={handleNextMedia}
                            className="absolute right-2 top-1/2 z-30 w-10 h-10 rounded-full bg-black/40 items-center justify-center"
                        >
                            <Ionicons
                                name="chevron-forward"
                                size={23}
                                color="white"
                            />
                        </Pressable>
                    )}

                    {/* Current media */}
                    <View className="flex-1 items-center justify-center bg-black">
                        {currentItem?.type === "image" && (
                            <Image
                                key={`${currentItem.reelId}-${currentItem.id}`}
                                source={{
                                    uri: resolveMediaUrl(currentItem.url),
                                }}
                                resizeMode="contain"
                                onLoad={() => setMediaReady(true)}
                                onError={() => setMediaReady(true)}
                                className="w-full h-full"
                            />
                        )}

                        {currentItem?.type === "video" && (
                            <ReelVideoContent
                                key={`${currentItem.reelId}-${currentItem.id}`}
                                uri={resolveMediaUrl(currentItem.url)}
                                shouldPlay={shouldPlayVideo}
                                onProgress={handleVideoProgress}
                                onEnded={handleVideoEnded}
                                onReady={handleVideoReady}
                            />
                        )}

                        {currentItem?.type === "content" && (
                            <View className="absolute inset-0 items-center justify-center px-8 bg-blue-800">
                                <View className="absolute inset-0 bg-purple-800 opacity-40" />

                                <Text className="text-white text-xl font-semibold text-center leading-8">
                                    {currentItem.content}
                                </Text>
                            </View>
                        )}

                        {!mediaReady &&
                            (currentItem?.type === "image" ||
                                currentItem?.type === "video") && (
                                <View className="absolute inset-0 items-center justify-center">
                                    <ActivityIndicator
                                        size="large"
                                        color="white"
                                    />
                                </View>
                            )}
                    </View>

                    {/* Description */}
                    {(currentItem?.type === "image" ||
                        currentItem?.type === "video") &&
                        !!description && (
                            <View className="absolute bottom-28 left-4 right-4 z-30">
                                <Text className="text-white text-sm leading-6">
                                    {displayedDescription}
                                </Text>

                                {isLongDescription && (
                                    <Pressable
                                        onPress={() =>
                                            setShowFullDescription(
                                                (previous) => !previous
                                            )
                                        }
                                        className="mt-1 self-start"
                                    >
                                        <Text className="text-green-400 font-semibold text-xs">
                                            {showFullDescription
                                                ? "Read less"
                                                : "Read more"}
                                        </Text>
                                    </Pressable>
                                )}
                            </View>
                        )}

                    {/* Bottom message area */}
                    <KeyboardAvoidingView
                        behavior={
                            Platform.OS === "ios"
                                ? "padding"
                                : undefined
                        }
                        keyboardVerticalOffset={0}
                        className="absolute bottom-0 left-0 right-0 z-40"
                    >
                        <View className="px-3 pt-8 pb-5 bg-black/80">

                            {/* Emoji picker */}
                            {showEmojiPicker && (
                                <View className="mb-3 rounded-2xl bg-white p-3">
                                    <View className="flex-row items-center justify-between mb-2">
                                        <Text className="text-gray-800 font-semibold">
                                            Choose an emoji
                                        </Text>

                                        <Pressable
                                            onPress={() =>
                                                setShowEmojiPicker(false)
                                            }
                                        >
                                            <Ionicons
                                                name="close"
                                                size={22}
                                                color="#444"
                                            />
                                        </Pressable>
                                    </View>

                                    <ScrollView
                                        style={{ maxHeight: 170 }}
                                        keyboardShouldPersistTaps="handled"
                                    >
                                        <View className="flex-row flex-wrap">
                                            {EMOJIS.map((emoji, index) => (
                                                <Pressable
                                                    key={`${emoji}-${index}`}
                                                    onPress={() =>
                                                        addEmoji(emoji)
                                                    }
                                                    className="w-[12.5%] h-10 items-center justify-center"
                                                >
                                                    <Text className="text-2xl">
                                                        {emoji}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    </ScrollView>
                                </View>
                            )}

                            <View className="flex-row items-center gap-2">

                                {/* Reaction */}
                                <Pressable
                                    disabled={!currentItem}
                                    onPress={() =>
                                        onReaction(
                                            currentReaction === "❤️"
                                                ? ""
                                                : "❤️"
                                        )
                                    }
                                    className={`w-11 h-11 rounded-full items-center justify-center border ${
                                        currentReaction
                                            ? "bg-green-500/30 border-green-400"
                                            : "bg-white/10 border-white/30"
                                    }`}
                                >
                                    <Ionicons
                                        name={
                                            currentReaction
                                                ? "heart"
                                                : "heart-outline"
                                        }
                                        size={22}
                                        color={
                                            currentReaction
                                                ? "#4ade80"
                                                : "white"
                                        }
                                    />
                                </Pressable>

                                {/* Message input */}
                                <View className="flex-1 min-h-11 flex-row items-center rounded-full border border-white/30 bg-white/10 px-3">

                                    <Pressable
                                        onPress={() =>
                                            setShowEmojiPicker(
                                                (previous) => !previous
                                            )
                                        }
                                        className="mr-2"
                                    >
                                        <Ionicons
                                            name="happy-outline"
                                            size={22}
                                            color="white"
                                        />
                                    </Pressable>

                                    <TextInput
                                        value={message}
                                        onChangeText={setMessage}
                                        placeholder={`Message ${user?.first_name || "user"}...`}
                                        placeholderTextColor="#d1d5db"
                                        returnKeyType="send"
                                        onSubmitEditing={() => {
                                            if (
                                                message?.trim() &&
                                                !sending
                                            ) {
                                                onSendMessage();
                                            }
                                        }}
                                        className="flex-1 text-white text-sm py-2"
                                        style={{
                                            maxHeight: 90,
                                        }}
                                    />

                                    <Pressable
                                        disabled={
                                            !message?.trim() ||
                                            sending
                                        }
                                        onPress={onSendMessage}
                                        className="ml-2"
                                    >
                                        {sending ? (
                                            <ActivityIndicator
                                                color="white"
                                                size="small"
                                            />
                                        ) : (
                                            <Ionicons
                                                name="send"
                                                size={19}
                                                color={
                                                    message?.trim()
                                                        ? "white"
                                                        : "#888"
                                                }
                                            />
                                        )}
                                    </Pressable>
                                </View>
                            </View>
                        </View>
                    </KeyboardAvoidingView>
                </View>
            </View>
        </Modal>
    );
}
