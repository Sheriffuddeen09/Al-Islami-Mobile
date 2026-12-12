
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Linking,
    Modal,
    PanResponder,
    Platform,
    Pressable,
    ScrollView,
    Share,
    Text,
    View,
} from "react-native";

import { FontAwesome, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useVideoPlayer, VideoView } from "expo-video";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import PostComment from "./PostComment";
import { PostCommentInput } from "./PostCommentInput";
import PostOptionsId from "./PostOptionId";

const REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const getInitial = (name) =>
  name?.trim()?.charAt(0)?.toUpperCase() || "?";

const getColor = (value) => {
  const colors = [
    "bg-red-500", "bg-blue-500", "bg-green-500",
    "bg-purple-500", "bg-pink-500", "bg-yellow-500",
    "bg-orange-500", "bg-indigo-500", "bg-teal-500",
    "bg-cyan-500", "bg-emerald-500", "bg-lime-500",
    "bg-amber-500", "bg-rose-500", "bg-fuchsia-500",
    "bg-violet-500", "bg-sky-500", "bg-slate-500",
  ];

  if (!value) return "bg-gray-500";

  let hash = 0;
  String(value).split("").forEach((char) => {
    hash = char.charCodeAt(0) + ((hash << 5) - hash);
  });

  return colors[Math.abs(hash) % colors.length];
};

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const total = Math.floor(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

const getMediaUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http")) return url;

  const base = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
};

