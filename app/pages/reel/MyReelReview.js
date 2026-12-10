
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
  ScrollView,
  ActivityIndicator,
  StatusBar,
  useWindowDimensions,
} from "react-native";

import {
  Ionicons,
} from "@expo/vector-icons";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import api from "../../Api/axios";
import MyReelOptionPreview from "./MyReelOptionPreview";

// --------------------------------------------------
// Native video player
// --------------------------------------------------

function ReelVideoPlayer({
  uri,
  paused,
  onProgress,
  onEnded,
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.muted = true;
    instance.loop = false;
    instance.timeUpdateEventInterval = 0.1;
  });

  useEffect(() => {
    if (!player) return;

    if (paused) {
      player.pause();
    } else {
      player.play();
    }
  }, [player, paused]);

  useEffect(() => {
    if (!player) return;

    const timeSubscription = player.addListener(
      "timeUpdate",
      (event) => {
        const duration = player.duration;
        const currentTime =
          event.currentTime ?? player.currentTime;

        if (
          !duration ||
          !Number.isFinite(duration) ||
          !Number.isFinite(currentTime)
        ) {
          return;
        }

        onProgress?.(
          Math.min((currentTime / duration) * 100, 100)
        );
      }
    );

    const endSubscription = player.addListener(
      "playToEnd",
      () => {
        onEnded?.();
      }
    );

    return () => {
      timeSubscription.remove();
      endSubscription.remove();
    };
  }, [player, onProgress, onEnded]);

  return (
    <VideoView
      player={player}
      className="w-full h-full"
      contentFit="contain"
      nativeControls={false}
      allowsFullscreen={false}
      allowsPictureInPicture={false}
    />
  );
}

// --------------------------------------------------
// Main viewer
// --------------------------------------------------

