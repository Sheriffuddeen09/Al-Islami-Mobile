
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
  Share,
  Linking,
} from "react-native";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import Slider from "@react-native-community/slider";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import { PostFeedIdModalProfile } from "./PostFeedIdModalProfile";

import ProfileVideoCommentReactionShare from "../../pages/post/previewimagevideo/ProfileVideoCommentReactionShare";


export default function VideoCardProfile({
  v,
  post,
  setSelectedPost,
  setShowDeleteModal,
  chats = [],
  showDeleteModal,
  selectedPost,
  setPosts,
  loading,
  setNewComment,
  emojiList,
  setEmojiList,
  newComment,
  postComments,
  setPostComments,
  setLoading,
  showEmoji,
  setShowEmoji,
  user,
  image,
  setImage,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,

  // Native additions
  isVisible = true,
  shareBaseUrl,
}) {
  const { user: currentUser } = useAuth();

  const commentInputRef = useRef(null);
  const viewedRef = useRef(false);
  const previewTimerRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false);

  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);

  const [loadingProfile, setLoadingProfile] = useState(false);
  const [sending, setSending] = useState(false);
  const [openOptionId, setOpenOptionId] = useState(false);

  // Reactions
  const [showUsersPopup, setShowUsersPopup] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const [counts, setCounts] = useState(
    post?.reaction_counts || {}
  );

  const [myReaction, setMyReaction] = useState(
    post?.my_reaction || null
  );

  const [usersPreview, setUsersPreview] = useState([]);
  const [postIdModal, setPostIdModal] = useState(null);
  const [reactionLoading, setReactionLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Preview video controls
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isSeeking, setIsSeeking] = useState(false);

  const [hasViewed, setHasViewed] = useState(false);

  const reactionList = [
    "❤️",
    "👍",
    "😂",
    "😮",
    "😢",
    "🔥",
  ];

  // -----------------------------------------------------
  // VIDEO PLAYERS
  // -----------------------------------------------------

  const cardPlayer = useVideoPlayer(v?.url || null, (player) => {
    player.loop = true;
    player.muted = true;
    player.volume = 0;
  });

  const previewPlayer = useVideoPlayer(v?.url || null, (player) => {
    player.loop = false;
    player.muted = true;
    player.volume = 1;
  });

  // Play the small card video only while it is visible.
  useEffect(() => {
    if (!cardPlayer) return;

    if (isVisible && !open) {
      cardPlayer.play();
      setPlaying(true);
    } else {
      cardPlayer.pause();
      setPlaying(false);
    }

    return () => {
      cardPlayer.pause();
    };
  }, [isVisible, open, cardPlayer]);

  // Record a video view once when the card becomes visible.
  useEffect(() => {
    if (!isVisible || hasViewed || !post?.id) return;

    const markViewed = async () => {
      try {
        await api.post(`/api/posts/${post.id}/view`);
        setHasViewed(true);
      } catch (error) {
        console.error("Failed to mark video as viewed:", error);
      }
    };

    markViewed();
  }, [isVisible, hasViewed, post?.id]);

  // Start preview playback when the preview opens.
  useEffect(() => {
    if (!open) {
      previewPlayer.pause();
      return;
    }

    setVideoLoading(true);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setShowOverlay(true);
    setShowSpeed(false);

    previewPlayer.currentTime = 0;
    previewPlayer.muted = isMuted;
    previewPlayer.volume = volume;
    previewPlayer.playbackRate = playbackRate;

    try {
      previewPlayer.play();
    } catch (error) {
      console.error("Preview playback error:", error);
    }

    return () => {
      previewPlayer.pause();
    };
  }, [open, previewPlayer]);

  // Keep preview controls updated from the native player.
  useEffect(() => {
    if (!open) return;

    previewTimerRef.current = setInterval(() => {
      try {
        const current = previewPlayer.currentTime || 0;
        const total = previewPlayer.duration || 0;

        if (!isSeeking) {
          setCurrentTime(current);
        }

        if (Number.isFinite(total) && total > 0) {
          setDuration(total);
        }

        setIsPlaying(previewPlayer.playing);

        if (previewPlayer.status === "readyToPlay") {
          setVideoLoading(false);
        } else if (previewPlayer.status === "loading") {
          setVideoLoading(true);
        }
      } catch (error) {
        // Player may be changing source or closing.
      }
    }, 400);

    return () => {
      if (previewTimerRef.current) {
        clearInterval(previewTimerRef.current);
        previewTimerRef.current = null;
      }
    };
  }, [open, previewPlayer, isSeeking]);

  // Update volume and mute.
  useEffect(() => {
    previewPlayer.volume = volume;
    previewPlayer.muted = isMuted;
  }, [volume, isMuted, previewPlayer]);

  // Update playback speed.
  useEffect(() => {
    previewPlayer.playbackRate = playbackRate;
  }, [playbackRate, previewPlayer]);

  // -----------------------------------------------------
  // REACTIONS
  // -----------------------------------------------------

  const fetchReactions = useCallback(async () => {
    if (!post?.id) return;

    try {
      const res = await api.get(
        `/api/post/${post.id}/reactions`
      );

      setCounts(res.data.counts || {});
      setUsersPreview(res.data.users || []);
      setMyReaction(res.data.my_reaction || null);
    } catch (error) {
      console.error("Failed to fetch reactions:", error);
    }
  }, [post?.id]);

  useEffect(() => {
    fetchReactions();
  }, [fetchReactions]);

  useEffect(() => {
    setCounts(post?.reaction_counts || {});
    setMyReaction(post?.my_reaction || null);
  }, [post?.id]);

  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      Alert.alert("Login required", "Please log in to react.");
      return;
    }

    if (reactionLoading) return;

    setReactionLoading(true);

    const previousCounts = { ...counts };
    const previousReaction = myReaction;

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

        await api.delete(`/api/post/${post.id}/reaction`);
        return;
      }

      setCounts((previous) => {
        const copy = { ...previous };

        if (myReaction) {
          copy[myReaction] = Number(copy[myReaction] || 1) - 1;

          if (copy[myReaction] <= 0) {
            delete copy[myReaction];
          }
        }

        copy[emoji] = Number(copy[emoji] || 0) + 1;

        return copy;
      });

      setMyReaction(emoji);

      const res = await api.post(
        `/api/post/${post.id}/reaction`,
        { emoji }
      );

      if (res?.data?.counts) {
        setCounts(res.data.counts);
      }

      if (res?.data?.users) {
        setUsersPreview(res.data.users.slice(0, 6));
      }

      if (res?.data?.my_reaction) {
        setMyReaction(res.data.my_reaction);
      }
    } catch (error) {
      console.error("Reaction error:", error);

      setCounts(previousCounts);
      setMyReaction(previousReaction);

      Alert.alert("Error", "Unable to update reaction.");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  const uniqueUsers = useMemo(() => {
    return Array.from(
      new Map(usersPreview.map((item) => [item.id, item])).values()
    );
  }, [usersPreview]);

  const me = uniqueUsers.find(
    (item) => item.id === currentUser?.id
  );

  const others = uniqueUsers.filter(
    (item) => item.id !== currentUser?.id
  );

  const firstUser = others[0];

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const allUsers = uniqueUsers;

  // -----------------------------------------------------
  // COLORS / USER INITIALS
  // -----------------------------------------------------

  const colors = [
    "bg-red-400",
    "bg-blue-400",
    "bg-green-400",
    "bg-purple-400",
    "bg-pink-400",
    "bg-yellow-400",
    "bg-orange-400",
    "bg-indigo-400",
    "bg-teal-400",
    "bg-cyan-400",
    "bg-emerald-400",
    "bg-lime-400",
    "bg-amber-400",
    "bg-rose-400",
    "bg-fuchsia-400",
    "bg-violet-400",
    "bg-sky-400",
    "bg-slate-400",
    "bg-gray-400",
    "bg-zinc-400",
    "bg-stone-400",
    "bg-neutral-400",
    "bg-red-500",
    "bg-blue-500",
  ];

  const getColor = (value) => {
    if (!value) return "bg-gray-400";

    const str = String(value);
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.trim().charAt(0).toUpperCase();
  };

  // -----------------------------------------------------
  // COMMENT INPUT
  // -----------------------------------------------------

  const focusCommentInput = () => {
    commentInputRef.current?.focus();
  };

  // -----------------------------------------------------
  // OPTIONS
  // -----------------------------------------------------

  const handleOptionId = () => {
    setOpenOptionId((previous) => !previous);
  };

  // -----------------------------------------------------
  // DELETE POST
  // -----------------------------------------------------

  const handleDelete = async (id) => {
    if (!id) return;

    try {
      setLoadingProfile(true);

      await api.delete(`/api/posts-single/${id}`);

      setPosts?.((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setShowDeleteModal?.(false);
      setOpen(false);
      setOpenOptionId(false);
    } catch (error) {
      console.error("Delete error:", error);
      Alert.alert("Error", "Failed to delete post.");
    } finally {
      setLoadingProfile(false);
    }
  };

  // -----------------------------------------------------
  // SHARE URL
  // -----------------------------------------------------

  const backendBase = (
    shareBaseUrl ||
    api.defaults?.baseURL ||
    ""
  ).replace(/\/api\/?$/, "").replace(/\/$/, "");

  const shareUrl =
    post?.share_url ||
    post?.url ||
    (backendBase && post?.id
      ? `${backendBase}/post/${post.id}/share`
      : null);

  const shareLinks = {
    facebook: shareUrl
      ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`
      : null,

    whatsapp: shareUrl
      ? `https://wa.me/?text=${encodeURIComponent(shareUrl)}`
      : null,

    twitter: shareUrl
      ? `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`
      : null,

    telegram: shareUrl
      ? `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`
      : null,
  };

  const handleShare = async (platform) => {
    if (!shareUrl) {
      Alert.alert(
        "Share unavailable",
        "Provide shareBaseUrl or include a share_url in the post data."
      );
      return;
    }

    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({ message: shareUrl });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error("Share error:", error);
      Alert.alert("Sharing", "Unable to open the sharing option.");
    }
  };

  // -----------------------------------------------------
  // SHARE TO CHAT
  // -----------------------------------------------------

  const shareToChat = async (chatId) => {
    if (!shareUrl) {
      throw new Error("A share URL is not available.");
    }

    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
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

      Alert.alert("Success", "Post shared successfully.");
    } catch (error) {
      console.error("Share to chat error:", error);
      Alert.alert("Error", "Unable to share to the selected chats.");
    } finally {
      setSending(false);
    }
  };

  // -----------------------------------------------------
  // VIDEO CONTROLS
  // -----------------------------------------------------

  const formatTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const showVideoControls = () => {
    setShowOverlay(true);
  };

  const togglePlay = () => {
    try {
      if (previewPlayer.playing) {
        previewPlayer.pause();
      } else {
        previewPlayer.play();
      }

      showVideoControls();
    } catch (error) {
      console.error("Play/pause error:", error);
    }
  };

  const toggleMute = () => {
    setIsMuted((previous) => !previous);
    showVideoControls();
  };

  const handleVolumeChange = (value) => {
    const nextValue = Number(value);

    setVolume(nextValue);
    setIsMuted(nextValue === 0);
    showVideoControls();
  };

  const handleSeekChange = (value) => {
    const nextValue = Number(value);

    setCurrentTime(nextValue);

    try {
      previewPlayer.currentTime = nextValue;
    } catch (error) {
      console.error("Seek error:", error);
    }
  };

  const closePreview = () => {
    if (previewTimerRef.current) {
      clearInterval(previewTimerRef.current);
      previewTimerRef.current = null;
    }

    previewPlayer.pause();

    setIsPlaying(false);
    setShowOverlay(true);
    setShowSpeed(false);
    setOpen(false);
    setOpenOptionId(false);
  };

  const openPreview = () => {
    setOpen(true);
    setOpenOptionId(false);
  };

  // -----------------------------------------------------
  // CHAT DISPLAY HELPERS
  // -----------------------------------------------------

  const getChatUser = (chat) => {
    return (
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student ||
      {}
    );
  };

  const getChatName = (chat) => {
    const chatUser = getChatUser(chat);

    const firstName = chatUser.first_name || "";
    const lastName = chatUser.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      chatUser.name ||
      chat.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const chatUser = getChatUser(chat);

    return (
      chatUser.profile_image ||
      chatUser.profile_picture ||
      chatUser.avatar ||
      chat.image ||
      null
    );
  };

  const toggleSelectedChat = (chatId) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  // -----------------------------------------------------
  // RENDER
  // -----------------------------------------------------

  if (!v?.url) {
    return null;
  }

  return (
    <View className="w-full">

      {/* VIDEO CARD */}

      <Pressable
        onPress={openPreview}
        className="relative w-full aspect-video overflow-hidden rounded-xl bg-black"
      >
        <VideoView
          player={cardPlayer}
          style={{
            width: "100%",
            height: "100%",
          }}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
        />

        {/* VIEW COUNT */}

        <View className="absolute bottom-2 left-2 flex-row items-center rounded-lg bg-gray-200 px-2 py-1">
          <Ionicons name="eye-outline" size={14} color="#111827" />
          <Text className="ml-1 text-xs font-semibold text-gray-900">
            {post?.views || 0}
          </Text>
        </View>

        {/* PLAY ICON */}

        {!playing && (
          <View className="absolute inset-0 items-center justify-center">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-black/60">
              <Ionicons name="play" size={25} color="#FFFFFF" />
            </View>
          </View>
        )}
      </Pressable>

      {/* VIDEO PREVIEW MODAL */}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 bg-black">

          {/* TOP ACTIONS */}

          <View className="absolute left-4 right-4 top-12 z-30 flex-row items-center">
            <Pressable
              onPress={closePreview}
              className="h-10 w-10 items-center justify-center rounded-full bg-white"
            >
              <Ionicons name="close" size={24} color="#111827" />
            </Pressable>

            <Pressable
              onPress={handleOptionId}
              className="ml-3 h-10 w-10 items-center justify-center rounded-full bg-white"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={21}
                color="#111827"
              />
            </Pressable>

            {openOptionId && (
              <View className="absolute left-12 top-12 z-40 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                <Pressable
                  onPress={() => {
                    setSelectedPost?.(post);
                    setShowDeleteModal?.(true);
                    setOpenOptionId(false);
                  }}
                  className="px-4 py-3"
                >
                  <Text className="font-semibold text-gray-800">
                    Delete
                  </Text>
                </Pressable>

                <View className="h-px bg-gray-200" />

                <Pressable
                  onPress={() => {
                    setOpenOptionId(false);
                    setShares(true);
                  }}
                  className="px-4 py-3"
                >
                  <Text className="font-semibold text-gray-800">
                    Share
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* VIDEO PLAYER */}

          <Pressable
            onPress={showVideoControls}
            className="flex-1 items-center justify-center px-2"
          >
            <VideoView
              player={previewPlayer}
              style={{
                width: "100%",
                height: "75%",
              }}
              contentFit="contain"
              nativeControls={false}
              allowsFullscreen
            />

            {/* LOADING */}

            {videoLoading && (
              <View className="absolute items-center justify-center">
                <ActivityIndicator size="large" color="#FFFFFF" />
              </View>
            )}

            {/* CENTER PLAY / PAUSE */}

            {showOverlay && (
              <Pressable
                onPress={togglePlay}
                className="absolute h-16 w-16 items-center justify-center rounded-full bg-black/65"
              >
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={34}
                  color="#FFFFFF"
                />
              </Pressable>
            )}

            {/* TOP CONTROLS */}

            {showOverlay && (
              <View className="absolute right-3 top-3 flex-row items-center gap-2">

                <Pressable
                  onPress={toggleMute}
                  className="h-10 w-10 items-center justify-center rounded-full bg-black/70"
                >
                  <Ionicons
                    name={isMuted ? "volume-mute" : "volume-high"}
                    size={20}
                    color="#FFFFFF"
                  />
                </Pressable>

                <View className="w-28 rounded-full bg-black/70 px-2">
                  <Slider
                    minimumValue={0}
                    maximumValue={1}
                    value={isMuted ? 0 : volume}
                    onValueChange={handleVolumeChange}
                    minimumTrackTintColor="#FFFFFF"
                    maximumTrackTintColor="#777777"
                    thumbTintColor="#FFFFFF"
                  />
                </View>

                <Pressable
                  onPress={() => setShowSpeed((previous) => !previous)}
                  className="h-10 min-w-12 items-center justify-center rounded-full bg-black/70 px-2"
                >
                  <Text className="text-xs font-bold text-white">
                    {playbackRate}x
                  </Text>
                </Pressable>
              </View>
            )}

            {/* SPEED OPTIONS */}

            {showSpeed && (
              <View className="absolute right-3 top-16 z-20 w-36 rounded-xl bg-black/90 p-3">
                <Text className="mb-2 text-sm font-semibold text-white">
                  Playback speed
                </Text>

                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                  <Pressable
                    key={speed}
                    onPress={() => {
                      setPlaybackRate(speed);
                      setShowSpeed(false);
                    }}
                    className={`rounded-lg px-3 py-2 ${
                      playbackRate === speed ? "bg-blue-600" : ""
                    }`}
                  >
                    <Text className="text-sm text-white">
                      {speed}x
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* BOTTOM PROGRESS */}

            {showOverlay && (
              <View className="absolute bottom-5 left-4 right-4 rounded-xl bg-black/70 px-3 py-2">
                <View className="flex-row items-center">
                  <Text className="w-12 text-xs text-white">
                    {formatTime(currentTime)}
                  </Text>

                  <View className="flex-1">
                    <Slider
                      minimumValue={0}
                      maximumValue={duration > 0 ? duration : 1}
                      value={
                        duration > 0
                          ? Math.min(currentTime, duration)
                          : 0
                      }
                      onSlidingStart={() => setIsSeeking(true)}
                      onValueChange={handleSeekChange}
                      onSlidingComplete={() => setIsSeeking(false)}
                      disabled={!duration}
                      minimumTrackTintColor="#FFFFFF"
                      maximumTrackTintColor="#777777"
                      thumbTintColor="#FFFFFF"
                    />
                  </View>

                  <Text className="w-12 text-right text-xs text-white">
                    {formatTime(duration)}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>

          {/* REACTION / COMMENT / SHARE */}

          <View className="absolute bottom-24 right-2 z-20">
            <ProfileVideoCommentReactionShare
              post={post}
              setOpen={setOpen}
              counts={counts}
              total={total}
              me={me}
              firstUser={firstUser}
              others={others}
              allUsers={allUsers}
              myReaction={myReaction}
              reactionList={reactionList}
              reactionLoading={reactionLoading}
              toggleReaction={toggleReaction}
              onLikeClick={onLikeClick}
              showReactions={showReactions}
              setShowReactions={setShowReactions}
              showEmojiPicker={showEmojiPicker}
              setShowEmojiPicker={setShowEmojiPicker}
              showUsersPopup={showUsersPopup}
              setShowUsersPopup={setShowUsersPopup}
              currentUser={currentUser}
              getColor={getColor}

              postComments={postComments}
              setPostComments={setPostComments}
              commentsByPost={commentsByPost}
              setCommentsByPost={setCommentsByPost}
              commentInputRef={commentInputRef}
              focusCommentInput={focusCommentInput}
              newComment={newComment}
              setNewComment={setNewComment}
              loading={loading}
              setLoading={setLoading}
              showEmoji={showEmoji}
              setShowEmoji={setShowEmoji}
              emojiList={emojiList}
              setEmojiList={setEmojiList}

              chats={chats}
              setPostIdModal={setPostIdModal}
              shares={shares}
              setShares={setShares}
              setMessageOpenShare={setMessageOpenShare}
              handleShare={handleShare}
              sending={sending}
              messageOpenShare={messageOpenShare}
              selectedChats={selectedChats}
              setSelectedChats={setSelectedChats}
              setSending={setSending}
              shareToChat={shareToChat}
              postIdModal={postIdModal}
            />
          </View>
        </View>
      </Modal>

      {/* SHARE OPTIONS MODAL */}

      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-5">
          <View className="w-full max-w-sm rounded-2xl border border-gray-200/20 bg-white p-5">

            <View className="mb-5 flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-center text-lg font-bold text-gray-900">
                  Share
                </Text>
                <Text className="mt-1 text-center text-xs text-gray-500">
                  Choose how you want to share this
                </Text>
              </View>

              <Pressable
                onPress={() => setShares(false)}
                className="absolute right-0 top-0 h-8 w-8 items-center justify-center rounded-full bg-gray-800"
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="mb-4 flex-row items-center rounded-xl border border-gray-200 p-3"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-100">
                <Ionicons name="chatbubbles" size={22} color="#2563EB" />
              </View>

              <View className="ml-3 flex-1">
                <Text className="text-sm font-semibold text-gray-900">
                  Chat List
                </Text>
                <Text className="text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>
            </Pressable>

            <View className="h-px bg-gray-200" />

            <View className="mt-4 flex-row justify-between">
              <Pressable
                onPress={() => handleShare("facebook")}
                className="flex-1 items-center rounded-xl p-2"
              >
                <FontAwesome5 name="facebook" size={25} color="#1877F2" />
                <Text className="mt-1 text-[10px] text-gray-700">
                  Facebook
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("whatsapp")}
                className="flex-1 items-center rounded-xl p-2"
              >
                <FontAwesome5 name="whatsapp" size={25} color="#25D366" />
                <Text className="mt-1 text-[10px] text-gray-700">
                  WhatsApp
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("twitter")}
                className="flex-1 items-center rounded-xl p-2"
              >
                <FontAwesome5 name="twitter" size={25} color="#1DA1F2" />
                <Text className="mt-1 text-[10px] text-gray-700">
                  Twitter
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("telegram")}
                className="flex-1 items-center rounded-xl p-2"
              >
                <FontAwesome5 name="telegram" size={25} color="#229ED9" />
                <Text className="mt-1 text-[10px] text-gray-700">
                  Telegram
                </Text>
              </Pressable>
            </View>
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
        <View className="flex-1 justify-center bg-black/70 px-4 py-8">
          <View className="max-h-[85%] w-full rounded-2xl border border-gray-200/20 bg-white p-5">

            {/* HEADER */}

            <View className="mb-4 flex-row items-center justify-between">
              <View>
                <Text className="text-lg font-bold text-gray-900">
                  Share to chat
                </Text>
                <Text className="mt-1 text-xs text-gray-500">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
                className="h-8 w-8 items-center justify-center rounded-full bg-gray-800"
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* SELECTED COUNT */}

            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-xs font-semibold text-red-500">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CHAT LIST */}

            <ScrollView
              className="flex-shrink"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleSelectedChat(chat.id)}
                    className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                      isSelected
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="h-11 w-11 rounded-full bg-gray-200"
                      />
                    ) : (
                      <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-500">
                        <Text className="text-lg font-bold text-white">
                          {getInitial(fullName)}
                        </Text>
                      </View>
                    )}

                    <View className="ml-3 flex-1">
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-semibold ${
                          isSelected ? "text-blue-600" : "text-gray-900"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="mt-0.5 text-[11px] text-gray-500">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`h-7 w-7 items-center justify-center rounded-full ${
                        isSelected
                          ? "bg-blue-600"
                          : "border-2 border-gray-300"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="#FFFFFF"
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#9CA3AF"
                  />
                  <Text className="mt-2 text-sm text-gray-500">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* SEND */}

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={sendToSelectedChats}
              className={`mt-4 flex-row items-center justify-center rounded-xl py-3 ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <>
                  <ActivityIndicator color="#FFFFFF" />
                  <Text className="ml-2 font-semibold text-white">
                    Sending...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="send" size={17} color="#FFFFFF" />
                  <Text className="ml-2 font-semibold text-white">
                    Send
                    {selectedChats.length > 0
                      ? ` (${selectedChats.length})`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>

            {/* CANCEL */}

            <Pressable
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              disabled={sending}
              className="mt-2 items-center rounded-xl bg-gray-200 py-3"
            >
              <Text className="font-semibold text-gray-700">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* DELETE CONFIRMATION */}

      <Modal
        visible={Boolean(showDeleteModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal?.(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full max-w-xs rounded-xl bg-white p-5">
            <Text className="text-center text-base font-semibold text-gray-900">
              Are you sure you want to delete this post?
            </Text>

            <View className="mt-5 flex-row justify-end gap-2">
              <Pressable
                onPress={() => setShowDeleteModal?.(false)}
                className="rounded-lg bg-gray-800 px-4 py-2"
              >
                <Text className="text-sm font-semibold text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  handleDelete(selectedPost?.id || post?.id)
                }
                disabled={loadingProfile}
                className="min-w-20 items-center rounded-lg bg-red-500 px-4 py-2"
              >
                {loadingProfile ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="text-sm font-semibold text-white">
                    Delete
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* POST FEED MODAL */}

      {postIdModal && (
        <PostFeedIdModalProfile
          total={total}
          others={others}
          setShowUsersPopup={setShowUsersPopup}
          me={me}
          image={image}
          setImage={setImage}
          video={video}
          setVideo={setVideo}
          postComments={postComments}
          loading={loading}
          setLoading={setLoading}
          showUsersPopup={showUsersPopup}
          currentUser={currentUser}
          usersPreview={usersPreview}
          user={user}
          counts={counts}
          setShowReactions={setShowReactions}
          reactionLoading={reactionLoading}
          setPostComments={setPostComments}
          commentsByPost={commentsByPost}
          setCommentsByPost={setCommentsByPost}
          showReactions={showReactions}
          reactionList={reactionList}
          commentInputRef={commentInputRef}
          toggleReaction={toggleReaction}
          onLikeClick={onLikeClick}
          focusCommentInput={focusCommentInput}
          myReaction={myReaction}
          postId={post.id}
          post={postIdModal}
          firstUser={firstUser}
          onClose={() => setPostIdModal(null)}
          getColor={getColor}
          allUsers={allUsers}
          newComment={newComment}
          setNewComment={setNewComment}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          emojiList={emojiList}
          setEmojiList={setEmojiList}
          chats={chats}
          setPostIdModal={setPostIdModal}
          postIdModal={postIdModal}
          setShowEmojiPicker={setShowEmojiPicker}
          showEmojiPicker={showEmojiPicker}
        />
      )}
    </View>
  );
}
