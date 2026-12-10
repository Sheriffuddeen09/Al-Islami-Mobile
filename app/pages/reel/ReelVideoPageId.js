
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
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
  PanResponder,
  useWindowDimensions,
} from "react-native";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import api from "../../Api/axios";
import PostComment from "../post/PostComment";
import PostOptions from "../post/PostOption";
import PostOptionsId from "../post/PostOptionId";
import { useAuth } from "../../layout/AuthProvider";
import { PostCommentInput } from "../post/PostCommentInput";

// Replace the web URL with your deployed URL or mobile-reachable API URL.
const getApiOrigin = () => {
  const baseURL = api.defaults?.baseURL || "http://127.0.0.1:8000/api";
  return baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");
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

const formatTime = (seconds = 0) => {
  if (!Number.isFinite(seconds)) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

/**
 * Separate component so the video player is recreated
 * whenever the selected video changes.
 */
function ReelVideoSurface({
  uri,
  onPlayerReady,
  onPlay,
  onPause,
  onTimeUpdate,
  onDuration,
  onVideoEnd,
  onLoadError,
  isMuted,
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.muted = false;
    instance.timeUpdateEventInterval = 0.25;
    instance.play();
  });

  useEffect(() => {
    onPlayerReady?.(player);

    const timeSubscription = player.addListener(
      "timeUpdate",
      (event) => {
        onTimeUpdate?.(event.currentTime ?? player.currentTime ?? 0);
      }
    );

    const statusSubscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          onDuration?.(player.duration || 0);
        }

        if (event.status === "error") {
          onLoadError?.();
        }
      }
    );

    const endSubscription = player.addListener(
      "playToEnd",
      () => {
        onVideoEnd?.();
      }
    );

    const playingSubscription = player.addListener(
      "playingChange",
      (event) => {
        if (event.isPlaying) {
          onPlay?.();
        } else {
          onPause?.();
        }
      }
    );

    return () => {
      timeSubscription.remove();
      statusSubscription.remove();
      endSubscription.remove();
      playingSubscription.remove();
      onPlayerReady?.(null);
    };
  }, [
    player,
    onPlayerReady,
    onPlay,
    onPause,
    onTimeUpdate,
    onDuration,
    onVideoEnd,
    onLoadError,
  ]);

  useEffect(() => {
    player.muted = isMuted;
  }, [isMuted, player]);

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      contentFit="contain"
      nativeControls={false}
      allowsFullscreen={false}
      allowsPictureInPicture
    />
  );
}

