
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from "react-native";

import api from "../../Api/axios";
import Reels from "../reel/Reels";
import ProductFeedBlock from "./ProductFeedBlock";
import PostCard from "./PostCard";
import ReelFeedCard from "./ReelFeedCard";
import { useAuth } from "../../layout/AuthProvider";

export default function PostFeed({
    posts,
    setPosts,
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
    show,
    setShow,
    jobProfile,
    setJobProfile,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    handlePostCreated,
    handleReelCreated,
    reelUsers,
    setReelUsers,
    myReels,
    setMyReels,
    videoCount,
    handleVideoClick,
    reelLoading,
    error,
    fetchMyReel,
    fetchReels,
    commentsByPost,
    setCommentsByPost,
    openUserReels,
    setMessage,
    message,
    setSelectedReelIndex,
    selectedReelIndex,
    setSelectedUserIndex,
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
    video,
    setVideo,
    feedLoading,
    setFeedLoading,
    feedRefreshing,
    setFeedRefreshing,
    feedLoaded,
    setFeedLoaded,
    feedProducts,
    setFeedProducts,
    feedReels,
    setFeedReels,
    hasMorePosts,
    setHasMorePosts,
    loadingMore,
    setLoadingMore,
    loadMoreError,
    setLoadMoreError,
    waitingForNetwork,
    setWaitingForNetwork,
    feedSessionRef,
    nextCursorRef,
    hasMoreRef,
    loadingMoreRef,
    retryWhenOnlineRef,
    requestVersionRef,
    fetchFeed,
}) {
    const [followedUserIds, setFollowedUserIds] = useState([]);
    const [followIdsLoaded, setFollowIdsLoaded] = useState(false);

    const { authUser } = useAuth();

    const flatListRef = useRef(null);
    const loadingRequestRef = useRef(false);

    const normalPosts = (
        Array.isArray(posts) ? posts : []
    ).filter(
        (post) =>
            post?.feed_type !== "reel" &&
            post?.post_type !== "reel"
    );

    // --------------------------------------------------
    // LOAD FOLLOWING IDS
    // --------------------------------------------------

    useEffect(() => {
        let cancelled = false;

        const fetchFollowingIds = async () => {
            try {
                const response = await api.get(
                    "/api/following/ids",
                    {
                        withCredentials: true,
                    }
                );

                if (!cancelled) {
                    setFollowedUserIds(
                        (
                            response.data.following_ids || []
                        ).map(Number)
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
    // LOAD FEED REELS
    // --------------------------------------------------

    const loadFeedReels = useCallback(async () => {
        try {
            const response = await api.get("/api/reels-get");

            const data = response.data;

            const result = Array.isArray(data?.posts)
                ? data.posts
                : Array.isArray(data?.reels)
                    ? data.reels
                    : Array.isArray(data?.data)
                        ? data.data
                        : [];

            const eligibleReels = result.filter((reel) => {
                const isReel =
                    reel?.is_reel === true ||
                    reel?.is_reel === 1 ||
                    reel?.is_reel === "1" ||
                    reel?.feed_type === "reel" ||
                    reel?.post_type === "reel";

                return Boolean(reel?.id && isReel);
            });

            setFeedReels(eligibleReels);
        } catch (err) {
            console.error("Failed to load feed reels:", {
                message: err?.message,
                status: err?.response?.status,
                response: err?.response?.data,
            });
        }
    }, [setFeedReels]);

    useEffect(() => {
        loadFeedReels();
    }, [loadFeedReels]);

    // --------------------------------------------------
    // INITIAL FEED LOAD
    // --------------------------------------------------

    useEffect(() => {
        fetchFeed(false, false);
    }, [fetchFeed]);

    // --------------------------------------------------
    // MARK FEED REELS AS VIEWED
    // --------------------------------------------------

    const markReelFeedCardViewed = useCallback(
        async (reel) => {
            if (!reel?.id) return;

            try {
                await api.post(
                    `/api/feed/reels/${reel.id}/view`
                );
            } catch (err) {
                console.error(
                    "Failed to mark reel as viewed:",
                    err
                );
            }
        },
        []
    );

    // --------------------------------------------------
    // REFRESH FEED
    // --------------------------------------------------

    const handleFeedRefresh = useCallback(async () => {
        if (
            feedRefreshing ||
            feedLoading ||
            loadingMoreRef.current
        ) {
            return;
        }

        setFeedRefreshing(true);

        try {
            await fetchFeed(true, false);
            await loadFeedReels();

            flatListRef.current?.scrollToOffset({
                offset: 0,
                animated: true,
            });
        } finally {
            setFeedRefreshing(false);
        }
    }, [
        feedRefreshing,
        feedLoading,
        fetchFeed,
        loadFeedReels,
        setFeedRefreshing,
    ]);

    // --------------------------------------------------
    // PAGINATION
    // --------------------------------------------------

    const handleLoadMore = useCallback(async () => {
        if (
            loadingRequestRef.current ||
            loadingMoreRef.current ||
            !feedLoaded ||
            feedLoading ||
            feedRefreshing ||
            loadingMore ||
            waitingForNetwork ||
            loadMoreError ||
            !hasMorePosts ||
            normalPosts.length === 0
        ) {
            return;
        }

        loadingRequestRef.current = true;

        try {
            await fetchFeed(false, true);
        } catch (error) {
            console.error("Feed pagination error:", error);
        } finally {
            loadingRequestRef.current = false;
        }
    }, [
        feedLoaded,
        feedLoading,
        feedRefreshing,
        loadingMore,
        waitingForNetwork,
        loadMoreError,
        hasMorePosts,
        normalPosts.length,
        fetchFeed,
    ]);

    // --------------------------------------------------
    // RETRY
    // --------------------------------------------------

    const handleRetry = useCallback(() => {
        if (loadingRequestRef.current) return;

        setLoadMoreError(false);
        fetchFeed(false, true);
    }, [fetchFeed, setLoadMoreError]);

    // --------------------------------------------------
    // RENDER REELS
    // --------------------------------------------------

    const renderReels = () => (
        <Reels
            error={error}
            reelLoading={reelLoading}
            fetchReels={fetchReels}
            fetchMyReel={fetchMyReel}
            chats={chats}
            handlePostCreated={handlePostCreated}
            handleReelCreated={handleReelCreated}
            myReels={myReels}
            setMyReels={setMyReels}
            reelUsers={reelUsers}
            setReelUsers={setReelUsers}
            openUserReels={openUserReels}
            setSelectedReelIndex={setSelectedReelIndex}
            selectedReelIndex={selectedReelIndex}
            setSelectedUserIndex={setSelectedUserIndex}
            selectedUserIndex={selectedUserIndex}
            setMediaIndex={setMediaIndex}
            mediaIndex={mediaIndex}
            setProgress={setProgress}
            progress={progress}
            setMessage={setMessage}
            message={message}
            setReaction={setReaction}
            reaction={reaction}
            setShowOptions={setShowOptions}
            showOptions={showOptions}
            sending={sending}
            setSending={setSending}
            closeViewer={closeViewer}
            nextReel={nextReel}
            previousReel={previousReel}
            selectedReel={selectedReel}
            selectedUser={selectedUser}
            markReelViewed={markReelViewed}
            open={open}
            setOpen={setOpen}
            openReport={openReport}
            setOpenReport={setOpenReport}
            showImagePicker={showImagePicker}
            setShowImagePicker={setShowImagePicker}
            messageOpenShare={messageOpenShare}
            setMessageOpenShare={setMessageOpenShare}
            shares={shares}
            setShares={setShares}
        />
    );

    // --------------------------------------------------
    // FEED ITEM DATA
    // --------------------------------------------------

    const feedItems = normalPosts.map((post, index) => {
        const REEL_INTERVAL = 15;

        const reelIndex =
            Math.floor((index + 1) / REEL_INTERVAL) - 1;

        const reelToShow =
            (index + 1) % REEL_INTERVAL === 0
                ? feedReels[reelIndex] ?? null
                : null;

        const productBlock =
            index === 9 && feedProducts.length > 0
                ? feedProducts
                : null;

        return {
            type: "post",
            id: String(post.id),
            post,
            reelToShow,
            productBlock,
        };
    });

    // --------------------------------------------------
    // RENDER POST
    // --------------------------------------------------

    const renderPost = ({ item }) => (
        <View className="w-full mb-4">
            <PostCard
                followedUserIds={followedUserIds}
                setFollowedUserIds={setFollowedUserIds}
                followIdsLoaded={followIdsLoaded}
                post={item.post}
                setPosts={setPosts}
                video={video}
                setVideo={setVideo}
                image={image}
                setImage={setImage}
                showUsersPopup={showUsersPopup}
                setShowUsersPopup={setShowUsersPopup}
                newComment={newComment}
                setNewComment={setNewComment}
                showEmoji={showEmoji}
                setShowEmoji={setShowEmoji}
                emojiList={emojiList}
                setEmojiList={setEmojiList}
                commentsByPost={commentsByPost}
                setCommentsByPost={setCommentsByPost}
                postComments={postComments}
                setPostComments={setPostComments}
                reelUsers={reelUsers}
                openUserReels={openUserReels}
                loading={loading}
                setLoading={setLoading}
                messageOpen={messageOpen}
                setMessageOpen={setMessageOpen}
                chats={chats}
                setChats={setChats}
            />

            {item.reelToShow && (
                <View className="mt-3">
                    <ReelFeedCard
                        reel={item.reelToShow}
                        onImpression={markReelFeedCardViewed}
                        onClick={() =>
                            openUserReels(item.reelToShow)
                        }
                    />
                </View>
            )}

            {item.productBlock && (
                <View className="mt-3">
                    <ProductFeedBlock
                        products={item.productBlock}
                    />
                </View>
            )}
        </View>
    );

    // --------------------------------------------------
    // EMPTY FEED
    // --------------------------------------------------

    const ListEmptyComponent = () => {
        if (!feedLoaded || feedLoading) return null;

        return (
            <View className="items-center justify-center px-5 py-16">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                    No Feed Post Available
                </Text>

                <Text className="mt-2 text-xs text-gray-500 text-center">
                    Try refreshing to check for new posts.
                </Text>

                <TouchableOpacity
                    onPress={handleFeedRefresh}
                    disabled={feedRefreshing || feedLoading}
                    className="mt-4 rounded-lg bg-green-600 px-6 py-3"
                >
                    <Text className="font-semibold text-white">
                        {feedRefreshing
                            ? "Refreshing..."
                            : "Refresh Feed"}
                    </Text>
                </TouchableOpacity>
            </View>
        );
    };

    // --------------------------------------------------
    // FOOTER / PAGINATION STATUS
    // --------------------------------------------------

    const ListFooterComponent = () => {
        if (!feedLoaded) return null;

        if (loadingMore || waitingForNetwork) {
            return (
                <View className="items-center py-8">
                    <ActivityIndicator
                        size="large"
                        color="#16a34a"
                    />
                    <Text className="mt-3 text-sm text-gray-500">
                        {waitingForNetwork
                            ? "Waiting for network..."
                            : "Loading more posts..."}
                    </Text>
                </View>
            );
        }

        if (loadMoreError && hasMorePosts) {
            return (
                <View className="items-center px-5 py-8">
                    <Text className="text-center text-sm text-gray-600 dark:text-gray-300">
                        Could not load more posts. Check your connection.
                    </Text>

                    <TouchableOpacity
                        onPress={handleRetry}
                        disabled={loadingMore}
                        className="mt-3 rounded-lg bg-blue-600 px-5 py-2"
                    >
                        <Text className="font-semibold text-white">
                            Retry
                        </Text>
                    </TouchableOpacity>
                </View>
            );
        }

        if (!hasMorePosts && normalPosts.length > 0) {
            return (
                <View className="items-center px-4 py-6">
                    <Text className="text-sm text-gray-500">
                        You have reached the end of the feed.
                    </Text>

                    <TouchableOpacity
                        onPress={handleFeedRefresh}
                        disabled={feedRefreshing || feedLoading}
                        className="mt-3"
                    >
                        <Text className="font-semibold text-blue-600">
                            {feedRefreshing
                                ? "Refreshing..."
                                : "Refresh Feed"}
                        </Text>
                    </TouchableOpacity>
                </View>
            );
        }

        return null;
    };

    // --------------------------------------------------
    // INITIAL LOADING
    // --------------------------------------------------

    if (feedLoading && !feedLoaded) {
        return <FeedSkeleton />;
    }

    // --------------------------------------------------
    // MAIN MOBILE FEED
    // --------------------------------------------------

    return (
        <View className="flex-1 w-full bg-gray-50 dark:bg-black">
            <FlatList
                ref={flatListRef}
                data={feedItems}
                keyExtractor={(item) => item.id}
                renderItem={renderPost}
                ListHeaderComponent={
                    <View className="mb-3">
                        {renderReels()}
                    </View>
                }
                ListEmptyComponent={ListEmptyComponent}
                ListFooterComponent={ListFooterComponent}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.6}
                refreshControl={
                    <RefreshControl
                        refreshing={feedRefreshing}
                        onRefresh={handleFeedRefresh}
                        tintColor="#16a34a"
                        colors={["#16a34a"]}
                    />
                }
                showsVerticalScrollIndicator={false}
                contentContainerClassName="px-2 pt-2 pb-8"
                removeClippedSubviews={true}
                initialNumToRender={3}
                maxToRenderPerBatch={4}
                windowSize={7}
            />
        </View>
    );
}

// --------------------------------------------------
// FEED SKELETON
// --------------------------------------------------

const FeedSkeleton = () => {
    return (
        <View className="flex-1 bg-gray-50 dark:bg-black px-3 pt-4">
            {[1, 2, 3].map((item) => (
                <View
                    key={item}
                    className="mb-5 overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
                >
                    {/* HEADER */}
                    <View className="flex-row items-center p-4">
                        <View className="h-11 w-11 rounded-full bg-gray-200 dark:bg-gray-700" />

                        <View className="ml-3 flex-1">
                            <View className="h-3 w-32 rounded bg-gray-200 dark:bg-gray-700" />
                            <View className="mt-2 h-2 w-20 rounded bg-gray-200 dark:bg-gray-700" />
                        </View>

                        <View className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                    </View>

                    {/* DESCRIPTION */}
                    <View className="px-4 pb-4">
                        <View className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700" />
                        <View className="mt-2 h-3 w-5/6 rounded bg-gray-200 dark:bg-gray-700" />
                        <View className="mt-2 h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-700" />
                    </View>

                    {/* MEDIA */}
                    <View className="h-80 w-full bg-gray-200 dark:bg-gray-700" />

                    {/* ACTIONS */}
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
