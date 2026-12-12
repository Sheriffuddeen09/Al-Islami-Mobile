
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Linking,
    Modal,
    PanResponder,
    Pressable,
    ScrollView,
    Share,
    StatusBar,
    Text,
    useWindowDimensions,
    View
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "expo-router/react-navigation";
import { useVideoPlayer, VideoView } from "expo-video";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import PostComment from "./PostComment";
import PostCommentInput from "./PostCommentInput";
import PostOptionsId from "./PostOptionId";

const REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const secs = total % 60;

  return `${minutes}:${String(secs).padStart(2, "0")}`;
};

const formatPostTime = (date) => {
  if (!date) return "";

  const diff = Math.max(0, Math.floor((Date.now() - new Date(date)) / 1000));

  if (diff < 60) return `${diff} sec${diff === 1 ? "" : "s"}`;

  const minutes = Math.floor(diff / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"}`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"}`;
};

const getInitial = (name) =>
  name?.trim()?.charAt(0)?.toUpperCase() || "?";

const COLORS = [
  "bg-red-500",
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-yellow-500",
  "bg-orange-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-emerald-500",
  "bg-rose-500",
];

const getColor = (value) => {
  if (!value) return COLORS[0];

  let hash = 0;
  const str = String(value);

  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  return COLORS[Math.abs(hash) % COLORS.length];
};

function Avatar({ user, size = 40, onPress }) {
  const name = user?.name || "Unknown";
  const image =
    user?.profile_image ||
    user?.profile_picture ||
    user?.avatar;

  return (
    <Pressable
      onPress={onPress}
      className={`items-center justify-center rounded-full overflow-hidden ${getColor(name)}`}
      style={{ width: size, height: size }}
    >
      {image ? (
        <Image
          source={{ uri: image }}
          className="w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <Text className="text-white font-bold" style={{ fontSize: size * 0.42 }}>
          {getInitial(name)}
        </Text>
      )}
    </Pressable>
  );
}

function VideoProgress({ currentTime, duration, onSeek }) {
  const progress = duration > 0
    ? Math.min(100, (currentTime / duration) * 100)
    : 0;

  return (
    <View className="flex-row items-center gap-2">
      <Text className="text-white text-xs">
        {formatTime(currentTime)}
      </Text>

      <View className="flex-1 justify-center py-3">
        <View className="h-1 rounded-full bg-white/30 overflow-hidden">
          <View
            className="h-full bg-white rounded-full"
            style={{ width: `${progress}%` }}
          />
        </View>

        <View className="absolute inset-0 flex-row justify-between">
          {Array.from({ length: 50 }).map((_, index) => (
            <Pressable
              key={index}
              className="flex-1"
              onPress={() => {
                if (duration > 0) {
                  onSeek((index / 49) * duration);
                }
              }}
            />
          ))}
        </View>
      </View>

      <Text className="text-white text-xs">
        {formatTime(duration)}
      </Text>
    </View>
  );
}

export default function PostVideoPageId({
  image,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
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
  onOpenProfile,
  onGoBack,
}) {
  const route = useRoute();
  const navigation = useNavigation();
  const { width, height } = useWindowDimensions();

  const id = route.params?.id;
  const { user: currentUser } = useAuth();

  const videoRef = useRef(null);
  const navigationLockRef = useRef(false);
  const viewedRef = useRef(null);
  const viewPromiseRef = useRef(null);
  const forwardHistoryRef = useRef([]);

  const initialVideoIdRef = useRef(Number(id));
  const autoNextCancelledRef = useRef(false);
  const autoNextUsedRef = useRef(false);
  const advertisementShownRef = useRef(false);
  const normalVideosCountRef = useRef(0);
  const lastNormalVideoIdRef = useRef(Number(id));

  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loadingVideos, setLoadingVideos] = useState(true);
  const [videoLoading, setVideoLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [showOverlay, setShowOverlay] = useState(true);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const [hasNextVideo, setHasNextVideo] = useState(true);
  const [showResetPopup, setShowResetPopup] = useState(false);
  const [resettingVideos, setResettingVideos] = useState(false);

  const [notifyNext, setNotifyNext] = useState(false);
  const [nextCountdown, setNextCountdown] = useState(5);

  const [counts, setCounts] = useState({});
  const [myReaction, setMyReaction] = useState(null);
  const [usersPreview, setUsersPreview] = useState([]);
  const [reactionLoading, setReactionLoading] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const [loading, setLoading] = useState(false);
  const [showCommentPop, setShowCommentPop] = useState(false);
  const [shares, setShares] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);

  const [notify, setNotify] = useState({
    message: "",
    type: "",
  });

  const commentInputRef = useRef(null);

  const currentPost = videos[currentIndex];

  const currentVideo = currentPost?.media?.find(
    (item) => item.type === "video"
  );

  const currentImage = currentPost?.media?.find(
    (item) => item.type === "image"
  );

  const isAdvertisement = currentPost?.is_advertisement === true;

  const hasCurrentMedia = currentPost?.media?.some(
    (item) => item?.url
  );

  const text = currentPost?.content || "";
  const hasLongText = text.length > 200;
  const shortText = hasLongText ? `${text.substring(0, 200)}...` : text;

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

  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.muted = false;
    instance.volume = 1;
    instance.playbackRate = 1;
  });

  const closeScreen = () => {
    if (onGoBack) {
      onGoBack();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate("Home");
    }
  };

  const openProfile = (userId) => {
    if (onOpenProfile && userId) {
      onOpenProfile(userId);
    }
  };

  // --------------------------------------------------
  // LOAD VIDEO QUEUE
  // --------------------------------------------------

  const fetchVideos = useCallback(async () => {
    setLoadingVideos(true);

    try {
      const res = await api.get("/api/posts-get-video");

      const data = Array.isArray(res.data?.posts)
        ? res.data.posts
        : [];

      const allVideoPosts = data.filter(
        (post) =>
          post?.post_type === "post" &&
          post?.is_advertisement !== true &&
          Array.isArray(post?.media) &&
          post.media.some(
            (media) => media?.type === "video" && media?.url
          )
      );

      const requestedId = Number(id);

      const requestedVideo = allVideoPosts.find(
        (post) => Number(post.id) === requestedId
      );

      const unviewedVideos = allVideoPosts.filter(
        (post) =>
          post?.viewed === false &&
          Number(post.id) !== requestedId
      );

      const videoPosts = requestedVideo
        ? [requestedVideo, ...unviewedVideos]
        : unviewedVideos;

      setVideos(videoPosts);
      setCurrentIndex(0);

      lastNormalVideoIdRef.current =
        requestedVideo?.id ??
        videoPosts[0]?.id ??
        Number(id);

      initialVideoIdRef.current = requestedId;
      advertisementShownRef.current = false;
      normalVideosCountRef.current = videoPosts.length > 0 ? 1 : 0;

      autoNextUsedRef.current = false;
      autoNextCancelledRef.current = false;

      setHasNextVideo(videoPosts.length > 0);
      setShowResetPopup(false);
    } catch (error) {
      console.error(
        "FETCH VIDEO ERROR:",
        error.response?.data || error
      );

      setNotify({
        message: error.response?.data?.message || "Unable to load videos.",
        type: "error",
      });

      setVideos([]);
      setCurrentIndex(0);
      setHasNextVideo(false);
    } finally {
      setLoadingVideos(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // --------------------------------------------------
  // VIDEO PLAYER
  // --------------------------------------------------

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setVideoLoading(!!currentVideo?.url);
    setIsPlaying(false);
    setShowMore(false);
    setShowOverlay(true);
    setShowSpeed(false);

    viewedRef.current = null;
    viewPromiseRef.current = null;

    if (currentVideo?.url) {
      player.pause();
      player.replace(currentVideo.url);
      player.muted = isMuted;
      player.volume = volume;
      player.playbackRate = playbackRate;
    } else {
      player.pause();
    }
  }, [currentPost?.id, currentVideo?.url]);

  useEffect(() => {
    if (!currentVideo?.url) return;

    const statusSubscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          setVideoLoading(false);
          setDuration(player.duration || 0);
        } else if (event.status === "loading") {
          setVideoLoading(true);
        } else if (event.status === "error") {
          setVideoLoading(false);
          setNotify({
            message: "Unable to play this video.",
            type: "error",
          });
        }
      }
    );

    const playingSubscription = player.addListener(
      "playingChange",
      (event) => {
        setIsPlaying(event.isPlaying);
        if (event.isPlaying) setVideoLoading(false);
      }
    );

    const endSubscription = player.addListener(
      "playToEnd",
      () => handleVideoEnd()
    );

    return () => {
      statusSubscription.remove();
      playingSubscription.remove();
      endSubscription.remove();
    };
  }, [player, currentPost?.id, currentVideo?.url]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (player.playing) {
        setCurrentTime(player.currentTime || 0);
        setDuration(player.duration || 0);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [player]);

  useEffect(() => {
    return () => {
      player.pause();
    };
  }, [player]);

  const markVideoViewed = async () => {
    const currentId = currentPost?.id;

    if (!currentId || isAdvertisement) return;

    if (viewedRef.current === currentId) {
      return viewPromiseRef.current || Promise.resolve();
    }

    viewedRef.current = currentId;

    viewPromiseRef.current = api
      .post(`/api/post/${currentId}/view`)
      .then(() => {
        setVideos((previous) =>
          previous.map((post) =>
            Number(post.id) === Number(currentId)
              ? { ...post, viewed: true }
              : post
          )
        );
      })
      .catch((error) => {
        console.error(
          "VIDEO VIEW ERROR:",
          error.response?.data || error
        );

        if (viewedRef.current === currentId) {
          viewedRef.current = null;
        }
      })
      .finally(() => {
        viewPromiseRef.current = null;
      });

    return viewPromiseRef.current;
  };

  const handleVideoPlay = async () => {
    if (!currentPost?.id || isAdvertisement) return;

    await markVideoViewed();
    setIsPlaying(true);
  };

  const togglePlay = async () => {
    if (!currentVideo?.url || isAdvertisement) return;

    try {
      if (player.playing) {
        player.pause();
      } else {
        setVideoLoading(true);
        await player.play();
        await handleVideoPlay();
      }
    } catch (error) {
      console.error("PLAY ERROR:", error);
      setVideoLoading(false);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    setIsMuted(nextMuted);
    player.muted = nextMuted;
  };

  const changeVolume = (value) => {
    const nextVolume = Math.max(0, Math.min(1, value));

    setVolume(nextVolume);
    player.volume = nextVolume;

    if (nextVolume === 0) {
      setIsMuted(true);
      player.muted = true;
    } else if (isMuted) {
      setIsMuted(false);
      player.muted = false;
    }
  };

  const changeSpeed = (value) => {
    setPlaybackRate(value);
    player.playbackRate = value;
  };

  const seekTo = (value) => {
    if (!Number.isFinite(value)) return;

    player.currentTime = Math.max(
      0,
      Math.min(value, duration || value)
    );

    setCurrentTime(value);
  };

  // --------------------------------------------------
  // NEXT / PREVIOUS VIDEO
  // --------------------------------------------------

  const fetchNextVideo = async () => {
    if (forwardHistoryRef.current.length > 0) {
      const previousForward = forwardHistoryRef.current.pop();

      const historyIndex = videos.findIndex(
        (post) => Number(post.id) === Number(previousForward.id)
      );

      if (historyIndex !== -1) {
        const nextPost = videos[historyIndex];

        if (!nextPost.is_advertisement) {
          lastNormalVideoIdRef.current = nextPost.id;
        }

        setNotifyNext(false);
        setShowResetPopup(false);
        setHasNextVideo(true);
        setCurrentIndex(historyIndex);
        return;
      }
    }

    const findNextNormalVideo = () =>
      videos.findIndex(
        (post, index) =>
          index > currentIndex &&
          post?.is_advertisement !== true &&
          post?.post_type === "post" &&
          post?.viewed === false &&
          Array.isArray(post?.media) &&
          post.media.some(
            (media) => media?.type === "video" && media?.url
          )
      );

    const nextNormalIndex = findNextNormalVideo();

    if (nextNormalIndex !== -1) {
      const nextPost = videos[nextNormalIndex];

      lastNormalVideoIdRef.current = nextPost.id;

      if (!isAdvertisement) {
        normalVideosCountRef.current += 1;
      }

      setHasNextVideo(true);
      setShowResetPopup(false);
      setCurrentIndex(nextNormalIndex);
      return;
    }

    try {
      const shouldShowAdvertisement =
        !isAdvertisement &&
        normalVideosCountRef.current >= 5 &&
        advertisementShownRef.current === false;

      const response = await api.get(
        `/api/post/${lastNormalVideoIdRef.current}/next-video`,
        {
          params: {
            show_advertisement: shouldShowAdvertisement,
          },
        }
      );

      const nextVideo =
        response.data?.video ?? response.data?.post;

      if (nextVideo?.is_advertisement === true) {
        advertisementShownRef.current = true;

        setVideos((previous) => [...previous, nextVideo]);
        setHasNextVideo(true);
        setShowResetPopup(false);
        setCurrentIndex(videos.length);
        return;
      }

      if (
        nextVideo &&
        nextVideo.is_advertisement !== true &&
        nextVideo.post_type === "post"
      ) {
        setVideos((previous) => [
          ...previous,
          { ...nextVideo, viewed: false },
        ]);

        lastNormalVideoIdRef.current = nextVideo.id;
        normalVideosCountRef.current += 1;

        setHasNextVideo(true);
        setShowResetPopup(false);
        setCurrentIndex(videos.length);
        return;
      }

      setHasNextVideo(false);
      setNotifyNext(false);
      setShowResetPopup(true);
    } catch (error) {
      console.error(
        "NEXT VIDEO ERROR:",
        error.response?.data || error
      );

      setNotify({
        message: "Unable to load the next video.",
        type: "error",
      });
    }
  };

  const handleNext = async () => {
    if (navigationLockRef.current || !currentPost?.id) return;

    navigationLockRef.current = true;
    player.pause();
    setNotifyNext(false);

    try {
      await fetchNextVideo();
    } finally {
      navigationLockRef.current = false;
    }
  };

  const handlePrev = () => {
    if (navigationLockRef.current || currentIndex <= 0) return;

    navigationLockRef.current = true;

    try {
      player.pause();

      setNotifyNext(false);
      setShowResetPopup(false);
      setHasNextVideo(true);

      const previousIndex = currentIndex - 1;
      const previousPost = videos[previousIndex];

      if (currentPost && !currentPost.is_advertisement) {
        forwardHistoryRef.current.push({
          index: currentIndex,
          id: currentPost.id,
        });
      }

      if (previousPost && !previousPost.is_advertisement) {
        lastNormalVideoIdRef.current = previousPost.id;
      }

      setCurrentIndex(previousIndex);
    } finally {
      navigationLockRef.current = false;
    }
  };

  const handleVideoEnd = () => {
    if (!currentPost?.id) return;

    if (isAdvertisement) {
      setIsPlaying(false);
      return;
    }

    setIsPlaying(false);

    const isInitialVideo =
      Number(currentPost.id) === Number(initialVideoIdRef.current);

    if (
      isInitialVideo &&
      !autoNextUsedRef.current &&
      !autoNextCancelledRef.current
    ) {
      autoNextUsedRef.current = true;
      setNextCountdown(5);
      setNotifyNext(true);
    } else {
      setNotifyNext(false);
    }
  };

  useEffect(() => {
    if (!notifyNext) return;

    if (nextCountdown <= 0) {
      setNotifyNext(false);

      if (
        !autoNextCancelledRef.current &&
        !navigationLockRef.current
      ) {
        handleNext();
      }

      return;
    }

    const timer = setTimeout(() => {
      setNextCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [notifyNext, nextCountdown]);

  const cancelAutoNext = () => {
    autoNextCancelledRef.current = true;
    setNotifyNext(false);
    setNextCountdown(5);
  };

  // --------------------------------------------------
  // SWIPE GESTURES
  // --------------------------------------------------

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dy) > 25 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),

        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -50) {
            handleNext();
          } else if (gesture.dy > 50) {
            handlePrev();
          }
        },
      }),
    [currentIndex, videos, hasNextVideo]
  );

  // --------------------------------------------------
  // RESET VIEWED VIDEOS
  // --------------------------------------------------

  const resetViewedVideos = async () => {
    if (resettingVideos) return;

    navigationLockRef.current = true;
    setResettingVideos(true);
    setNotifyNext(false);
    player.pause();

    try {
      viewedRef.current = null;
      viewPromiseRef.current = null;

      await api.post("/api/reset-video-views");

      const res = await api.get("/api/posts-get-video");

      const data = Array.isArray(res.data?.posts)
        ? res.data.posts
        : [];

      const allVideoPosts = data.filter(
        (post) =>
          post?.post_type === "post" &&
          post?.is_advertisement !== true &&
          Array.isArray(post?.media) &&
          post.media.some(
            (media) => media?.type === "video" && media?.url
          )
      );

      const requestedVideo = allVideoPosts.find(
        (post) => Number(post.id) === Number(id)
      );

      const videoPosts = requestedVideo
        ? [
            requestedVideo,
            ...allVideoPosts.filter(
              (post) => Number(post.id) !== Number(id)
            ),
          ]
        : allVideoPosts;

      setVideos(videoPosts);
      setCurrentIndex(0);

      lastNormalVideoIdRef.current = videoPosts[0]?.id ?? null;

      advertisementShownRef.current = false;
      normalVideosCountRef.current = videoPosts.length > 0 ? 1 : 0;

      autoNextUsedRef.current = false;
      autoNextCancelledRef.current = false;

      setHasNextVideo(videoPosts.length > 0);
      setNotifyNext(false);
      setNextCountdown(5);
      setShowResetPopup(false);
    } catch (error) {
      console.error(
        "RESET VIDEOS ERROR:",
        error.response?.data || error
      );

      setNotify({
        message:
          error.response?.data?.message ||
          "Unable to reset videos.",
        type: "error",
      });

      setShowResetPopup(true);
    } finally {
      setResettingVideos(false);
      navigationLockRef.current = false;
    }
  };

  // --------------------------------------------------
  // REACTIONS
  // --------------------------------------------------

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

          if (copy[emoji] <= 0) delete copy[emoji];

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
          copy[myReaction] = Number(copy[myReaction] || 1) - 1;

          if (copy[myReaction] <= 0) delete copy[myReaction];
        }

        copy[emoji] = Number(copy[emoji] || 0) + 1;

        return copy;
      });

      setMyReaction(emoji);

      const res = await api.post(
        `/api/post/${currentPost.id}/reaction`,
        { emoji }
      );

      if (res.data?.counts) setCounts(res.data.counts);

      if (res.data?.users) {
        setUsersPreview(res.data.users.slice(0, 6));
      }

      if (res.data?.my_reaction) {
        setMyReaction(res.data.my_reaction);
      }
    } catch (error) {
      console.error(
        "REACTION ERROR:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to update reaction.");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  useEffect(() => {
    if (!currentPost) return;

    setCounts(currentPost.reaction_counts || {});
    setMyReaction(currentPost.my_reaction || null);
    setUsersPreview(currentPost.reacted_users?.slice(0, 6) || []);
  }, [currentPost]);

  useEffect(() => {
    if (!currentPost?.id) return;

    let active = true;

    api
      .get(`/api/post/${currentPost.id}/reactions`)
      .then((res) => {
        if (!active) return;

        setCounts(res.data.counts || {});
        setUsersPreview(res.data.users?.slice(0, 6) || []);
        setMyReaction(res.data.my_reaction || null);
      })
      .catch((error) => {
        console.error(
          "REACTIONS ERROR:",
          error.response?.data || error
        );
      });

    return () => {
      active = false;
    };
  }, [currentPost?.id]);

  // --------------------------------------------------
  // COMMENTS
  // --------------------------------------------------

  const addReplyToComment = (comments, parentId, reply) =>
    comments.map((comment) => {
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

  const postComment = async (
    emoji = null,
    imageFile = null,
    parentId = null
  ) => {
    if (!currentPost?.id) return;

    if (!newComment.trim() && !emoji && !imageFile) return;

    setLoading(true);

    const formData = new FormData();

    if (emoji) {
      formData.append("body", emoji);
    } else if (newComment.trim()) {
      formData.append("body", newComment.trim());
    }

    // Expo ImagePicker asset, not a browser File.
    if (imageFile?.uri) {
      formData.append("image", {
        uri: imageFile.uri,
        name: imageFile.fileName || `comment-${Date.now()}.jpg`,
        type: imageFile.mimeType || "image/jpeg",
      });
    }

    try {
      const res = await api.post(
        `/api/posts/${currentPost.id}/comments`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setPostComments((previous) =>
        parentId
          ? addReplyToComment(
              previous,
              parentId,
              res.data.comment
            )
          : [res.data.comment, ...previous]
      );

      setNewComment("");
      setImage(null);
      setShowEmoji(false);
    } catch (error) {
      console.error(
        "COMMENT ERROR:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to post comment.");
    } finally {
      setLoading(false);
    }
  };

  const handleCommentPop = () => {
    setShowCommentPop((previous) => !previous);
  };

  // --------------------------------------------------
  // SHARING
  // --------------------------------------------------

  const WEB_URL =
    process.env.EXPO_PUBLIC_WEB_URL ||
    "https://your-domain.com";

  const shareUrl = currentPost?.is_advertisement
    ? `${WEB_URL}/advertisement/${currentPost.advertisement_id}`
    : `${WEB_URL}/post/${currentPost?.id}`;

  const handleShare = async () => {
    if (!currentPost?.id) return;

    try {
      await Share.share({
        message: shareUrl,
        url: shareUrl,
      });

      await api.post(`/api/post/${currentPost.id}/share`);
    } catch (error) {
      console.error("SHARE ERROR:", error);
    }
  };

  const shareToChat = async (chatId) => {
    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      body: shareUrl,
    });

    await api.post(`/api/post/${currentPost.id}/share`);
  };

  const sendToSelectedChats = async () => {
    if (selectedChats.length === 0 || sending) return;

    setSending(true);

    try {
      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);

      Alert.alert("Shared", "Your post was shared successfully.");
    } catch (error) {
      console.error(
        "CHAT SHARE ERROR:",
        error.response?.data || error
      );

      Alert.alert("Error", "Unable to share to all selected chats.");
    } finally {
      setSending(false);
    }
  };

  const getChatUser = (chat) =>
    chat.other_user ||
    chat.other ||
    chat.teacher ||
    chat.student;

  const getChatName = (chat) => {
    const user = getChatUser(chat);

    const firstName = user?.first_name || "";
    const lastName = user?.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      user?.name ||
      chat.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const user = getChatUser(chat);

    return (
      user?.profile_image ||
      user?.profile_picture ||
      user?.avatar ||
      chat.image ||
      null
    );
  };

  // --------------------------------------------------
  // LOADING / EMPTY STATES
  // --------------------------------------------------

  if (loadingVideos) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center">
        <ActivityIndicator size="large" color="white" />
        <Text className="text-white/70 mt-4">
          Loading video
        </Text>
      </View>
    );
  }

  if (!hasCurrentMedia) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center px-6">
        <View className="w-16 h-16 rounded-full bg-white/10 items-center justify-center mb-4">
          <Ionicons name="videocam-outline" size={32} color="white" />
        </View>

        <Text className="text-white text-lg font-bold">
          No video available
        </Text>

        <Pressable
          onPress={closeScreen}
          className="mt-5 px-6 py-3 rounded-full bg-white"
        >
          <Text className="text-black font-semibold">
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-neutral-950">
      <StatusBar hidden />

      {/* VIDEO AREA */}
      <View
        className="flex-1 bg-black justify-center"
        {...panResponder.panHandlers}
      >
        {/* VIDEO */}
        {currentVideo?.url ? (
          <VideoView
            ref={videoRef}
            player={player}
            style={{
              width,
              height,
              backgroundColor: "black",
            }}
            contentFit="contain"
            nativeControls={false}
            allowsFullscreen={false}
          />
        ) : currentImage?.url ? (
          <Image
            source={{ uri: currentImage.url }}
            className="w-full h-full"
            resizeMode="contain"
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Text className="text-white">
              No media available
            </Text>
          </View>
        )}

        {/* LOADING */}
        {videoLoading && currentVideo?.url && (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        {/* TOP BAR */}
        <View className="absolute top-10 left-4 right-4 flex-row items-center justify-between">
          <Pressable
            onPress={closeScreen}
            className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
          >
            <Ionicons name="close" size={25} color="white" />
          </Pressable>

          <Image
            source={require("../../../../assets/favicon.png")}
            className="w-10 h-10 rounded-full bg-white"
            resizeMode="contain"
          />
        </View>

        {/* AD LABEL */}
        {isAdvertisement && (
          <View className="absolute top-24 left-4 bg-black/70 px-3 py-2 rounded-full">
            <Text className="text-white text-xs font-bold">
              {currentPost?.advertisement_type === "sponsorship"
                ? "SPONSORSHIP"
                : "ADVERTISEMENT"}
            </Text>
          </View>
        )}

        {/* PLAY CONTROL */}
        {!isAdvertisement && currentVideo?.url && (
          <Pressable
            onPress={togglePlay}
            className="absolute self-center w-16 h-16 rounded-full bg-black/50 border border-white/30 items-center justify-center"
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={32}
              color="white"
            />
          </Pressable>
        )}

        {/* TOP VIDEO CONTROLS */}
        {!isAdvertisement && currentVideo?.url && (
          <View className="absolute top-24 right-4 flex-row items-center gap-3">
            <Pressable
              onPress={() => setShowSpeed((previous) => !previous)}
              className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
            >
              <Text className="text-white text-xs font-bold">
                {playbackRate}x
              </Text>
            </Pressable>

            <Pressable
              onPress={toggleMute}
              className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
            >
              <Ionicons
                name={isMuted || volume === 0 ? "volume-mute" : "volume-high"}
                size={21}
                color="white"
              />
            </Pressable>
          </View>
        )}

        {/* SPEED SELECTOR */}
        {showSpeed && (
          <View className="absolute top-36 right-4 bg-neutral-900 border border-white/20 rounded-xl p-3">
            <Text className="text-white text-xs mb-3">
              Playback speed
            </Text>

            <View className="flex-row gap-2">
              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                <Pressable
                  key={speed}
                  onPress={() => {
                    changeSpeed(speed);
                    setShowSpeed(false);
                  }}
                  className={`px-2 py-2 rounded-lg ${
                    playbackRate === speed
                      ? "bg-blue-600"
                      : "bg-white/10"
                  }`}
                >
                  <Text className="text-white text-xs">
                    {speed}x
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* AD DESCRIPTION */}
        {isAdvertisement && (
          <View className="absolute bottom-20 left-3 right-3 bg-black/70 rounded-2xl p-4">
            <Text className="text-white text-xs font-bold mb-2">
              {currentPost?.advertisement_type === "sponsorship"
                ? "SPONSORED"
                : "ADVERTISEMENT"}
            </Text>

            {!!currentPost?.title && (
              <Text className="text-white font-bold text-base">
                {currentPost.title}
              </Text>
            )}

            {!!currentPost?.description && (
              <Text className="text-white/80 text-sm mt-2">
                {currentPost.description}
              </Text>
            )}

            {!!currentPost?.link && (
              <Pressable
                onPress={() => Linking.openURL(currentPost.link)}
                className="mt-3 bg-white rounded-lg self-start px-4 py-2"
              >
                <Text className="text-black font-bold text-xs">
                  Visit Link
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* POST DESCRIPTION */}
        {!isAdvertisement && !!currentPost?.content && (
          <View className="absolute bottom-20 left-3 right-16">
            <Pressable
              onPress={() => openProfile(currentPost?.user?.id)}
              className="flex-row items-center gap-2 mb-2"
            >
              <Avatar user={currentPost?.user} size={32} />

              <Text className="text-white text-xs font-bold">
                {currentPost?.user?.name || "Unknown User"}
              </Text>
            </Pressable>

            <Text className="text-white text-xs leading-5">
              {showMore ? text : shortText}
            </Text>

            {hasLongText && (
              <Pressable onPress={() => setShowMore((previous) => !previous)}>
                <Text className="text-white font-bold text-xs underline mt-1">
                  {showMore ? "See less" : "See more"}
                </Text>
              </Pressable>
            )}
          </View>
        )}

        {/* BOTTOM PROGRESS */}
        {!isAdvertisement && currentVideo?.url && (
          <View className="absolute bottom-4 left-3 right-3">
            <VideoProgress
              currentTime={currentTime}
              duration={duration}
              onSeek={seekTo}
            />
          </View>
        )}

        {/* AUTO NEXT */}
        {notifyNext && (
          <View className="absolute top-40 self-center bg-black/80 border border-white/20 rounded-xl px-4 py-3 flex-row items-center gap-3">
            <Text className="text-white text-sm">
              Next video in {nextCountdown}s
            </Text>

            <Pressable
              onPress={cancelAutoNext}
              className="bg-white/20 px-3 py-2 rounded-lg"
            >
              <Text className="text-white text-xs font-bold">
                Cancel
              </Text>
            </Pressable>
          </View>
        )}

        {/* PREVIOUS / NEXT */}
        <View className="absolute left-3 top-1/2 gap-4">
          {currentIndex > 0 && (
            <Pressable
              onPress={handlePrev}
              className="w-11 h-11 rounded-full bg-black/60 border border-white/40 items-center justify-center"
            >
              <Ionicons name="chevron-up" size={28} color="white" />
            </Pressable>
          )}

          {hasNextVideo && (
            <Pressable
              onPress={handleNext}
              className="w-11 h-11 rounded-full bg-black/60 border border-white/40 items-center justify-center"
            >
              <Ionicons name="chevron-down" size={28} color="white" />
            </Pressable>
          )}
        </View>

        {/* RIGHT ACTIONS */}
        {!showCommentPop && (
          <View className="absolute right-3 bottom-24 items-center gap-5">
            <View className="items-center">
              <Text className="text-white text-xs mb-1">
                {total > 0 ? total : ""}
              </Text>

              <Pressable
                onPress={() => setShowReactions((previous) => !previous)}
                className={`w-10 h-10 rounded-full items-center justify-center border ${
                  myReaction
                    ? "bg-blue-600 border-blue-400"
                    : "bg-black/50 border-white/30"
                }`}
              >
                <Ionicons name="thumbs-up-outline" size={21} color="white" />
              </Pressable>
            </View>

            <Pressable
              onPress={handleCommentPop}
              className="w-10 h-10 rounded-full bg-black/50 border border-white/30 items-center justify-center"
            >
              <Ionicons name="chatbubble-outline" size={21} color="white" />
            </Pressable>

            <Pressable
              onPress={() => setShares(true)}
              className="w-10 h-10 rounded-full bg-black/50 border border-white/30 items-center justify-center"
            >
              <Ionicons name="share-social-outline" size={21} color="white" />
            </Pressable>

            <View className="w-10 h-10 rounded-full bg-black/50 items-center justify-center">
              <PostOptionsId post={currentPost} chats={chats} />
            </View>
          </View>
        )}

        {/* REACTION PICKER */}
        {showReactions && (
          <View className="absolute right-16 bottom-48 bg-white rounded-full px-3 py-2 flex-row gap-2">
            {REACTIONS.map((emoji) => (
              <Pressable
                key={emoji}
                onPress={() => toggleReaction(emoji)}
                disabled={reactionLoading}
              >
                <Text className="text-2xl">
                  {emoji}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* RESET VIDEOS MODAL */}
      <Modal
        visible={showResetPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetPopup(false)}
      >
        <View className="flex-1 bg-black/80 items-center justify-center px-5">
          <View className="w-full bg-neutral-900 rounded-2xl p-6 items-center">
            <Ionicons
              name="refresh-circle-outline"
              size={55}
              color="white"
            />

            <Text className="text-white text-lg font-bold mt-3">
              No more videos
            </Text>

            <Text className="text-white/60 text-sm text-center mt-2">
              You have viewed all available videos. Reset your viewed videos to watch them again.
            </Text>

            <Pressable
              onPress={resetViewedVideos}
              disabled={resettingVideos}
              className="mt-6 w-full py-3 rounded-xl bg-white items-center"
            >
              {resettingVideos ? (
                <ActivityIndicator color="black" />
              ) : (
                <Text className="text-black font-bold">
                  Reset & Watch Again
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => setShowResetPopup(false)}
              className="mt-3 w-full py-3 rounded-xl bg-white/10 items-center"
            >
              <Text className="text-white">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* COMMENT MODAL */}
      <Modal
        visible={showCommentPop}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCommentPop(false)}
      >
        <View className="flex-1 bg-white dark:bg-neutral-950">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-white/10">
            <View className="flex-row items-center gap-3 flex-1">
              <Avatar
                user={currentPost?.user}
                size={42}
                onPress={() => openProfile(currentPost?.user?.id)}
              />

              <View className="flex-1">
                <Text className="text-black dark:text-white font-bold">
                  {currentPost?.user?.name || "Unknown"}
                </Text>

                <Text className="text-gray-500 text-xs">
                  {formatPostTime(currentPost?.created_at)}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-3">
              <PostOptionsId post={currentPost} chats={chats} />

              <Pressable
                onPress={() => setShowCommentPop(false)}
                className="w-10 h-10 rounded-full bg-gray-100 dark:bg-white/10 items-center justify-center"
              >
                <Ionicons name="close" size={23} color="#888" />
              </Pressable>
            </View>
          </View>

          {currentPost?.content && (
            <View className="px-4 py-3">
              <Text className="text-black dark:text-white text-sm leading-6">
                {showMore ? text : shortText}
              </Text>

              {hasLongText && (
                <Pressable onPress={() => setShowMore((previous) => !previous)}>
                  <Text className="text-blue-500 text-xs font-bold mt-1">
                    {showMore ? "See less" : "See more"}
                  </Text>
                </Pressable>
              )}
            </View>
          )}

          <View className="flex-row justify-between items-center px-4 py-3 border-y border-gray-200 dark:border-white/10">
            <Pressable
              onPress={() => setShowUsersPopup(true)}
              className="flex-row items-center gap-1"
            >
              <Text className="text-sm">
                {Object.keys(counts).join(" ")}
              </Text>

              {total > 0 && (
                <Text className="text-black dark:text-white text-xs">
                  {me ? "You " : ""}
                  {othersCount > 0
                    ? `and ${othersCount} other${othersCount > 1 ? "s" : ""}`
                    : ""}
                </Text>
              )}
            </Pressable>

            <View className="flex-row gap-4">
              <Text className="text-black dark:text-white text-xs">
                {currentPost?.comments_count || 0} comments
              </Text>

              <Text className="text-black dark:text-white text-xs">
                {currentPost?.shares_count || 0} shares
              </Text>
            </View>
          </View>

          <View className="flex-row justify-around py-3 border-b border-gray-200 dark:border-white/10">
            <Pressable
              onPress={onLikeClick}
              className="flex-row items-center gap-2"
            >
              <Ionicons
                name="thumbs-up-outline"
                size={21}
                color={myReaction ? "#2563eb" : "#888"}
              />
              <Text className="text-black dark:text-white font-semibold">
                Like
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setShowCommentPop(true);
              }}
              className="flex-row items-center gap-2"
            >
              <Ionicons name="chatbubble-outline" size={21} color="#888" />
              <Text className="text-black dark:text-white font-semibold">
                Comment
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShares(true)}
              className="flex-row items-center gap-2"
            >
              <Ionicons name="share-social-outline" size={21} color="#888" />
              <Text className="text-black dark:text-white font-semibold">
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

          <View className="border-t border-gray-200 dark:border-white/10 p-2">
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
      </Modal>

      {/* SHARE MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center px-5">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-black dark:text-white text-lg font-bold">
                Share
              </Text>

              <Pressable onPress={() => setShares(false)}>
                <Ionicons name="close" size={25} color="#888" />
              </Pressable>
            </View>

            <Text className="text-gray-500 text-xs mb-5">
              Choose how you want to share this post.
            </Text>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-white/10"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons name="chatbubbles" size={23} color="#2563eb" />
              </View>

              <View className="flex-1">
                <Text className="text-black dark:text-white font-semibold">
                  Chat List
                </Text>

                <Text className="text-gray-500 text-xs">
                  Share with your chats
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#888" />
            </Pressable>

            <View className="flex-row justify-around border-t border-gray-200 dark:border-white/10 mt-5 pt-5">
              {[
                { name: "facebook", icon: "logo-facebook", color: "#1877F2" },
                { name: "whatsapp", icon: "logo-whatsapp", color: "#25D366" },
                { name: "twitter", icon: "logo-twitter", color: "#1DA1F2" },
                { name: "telegram", icon: "paper-plane", color: "#229ED9" },
              ].map((item) => (
                <Pressable
                  key={item.name}
                  onPress={handleShare}
                  className="items-center gap-1"
                >
                  <Ionicons
                    name={item.icon}
                    size={27}
                    color={item.color}
                  />

                  <Text className="text-gray-500 text-xs capitalize">
                    {item.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={handleShare}
              className="mt-4 bg-blue-600 rounded-xl py-3 items-center"
            >
              <Text className="text-white font-semibold">
                Share link
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* SHARE TO CHAT MODAL */}
      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setMessageOpenShare(false);
          setSelectedChats([]);
        }}
      >
        <View className="flex-1 bg-black/70 justify-center px-4">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-black dark:text-white font-bold text-lg">
                  Share to chat
                </Text>

                <Text className="text-gray-500 text-xs mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
              >
                <Ionicons name="close" size={25} color="#888" />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-gray-500 text-xs">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-red-500 text-xs">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            <ScrollView className="flex-1">
              {chats.map((chat) => {
                const selected = selectedChats.includes(chat.id);
                const name = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => {
                      setSelectedChats((previous) =>
                        previous.includes(chat.id)
                          ? previous.filter((item) => item !== chat.id)
                          : [...previous, chat.id]
                      );
                    }}
                    className={`flex-row items-center gap-3 p-3 mb-2 rounded-xl border ${
                      selected
                        ? "bg-blue-50 dark:bg-blue-900/20 border-blue-500"
                        : "border-gray-200 dark:border-white/10"
                    }`}
                  >
                    <Avatar
                      user={{
                        name,
                        profile_image: avatar,
                      }}
                      size={44}
                    />

                    <View className="flex-1">
                      <Text className="text-black dark:text-white font-semibold text-sm">
                        {name}
                      </Text>

                      <Text className="text-gray-500 text-xs mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <Ionicons
                      name={selected ? "checkmark-circle" : "ellipse-outline"}
                      size={25}
                      color={selected ? "#2563eb" : "#999"}
                    />
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#999"
                  />

                  <Text className="text-gray-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              onPress={sendToSelectedChats}
              disabled={sending || selectedChats.length === 0}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center gap-2 ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="send" size={17} color="white" />
                  <Text className="text-white font-semibold">
                    Send ({selectedChats.length})
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              disabled={sending}
              className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-white/10 items-center"
            >
              <Text className="text-gray-700 dark:text-white font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* LIKES / USERS MODAL */}
      <Modal
        visible={showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <View className="flex-1 bg-black/60 justify-center px-5">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 max-h-[75%]">
            <Text className="text-black dark:text-white font-bold text-lg mb-4">
              Likes
            </Text>

            <ScrollView>
              {usersPreview.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setShowUsersPopup(false);
                    openProfile(item.id);
                  }}
                  className="py-3 border-b border-gray-100 dark:border-white/10"
                >
                  <Text className="text-black dark:text-white text-sm">
                    {item.id === currentUser?.id ? "You" : item.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              onPress={() => setShowUsersPopup(false)}
              className="mt-4 bg-gray-100 dark:bg-white/10 rounded-xl py-3 items-center"
            >
              <Text className="text-black dark:text-white font-semibold">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* NOTIFICATION */}
      {!!notify.message && (
        <View className="absolute top-14 left-4 right-4 bg-neutral-900 border border-white/20 rounded-xl p-3">
          <Text className="text-white text-sm">
            {notify.message}
          </Text>

          <Pressable
            onPress={() => setNotify({ message: "", type: "" })}
            className="self-end mt-2"
          >
            <Text className="text-blue-400 text-xs font-bold">
              Dismiss
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