export default function MyReelReview({
  myReels = [],
  selectedMyIndex,
  onPrevious,
  nextReel,
  myProgress,
  setMyProgress,
  onClose,

  reactionUsers = [],
  setReactionUsers,
  currentUser,
  myMediaIndex,
  setMyMediaIndex,
  chats,
  selectedReel,
  setReaction,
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
  onReelDeleted,
}) {
  const { width, height } = useWindowDimensions();

  const [createdTime, setCreatedTime] = useState("");
  const [showReactionUsers, setShowReactionUsers] = useState(false);
  const [loadingReactionUsers, setLoadingReactionUsers] = useState(false);

  const [viewUsers, setViewUsers] = useState([]);
  const [showViewUsers, setShowViewUsers] = useState(false);
  const [loadingViewUsers, setLoadingViewUsers] = useState(false);

  const [showFullDescription, setShowFullDescription] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [mediaReady, setMediaReady] = useState(true);

  const timerRef = useRef(null);
  const timerStartRef = useRef(null);
  const elapsedBeforePauseRef = useRef(0);

  const openRef = useRef(false);
  const reactionRef = useRef(false);
  const viewRef = useRef(false);

  const reel = myReels?.[selectedMyIndex] || null;

  useEffect(() => {
    openRef.current = Boolean(open);
  }, [open]);

  useEffect(() => {
    reactionRef.current = showReactionUsers;
  }, [showReactionUsers]);

  useEffect(() => {
    viewRef.current = showViewUsers;
  }, [showViewUsers]);

  // --------------------------------------------------
  // Flatten reels into individual status items
  // --------------------------------------------------

  const allUserReels = useMemo(() => {
    if (!Array.isArray(myReels)) {
      return [];
    }

    if (
      Array.isArray(
        myReels?.[selectedMyIndex]?.reels
      )
    ) {
      return myReels[selectedMyIndex].reels;
    }

    return myReels;
  }, [myReels, selectedMyIndex]);

  const reelItems = useMemo(() => {
    const items = [];

    if (!Array.isArray(allUserReels)) {
      return items;
    }

    allUserReels
      .slice()
      .sort(
        (a, b) =>
          new Date(a.created_at || 0) -
          new Date(b.created_at || 0)
      )
      .forEach((reelItem) => {
        // Text status
        if (
          typeof reelItem.content === "string" &&
          reelItem.content.trim()
        ) {
          items.push({
            type: "content",
            id: `content-${reelItem.id}`,
            content: reelItem.content,
            reelId: reelItem.id,
            created_at: reelItem.created_at,
            background_color: reelItem.background_color,
            font: reelItem.font,
          });
        }

        // Image and video media
        if (Array.isArray(reelItem.media)) {
          reelItem.media
            .slice()
            .sort(
              (a, b) =>
                Number(a.order || 0) -
                Number(b.order || 0)
            )
            .forEach((mediaItem) => {
              const mediaType =
                mediaItem.type ||
                mediaItem.media_type ||
                (mediaItem.mime_type?.startsWith("video/")
                  ? "video"
                  : "image");

              items.push({
                ...mediaItem,
                type: mediaType,
                reelId: reelItem.id,
                created_at: reelItem.created_at,
                url:
                  mediaItem.url ||
                  mediaItem.path ||
                  mediaItem.media_url,
              });
            });
        }

        // Legacy video field
        if (
          reelItem.video &&
          !Array.isArray(reelItem.media)
        ) {
          items.push({
            type: "video",
            id: `video-${reelItem.id}`,
            reelId: reelItem.id,
            url:
              typeof reelItem.video === "string"
                ? reelItem.video
                : reelItem.video.url,
            created_at: reelItem.created_at,
          });
        }
      });

    return items;
  }, [allUserReels]);

  const isGroupedReels = useMemo(
    () =>
      Array.isArray(myReels) &&
      myReels.some((item) => Array.isArray(item?.reels)),
    [myReels]
  );

  const currentItem = reelItems[myMediaIndex] || null;

  // --------------------------------------------------
  // Progress and media loading
  // --------------------------------------------------

  const isProgressPaused =
    Boolean(open) ||
    showReactionUsers ||
    showViewUsers ||
    messageOpenShare ||
    openReport;

  const getContentDuration = (text) => {
    if (!text) return 5;

    const length = text.trim().length;
    const seconds = Math.ceil(length / 15);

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

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setMyProgress(0);
    elapsedBeforePauseRef.current = 0;
    timerStartRef.current = null;

    setShowFullDescription(false);

    if (isUsersModalOpen || !currentItem) {
      setMediaReady(false);
      return;
    }

    if (
      currentItem.type === "content" ||
      currentItem.type === "video"
    ) {
      setMediaReady(true);
      return;
    }

    if (currentItem.type === "image") {
      setMediaReady(false);
      return;
    }

    setMediaReady(true);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    currentItem?.id,
    currentItem?.type,
    currentItem?.url,
    myMediaIndex,
    isUsersModalOpen,
  ]);

  const handleNextMedia = useCallback(() => {
    if (isUsersModalOpen) return;

    if (!reelItems.length) {
      onClose?.();
      return;
    }

    const nextIndex = myMediaIndex + 1;

    if (nextIndex < reelItems.length) {
      setMyProgress(0);
      setMyMediaIndex(nextIndex);
      return;
    }

    if (!isGroupedReels) {
      setMyProgress(100);
      onClose?.();
      return;
    }

    const hasNextUser =
      selectedMyIndex < myReels.length - 1;

    if (hasNextUser) {
      setMyProgress(0);
      setMyMediaIndex(0);
      nextReel?.();
      return;
    }

    setMyProgress(100);
    onClose?.();
  }, [
    isUsersModalOpen,
    reelItems.length,
    myMediaIndex,
    isGroupedReels,
    selectedMyIndex,
    myReels.length,
    nextReel,
    onClose,
    setMyMediaIndex,
    setMyProgress,
  ]);

  useEffect(() => {
    if (!currentItem || isUsersModalOpen) return;

    if (currentItem.type === "video") return;

    if (isProgressPaused || !mediaReady) return;

    const duration = currentItemDuration || 5;

    timerStartRef.current = Date.now();

    timerRef.current = setInterval(() => {
      const shouldPause =
        reactionRef.current ||
        viewRef.current ||
        openRef.current;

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

      setMyProgress(percent);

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
    myMediaIndex,
    currentItem?.id,
    currentItem?.type,
    currentItemDuration,
    mediaReady,
    isProgressPaused,
    isUsersModalOpen,
    handleNextMedia,
    setMyProgress,
  ]);

  // --------------------------------------------------
  // Created time
  // --------------------------------------------------

  useEffect(() => {
    if (!reel?.created_at) {
      setCreatedTime("");
      return;
    }

    const updateCreatedTime = () => {
      const created = new Date(reel.created_at).getTime();

      if (Number.isNaN(created)) {
        setCreatedTime("");
        return;
      }

      const difference = Math.max(0, Date.now() - created);
      const totalSeconds = Math.floor(difference / 1000);

      if (totalSeconds < 60) {
        setCreatedTime(`${totalSeconds}s`);
        return;
      }

      const totalMinutes = Math.floor(totalSeconds / 60);

      if (totalMinutes < 60) {
        setCreatedTime(`${totalMinutes}m`);
        return;
      }

      const totalHours = Math.floor(totalMinutes / 60);
      setCreatedTime(`${totalHours}h`);
    };

    updateCreatedTime();

    const interval = setInterval(updateCreatedTime, 1000);

    return () => clearInterval(interval);
  }, [reel?.created_at]);

  useEffect(() => {
    setReaction?.(selectedReel?.user_reaction || "");
  }, [selectedReel?.id, setReaction]);

  // --------------------------------------------------
  // Previous and next
  // --------------------------------------------------

  const handlePreviousReel = () => {
    if (myMediaIndex > 0) {
      setMyProgress(0);
      setMyMediaIndex(myMediaIndex - 1);
      return;
    }

    onPrevious?.();
  };

  const handleVideoProgress = useCallback(
    (percent) => {
      if (isUsersModalOpen) return;
      setMyProgress(percent);
    },
    [isUsersModalOpen, setMyProgress]
  );

  const handleVideoEnded = useCallback(() => {
    setMyProgress(100);
    handleNextMedia();
  }, [handleNextMedia, setMyProgress]);

  // --------------------------------------------------
  // Reaction and view users
  // --------------------------------------------------

  const fetchReactionUsers = async () => {
    if (!reel?.id) return;

    setIsUsersModalOpen(true);
    setShowReactionUsers(true);
    setShowViewUsers(false);
    setLoadingReactionUsers(true);

    try {
      const response = await api.get(
        `/api/reels/${reel.id}/reactions`
      );

      setReactionUsers?.(response.data?.users || []);
    } catch (error) {
      console.error("REACTION USERS ERROR:", error);
    } finally {
      setLoadingReactionUsers(false);
    }
  };

  const fetchViewUsers = async () => {
    if (!reel?.id) return;

    setIsUsersModalOpen(true);
    setShowViewUsers(true);
    setShowReactionUsers(false);
    setLoadingViewUsers(true);

    try {
      const response = await api.get(
        `/api/reels/${reel.id}/views`
      );

      setViewUsers(response.data?.users || []);
    } catch (error) {
      console.error("VIEW USERS ERROR:", error);
    } finally {
      setLoadingViewUsers(false);
    }
  };

  const closeUserLists = () => {
    setShowReactionUsers(false);
    setShowViewUsers(false);
    setIsUsersModalOpen(false);
  };

  if (!reel) {
    return null;
  }

  // --------------------------------------------------
  // Description
  // --------------------------------------------------

  const description =
    typeof currentItem?.description === "object"
      ? currentItem?.description?.content
      : currentItem?.description;

  const isLongDescription =
    Boolean(description && description.length > 80);

  const displayedDescription =
    isLongDescription && !showFullDescription
      ? description.slice(0, 80) + "..."
      : description;

  const firstName =
    reel.user?.first_name ||
    currentUser?.first_name ||
    "You";

  const initial =
    reel.user?.initial ||
    currentUser?.initial ||
    "?";

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <View
      className="flex-1 bg-black"
      style={{ width, height }}
    >
      <StatusBar hidden />

      <View className="flex-1 bg-black overflow-hidden">
        {/* Progress bars */}
        <View className="absolute top-3 left-3 right-3 z-50 flex-row gap-1">
          {reelItems.map((item, index) => {
            let progress = 0;

            if (index < myMediaIndex) {
              progress = 100;
            } else if (index === myMediaIndex) {
              progress = myProgress;
            }

            return (
              <View
                key={`${item.reelId}-${item.id}`}
                className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
              >
                <View
                  className="h-full bg-white rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </View>
            );
          })}
        </View>

        {/* Header */}
        <View className="absolute top-7 left-0 right-0 z-50 px-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1">
            <View className="w-10 h-10 rounded-full bg-blue-600 border border-white items-center justify-center">
              <Text className="text-white font-bold">
                {initial}
              </Text>
            </View>

            <View className="flex-1">
              <Text className="text-white font-semibold">
                {firstName}
              </Text>

              <Text className="text-white/70 text-[11px]">
                {createdTime}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <MyReelOptionPreview
              post={reel}
              currentItem={currentItem}
              chats={chats}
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
              onReelDeleted={onReelDeleted}
            />

            <Pressable
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-black/50 items-center justify-center"
            >
              <Ionicons
                name="close"
                size={24}
                color="#ffffff"
              />
            </Pressable>
          </View>
        </View>

        {/* Previous navigation */}
        {(myMediaIndex > 0 || selectedMyIndex > 0) && (
          <Pressable
            onPress={handlePreviousReel}
            className="absolute left-2 top-1/2 z-40 w-10 h-10 rounded-full bg-black/40 items-center justify-center"
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color="#ffffff"
            />
          </Pressable>
        )}

        {/* Next navigation */}
        {(
          myMediaIndex < reelItems.length - 1 ||
          selectedMyIndex < myReels.length - 1
        ) && (
          <Pressable
            onPress={handleNextMedia}
            className="absolute right-2 top-1/2 z-40 w-10 h-10 rounded-full bg-black/40 items-center justify-center"
          >
            <Ionicons
              name="chevron-forward"
              size={24}
              color="#ffffff"
            />
          </Pressable>
        )}

        {/* Main media */}
        <View className="absolute inset-0 bg-black items-center justify-center">
          {currentItem?.type === "image" && (
            <Image
              key={`${currentItem.reelId}-${currentItem.id}`}
              source={{ uri: currentItem.url }}
              className="w-full h-full"
              resizeMode="contain"
              onLoad={() => setMediaReady(true)}
              onError={() => setMediaReady(true)}
            />
          )}

          {currentItem?.type === "video" && currentItem.url && (
            <ReelVideoPlayer
              key={`${reel.id}-${currentItem.id}`}
              uri={currentItem.url}
              paused={isProgressPaused || isUsersModalOpen}
              onProgress={handleVideoProgress}
              onEnded={handleVideoEnded}
            />
          )}

          {currentItem?.type === "content" && (
            <View
              className="absolute inset-0 items-center justify-center px-5"
              style={{
                backgroundColor:
                  currentItem.background_color ||
                  "#3730a3",
              }}
            >
              <Text
                className="text-xl font-semibold text-white text-center"
                style={{
                  fontFamily: currentItem.font || undefined,
                }}
              >
                {currentItem.content}
              </Text>
            </View>
          )}

          {!currentItem && (
            <View className="items-center">
              <Text className="text-white">
                No status available
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        {(currentItem?.type === "image" ||
          currentItem?.type === "video") &&
          Boolean(description) && (
            <View className="absolute bottom-24 left-4 right-4 z-30">
              <Text className="text-white text-sm leading-6">
                {displayedDescription}
              </Text>

              {isLongDescription && (
                <Pressable
                  onPress={() =>
                    setShowFullDescription(!showFullDescription)
                  }
                  className="mt-1 self-start"
                >
                  <Text className="font-semibold text-green-400">
                    {showFullDescription
                      ? "Read less"
                      : "Read more"}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

        {/* Reaction and views */}
        <View className="absolute bottom-5 left-4 right-4 z-30 flex-row items-center justify-end gap-3">
          <Pressable
            onPress={fetchReactionUsers}
            className={`w-12 h-10 rounded-full items-center justify-center ${
              reel?.reactions_count
                ? "bg-green-500"
                : "bg-black/60"
            }`}
          >
            <Ionicons
              name="heart"
              size={21}
              color="#ffffff"
            />

            <Text className="absolute right-1 top-0.5 text-white text-[10px]">
              {reel?.reactions_count || 0}
            </Text>
          </Pressable>

          <Pressable
            onPress={fetchViewUsers}
            className="flex-row items-center gap-2 px-3 h-10 rounded-full bg-black/60"
          >
            <Ionicons
              name="eye-outline"
              size={21}
              color="#ffffff"
            />

            <Text className="text-sm text-white">
              {reel.views_count || 0}
            </Text>
          </Pressable>
        </View>

        {/* Reaction users */}
        {showReactionUsers && (
          <View className="absolute inset-0 z-[100] bg-black/70 justify-end">
            <View className="max-h-[60%] rounded-t-3xl bg-white dark:bg-gray-900 p-4">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="font-semibold text-lg text-gray-900 dark:text-white">
                  Reactions
                </Text>

                <Pressable
                  onPress={closeUserLists}
                  className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color="#9ca3af"
                  />
                </Pressable>
              </View>

              {loadingReactionUsers ? (
                <View className="py-8 items-center">
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text className="mt-2 text-gray-500">
                    Loading reactions...
                  </Text>
                </View>
              ) : reactionUsers.length === 0 ? (
                <Text className="py-8 text-center text-gray-500">
                  No reactions yet
                </Text>
              ) : (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: 20 }}
                >
                  {reactionUsers.map((user) => (
                    <View
                      key={user.id}
                      className="flex-row items-center gap-3 py-2"
                    >
                      <View className="w-10 h-10 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold">
                          {user.initial ||
                            user.first_name?.charAt(0) ||
                            "?"}
                        </Text>
                      </View>

                      <Text className="text-gray-900 dark:text-white">
                        {user.first_name}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        )}

        {/* View users */}
        {showViewUsers && (
          <View className="absolute inset-0 z-[100] bg-black/70 justify-end">
            <View className="max-h-[60%] rounded-t-3xl bg-white dark:bg-gray-900 p-4">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="font-semibold text-lg text-gray-900 dark:text-white">
                  Viewed by
                </Text>

                <Pressable
                  onPress={closeUserLists}
                  className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color="#9ca3af"
                  />
                </Pressable>
              </View>

              {loadingViewUsers ? (
                <View className="py-8 items-center">
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text className="mt-2 text-gray-500">
                    Loading views...
                  </Text>
                </View>
              ) : viewUsers.length === 0 ? (
                <Text className="py-8 text-center text-gray-500">
                  No views yet
                </Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    gap: 16,
                    paddingBottom: 16,
                  }}
                >
                  {viewUsers.map((user) => (
                    <View
                      key={user.id}
                      className="items-center gap-1"
                    >
                      <View className="w-12 h-12 rounded-full bg-blue-600 border-2 border-white items-center justify-center">
                        <Text className="text-white font-bold">
                          {user.initial ||
                            user.first_name?.charAt(0) ||
                            "?"}
                        </Text>
                      </View>

                      <Text
                        numberOfLines={1}
                        className="text-xs text-gray-900 dark:text-white max-w-16"
                      >
                        {user.first_name}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