export default function PostReelPageId({
  route,
  navigation,
  postId,
  onGoBack,
  onOpenProfile,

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
}) {
  const id = postId ?? route?.params?.id;

  const goBack = useCallback(() => {
    if (onGoBack) return onGoBack();
    if (navigation?.canGoBack?.()) return navigation.goBack();
    navigation?.navigate?.("Home");
  }, [navigation, onGoBack]);

  const openProfile = useCallback(
    (userId) => {
      if (!userId) return;
      onOpenProfile?.(userId);
    },
    [onOpenProfile]
  );

  const { user: currentUser } = useAuth();

  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [videoLoading, setVideoLoading] = useState(true);
  const [loadingVideos, setLoadingVideos] = useState(true);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);

  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);

  const [showOverlay, setShowOverlay] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showCommentPop, setShowCommentPop] = useState(false);

  const [hasNextVideo, setHasNextVideo] = useState(true);
  const [showResetPopup, setShowResetPopup] = useState(false);
  const [resettingVideos, setResettingVideos] = useState(false);

  const [notifyNext, setNotifyNext] = useState(false);
  const [nextCountdown, setNextCountdown] = useState(5);

  const [counts, setCounts] = useState({});
  const [myReaction, setMyReaction] = useState(null);
  const [usersPreview, setUsersPreview] = useState([]);
  const [reactionLoading, setReactionLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [shares, setShares] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);

  const [showMoreReactions, setShowMoreReactions] = useState(false);

  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
    instance.volume = 1;
    instance.muted = false;
    instance.playbackRate = 1;
  });

  const currentPost = videos[currentIndex];

  const currentVideo = currentPost?.media?.find(
    (media) => media.type === "video"
  );

  const currentImage = currentPost?.media?.find(
    (media) => media.type === "image"
  );

  const isAdvertisement = currentPost?.is_advertisement === true;

  const videoUrl = currentVideo?.url
    ? getMediaUrl(currentVideo.url)
    : null;

  const imageUrl = currentImage?.url
    ? getMediaUrl(currentImage.url)
    : null;

  const navigationLockRef = useRef(false);
  const initialVideoIdRef = useRef(Number(id));
  const autoNextCancelledRef = useRef(false);
  const autoNextUsedRef = useRef(false);
  const advertisementShownRef = useRef(false);
  const normalVideosCountRef = useRef(0);
  const lastNormalVideoIdRef = useRef(Number(id));
  const viewedRef = useRef(null);
  const viewPromiseRef = useRef(null);

  const overlayTimerRef = useRef(null);
  const mountedRef = useRef(true);

  const [notify, setNotify] = useState({
    message: "",
    type: "",
  });

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const me = usersPreview.find(
    (user) => user.id === currentUser?.id
  );

  const othersCount = usersPreview.filter(
    (user) => user.id !== currentUser?.id
  ).length;

  const text = currentPost?.content || "";
  const hasLongText = text.length > 200;
  const shortText = hasLongText ? `${text.substring(0, 200)}...` : text;

  const showVideoControls = useCallback(() => {
    setShowOverlay(true);

    if (overlayTimerRef.current) {
      clearTimeout(overlayTimerRef.current);
    }

    if (!isPlaying || videoLoading) return;

    overlayTimerRef.current = setTimeout(() => {
      setShowOverlay(false);
    }, 2500);
  }, [isPlaying, videoLoading]);

  const hideVideoControls = useCallback(() => {
    if (overlayTimerRef.current) {
      clearTimeout(overlayTimerRef.current);
      overlayTimerRef.current = null;
    }

    setShowOverlay(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (overlayTimerRef.current) {
        clearTimeout(overlayTimerRef.current);
      }

      try {
        player.pause();
      } catch (error) {}
    };
  }, [player]);

  useEffect(() => {
    if (videoLoading) {
      hideVideoControls();
      return;
    }

    showVideoControls();
  }, [isPlaying, videoLoading, hideVideoControls, showVideoControls]);

  // Load reels.
  useEffect(() => {
    let active = true;

    autoNextUsedRef.current = false;
    autoNextCancelledRef.current = false;
    initialVideoIdRef.current = Number(id);

    const fetchVideos = async () => {
      setLoadingVideos(true);

      try {
        const response = await api.get("/api/reels-get-reel");

        const data = Array.isArray(response.data?.reels)
          ? response.data.reels
          : [];

        const allVideoPosts = data.filter(
          (post) =>
            (post?.post_type === "reel" ||
              post?.is_advertisement === true) &&
            Array.isArray(post?.media) &&
            post.media.some(
              (media) =>
                media?.type === "video" ||
                media?.type === "image"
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

        if (!active) return;

        setVideos(videoPosts);
        setCurrentIndex(0);

        lastNormalVideoIdRef.current =
          requestedVideo?.id ??
          videoPosts.find(
            (post) => post?.is_advertisement !== true
          )?.id ??
          Number(id);

        advertisementShownRef.current = false;
        normalVideosCountRef.current = videoPosts.length > 0 ? 1 : 0;

        setHasNextVideo(videoPosts.length > 0);
        setShowResetPopup(false);
      } catch (error) {
        console.error("FETCH VIDEO ERROR:", error.response?.data || error);

        if (active) {
          setNotify({
            message:
              error.response?.data?.message ||
              "Unable to load videos.",
            type: "error",
          });

          setVideos([]);
          setCurrentIndex(0);
          setHasNextVideo(false);
        }
      } finally {
        if (active) setLoadingVideos(false);
      }
    };

    fetchVideos();

    return () => {
      active = false;
    };
  }, [id]);

  // Load the selected video into the Expo player.
  useEffect(() => {
    let active = true;

    const loadSelectedVideo = async () => {
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setShowMore(false);
      setShowOverlay(true);
      setShowSpeed(false);
      setVideoLoading(!!videoUrl);

      viewedRef.current = null;
      viewPromiseRef.current = null;

      try {
        player.pause();

        if (videoUrl) {
          player.replace({ uri: videoUrl });
          player.currentTime = 0;
          player.volume = volume;
          player.muted = isMuted;
          player.playbackRate = playbackRate;
        } else {
          player.replace(null);
          setVideoLoading(false);
        }
      } catch (error) {
        console.log("VIDEO LOAD ERROR:", error);
        if (active) setVideoLoading(false);
      }
    };

    loadSelectedVideo();

    return () => {
      active = false;
    };
  }, [videoUrl, currentPost?.id]);

  // Player events.
  useEffect(() => {
    const subscriptions = [];

    subscriptions.push(
      player.addListener("playingChange", (event) => {
        setIsPlaying(!!event.isPlaying);
        if (event.isPlaying) setVideoLoading(false);
      })
    );

    subscriptions.push(
      player.addListener("statusChange", (event) => {
        if (event.status === "readyToPlay") {
          setVideoLoading(false);
          setDuration(player.duration || 0);
        }

        if (event.status === "loading") {
          setVideoLoading(true);
        }

        if (event.error) {
          console.log("VIDEO PLAYER ERROR:", event.error);
          setVideoLoading(false);
        }
      })
    );

    subscriptions.push(
      player.addListener("timeUpdate", (event) => {
        if (!isSeeking) {
          setCurrentTime(event.currentTime || 0);
        }
      })
    );

    subscriptions.push(
      player.addListener("playToEnd", () => {
        handleVideoEnd();
      })
    );

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, [player, isSeeking, currentPost?.id]);

  useEffect(() => {
    if (duration <= 0 && player.duration > 0) {
      setDuration(player.duration);
    }
  }, [player, currentTime, duration]);

  const markVideoViewed = async () => {
    const currentId = currentPost?.id;

    if (!currentId || isAdvertisement) return;

    if (viewedRef.current === currentId) {
      return viewPromiseRef.current || Promise.resolve();
    }

    viewedRef.current = currentId;

    viewPromiseRef.current = api
      .post(`/api/reel/${currentId}/view`)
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
        console.error("VIDEO VIEW ERROR:", error.response?.data || error);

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
    if (!videoUrl || isAdvertisement) return;

    showVideoControls();

    try {
      if (player.playing) {
        player.pause();
      } else {
        setVideoLoading(true);
        player.play();
        await handleVideoPlay();
      }
    } catch (error) {
      console.error("PLAY ERROR:", error);
      setVideoLoading(false);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    player.muted = nextMuted;
    setIsMuted(nextMuted);
    showVideoControls();
  };

  const handleVolumeChange = (value) => {
    const nextVolume = Number(value);

    player.volume = nextVolume;

    if (nextVolume > 0 && player.muted) {
      player.muted = false;
      setIsMuted(false);
    }

    if (nextVolume === 0) {
      player.muted = true;
      setIsMuted(true);
    }

    setVolume(nextVolume);
    showVideoControls();
  };

  const handleSpeedChange = (value) => {
    const nextSpeed = Number(value);

    player.playbackRate = nextSpeed;
    setPlaybackRate(nextSpeed);
    showVideoControls();
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
    showVideoControls();
  };

  const handleSeekChange = (value) => {
    setCurrentTime(Number(value));
    showVideoControls();
  };

  const handleSeekEnd = (value) => {
    const nextTime = Number(value);

    player.currentTime = nextTime;
    setCurrentTime(nextTime);
    setIsSeeking(false);
    showVideoControls();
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
      return;
    }

    setNotifyNext(false);
  };

  // Fetch next reel or advertisement.
  const fetchNextVideo = async () => {
    if (!currentPost?.id) return;

    if (isAdvertisement) {
      const nextNormalIndex = videos.findIndex(
        (post, index) =>
          index > currentIndex &&
          post?.is_advertisement !== true &&
          post?.post_type === "reel" &&
          post?.viewed === false &&
          Array.isArray(post?.media) &&
          post.media.some(
            (media) => media?.type === "video" && media?.url
          )
      );

      if (nextNormalIndex !== -1) {
        const nextPost = videos[nextNormalIndex];

        lastNormalVideoIdRef.current = nextPost.id;
        setHasNextVideo(true);
        setShowResetPopup(false);
        setCurrentIndex(nextNormalIndex);
        return;
      }

      try {
        const response = await api.get(
          `/api/post/${lastNormalVideoIdRef.current}/next-video`,
          { params: { show_advertisement: false } }
        );

        const nextVideo =
          response.data?.video ?? response.data?.post;

        if (
          nextVideo &&
          nextVideo.is_advertisement !== true &&
          nextVideo.post_type === "reel"
        ) {
          const newIndex = videos.length;

          setVideos((previous) => [
            ...previous,
            { ...nextVideo, viewed: false },
          ]);

          lastNormalVideoIdRef.current = nextVideo.id;
          normalVideosCountRef.current += 1;

          setHasNextVideo(true);
          setShowResetPopup(false);
          setCurrentIndex(newIndex);
          return;
        }

        setHasNextVideo(false);
        setNotifyNext(false);
        setShowResetPopup(true);
      } catch (error) {
        console.error(
          "NEXT AFTER AD ERROR:",
          error.response?.data || error
        );
      }

      return;
    }

    const nextNormalIndex = videos.findIndex(
      (post, index) =>
        index > currentIndex &&
        post?.is_advertisement !== true &&
        post?.post_type === "reel" &&
        post?.viewed === false &&
        Array.isArray(post?.media) &&
        post.media.some(
          (media) => media?.type === "video" && media?.url
        )
    );

    if (nextNormalIndex !== -1) {
      const nextPost = videos[nextNormalIndex];

      lastNormalVideoIdRef.current = nextPost.id;
      normalVideosCountRef.current += 1;

      setHasNextVideo(true);
      setShowResetPopup(false);
      setCurrentIndex(nextNormalIndex);
      return;
    }

    try {
      const shouldShowAdvertisement =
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
        nextVideo.post_type === "reel"
      ) {
        const newIndex = videos.length;

        setVideos((previous) => [
          ...previous,
          { ...nextVideo, viewed: false },
        ]);

        lastNormalVideoIdRef.current = nextVideo.id;
        normalVideosCountRef.current += 1;

        setHasNextVideo(true);
        setShowResetPopup(false);
        setCurrentIndex(newIndex);
        return;
      }

      setHasNextVideo(false);
      setNotifyNext(false);
      setShowResetPopup(true);
    } catch (error) {
      console.error("NEXT VIDEO ERROR:", error.response?.data || error);
    }
  };

  const handleNext = async () => {
    if (navigationLockRef.current || !currentPost?.id) return;

    navigationLockRef.current = true;

    try {
      setNotifyNext(false);
      await fetchNextVideo();
    } catch (error) {
      console.error("HANDLE NEXT ERROR:", error);
    } finally {
      navigationLockRef.current = false;
    }
  };

  const handlePrev = () => {
    if (navigationLockRef.current || currentIndex <= 0) return;

    navigationLockRef.current = true;

    try {
      setNotifyNext(false);
      setShowResetPopup(false);
      setHasNextVideo(true);

      const previousIndex = currentIndex - 1;
      const previousPost = videos[previousIndex];

      if (previousPost?.is_advertisement !== true) {
        lastNormalVideoIdRef.current = previousPost.id;
      }

      setCurrentIndex(previousIndex);
    } finally {
      navigationLockRef.current = false;
    }
  };

  // Native swipe gesture: swipe up for next, down for previous.
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dy) > 25 &&
          Math.abs(gesture.dy) > Math.abs(gesture.dx),

        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy < -50) handleNext();
          if (gesture.dy > 50) handlePrev();
        },
      }),
    [currentIndex, videos, currentPost?.id]
  );

  // Auto-next countdown.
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

  const resetViewedVideos = async () => {
    if (resettingVideos) return;

    navigationLockRef.current = true;
    setResettingVideos(true);
    setNotifyNext(false);

    try {
      player.pause();
      player.currentTime = 0;

      viewedRef.current = null;
      viewPromiseRef.current = null;

      await api.post("/api/reset-reel-views");

      const response = await api.get("/api/reels-get-reel");

      // Keep the same response field used by your original reset endpoint.
      const data = Array.isArray(response.data?.posts)
        ? response.data.posts
        : [];

      const allVideoPosts = data.filter(
        (post) =>
          (post?.post_type === "reel" ||
            post?.is_advertisement === true) &&
          Array.isArray(post?.media) &&
          post.media.some(
            (media) =>
              media?.type === "video" || media?.type === "image"
          )
      );

      const requestedId = Number(id);

      const requestedVideo = allVideoPosts.find(
        (post) => Number(post.id) === requestedId
      );

      const videoPosts = requestedVideo
        ? [
            requestedVideo,
            ...allVideoPosts.filter(
              (post) => Number(post.id) !== requestedId
            ),
          ]
        : allVideoPosts;

      setVideos(videoPosts);
      setCurrentIndex(0);

      lastNormalVideoIdRef.current =
        videoPosts[0]?.id ?? null;

      advertisementShownRef.current = false;
      normalVideosCountRef.current =
        videoPosts.length > 0 ? 1 : 0;

      setHasNextVideo(videoPosts.length > 0);

      autoNextUsedRef.current = false;
      autoNextCancelledRef.current = false;

      viewedRef.current = null;
      viewPromiseRef.current = null;

      setNotifyNext(false);
      setNextCountdown(5);

      setCurrentTime(0);
      setDuration(0);
      setVideoLoading(true);
      setIsPlaying(false);
      setShowMore(false);
      setShowOverlay(true);
      setShowSpeed(false);

      setShowResetPopup(false);
    } catch (error) {
      console.error(
        "RESET VIDEOS ERROR:",
        error.response?.data || error
      );

      setShowResetPopup(true);

      setNotify({
        message:
          error.response?.data?.message ||
          "Unable to reset videos.",
        type: "error",
      });
    } finally {
      setResettingVideos(false);

      setTimeout(() => {
        navigationLockRef.current = false;
      }, 150);
    }
  };

  // Reactions.
  const toggleReaction = async (emoji) => {
    if (!currentPost?.id) return;

    if (!currentUser) {
      setNotify({
        message: "Please log in to react.",
        type: "error",
      });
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
          previous.filter((user) => user.id !== currentUser.id)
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

      if (response?.data?.counts) {
        setCounts(response.data.counts);
      }

      if (response?.data?.users) {
        setUsersPreview(response.data.users.slice(0, 6));
      }

      if (response?.data?.my_reaction) {
        setMyReaction(response.data.my_reaction);
      }
    } catch (error) {
      console.error("REACTION ERROR:", error.response?.data || error);

      setNotify({
        message: "Reaction error",
        type: "error",
      });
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
      .then((response) => {
        if (!active) return;

        setCounts(response.data.counts || {});
        setUsersPreview(response.data.users?.slice(0, 6) || []);
        setMyReaction(response.data.my_reaction || null);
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

  // Comments.
  const commentInputRef = useRef(null);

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

    // React Native upload objects should be { uri, name, type }.
    if (imageFile?.uri) {
      formData.append("image", {
        uri: imageFile.uri,
        name: imageFile.fileName || imageFile.name || "comment-image.jpg",
        type: imageFile.mimeType || imageFile.type || "image/jpeg",
      });
    }

    try {
      const response = await api.post(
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
              response.data.comment
            )
          : [response.data.comment, ...previous]
      );

      setNewComment("");
      setImage(null);
      setShowEmoji(false);
    } catch (error) {
      console.error(
        "COMMENT ERROR:",
        error.response?.data || error
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCommentPop = () => {
    setShowCommentPop((previous) => !previous);
  };

  // Sharing.
  const shareUrl = currentPost?.is_advertisement
    ? `${(api.defaults.baseURL || "").replace(/\/api\/?$/, "")}/advertisement/${currentPost.advertisement_id}`
    : `${(api.defaults.baseURL || "").replace(/\/api\/?$/, "")}/post/${currentPost?.id}`;

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
  };

  const handleShare = async (platform) => {
    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({ message: shareUrl });
      }

      if (currentPost?.id) {
        await api.post(
          `/api/post/${currentPost.id}/share`
        );
      }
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
    if (sending || selectedChats.length === 0) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);
    } catch (error) {
      console.error(
        "SHARE TO CHAT ERROR:",
        error.response?.data || error
      );
    } finally {
      setSending(false);
    }
  };

  const getChatDetails = (chat) => {
    const chatUser =
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student;

    const fullName =
      `${chatUser?.first_name || ""} ${chatUser?.last_name || ""}`.trim() ||
      chatUser?.name ||
      chat.name ||
      "Unknown User";

    return {
      fullName,
      avatar:
        chatUser?.profile_image ||
        chatUser?.profile_picture ||
        chatUser?.avatar ||
        chat.image ||
        null,
    };
  };

  const toggleSelectedChat = (chatId) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const hasCurrentMedia = currentPost?.media?.some(
    (media) => media?.url
  );

  // Loading screen.
  if (loadingVideos) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center">
        <ActivityIndicator size="large" color="#ffffff" />
        <Text className="text-white/70 text-sm mt-4">
          Loading video
        </Text>
      </View>
    );
  }

  if (!hasCurrentMedia) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center px-6">
        <View className="w-16 h-16 rounded-full bg-white/10 items-center justify-center mb-4">
          <Ionicons name="videocam-outline" size={34} color="white" />
        </View>

        <Text className="text-white text-lg font-bold">
          No video available
        </Text>

        <Pressable
          onPress={goBack}
          className="mt-5 px-6 py-3 rounded-full bg-white"
        >
          <Text className="text-black font-semibold">
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  const renderReactionPicker = () => (
    <View className="flex-row flex-wrap items-center bg-white rounded-full px-3 py-2">
      {REACTIONS.map((emoji) => (
        <Pressable
          key={emoji}
          onPress={() => toggleReaction(emoji)}
          className="px-1"
          disabled={reactionLoading}
        >
          <Text className="text-2xl">{emoji}</Text>
        </Pressable>
      ))}

      <Pressable
        onPress={() => {
          setShowReactions(false);
          setShowEmoji(true);
        }}
        className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center ml-1"
      >
        <Text className="text-xl font-bold text-gray-700">+</Text>
      </Pressable>
    </View>
  );

  const renderCommentScreen = () => (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
        <Pressable
          onPress={() => openProfile(currentPost?.user?.id)}
          className="flex-row items-center flex-1"
        >
          <View
            className={`w-11 h-11 rounded-full items-center justify-center ${getColor(
              currentPost?.user?.name
            )}`}
          >
            <Text className="text-white text-xl font-bold">
              {getInitial(currentPost?.user?.name)}
            </Text>
          </View>

          <View className="ml-3 flex-1">
            <Text className="font-bold text-gray-900">
              {currentPost?.user?.name || "Unknown"}
            </Text>
          </View>
        </Pressable>

        <View className="flex-row items-center">
          <PostOptionsId
            post={currentPost}
            chats={chats}
          />

          <Pressable
            onPress={() => setShowCommentPop(false)}
            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center ml-2"
          >
            <Ionicons name="close" size={24} color="#111827" />
          </Pressable>
        </View>
      </View>

      {currentPost?.content ? (
        <View className="px-5 py-3">
          <Text className="text-xs leading-5 text-gray-800">
            {showMore ? text : shortText}
          </Text>

          {hasLongText && (
            <Pressable onPress={() => setShowMore((value) => !value)}>
              <Text className="text-blue-600 font-semibold text-xs mt-1">
                {showMore ? "See less" : "See more"}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <View className="flex-row items-center justify-between border-y border-gray-200 px-4 py-3">
        <Pressable
          onPress={() => setShowUsersPopup(true)}
          className="flex-row items-center flex-1"
        >
          <Text className="text-sm">
            {Object.keys(counts).join(" ")}
          </Text>

          {total > 0 && (
            <Text className="text-xs text-gray-600 ml-2">
              {me ? "You" : ""}
              {me && othersCount > 0 ? " and " : ""}
              {othersCount > 0
                ? `${othersCount} other${othersCount > 1 ? "s" : ""}`
                : ""}
            </Text>
          )}
        </Pressable>

        <View className="flex-row items-center">
          <Text className="text-xs text-gray-700 mr-3">
            {currentPost?.comments_count || 0} comments
          </Text>
          <Text className="text-xs text-gray-700">
            {currentPost?.shares_count || 0} shares
          </Text>
        </View>
      </View>

      <View className="flex-row justify-around items-center py-3 border-b border-gray-200">
        <Pressable onPress={onLikeClick} className="flex-row items-center">
          <Ionicons
            name="thumbs-up-outline"
            size={20}
            color={myReaction ? "#2563eb" : "#4b5563"}
          />
          <Text className="ml-2 text-gray-700 font-semibold">Like</Text>
        </Pressable>

        <Pressable
          onPress={handleCommentPop}
          className="flex-row items-center"
        >
          <Ionicons name="chatbubble-outline" size={19} color="#4b5563" />
          <Text className="ml-2 text-gray-700 font-semibold">
            Comment
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShares(true)}
          className="flex-row items-center"
        >
          <Ionicons name="share-social-outline" size={19} color="#4b5563" />
          <Text className="ml-2 text-gray-700 font-semibold">Share</Text>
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

      <View className="border-t border-gray-200 p-2">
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
    </KeyboardAvoidingView>
  );

  return (
    <View className="flex-1 bg-neutral-950">
      {/* REEL VIEWER */}
      <View className="flex-1 bg-black" {...panResponder.panHandlers}>
        {/* TOP BAR */}
        <View className="absolute top-12 left-4 right-4 z-30 flex-row items-center">
          <Pressable
            onPress={goBack}
            className="w-10 h-10 rounded-full bg-black/50 border border-white/20 items-center justify-center"
          >
            <Ionicons name="close" size={23} color="white" />
          </Pressable>

          <Image
            source={require("../../../assets/favicon.png")}
            className="w-10 h-10 rounded-full bg-white ml-3"
            resizeMode="contain"
          />
        </View>

        {/* PREVIOUS / NEXT */}
        {currentIndex > 0 && (
          <Pressable
            onPress={handlePrev}
            disabled={navigationLockRef.current}
            className="absolute left-3 top-1/2 z-30 w-10 h-10 rounded-full bg-black/50 border border-white/40 items-center justify-center"
          >
            <Ionicons name="chevron-up" size={28} color="white" />
          </Pressable>
        )}

        {hasNextVideo && (
          <Pressable
            onPress={handleNext}
            disabled={navigationLockRef.current}
            className="absolute left-3 top-[58%] z-30 w-10 h-10 rounded-full bg-black/50 border border-white/40 items-center justify-center"
          >
            <Ionicons name="chevron-down" size={28} color="white" />
          </Pressable>
        )}

        {/* VIDEO / IMAGE */}
        <Pressable
          onPress={showVideoControls}
          className="flex-1 items-center justify-center"
        >
          {videoUrl ? (
            <VideoView
              player={player}
              style={{
                width: "100%",
                height: "100%",
              }}
              contentFit="contain"
              nativeControls={false}
              allowsFullscreen={true}
              allowsPictureInPicture={false}
            />
          ) : imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              resizeMode="contain"
              className="w-full h-full"
            />
          ) : (
            <Text className="text-white">No media available</Text>
          )}
        </Pressable>

        {/* VIDEO LOADING */}
        {videoLoading && videoUrl && (
          <View className="absolute inset-0 items-center justify-center z-20">
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        {/* CENTER PLAY / PAUSE */}
        {!isAdvertisement && showOverlay && videoUrl && (
          <Pressable
            onPress={togglePlay}
            className="absolute inset-0 items-center justify-center z-20"
          >
            <View className="w-16 h-16 rounded-full bg-black/40 border border-white/30 items-center justify-center">
              <Ionicons
                name={isPlaying ? "pause" : "play"}
                size={31}
                color="white"
              />
            </View>
          </Pressable>
        )}

        {/* ADVERTISEMENT LABEL */}
        {isAdvertisement && (
          <View className="absolute top-24 left-4 z-30 bg-black/75 border border-white/20 px-3 py-2 rounded-full">
            <Text className="text-white text-[10px] font-bold">
              {currentPost?.advertisement_type === "sponsorship"
                ? "SPONSORSHIP"
                : "ADVERTISEMENT"}
            </Text>
          </View>
        )}

        {/* TOP VIDEO SETTINGS */}
        {!isAdvertisement && showOverlay && videoUrl && (
          <View className="absolute top-24 right-4 z-30 flex-row items-center">
            <Pressable
              onPress={() => setShowSpeed((previous) => !previous)}
              className="w-10 h-10 rounded-full bg-black/60 items-center justify-center mr-2"
            >
              <MaterialCommunityIcons
                name="speedometer"
                size={22}
                color="white"
              />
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
        <Modal
          visible={showSpeed}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSpeed(false)}
        >
          <Pressable
            className="flex-1 bg-black/50 justify-center items-center px-8"
            onPress={() => setShowSpeed(false)}
          >
            <View className="w-full bg-neutral-900 border border-white/20 rounded-2xl p-5">
              <Text className="text-white font-bold text-base mb-4">
                Playback speed: {playbackRate}x
              </Text>

              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                <Pressable
                  key={speed}
                  onPress={() => {
                    handleSpeedChange(speed);
                    setShowSpeed(false);
                  }}
                  className="py-3 flex-row justify-between"
                >
                  <Text className="text-white">{speed}x</Text>
                  {playbackRate === speed && (
                    <Ionicons name="checkmark" color="#60a5fa" size={20} />
                  )}
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>

        {/* ADVERTISEMENT DETAILS */}
        {isAdvertisement && showOverlay && (
          <View className="absolute bottom-16 left-3 right-3 z-20">
            <ScrollView
              className="max-h-64 bg-black/65 rounded-2xl p-4"
              nestedScrollEnabled
            >
              <Text className="text-white/60 text-[10px] mb-2">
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
                <Text className="text-white/85 text-xs leading-5 mt-2">
                  {currentPost.description}
                </Text>
              )}

              {!!currentPost?.link && (
                <Pressable
                  onPress={() => Linking.openURL(currentPost.link)}
                  className="mt-3 bg-white rounded-lg self-start px-4 py-2 flex-row items-center"
                >
                  <Text className="text-black font-bold text-xs mr-2">
                    Visit Link
                  </Text>
                  <Ionicons name="open-outline" size={15} color="black" />
                </Pressable>
              )}
            </ScrollView>
          </View>
        )}

        {/* NORMAL REEL DESCRIPTION */}
        {!isAdvertisement && currentPost?.content && showOverlay && (
          <View className="absolute bottom-16 left-3 right-16 z-20">
            <Pressable
              onPress={() => openProfile(currentPost?.user?.id)}
              className="flex-row items-center mb-2"
            >
              <View
                className={`w-8 h-8 rounded-full items-center justify-center ${getColor(
                  currentPost?.user?.name
                )}`}
              >
                <Text className="text-white font-bold">
                  {getInitial(currentPost?.user?.name)}
                </Text>
              </View>

              <Text className="text-white font-bold text-xs ml-2">
                {currentPost?.user?.name || "Unknown User"}
              </Text>
            </Pressable>

            <ScrollView
              className="max-h-48 bg-black/40 rounded-xl px-3 py-2"
              nestedScrollEnabled
            >
              <Text className="text-white text-xs leading-5">
                {showMore ? text : shortText}
              </Text>

              {hasLongText && (
                <Pressable onPress={() => setShowMore((value) => !value)}>
                  <Text className="text-white underline font-bold text-xs mt-1">
                    {showMore ? "See less" : "See more"}
                  </Text>
                </Pressable>
              )}
            </ScrollView>
          </View>
        )}

        {/* SEEK BAR */}
        {!isAdvertisement && showOverlay && videoUrl && (
          <View className="absolute bottom-3 left-4 right-4 z-30">
            <View className="flex-row items-center">
              <Text className="text-white text-[10px] mr-2">
                {formatTime(currentTime)}
              </Text>

              <Slider
                style={{ flex: 1, height: 30 }}
                minimumValue={0}
                maximumValue={Math.max(duration, 0.1)}
                value={Math.min(currentTime, duration || 0)}
                minimumTrackTintColor="#ffffff"
                maximumTrackTintColor="#777777"
                thumbTintColor="#ffffff"
                onSlidingStart={handleSeekStart}
                onValueChange={handleSeekChange}
                onSlidingComplete={handleSeekEnd}
              />

              <Text className="text-white text-[10px] ml-2">
                {formatTime(duration)}
              </Text>
            </View>

            {/* VOLUME */}
            <View className="flex-row items-center mt-1">
              <Pressable onPress={toggleMute}>
                <Ionicons
                  name={isMuted || volume === 0 ? "volume-mute" : "volume-high"}
                  size={18}
                  color="white"
                />
              </Pressable>

              <Slider
                style={{ flex: 1, height: 28, marginLeft: 8 }}
                minimumValue={0}
                maximumValue={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                minimumTrackTintColor="#ffffff"
                maximumTrackTintColor="#777777"
                thumbTintColor="#ffffff"
                onValueChange={handleVolumeChange}
              />
            </View>
          </View>
        )}

        {/* AUTO NEXT */}
        {notifyNext && (
          <View className="absolute top-36 self-center z-40 bg-black/85 border border-white/20 rounded-xl px-4 py-3 flex-row items-center">
            <Text className="text-white text-xs mr-3">
              Next video in {nextCountdown}s
            </Text>

            <Pressable
              onPress={cancelAutoNext}
              className="bg-white/15 px-3 py-2 rounded-lg"
            >
              <Text className="text-white text-xs font-bold">Cancel</Text>
            </Pressable>
          </View>
        )}

        {/* RIGHT ACTIONS */}
        {!showCommentPop && (
          <View className="absolute right-3 bottom-28 z-30 items-center">
            <Text className="text-white text-[10px] mb-1">
              {total > 0 ? total : ""}
            </Text>

            <Pressable
              onPress={() => setShowReactions((previous) => !previous)}
              className={`w-10 h-10 rounded-full items-center justify-center border border-white/30 ${
                myReaction ? "bg-blue-600" : "bg-black/50"
              }`}
            >
              <Ionicons name="thumbs-up-outline" size={20} color="white" />
            </Pressable>

            {showReactions && (
              <View className="absolute bottom-12 right-0">
                {renderReactionPicker()}
              </View>
            )}

            <Pressable
              onPress={handleCommentPop}
              className="w-10 h-10 rounded-full bg-black/50 border border-white/30 items-center justify-center mt-4"
            >
              <Ionicons
                name="chatbubble-outline"
                size={20}
                color="white"
              />
            </Pressable>

            <Pressable
              onPress={() => setShares(true)}
              className="w-10 h-10 rounded-full bg-black/50 border border-white/30 items-center justify-center mt-4"
            >
              <Ionicons
                name="share-social-outline"
                size={20}
                color="white"
              />
            </Pressable>

            <View className="w-10 h-10 rounded-full bg-black/50 border border-white/30 items-center justify-center mt-4">
              <PostOptionsId post={currentPost} chats={chats} />
            </View>
          </View>
        )}
      </View>

      {/* COMMENT PANEL */}
      <Modal
        visible={showCommentPop}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCommentPop(false)}
      >
        <View className="flex-1 bg-white">
          {renderCommentScreen()}
        </View>
      </Modal>

      {/* RESET POPUP */}
      <Modal
        visible={showResetPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowResetPopup(false)}
      >
        <View className="flex-1 bg-black/75 items-center justify-center px-5">
          <View className="w-full max-w-sm bg-neutral-900 border border-white/10 rounded-2xl p-6 items-center">
            <View className="w-14 h-14 rounded-full bg-white/10 items-center justify-center mb-4">
              <Ionicons name="refresh" size={30} color="white" />
            </View>

            <Text className="text-white text-lg font-bold">
              No more videos
            </Text>

            <Text className="text-white/60 text-sm text-center mt-2 leading-5">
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
              <Text className="text-white">Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* SHARE OPTIONS */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <Pressable
          onPress={() => setShares(false)}
          className="flex-1 bg-black/70 justify-center px-5"
        >
          <Pressable
            onPress={() => {}}
            className="bg-white rounded-2xl p-5"
          >
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-900 text-lg font-bold">
                Share
              </Text>

              <Pressable onPress={() => setShares(false)}>
                <Ionicons name="close" size={23} color="#374151" />
              </Pressable>
            </View>

            <Text className="text-gray-500 text-xs mt-1 mb-5">
              Choose how you want to share this
            </Text>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons name="chatbubbles" size={23} color="#2563eb" />
              </View>

              <View className="ml-3">
                <Text className="font-semibold text-gray-900">
                  Chat List
                </Text>
                <Text className="text-gray-500 text-xs">
                  Share with your chats
                </Text>
              </View>
            </Pressable>

            <View className="border-t border-gray-200 mt-5 pt-4">
              <View className="flex-row justify-around">
                {[
                  { name: "facebook", label: "Facebook", color: "#1877F2", icon: "facebook" },
                  { name: "whatsapp", label: "WhatsApp", color: "#25D366", icon: "whatsapp" },
                  { name: "twitter", label: "Twitter", color: "#1DA1F2", icon: "twitter" },
                  { name: "telegram", label: "Telegram", color: "#229ED9", icon: "telegram" },
                ].map((item) => (
                  <Pressable
                    key={item.name}
                    onPress={() => handleShare(item.name)}
                    className="items-center"
                  >
                    <FontAwesome
                      name={item.icon}
                      size={27}
                      color={item.color}
                    />
                    <Text className="text-gray-600 text-[10px] mt-2">
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* SHARE TO CHAT */}
      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setMessageOpenShare(false);
          setSelectedChats([]);
        }}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="bg-white rounded-2xl p-5 flex-1 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="text-gray-900 font-bold text-lg">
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
                className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#374151" />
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
                  <Text className="text-red-500 text-xs font-semibold">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            <FlatList
              data={chats}
              keyExtractor={(chat) => String(chat.id)}
              renderItem={({ item }) => {
                const selected = selectedChats.includes(item.id);
                const { fullName, avatar } = getChatDetails(item);

                return (
                  <Pressable
                    onPress={() => toggleSelectedChat(item.id)}
                    className={`flex-row items-center p-3 rounded-xl border mb-2 ${
                      selected
                        ? "bg-blue-50 border-blue-500"
                        : "border-gray-200"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: getMediaUrl(avatar) }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-500 items-center justify-center">
                        <Text className="text-white font-bold">
                          {getInitial(fullName)}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`font-medium text-sm ${
                          selected ? "text-blue-700" : "text-gray-900"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-gray-500 text-[11px] mt-1">
                        {item.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        selected ? "bg-blue-600" : "border-2 border-gray-300"
                      }`}
                    >
                      {selected && (
                        <Ionicons name="checkmark" size={17} color="white" />
                      )}
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#9ca3af"
                  />
                  <Text className="text-gray-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              }
            />

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={sendToSelectedChats}
              className={`mt-4 w-full rounded-xl py-3 flex-row items-center justify-center ${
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
                  <Text className="text-white font-semibold ml-2">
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
              className="mt-2 w-full rounded-xl py-3 bg-gray-100 items-center"
            >
              <Text className="text-gray-700 font-semibold">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* LIKES / REACTED USERS */}
      <Modal
        visible={showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <View className="flex-1 bg-black/60 justify-center px-5">
          <View className="bg-white rounded-2xl p-5 max-h-[75%]">
            <Text className="font-bold text-lg text-gray-900 mb-4">
              Likes
            </Text>

            <ScrollView>
              {usersPreview.map((user) => (
                <Pressable
                  key={user.id}
                  onPress={() => {
                    setShowUsersPopup(false);
                    openProfile(user.id);
                  }}
                  className="py-3 border-b border-gray-100"
                >
                  <Text className="text-gray-800 text-sm">
                    {user.id === currentUser?.id ? "You" : user.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              onPress={() => setShowUsersPopup(false)}
              className="mt-4 w-full bg-gray-100 rounded-xl py-3 items-center"
            >
              <Text className="text-gray-800 font-semibold">Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
