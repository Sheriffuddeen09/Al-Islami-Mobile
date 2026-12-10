
import React, { useMemo, useState } from "react";
import {
    View,
    Text,
    Image,
    ScrollView,
    Pressable,
    Modal,
    ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import ReelViewerModal from "./ReelViewerModal";
import MyReelModal from "./MyReelModal";
import CreateReelModal from "./CreateReelModal";
import MyReelReview from "./MyReelReview";

// --------------------------------------------------
// API URL HELPER
// --------------------------------------------------

const getApiOrigin = () => {
    const baseURL = api.defaults.baseURL || "http://127.0.0.1:8000/api";

    return baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

const resolveMediaUrl = (url) => {
    if (!url) return null;

    if (
        url.startsWith("http://") ||
        url.startsWith("https://")
    ) {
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

// --------------------------------------------------
// VIDEO PREVIEW
// --------------------------------------------------

function ReelVideoThumbnail({ uri }) {
    const player = useVideoPlayer(uri, (instance) => {
        instance.muted = true;
        instance.loop = true;
        instance.play();
    });

    return (
        <VideoView
            player={player}
            style={{
                width: "100%",
                height: "100%",
            }}
            contentFit="cover"
            nativeControls={false}
        />
    );
}

// --------------------------------------------------
// SKELETON CARD
// --------------------------------------------------

function ReelSkeletonCard({ mine = false }) {
    return (
        <View
            className={`w-20 h-28 rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 ${
                mine ? "mr-3" : "mr-3"
            }`}
        >
            {mine ? (
                <>
                    <View className="absolute top-2 self-center w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-700" />

                    <View className="absolute bottom-8 self-center w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-700" />

                    <View className="absolute bottom-2 self-center w-14 h-2 rounded bg-gray-300 dark:bg-gray-700" />
                </>
            ) : (
                <>
                    <View className="absolute inset-0 bg-gray-300 dark:bg-gray-700" />

                    <View className="absolute top-2 left-2 w-8 h-8 rounded-full bg-gray-400 dark:bg-gray-600" />

                    <View className="absolute bottom-2 left-2 right-2 h-2 rounded bg-gray-400 dark:bg-gray-600" />
                </>
            )}
        </View>
    );
}

// --------------------------------------------------
// MAIN REELS COMPONENT
// --------------------------------------------------

export default function Reels({
    handleReelCreated,
    chats = [],
    myReels = [],
    setMyReels,
    reelUsers = [],
    setReelUsers,

    reelLoading,
    error,

    openUserReels,

    setMessage,
    message,

    setSelectedReelIndex,
    selectedReelIndex,
    selectedUserIndex,

    setProgress,
    progress,
    setMediaIndex,
    mediaIndex,

    setShowOptions,
    showOptions,

    setReaction,
    reaction,

    sending,
    setSending,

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

    messageOpenShare,
    setMessageOpenShare,

    shares,
    setShares,
}) {
    const { user } = useAuth();

    const authUser = user?.user ?? user ?? null;

    const [createReel, setCreateReel] = useState(false);

    const [
        showMyReelModal,
        setShowMyReelModal,
    ] = useState(false);

    const [
        showMyReelReview,
        setShowMyReelReview,
    ] = useState(false);

    const [
        selectedMyIndex,
        setSelectedMyIndex,
    ] = useState(0);

    const [
        myMediaIndex,
        setMyMediaIndex,
    ] = useState(0);

    const [
        myProgress,
        setMyProgress,
    ] = useState(0);

    const [
        reactionUsers,
        setReactionUsers,
    ] = useState([]);

    // --------------------------------------------------
    // CURRENT USER
    // --------------------------------------------------

    const currentInitial =
        (
            authUser?.first_name ||
            authUser?.name ||
            "U"
        )
            .charAt(0)
            .toUpperCase();

    // --------------------------------------------------
    // CLOSE MY REEL REVIEW
    // --------------------------------------------------

    const closeMyReview = () => {
        setShowMyReelReview(false);
        setSelectedReelIndex?.(0);
        setMyMediaIndex(0);
        setMyProgress(0);
    };

    // --------------------------------------------------
    // NEXT MY REEL USER
    // --------------------------------------------------

    const nextMyReel = () => {
        const nextUserIndex = selectedMyIndex + 1;

        if (nextUserIndex < myReels.length) {
            setSelectedMyIndex(nextUserIndex);
            setMyMediaIndex(0);
            setMyProgress(0);
            setReactionUsers([]);

            return;
        }

        closeMyReview();
    };

    // --------------------------------------------------
    // PREVIOUS MY REEL
    // --------------------------------------------------

    const previousMyReel = () => {
        if (myMediaIndex > 0) {
            setMyMediaIndex((previous) => previous - 1);
            setMyProgress(0);
            return;
        }

        if (selectedReelIndex > 0) {
            setSelectedReelIndex((previous) => previous - 1);
            setMyMediaIndex(0);
            setReactionUsers([]);
            return;
        }

        if (selectedMyIndex > 0) {
            const previousMy = myReels[selectedMyIndex - 1];

            setSelectedMyIndex((previous) => previous - 1);

            setSelectedReelIndex(
                Math.max(
                    (previousMy?.reels?.length || 1) - 1,
                    0
                )
            );

            setMyMediaIndex(0);
            setMyProgress(0);
            setReactionUsers([]);
        }
    };

    // --------------------------------------------------
    // HANDLE DELETED REELS
    // --------------------------------------------------

    const handleReelDeleted = (deleted) => {
        if (!deleted) return;

        setMyReels((previous) => {
            if (!Array.isArray(previous)) {
                return previous;
            }

            return previous
                .map((reel) => {
                    if (Array.isArray(reel?.reels)) {
                        const updatedReels = reel.reels
                            .map((item) => {
                                if (
                                    Number(item.id) !==
                                    Number(deleted.postId)
                                ) {
                                    return item;
                                }

                                if (deleted.mediaId != null) {
                                    return {
                                        ...item,
                                        media: Array.isArray(item.media)
                                            ? item.media.filter((media) => {
                                                return (
                                                    Number(
                                                        media.id ??
                                                        media.mediaId
                                                    ) !==
                                                    Number(deleted.mediaId)
                                                );
                                            })
                                            : [],
                                    };
                                }

                                if (deleted.content) {
                                    return {
                                        ...item,
                                        content: null,
                                    };
                                }

                                if (deleted.deletedReel) {
                                    return null;
                                }

                                return item;
                            })
                            .filter(Boolean);

                        return {
                            ...reel,
                            reels: updatedReels,
                        };
                    }

                    if (
                        Number(reel?.id) ===
                        Number(deleted.postId)
                    ) {
                        if (deleted.mediaId != null) {
                            return {
                                ...reel,
                                media: Array.isArray(reel.media)
                                    ? reel.media.filter((media) => {
                                        return (
                                            Number(
                                                media.id ??
                                                media.mediaId
                                            ) !==
                                            Number(deleted.mediaId)
                                        );
                                    })
                                    : [],
                            };
                        }

                        if (deleted.content) {
                            return {
                                ...reel,
                                content: null,
                            };
                        }

                        if (deleted.deletedReel) {
                            return null;
                        }
                    }

                    return reel;
                })
                .filter((reel) => {
                    if (Array.isArray(reel?.reels)) {
                        return reel.reels.length > 0;
                    }

                    return reel !== null;
                });
        });
    };

    // --------------------------------------------------
    // MY REELS
    // --------------------------------------------------

    const hasMyReels =
        Array.isArray(myReels) &&
        myReels.length > 0;

    const firstMyReel = useMemo(() => {
        if (!Array.isArray(myReels) || !myReels.length) {
            return null;
        }

        return [...myReels].sort(
            (a, b) =>
                new Date(a.created_at) -
                new Date(b.created_at)
        )[0];
    }, [myReels]);

    const firstMyImage =
        firstMyReel?.media?.find(
            (media) => media.type === "image"
        );

    const firstMyVideo =
        firstMyReel?.media?.find(
            (media) => media.type === "video"
        );

    // --------------------------------------------------
    // CHECK CHAT LIST
    // --------------------------------------------------

    const isUserInChatList =
        Array.isArray(chats) &&
        chats.some((chat) => {
            const chatUser =
                chat?.other_user ??
                chat?.other ??
                (
                    Number(chat?.teacher_id) === Number(authUser?.id)
                        ? chat?.student
                        : chat?.teacher
                );

            return (
                chatUser?.id &&
                Number(chatUser.id) !== Number(authUser?.id)
            );
        });

    const canShowButton = isUserInChatList;

    // --------------------------------------------------
    // LOADING SKELETON
    // --------------------------------------------------

    if (reelLoading) {
        return (
            <View className="w-full items-center justify-center">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 4,
                    }}
                >
                    <ReelSkeletonCard mine />

                    {Array.from({ length: 4 }).map((_, index) => (
                        <ReelSkeletonCard
                            key={index}
                        />
                    ))}
                </ScrollView>
            </View>
        );
    }

    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <View className="w-full">

            {/* ==========================================
                REEL HORIZONTAL LIST
            ========================================== */}

            {canShowButton && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 2,
                        paddingVertical: 4,
                    }}
                >

                    {/* ==================================
                        MY REEL CARD
                    ================================== */}

                    <View className="w-20 h-28 mr-3">

                        <Pressable
                            onPress={() => {
                                if (hasMyReels) {
                                    setShowMyReelModal(true);
                                } else {
                                    setCreateReel(true);
                                }
                            }}
                            className={`flex-1 rounded-xl overflow-hidden border-2 bg-gray-800 ${
                                hasMyReels
                                    ? "border-green-500"
                                    : "border-gray-700"
                            }`}
                        >

                            {/* MY REEL PREVIEW */}

                            {firstMyReel ? (
                                <View className="absolute inset-0">

                                    {firstMyImage && (
                                        <Image
                                            source={{
                                                uri: resolveMediaUrl(
                                                    firstMyImage.url
                                                ),
                                            }}
                                            className="absolute inset-0 w-full h-full"
                                            resizeMode="cover"
                                        />
                                    )}

                                    {!firstMyImage &&
                                        firstMyVideo && (
                                            <View className="absolute inset-0">
                                                <ReelVideoThumbnail
                                                    uri={resolveMediaUrl(
                                                        firstMyVideo.url
                                                    )}
                                                />
                                            </View>
                                        )}

                                    {!firstMyImage &&
                                        !firstMyVideo &&
                                        firstMyReel.content && (
                                            <View className="absolute inset-0 bg-blue-700 items-center justify-center p-2">
                                                <Text
                                                    numberOfLines={6}
                                                    className="text-white text-center text-xs font-semibold"
                                                >
                                                    {firstMyReel.content}
                                                </Text>
                                            </View>
                                        )}

                                    <View className="absolute inset-0 bg-black/30" />
                                </View>
                            ) : (
                                <View className="absolute inset-0 bg-gray-800" />
                            )}

                            {/* USER INITIAL */}

                            <View
                                className={`absolute top-2 self-center w-12 h-12 rounded-full bg-blue-600 items-center justify-center border-[3px] ${
                                    hasMyReels
                                        ? "border-green-500"
                                        : "border-gray-400"
                                }`}
                            >
                                <Text className="text-white text-xl font-bold">
                                    {currentInitial}
                                </Text>
                            </View>

                            {/* TITLE */}

                            <View className="absolute bottom-2 left-0 right-0 items-center">
                                <Text className="text-xs font-semibold text-white">
                                    Create Reel
                                </Text>
                            </View>
                        </Pressable>

                        {/* PLUS BUTTON */}

                        <Pressable
                            onPress={() => setCreateReel(true)}
                            className="absolute bottom-7 self-center w-8 h-8 rounded-full bg-blue-600 border-2 border-white items-center justify-center z-20"
                        >
                            <Ionicons
                                name="add"
                                size={20}
                                color="white"
                            />
                        </Pressable>
                    </View>

                    {/* ==================================
                        OTHER USERS' REELS
                    ================================== */}

                    {reelUsers.length === 0 ? (
                        <View className="w-20 h-28 mr-3 rounded-xl border-2 border-green-600 bg-green-50 items-center justify-center px-2">
                            <Text className="text-xs font-semibold text-green-700 text-center leading-tight">
                                No more reel status to view
                            </Text>
                        </View>
                    ) : (
                        reelUsers.map((item, index) => {
                            const reelUser = item?.user;

                            const reels = Array.isArray(item?.reels)
                                ? item.reels
                                : [];

                            if (!reelUser) return null;

                            const allReelsViewed =
                                reels.length > 0 &&
                                reels.every(
                                    (reel) =>
                                        reel?.has_viewed === true
                                );

                            const firstReel = reels[0];

                            const firstMedia =
                                firstReel?.media?.[0];

                            const initial =
                                reelUser.initial ||
                                reelUser.first_name
                                    ?.charAt(0)
                                    ?.toUpperCase() ||
                                "U";

                            return (
                                <Pressable
                                    key={
                                        reelUser.id ??
                                        `reel-user-${index}`
                                    }
                                    onPress={() =>
                                        openUserReels?.(index)
                                    }
                                    className="relative w-20 h-28 mr-3 rounded-xl overflow-hidden bg-gray-900 border border-gray-700"
                                >

                                    {/* IMAGE PREVIEW */}

                                    {firstMedia?.type === "image" && (
                                        <Image
                                            source={{
                                                uri: resolveMediaUrl(
                                                    firstMedia.url
                                                ),
                                            }}
                                            className="absolute inset-0 w-full h-full"
                                            resizeMode="cover"
                                        />
                                    )}

                                    {/* VIDEO PREVIEW */}

                                    {firstMedia?.type === "video" && (
                                        <View className="absolute inset-0">
                                            <ReelVideoThumbnail
                                                uri={resolveMediaUrl(
                                                    firstMedia.url
                                                )}
                                            />
                                        </View>
                                    )}

                                    {/* TEXT PREVIEW */}

                                    {(
                                        !firstMedia ||
                                        firstMedia.type === "content"
                                    ) && (
                                        <View className="absolute inset-0 bg-blue-700 items-center justify-center p-2">
                                            <Text
                                                numberOfLines={7}
                                                className="text-white text-center text-xs"
                                            >
                                                {firstReel?.content || "Reel"}
                                            </Text>
                                        </View>
                                    )}

                                    {/* OVERLAY */}

                                    <View className="absolute inset-0 bg-black/30" />

                                    {/* USER INITIAL */}

                                    <View
                                        className={`absolute top-2 left-2 w-8 h-8 rounded-full bg-blue-600 items-center justify-center border-2 ${
                                            allReelsViewed
                                                ? "border-gray-300"
                                                : "border-green-500"
                                        }`}
                                    >
                                        <Text className="text-white font-bold text-sm">
                                            {initial}
                                        </Text>
                                    </View>

                                    {/* USER NAME */}

                                    <View className="absolute bottom-2 left-2 right-2">
                                        <Text
                                            numberOfLines={1}
                                            className="text-white text-xs font-semibold"
                                        >
                                            {reelUser.first_name || "User"}
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })
                    )}
                </ScrollView>
            )}

            {/* ==========================================
                ERROR
            ========================================== */}

            {!!error && (
                <View className="px-4 py-2">
                    <Text className="text-sm text-red-500">
                        {error}
                    </Text>
                </View>
            )}

            {/* ==========================================
                OTHER USERS' REEL VIEWER
            ========================================== */}

            {selectedReel && selectedUser && (
                <ReelViewerModal
                    chats={chats}
                    user={selectedUser.user}
                    reel={selectedReel}
                    reelIndex={selectedReelIndex}
                    totalReels={
                        selectedUser.reels?.length || 0
                    }
                    onClose={closeViewer}
                    onNext={nextReel}
                    onPrevious={previousReel}
                    showOptions={showOptions}
                    setShowOptions={setShowOptions}
                    message={message}
                    setMessage={setMessage}
                    sending={sending}
                    setSending={setSending}
                    reaction={reaction}
                    setReelUsers={setReelUsers}
                    setMyReels={setMyReels}
                    setReaction={setReaction}
                    currentUserIndex={selectedUserIndex}
                    reelUsers={reelUsers}
                    currentUser={authUser}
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
                    messageOpenShare={messageOpenShare}
                    setMessageOpenShare={setMessageOpenShare}
                    openReport={openReport}
                    setOpenReport={setOpenReport}
                    shares={shares}
                    setShares={setShares}
                />
            )}

            {/* ==========================================
                MY REELS LIST
            ========================================== */}

            {showMyReelModal && (
                <MyReelModal
                    myReels={myReels}
                    currentUser={authUser}
                    chats={chats}
                    onClose={() =>
                        setShowMyReelModal(false)
                    }
                    setReactionUsers={setReactionUsers}
                    setMyMediaIndex={setMyMediaIndex}
                    setMyProgress={setMyProgress}
                    setShowMyReelReview={setShowMyReelReview}
                    setSelectedMyIndex={setSelectedMyIndex}
                    selectedMyIndex={selectedMyIndex}
                    open={open}
                    setOpen={setOpen}
                    showImagePicker={showImagePicker}
                    setShowImagePicker={setShowImagePicker}
                    messageOpenShare={messageOpenShare}
                    setMessageOpenShare={setMessageOpenShare}
                    openReport={openReport}
                    setOpenReport={setOpenReport}
                    shares={shares}
                    setShares={setShares}
                    myMediaIndex={myMediaIndex}
                    onReelDeleted={handleReelDeleted}
                />
            )}

            {/* ==========================================
                CREATE REEL MODAL
            ========================================== */}

            <Modal
                visible={createReel}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() =>
                    setCreateReel(false)
                }
            >
                <View className="flex-1 bg-black/70 justify-center items-center p-3">
                    <CreateReelModal
                        setCreateReel={setCreateReel}
                        handleReelCreated={handleReelCreated}
                    />
                </View>
            </Modal>

            {/* ==========================================
                MY REEL REVIEW
            ========================================== */}

            {showMyReelReview && (
                <MyReelReview
                    myReels={myReels}
                    chats={chats}
                    selectedMyIndex={selectedMyIndex}
                    setSelectedMyIndex={setSelectedMyIndex}
                    myMediaIndex={myMediaIndex}
                    setMyMediaIndex={setMyMediaIndex}
                    myProgress={myProgress}
                    setMyProgress={setMyProgress}
                    onClose={closeMyReview}
                    reactionUsers={reactionUsers}
                    setReactionUsers={setReactionUsers}
                    nextReel={nextMyReel}
                    onPrevious={previousMyReel}
                    selectedReel={selectedReel}
                    setReaction={setReaction}
                    open={open}
                    setOpen={setOpen}
                    showImagePicker={showImagePicker}
                    setShowImagePicker={setShowImagePicker}
                    messageOpenShare={messageOpenShare}
                    setMessageOpenShare={setMessageOpenShare}
                    openReport={openReport}
                    setOpenReport={setOpenReport}
                    shares={shares}
                    setShares={setShares}
                    onReelDeleted={handleReelDeleted}
                />
            )}
        </View>
    );
}
