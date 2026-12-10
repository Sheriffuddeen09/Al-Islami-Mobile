
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    Pressable,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from "react-native";

import NetInfo from "@react-native-community/netinfo";

import api from "../../Api/axios";

import PostCardVideo from "./PostCardVideo";
import ProductFeedBlock from "./ProductFeedBlock";

export default function PostFeedVideo({
    videos,
    setVideos,
    image,
    postComments,
    setPostComments,
    newComment,
    setNewComment,
    showEmoji,
    setShowEmoji,
    emojiList,
    setEmojiList,
    messageOpen,
    setMessageOpen,
    chats,
    setChats,
    loading,
    setLoading,
    setImage,
    setShowUsersPopup,
    showUsersPopup,
    fetchJobProfile,
    handlePostCreated,
    show,
    setShow,
    jobProfile,
    setJobProfile,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    videoCount,
    handleVideoClick,
    commentsByPost,
    setCommentsByPost,
    reelUsers,
    openUserReels,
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
    setMyReels,
    setReelUsers,
    selectedReelIndex,
    selectedUserIndex,
    setMediaIndex,
    mediaIndex,
    setProgress,
    progress,
    setMessage,
    message,
    setReaction,
    reaction,
    setShowOptions,
    showOptions,
    video,
    setVideo,
    lastVideoRef,
    feedLoading,
    feedRefreshing,
    feedLoaded,
    feedProducts,
    hasMorePosts,
    loadingMore,
    loadingMoreRef,
    loadMoreError,
    setLoadMoreError,
    waitingForNetwork,
    setWaitingForNetwork,
    feedSessionRef,
    nextCursorRef,
    hasMoreRef,
    authUser,
    fetchPosts,
}) {
    const [followedUserIds, setFollowedUserIds] = useState([]);
    const [followIdsLoaded, setFollowIdsLoaded] = useState(false);

    const retryVideoWhenOnlineRef = useRef(false);
    const paginationRequestRef = useRef(false);

    // --------------------------------------------------
    // FETCH FOLLOWING USERS
    // --------------------------------------------------

    useEffect(() => {
        let cancelled = false;

        const fetchFollowingIds = async () => {
            try {
                const response = await api.get("/api/following/ids", {
                    withCredentials: true,
                });

                if (!cancelled) {
                    setFollowedUserIds(
                        (response.data.following_ids || []).map(Number)
                    );
                }
            } catch (error) {
                console.error(
                    "Unable to load following users:",
                    error
                );
            } finally {
                if (!cancelled) {
                    setFollowIdsLoaded(true);
                }
            }
        };

        if (authUser?.id) {
            setFollowIdsLoaded(false);
            fetchFollowingIds();
        } else {
            setFollowedUserIds([]);
            setFollowIdsLoaded(true);
        }

        return () => {
            cancelled = true;
        };
    }, [authUser?.id]);

    // --------------------------------------------------
    // CHECK INTERNET CONNECTION
    // --------------------------------------------------

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener((state) => {
            const isOnline =
                state.isConnected === true &&
                state.isInternetReachable !== false;

            if (!isOnline) {
                if (
                    loadingMoreRef.current ||
                    retryVideoWhenOnlineRef.current
                ) {
                    setWaitingForNetwork(true);
                }

                return;
            }

            if (!retryVideoWhenOnlineRef.current) {
                return;
            }

            if (loadingMoreRef.current) {
                return;
            }

            if (!hasMoreRef.current) {
                retryVideoWhenOnlineRef.current = false;
                setWaitingForNetwork(false);
                return;
            }

            console.log(
                "Internet restored. Retrying video feed..."
            );

            retryVideoWhenOnlineRef.current = false;
            setWaitingForNetwork(false);

            fetchPosts(false, true);
        });

        return unsubscribe;
    }, [
        fetchPosts,
        loadingMoreRef,
        hasMoreRef,
        setWaitingForNetwork,
    ]);

    // --------------------------------------------------
    // AUTOMATIC VIDEO PAGINATION
    // --------------------------------------------------

    const loadMoreVideos = useCallback(async () => {
        if (
            !feedLoaded ||
            feedLoading ||
            feedRefreshing ||
            loadingMore ||
            waitingForNetwork ||
            loadMoreError ||
            !hasMorePosts ||
            paginationRequestRef.current ||
            loadingMoreRef.current ||
            !hasMoreRef.current
        ) {
            return;
        }

        const networkState = await NetInfo.fetch();

        const isOnline =
            networkState.isConnected === true &&
            networkState.isInternetReachable !== false;

        if (!isOnline) {
            retryVideoWhenOnlineRef.current = true;
            setWaitingForNetwork(true);
            return;
        }

        paginationRequestRef.current = true;

        console.log("Loading next video page:", {
            cursor: nextCursorRef.current,
            feedSession: feedSessionRef.current,
        });

        try {
            await fetchPosts(false, true);
        } finally {
            paginationRequestRef.current = false;
        }
    }, [
        feedLoaded,
        feedLoading,
        feedRefreshing,
        loadingMore,
        waitingForNetwork,
        loadMoreError,
        hasMorePosts,
        fetchPosts,
        loadingMoreRef,
        hasMoreRef,
        nextCursorRef,
        feedSessionRef,
        setWaitingForNetwork,
    ]);

    // --------------------------------------------------
    // REFRESH VIDEO FEED
    // --------------------------------------------------

    const handleRefresh = useCallback(async () => {
        if (
            feedRefreshing ||
            feedLoading ||
            loadingMoreRef.current
        ) {
            return;
        }

        retryVideoWhenOnlineRef.current = false;

        setLoadMoreError(false);
        setWaitingForNetwork(false);

        await fetchPosts(true, false);
    }, [
        feedRefreshing,
        feedLoading,
        fetchPosts,
        loadingMoreRef,
        setLoadMoreError,
        setWaitingForNetwork,
    ]);

    // --------------------------------------------------
    // VIDEO CARD PROPS
    // --------------------------------------------------

    const videoCardProps = (post) => ({
        followedUserIds,
        setFollowedUserIds,
        followIdsLoaded,

        post,
        setVideos,

        image,
        setImage,

        video,
        setVideo,

        showUsersPopup,
        setShowUsersPopup,

        newComment,
        setNewComment,

        showEmoji,
        setShowEmoji,

        emojiList,
        setEmojiList,

        postComments,
        setPostComments,

        loading,
        setLoading,

        messageOpen,
        setMessageOpen,

        commentsByPost,
        setCommentsByPost,

        reelUsers,
        openUserReels,

        chats,
        setChats,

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

        setMyReels,
        setReelUsers,

        selectedReelIndex,
        selectedUserIndex,

        setMediaIndex,
        mediaIndex,

        setProgress,
        progress,

        setMessage,
        message,

        setReaction,
        reaction,

        setShowOptions,
        showOptions,
    });

    // --------------------------------------------------
    // EMPTY VIDEO FEED
    // --------------------------------------------------

    const renderNoVideos = () => {
        if (
            !feedLoaded ||
            videos?.length > 0 ||
            hasMorePosts
        ) {
            return null;
        }

        return (
            <View className="w-full items-center justify-center px-5 py-20">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                    No Video Available
                </Text>

                <Text className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
                    Try refreshing to check for new videos.
                </Text>

                <Pressable
                    onPress={handleRefresh}
                    disabled={feedRefreshing || feedLoading}
                    className="mt-5 min-w-[160px] flex-row items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3"
                >
                    {feedRefreshing ? (
                        <>
                            <ActivityIndicator color="#ffffff" size="small" />

                            <Text className="text-sm font-semibold text-white">
                                Refreshing
                            </Text>
                        </>
                    ) : (
                        <Text className="text-sm font-semibold text-white">
                            ↻ Refresh Videos
                        </Text>
                    )}
                </Pressable>
            </View>
        );
    };

    // --------------------------------------------------
    // FEED END / LOADING / RETRY
    // --------------------------------------------------

    const renderFeedEnd = () => {
        if (!feedLoaded) {
            return null;
        }

        // LOADING MORE / WAITING FOR INTERNET

        if (loadingMore || waitingForNetwork) {
            return (
                <View className="w-full px-3 py-5">
                    <View className="rounded-xl bg-gray-100 p-4 dark:bg-gray-900">
                        <View className="mb-4 h-10 w-2/3 rounded-lg bg-gray-200 dark:bg-gray-800" />

                        <View className="mb-4 h-4 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />

                        <View className="mb-4 h-48 w-full rounded-lg bg-gray-200 dark:bg-gray-800" />

                        <View className="h-5 w-4/5 rounded bg-gray-200 dark:bg-gray-800" />
                    </View>

                    {waitingForNetwork && (
                        <View className="mt-4 flex-row items-center justify-center gap-2">
                            <ActivityIndicator
                                size="small"
                                color="#64748b"
                            />

                            <Text className="text-center text-xs text-gray-500">
                                Waiting for internet connection...
                            </Text>
                        </View>
                    )}
                </View>
            );
        }

        // LOAD MORE ERROR

        if (loadMoreError && hasMorePosts) {
            return (
                <View className="w-full items-center gap-3 px-4 py-8">
                    <Text className="text-center text-xs text-gray-500 dark:text-gray-400">
                        Could not load more videos. Check your connection.
                    </Text>

                    <Pressable
                        onPress={() => {
                            setLoadMoreError(false);
                            loadMoreVideos();
                        }}
                        disabled={loadingMore}
                        className="rounded-lg bg-blue-600 px-5 py-2.5"
                    >
                        <Text className="font-semibold text-white">
                            Retry
                        </Text>
                    </Pressable>
                </View>
            );
        }

        // END OF VIDEO FEED

        if (!hasMorePosts && videos.length > 0) {
            return (
                <View className="w-full items-center px-4 pb-10 pt-5">
                    <Text className="text-center text-xs text-gray-500 dark:text-gray-400">
                        You have reached the end of the video feed.
                    </Text>

                    <Pressable
                        onPress={handleRefresh}
                        disabled={feedRefreshing || feedLoading}
                        className="mt-3 rounded-lg px-4 py-2"
                    >
                        <Text className="text-xs font-semibold text-blue-600">
                            {feedRefreshing
                                ? "Refreshing"
                                : "Refresh Videos"}
                        </Text>
                    </Pressable>
                </View>
            );
        }

        return null;
    };

    // --------------------------------------------------
    // VIDEO ITEM
    // --------------------------------------------------

    const renderVideoItem = ({ item: post, index }) => {
        return (
            <View className="w-full items-center">
                <PostCardVideo
                    {...videoCardProps(post)}
                />

                {/* PRODUCT BLOCK AFTER 10 VIDEOS */}

                {index === 9 && feedProducts?.length > 0 && (
                    <View className="w-full">
                        <ProductFeedBlock
                            products={feedProducts}
                        />
                    </View>
                )}
            </View>
        );
    };

    // --------------------------------------------------
    // INITIAL LOADING SKELETON
    // --------------------------------------------------

    if (feedLoading && !feedLoaded) {
        return <FeedSkeleton />;
    }

    // --------------------------------------------------
    // MAIN VIDEO FEED
    // --------------------------------------------------

    return (
        <View className="w-full flex-1 bg-white px-2 dark:bg-black">
            <FlatList
                data={videos || []}
                keyExtractor={(item, index) =>
                    String(item?.id ?? index)
                }
                renderItem={renderVideoItem}
                extraData={{
                    followedUserIds,
                    followIdsLoaded,
                    loading,
                    sending,
                }}
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingBottom: 30,
                }}
                showsVerticalScrollIndicator={false}
                onEndReached={loadMoreVideos}
                onEndReachedThreshold={0.7}
                refreshControl={
                    <RefreshControl
                        refreshing={!!feedRefreshing}
                        onRefresh={handleRefresh}
                        tintColor="#2563eb"
                        colors={["#2563eb"]}
                    />
                }
                ListEmptyComponent={renderNoVideos}
                ListFooterComponent={renderFeedEnd}
                removeClippedSubviews={false}
                initialNumToRender={3}
                maxToRenderPerBatch={3}
                windowSize={5}
            />
        </View>
    );
}