export default function ReelVideoPageId({
  image,
  postComments,
  setPostComments,
  showUsersPopup,
  setShowUsersPopup,
  loadingComment,
  showEmoji,
  setShowEmoji,
  emojiList,
  newComment,
  setNewComment,
  setImage,
  chats = [],
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
  onOpenProfile,
  shareBaseUrl,
}) {
  const { user: currentUser } = useAuth();
  const { width, height } = useWindowDimensions();

  // The parent screen should pass the reel ID as a prop
  // if it is not already available from React Navigation.
  const [reelId, setReelId] = useState(null);

  const [reels, setReels] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [videoError, setVideoError] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);

  const [notifyNext, setNotifyNext] = useState(false);
  const [allowAutoNext, setAllowAutoNext] = useState(true);

  const [counts, setCounts] = useState({});
  const [myReaction, setMyReaction] = useState(null);
  const [usersPreview, setUsersPreview] = useState([]);

  const [loading, setLoading] = useState(false);
  const [reactionLoading, setReactionLoading] = useState(false);

  const [showMore, setShowMore] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showCommentPop, setShowCommentPop] = useState(false);
  const [shares, setShares] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);

  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);

  const [showOverlay, setShowOverlay] = useState(true);

  const playerRef = useRef(null);
  const commentInputRef = useRef(null);
  const overlayTimeoutRef = useRef(null);
  const autoNextTimeoutRef = useRef(null);
  const viewedRef = useRef(false);
  const autoNextUsedRef = useRef(false);

  const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

  // ------------------------------------------------------------------
  // LOAD REELS
  // ------------------------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchVideos = async () => {
      setLoadingVideos(true);

      try {
        const response = await api.get("/api/reels-get");
        const data = response.data?.posts;

        if (!mounted || !Array.isArray(data)) return;

        setReels(data);

        // The original component used useParams().
        // In React Native, pass the ID through the screen route params.
        if (reelId) {
          const index = data.findIndex(
            (item) => item.id === Number(reelId)
          );

          setCurrentIndex(index >= 0 ? index : 0);
        }
      } catch (error) {
        console.error(
          "Failed to load reels:",
          error.response?.data || error
        );

        Alert.alert("Error", "Unable to load videos.");
      } finally {
        if (mounted) {
          setLoadingVideos(false);
        }
      }
    };

    fetchVideos();

    return () => {
      mounted = false;
    };
  }, [reelId]);

  const currentPost = reels[currentIndex];

  const currentMedia = useMemo(() => {
    return currentPost?.media?.find(
      (item) => item.type === "video"
    );
  }, [currentPost]);

  const videoUrl = resolveMediaUrl(currentMedia?.url);

  // ------------------------------------------------------------------
  // VIDEO PLAYER
  // ------------------------------------------------------------------

  const handlePlayerReady = useCallback((player) => {
    playerRef.current = player;
  }, []);

  const handleTimeUpdate = useCallback((time) => {
    if (!isSeeking) {
      setCurrentTime(time);
    }
  }, [isSeeking]);

  const handleDuration = useCallback((value) => {
    setDuration(value || 0);
  }, []);

  const handleVideoPlay = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const handleVideoPause = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleVideoError = useCallback(() => {
    setVideoError(true);
  }, []);

  const handleVideoEnd = useCallback(() => {
    if (!allowAutoNext || autoNextUsedRef.current) return;

    if (currentIndex < reels.length - 1) {
      setNotifyNext(true);

      autoNextTimeoutRef.current = setTimeout(() => {
        setNotifyNext(false);
        autoNextUsedRef.current = true;
        setAllowAutoNext(false);
        setCurrentIndex((index) => index + 1);
      }, 2000);
    }
  }, [allowAutoNext, currentIndex, reels.length]);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setVideoError(false);
    setShowMore(false);
    setNotifyNext(false);
    viewedRef.current = false;
  }, [currentIndex]);

  useEffect(() => {
    return () => {
      if (overlayTimeoutRef.current) {
        clearTimeout(overlayTimeoutRef.current);
      }

      if (autoNextTimeoutRef.current) {
        clearTimeout(autoNextTimeoutRef.current);
      }
    };
  }, []);

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;

    if (player.playing) {
      player.pause();
    } else {
      player.play();
    }
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player) return;

    const nextMuted = !player.muted;
    player.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const seekVideo = (value) => {
    const player = playerRef.current;
    if (!player) return;

    player.currentTime = value;
    setCurrentTime(value);
    setIsSeeking(false);
  };

  const cancelAutoNext = () => {
    if (autoNextTimeoutRef.current) {
      clearTimeout(autoNextTimeoutRef.current);
      autoNextTimeoutRef.current = null;
    }

    setNotifyNext(false);
  };

  // ------------------------------------------------------------------
  // NEXT / PREVIOUS AND SWIPING
  // ------------------------------------------------------------------

  const handleNext = useCallback(() => {
    if (currentIndex < reels.length - 1) {
      setCurrentIndex((index) => index + 1);
    }
  }, [currentIndex, reels.length]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((index) => index - 1);
    }
  }, [currentIndex]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => {
          return (
            Math.abs(gesture.dy) > 15 &&
            Math.abs(gesture.dy) > Math.abs(gesture.dx)
          );
        },

        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -50) {
            handleNext();
          } else if (gesture.dy > 50) {
            handlePrev();
          }
        },
      }),
    [handleNext, handlePrev]
  );

  // ------------------------------------------------------------------
  // VIDEO VIEW TRACKING
  // ------------------------------------------------------------------

  const onPlay = async () => {
    if (!currentPost?.id || viewedRef.current) return;

    viewedRef.current = true;

    try {
      await api.post(`/api/post/${currentPost.id}/view`);
    } catch (error) {
      console.error(
        "Unable to record video view:",
        error.response?.data || error
      );
    }
  };

  // ------------------------------------------------------------------
  // REACTIONS
  // ------------------------------------------------------------------

  useEffect(() => {
    if (!currentPost) {
      setCounts({});
      setMyReaction(null);
      setUsersPreview([]);
      return;
    }

    setCounts(currentPost.reaction_counts || {});
    setMyReaction(currentPost.my_reaction || null);
    setUsersPreview(
      currentPost.reacted_users?.slice(0, 6) || []
    );
  }, [currentPost]);

  useEffect(() => {
    if (!currentPost?.id) return;

    let active = true;

    const fetchReactions = async () => {
      try {
        const response = await api.get(
          `/api/post/${currentPost.id}/reactions`
        );

        if (!active) return;

        setCounts(response.data?.counts || {});
        setUsersPreview(
          response.data?.users?.slice(0, 6) || []
        );
        setMyReaction(response.data?.my_reaction || null);
      } catch (error) {
        console.error(
          "Unable to load reactions:",
          error.response?.data || error
        );
      }
    };

    fetchReactions();

    return () => {
      active = false;
    };
  }, [currentPost?.id]);

  const toggleReaction = async (emoji) => {
    if (!currentPost?.id) return;

    if (!currentUser) {
      Alert.alert("Login required", "Please log in to react.");
      return;
    }

    if (reactionLoading) return;

    setReactionLoading(true);

    try {
      if (myReaction === emoji) {
        setMyReaction(null);

        setCounts((previous) => {
          const copy = { ...previous };
          copy[emoji] = Number(copy[emoji] || 0) - 1;

          if (copy[emoji] <= 0) {
            delete copy[emoji];
          }

          return copy;
        });

        setUsersPreview((previous) =>
          previous.filter((item) => item.id !== currentUser.id)
        );

        await api.delete(
          `/api/post/${currentPost.id}/reaction`
        );

        return;
      }

      setCounts((previous) => {
        const copy = { ...previous };

        if (myReaction) {
          copy[myReaction] =
            Number(copy[myReaction] || 1) - 1;

          if (copy[myReaction] <= 0) {
            delete copy[myReaction];
          }
        }

        copy[emoji] = Number(copy[emoji] || 0) + 1;

        return copy;
      });

      setMyReaction(emoji);

      const response = await api.post(
        `/api/post/${currentPost.id}/reaction`,
        { emoji }
      );

      if (response.data?.counts) {
        setCounts(response.data.counts);
      }

      if (response.data?.users) {
        setUsersPreview(response.data.users.slice(0, 6));
      }

      if (response.data?.my_reaction) {
        setMyReaction(response.data.my_reaction);
      }
    } catch (error) {
      Alert.alert("Error", "Unable to update reaction.");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const othersCount = usersPreview.filter(
    (item) => item.id !== currentUser?.id
  ).length;

  const me = usersPreview.find(
    (item) => item.id === currentUser?.id
  );

  // ------------------------------------------------------------------
  // COMMENTS
  // ------------------------------------------------------------------

  const focusCommentInput = () => {
    setTimeout(() => {
      commentInputRef.current?.focus?.();
    }, 100);
  };

  const handleCommentPop = () => {
    setShowCommentPop((previous) => !previous);
    focusCommentInput();
  };

  const addReplyToComment = (comments, parentId, reply) => {
    return comments.map((comment) => {
      if (comment.id === parentId) {
        return {
          ...comment,
          replies: [...(comment.replies || []), reply],
        };
      }

      if (comment.replies?.length) {
        return {
          ...comment,
          replies: addReplyToComment(
            comment.replies,
            parentId,
            reply
          ),
        };
      }

      return comment;
    });
  };

  const postComment = async (
    emoji = null,
    imageFile = null,
    parentId = null
  ) => {
    if (!currentPost?.id) return;

    if (!newComment.trim() && !emoji && !imageFile) {
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      if (emoji) {
        formData.append("body", emoji);
      } else if (newComment.trim()) {
        formData.append("body", newComment.trim());
      }

      // Expo ImagePicker returns an asset object, not a browser File.
      if (imageFile?.uri) {
        formData.append("image", {
          uri: imageFile.uri,
          name: imageFile.fileName || imageFile.name || "comment-image.jpg",
          type: imageFile.mimeType || imageFile.type || "image/jpeg",
        });
      }

      const response = await api.post(
        `/api/posts/${currentPost.id}/comments`,
        formData
      );

      setPostComments((previous) =>
        parentId
          ? addReplyToComment(
              previous,
              parentId,
              response.data.comment
            )
          : [response.data.comment, ...previous]
      );

      setNewComment("");
      setImage(null);
      setShowEmoji(false);
    } catch (error) {
      console.error(
        "Comment error:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to post your comment.");
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------------
  // SHARING
  // ------------------------------------------------------------------

  const shareUrl = currentPost?.id
    ? `${shareBaseUrl || getApiOrigin()}/post/${currentPost.id}`
    : "";

  const handleShare = async (platform) => {
    if (!currentPost?.id) return;

    const encodedUrl = encodeURIComponent(shareUrl);

    const shareLinks = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      whatsapp: `https://wa.me/?text=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}`,
    };

    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Clipboard.setStringAsync(shareUrl);
        Alert.alert("Copied", "Link copied to clipboard.");
      }

      await api.post(`/api/post/${currentPost.id}/share`);
    } catch (error) {
      console.error(
        "Share error:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to share this post.");
    }
  };

  const shareToChat = async (chatId) => {
    if (!currentPost?.id) return;

    // Corrected the original api.currentPost typo to api.post.
    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      body: shareUrl,
    });

    await api.post(`/api/post/${currentPost.id}/share`);
  };

  const sendToSelectedChats = async () => {
    if (!selectedChats.length || sending) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);

      Alert.alert("Sent", "Your video link was shared.");
    } catch (error) {
      console.error(
        "Chat share error:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to share to all selected chats.");
    } finally {
      setSending(false);
    }
  };

  // ------------------------------------------------------------------
  // CONTENT
  // ------------------------------------------------------------------

  const text = currentPost?.content || "";

  const shortText =
    text.length > 200
      ? `${text.substring(0, 200)}.....`
      : text;

  const author = currentPost?.user;
  const authorName = author?.name || "Unknown";

  const openProfile = (userId) => {
    if (userId) {
      onOpenProfile?.(userId);
    }
  };

  const showOverlayTemporarily = () => {
    setShowOverlay(true);

    if (overlayTimeoutRef.current) {
      clearTimeout(overlayTimeoutRef.current);
    }

    overlayTimeoutRef.current = setTimeout(() => {
      setShowOverlay(false);
    }, 5000);
  };

  // ------------------------------------------------------------------
  // COMMENT SCREEN
  // ------------------------------------------------------------------

  const renderCommentScreen = () => (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
        <Pressable
          onPress={() => openProfile(author?.id)}
          className="flex-row items-center flex-1"
        >
          <View className="w-12 h-12 rounded-full bg-black items-center justify-center">
            <Text className="text-white text-xl font-bold">
              {authorName.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View className="ml-3 flex-1">
            <Text className="font-bold text-black">
              {authorName}
            </Text>

            <Text className="text-xs text-gray-500">
              {currentPost?.created_at || ""}
            </Text>
          </View>
        </Pressable>

        <View className="flex-row items-center gap-3">
          <PostOptions post={currentPost} chats={chats} />

          <Pressable
            onPress={handleCommentPop}
            className="w-10 h-10 rounded-full bg-gray-200 items-center justify-center"
          >
            <Ionicons name="close" size={25} color="#111827" />
          </Pressable>
        </View>
      </View>

      {text ? (
        <View className="p-4">
          <Text className="text-black text-sm">
            {showMore ? text : shortText}

            {text.length > 200 && (
              <Text
                className="text-blue-600 font-semibold"
                onPress={() => setShowMore((value) => !value)}
              >
                {showMore ? " Show less" : " See more"}
              </Text>
            )}
          </Text>
        </View>
      ) : null}

      <View className="mx-4 mt-2 border-t border-gray-200 py-3 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <Text className="text-sm">
            {Object.keys(counts).join(" ")}
          </Text>

          {total > 0 && (
            <Pressable
              onPress={() => setShowUsersPopup(true)}
              className="ml-2"
            >
              <Text className="text-xs text-gray-600">
                {me ? "You" : ""}
                {me && othersCount > 0 ? " and " : ""}
                {othersCount > 0
                  ? `${othersCount} other${othersCount > 1 ? "s" : ""}`
                  : ""}
              </Text>
            </Pressable>
          )}
        </View>

        <View className="flex-row items-center gap-3">
          <Text className="text-gray-700 text-xs">
            {currentPost?.comments_count || 0}{" "}
            <Ionicons name="chatbubble-outline" size={13} />
          </Text>

          <Text className="text-gray-700 text-xs">
            {currentPost?.shares_count || 0}{" "}
            <Ionicons name="share-social-outline" size={13} />
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-around py-3 border-b border-gray-200">
        <View>
          <Pressable
            onPress={() => setShowReactions((value) => !value)}
            className="flex-row items-center gap-2"
          >
            <Ionicons
              name="thumbs-up"
              size={21}
              color={myReaction ? "#2563eb" : "#4b5563"}
            />

            <Text className="text-gray-700 font-semibold">
              Like
            </Text>
          </Pressable>

          {showReactions && (
            <View className="absolute bottom-10 left-0 bg-white rounded-full p-2 flex-row gap-2 shadow-lg z-20">
              {reactionList.map((emoji) => (
                <Pressable
                  key={emoji}
                  disabled={reactionLoading}
                  onPress={() => toggleReaction(emoji)}
                >
                  <Text className="text-2xl">
                    {reactionLoading && myReaction === emoji
                      ? "⏳"
                      : emoji}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <Pressable
          onPress={handleCommentPop}
          className="flex-row items-center gap-2"
        >
          <Ionicons
            name="chatbubble-outline"
            size={21}
            color="#4b5563"
          />

          <Text className="text-gray-700 font-semibold">
            Comment
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShares(true)}
          className="flex-row items-center gap-2"
        >
          <Ionicons
            name="share-social-outline"
            size={21}
            color="#4b5563"
          />

          <Text className="text-gray-700 font-semibold">
            Share
          </Text>
        </Pressable>
      </View>

      <View className="flex-1">
        {currentPost && (
          <PostComment
            postId={currentPost.id}
            image={image}
            post={currentPost}
            postComments={postComments}
            setPostComments={setPostComments}
            commentsByPost={commentsByPost}
            setCommentsByPost={setCommentsByPost}
          />
        )}
      </View>

      <View className="border-t border-gray-200">
        <PostCommentInput
          newComment={newComment}
          loading={loadingComment || loading}
          setNewComment={setNewComment}
          setImage={setImage}
          video={video}
          setVideo={setVideo}
          image={image}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          emojiList={emojiList}
          postComment={postComment}
          commentInputRef={commentInputRef}
        />
      </View>
    </View>
  );

  // ------------------------------------------------------------------
  // LOADING AND EMPTY STATES
  // ------------------------------------------------------------------

  if (loadingVideos) {
    return (
      <View className="flex-1 bg-black items-center justify-center">
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text className="text-white mt-3">
          Loading videos...
        </Text>
      </View>
    );
  }

  if (!currentPost || !currentMedia) {
    return (
      <View className="flex-1 bg-black items-center justify-center px-6">
        <Ionicons
          name="videocam-off-outline"
          size={55}
          color="white"
        />

        <Text className="text-white text-lg mt-3">
          No video available
        </Text>

        <Pressable
          onPress={() => setCurrentIndex(0)}
          className="mt-5 bg-blue-600 rounded-xl px-5 py-3"
        >
          <Text className="text-white font-semibold">
            Back to first video
          </Text>
        </Pressable>
      </View>
    );
  }

  // ------------------------------------------------------------------
  // MAIN SCREEN
  // ------------------------------------------------------------------

  return (
    <View className="flex-1 bg-black">
      <View
        className="flex-1"
        {...panResponder.panHandlers}
      >
        {/* VIDEO */}
        <Pressable
          onPress={showOverlayTemporarily}
          className="flex-1 items-center justify-center bg-black"
        >
          {videoError ? (
            <View className="items-center">
              <Ionicons
                name="alert-circle-outline"
                size={45}
                color="white"
              />

              <Text className="text-white mt-2">
                Unable to play this video
              </Text>
            </View>
          ) : (
            <ReelVideoSurface
              key={videoUrl}
              uri={videoUrl}
              onPlayerReady={handlePlayerReady}
              onPlay={() => {
                handleVideoPlay();
                onPlay();
              }}
              onPause={handleVideoPause}
              onTimeUpdate={handleTimeUpdate}
              onDuration={handleDuration}
              onVideoEnd={handleVideoEnd}
              onLoadError={handleVideoError}
              isMuted={isMuted}
            />
          )}

          {/* PLAY / PAUSE */}
          <Pressable
            onPress={togglePlay}
            className={`absolute inset-0 items-center justify-center ${
              showOverlay ? "opacity-100" : "opacity-0"
            }`}
          >
            <View className="w-16 h-16 rounded-full bg-black/60 items-center justify-center">
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={35}
                color="white"
              />
            </View>
          </Pressable>

          {/* TOP CONTROLS */}
          <View
            className={`absolute top-12 left-4 right-4 flex-row items-center justify-between ${
              showOverlay ? "opacity-100" : "opacity-0"
            }`}
          >
            <Pressable
              onPress={() => onOpenProfile?.(author?.id)}
              className="flex-row items-center"
            >
              <View className="w-10 h-10 rounded-full bg-blue-700 items-center justify-center">
                <Text className="text-white font-bold text-lg">
                  {authorName.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View className="ml-2">
                <Text className="text-white font-bold">
                  {authorName}
                </Text>

                <Text className="text-white/80 text-xs">
                  {author?.role || "No role"}
                </Text>
              </View>
            </Pressable>

            <View className="flex-row gap-3">
              <Pressable
                onPress={toggleMute}
                className="w-10 h-10 rounded-full bg-gray-800 items-center justify-center"
              >
                <Ionicons
                  name={isMuted ? "volume-mute" : "volume-high"}
                  size={21}
                  color="white"
                />
              </Pressable>

              <Pressable
                onPress={() => {
                  setShowCommentPop(true);
                  focusCommentInput();
                }}
                className="w-10 h-10 rounded-full bg-gray-800 items-center justify-center"
              >
                <Ionicons name="chatbubble-outline" size={21} color="white" />
              </Pressable>
            </View>
          </View>

          {/* DESCRIPTION */}
          {text ? (
            <View className="absolute bottom-24 left-4 right-20">
              <Text className="text-white font-semibold">
                {showMore ? text : shortText}
              </Text>

              {text.length > 200 && (
                <Text
                  className="text-blue-300 font-semibold mt-1"
                  onPress={() => setShowMore((value) => !value)}
                >
                  {showMore ? "Show less" : "See more"}
                </Text>
              )}
            </View>
          ) : null}

          {/* RIGHT-SIDE ACTIONS */}
          <View className="absolute right-3 bottom-24 items-center gap-5">
            <View className="items-center">
              <Pressable
                onPress={() => setShowReactions((value) => !value)}
                className={`w-12 h-12 rounded-full items-center justify-center ${
                  myReaction ? "bg-blue-700" : "bg-gray-900"
                }`}
              >
                <Ionicons
                  name="thumbs-up"
                  size={23}
                  color="white"
                />
              </Pressable>

              <Text className="text-white text-xs mt-1">
                Like
              </Text>

              {total > 0 && (
                <Pressable
                  onPress={() => setShowUsersPopup(true)}
                  className="mt-1"
                >
                  <Text className="text-white text-xs">
                    {total}
                  </Text>
                </Pressable>
              )}
            </View>

            {showReactions && (
              <View className="absolute right-14 top-0 bg-white rounded-full p-2 gap-2">
                {reactionList.map((emoji) => (
                  <Pressable
                    key={emoji}
                    disabled={reactionLoading}
                    onPress={() => toggleReaction(emoji)}
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Pressable
              onPress={handleCommentPop}
              className="items-center"
            >
              <View className="w-12 h-12 rounded-full bg-gray-900 items-center justify-center">
                <Ionicons
                  name="chatbubble-outline"
                  size={23}
                  color="white"
                />
              </View>

              <Text className="text-white text-xs mt-1">
                {currentPost.comments_count || 0}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShares(true)}
              className="items-center"
            >
              <View className="w-12 h-12 rounded-full bg-gray-900 items-center justify-center">
                <Ionicons
                  name="share-social-outline"
                  size={23}
                  color="white"
                />
              </View>

              <Text className="text-white text-xs mt-1">
                {currentPost.shares_count || 0}
              </Text>
            </Pressable>

            <View className="bg-gray-800 rounded-full p-1">
              <PostOptionsId post={currentPost} />
            </View>
          </View>

          {/* AUTO NEXT */}
          {notifyNext && (
            <View className="absolute top-24 self-center bg-black/80 rounded-xl px-4 py-3 flex-row items-center">
              <Text className="text-white">
                Next video in 2s...
              </Text>

              <Pressable
                onPress={cancelAutoNext}
                className="ml-3 bg-red-600 rounded-lg px-3 py-1"
              >
                <Text className="text-white font-semibold">
                  Cancel
                </Text>
              </Pressable>
            </View>
          )}

          {/* VIDEO SEEKER */}
          <View className="absolute bottom-5 left-4 right-4 flex-row items-center">
            <Text className="text-white text-xs">
              {formatTime(currentTime)}
            </Text>

            <Slider
              style={{ flex: 1, marginHorizontal: 8 }}
              minimumValue={0}
              maximumValue={duration || 1}
              value={Math.min(currentTime, duration || 0)}
              minimumTrackTintColor="#ffffff"
              maximumTrackTintColor="#777777"
              thumbTintColor="#ffffff"
              onSlidingStart={() => setIsSeeking(true)}
              onValueChange={setCurrentTime}
              onSlidingComplete={seekVideo}
            />

            <Text className="text-white text-xs">
              {formatTime(duration)}
            </Text>
          </View>
        </Pressable>

        {/* PREVIOUS / NEXT */}
        <View className="absolute top-1/2 left-3 right-3 flex-row justify-between">
          <Pressable
            onPress={handlePrev}
            disabled={currentIndex === 0}
            className={`w-11 h-11 rounded-full bg-black/60 items-center justify-center ${
              currentIndex === 0 ? "opacity-30" : ""
            }`}
          >
            <Ionicons name="chevron-up" size={27} color="white" />
          </Pressable>

          <Pressable
            onPress={handleNext}
            disabled={currentIndex === reels.length - 1}
            className={`w-11 h-11 rounded-full bg-black/60 items-center justify-center ${
              currentIndex === reels.length - 1 ? "opacity-30" : ""
            }`}
          >
            <Ionicons name="chevron-down" size={27} color="white" />
          </Pressable>
        </View>
      </View>

      {/* ---------------------------------------------------------- */}
      {/* COMMENTS MODAL */}
      {/* ---------------------------------------------------------- */}

      <Modal
        visible={showCommentPop}
        animationType="slide"
        onRequestClose={() => setShowCommentPop(false)}
      >
        <View className="flex-1 bg-white">
          {renderCommentScreen()}
        </View>
      </Modal>

      {/* ---------------------------------------------------------- */}
      {/* LIKES MODAL */}
      {/* ---------------------------------------------------------- */}

      <Modal
        visible={!!showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-6">
          <View className="bg-white rounded-2xl w-full max-w-sm p-5 max-h-[70%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900">
                Likes
              </Text>

              <Pressable
                onPress={() => setShowUsersPopup(false)}
              >
                <Ionicons name="close" size={25} color="#111827" />
              </Pressable>
            </View>

            <ScrollView>
              {usersPreview.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setShowUsersPopup(false);
                    openProfile(item.id);
                  }}
                  className="py-3 border-b border-gray-100"
                >
                  <Text className="text-gray-800">
                    {item.id === currentUser?.id
                      ? "You"
                      : item.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ---------------------------------------------------------- */}
      {/* SHARE MODAL */}
      {/* ---------------------------------------------------------- */}

      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="bg-white rounded-2xl w-full max-w-sm p-5">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-gray-900">
                Share
              </Text>

              <Pressable onPress={() => setShares(false)}>
                <Ionicons name="close" size={25} color="#111827" />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="flex-row items-center p-3 rounded-xl bg-blue-50 mb-5"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563eb"
                />
              </View>

              <View className="ml-3">
                <Text className="font-semibold text-gray-900">
                  Chat List
                </Text>

                <Text className="text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>
            </Pressable>

            <View className="border-t border-gray-200 pt-4">
              <View className="flex-row justify-around">
                {[
                  {
                    id: "facebook",
                    label: "Facebook",
                    icon: "facebook",
                    color: "#1877F2",
                  },
                  {
                    id: "whatsapp",
                    label: "WhatsApp",
                    icon: "whatsapp",
                    color: "#25D366",
                  },
                  {
                    id: "twitter",
                    label: "Twitter",
                    icon: "twitter",
                    color: "#1DA1F2",
                  },
                  {
                    id: "telegram",
                    label: "Telegram",
                    icon: "telegram",
                    color: "#229ED9",
                  },
                ].map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => handleShare(item.id)}
                    className="items-center"
                  >
                    <FontAwesome5
                      name={item.icon}
                      size={25}
                      color={item.color}
                    />

                    <Text className="text-xs text-gray-600 mt-2">
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* ---------------------------------------------------------- */}
      {/* SHARE TO CHAT MODAL */}
      {/* ---------------------------------------------------------- */}

      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!sending) {
            setMessageOpenShare(false);
            setSelectedChats([]);
          }
        }}
      >
        <View className="flex-1 bg-black/70 justify-center px-4">
          <View className="bg-white rounded-2xl p-5 max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="font-bold text-lg text-gray-900">
                  Share to chat
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                disabled={sending}
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
              >
                <Ionicons name="close" size={25} color="#111827" />
              </Pressable>
            </View>

            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${
                      selectedChats.length > 1 ? "s" : ""
                    } selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-red-500 text-xs">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              className="flex-grow"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);

                const chatUser =
                  chat.other_user ||
                  chat.other ||
                  chat.teacher ||
                  chat.student;

                const fullName =
                  `${chatUser?.first_name || ""} ${
                    chatUser?.last_name || ""
                  }`.trim() ||
                  chatUser?.name ||
                  chat.name ||
                  "Unknown User";

                const avatar =
                  chatUser?.profile_image ||
                  chatUser?.profile_picture ||
                  chatUser?.avatar ||
                  chat.image;

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => {
                      setSelectedChats((previous) =>
                        previous.includes(chat.id)
                          ? previous.filter((id) => id !== chat.id)
                          : [...previous, chat.id]
                      );
                    }}
                    className={`flex-row items-center p-3 rounded-xl mb-2 border ${
                      isSelected
                        ? "bg-blue-50 border-blue-500"
                        : "border-gray-200"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: resolveMediaUrl(avatar) }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        className={`font-semibold text-sm ${
                          isSelected
                            ? "text-blue-600"
                            : "text-gray-900"
                        }`}
                        numberOfLines={1}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-gray-400 text-xs mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                          ? "bg-blue-600"
                          : "border-2 border-gray-300"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="white"
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="py-10 items-center">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#9ca3af"
                  />

                  <Text className="text-gray-500 mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={sendToSelectedChats}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons
                    name="send"
                    size={18}
                    color="white"
                  />

                  <Text className="text-white font-semibold ml-2">
                    Send ({selectedChats.length})
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              disabled={sending}
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              className="mt-2 rounded-xl py-3 bg-gray-200 items-center"
            >
              <Text className="text-gray-700 font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