// ==================================================
// FEED SKELETON
// ==================================================

const FeedSkeleton = () => {
    return (
        <View className="min-h-screen w-full bg-white px-3 pt-5 dark:bg-black">
            {[1, 2, 3].map((item) => (
                <View
                    key={item}
                    className="mb-5 w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950"
                >
                    {/* USER HEADER */}

                    <View className="flex-row items-center gap-3 p-4">
                        <View className="h-11 w-11 rounded-full bg-gray-200 dark:bg-gray-700" />

                        <View className="flex-1 gap-2">
                            <View className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-700" />

                            <View className="h-2 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                        </View>

                        <View className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                    </View>

                    {/* CONTENT */}

                    <View className="gap-3 px-4 pb-4">
                        <View className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700" />

                        <View className="h-3 w-5/6 rounded bg-gray-200 dark:bg-gray-700" />

                        <View className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
                    </View>

                    {/* VIDEO */}

                    <View className="h-[320px] w-full bg-gray-200 dark:bg-gray-700" />

                    {/* ACTION BUTTONS */}

                    <View className="flex-row items-center justify-between p-4">
                        <View className="flex-row gap-3">
                            {[1, 2, 3].map((button) => (
                                <View
                                    key={button}
                                    className="h-8 w-14 rounded-lg bg-gray-200 dark:bg-gray-700"
                                />
                            ))}
                        </View>

                        <View className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                    </View>
                </View>
            ))}
        </View>
    );
};
