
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
  Image,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
  useWindowDimensions,
} from "react-native";

import { VideoView, useVideoPlayer, useEvent } from "expo-video";
import Slider from "@react-native-community/slider";
import {
  Eye,
  MessageCircle,
  X,
  Check,
  Send,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Gauge,
  Maximize,
  MoreVertical,
} from "lucide-react-native";

import api from "../../Api/axios";
import ProfileVideoCommentReactionShare from "../../pages/post/previewimagevideo/ProfileVideoCommentReactionShare";
import { useAuth } from "../../layout/AuthProvider";
import { PostFeedIdModalProfile } from "../mediaprofile/PostFeedIdModalProfile";

const REACTION_LIST = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

const formatTime = (value) => {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const COLORS = [
  "#f87171", "#60a5fa", "#4ade80", "#c084fc",
  "#f472b6", "#facc15", "#fb923c", "#818cf8",
  "#2dd4bf", "#22d3ee", "#34d399", "#a3e635",
  "#fbbf24", "#fb7185", "#e879f9", "#a78bfa",
  "#38bdf8", "#94a3b8", "#9ca3af", "#a1a1aa",
];

export default function VideoCardProfileId({
  v,
  post,
  chats,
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

  // Pass this from FlatList viewability to control feed autoplay.
  isVisible = false,

  // Supply your public website URL when sharing.
  shareBaseUrl,
}) {
  const { user: currentUser } = useAuth();
  const { width, height } = useWindowDimensions();

  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isSeeking, setIsSeeking] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);
  const [openOptionId, setOpenOptionId] = useState(false);

  const [showUsersPopup, setShowUsersPopup] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [counts, setCounts] = useState(post?.reaction_counts || {});
  const [myReaction, setMyReaction] = useState(post?.my_reaction || null);
  const [usersPreview, setUsersPreview] = useState([]);
  const [postIdModal, setPostIdModal] = useState(null);
  const [reactionLoading, setReactionLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const controlsTimerRef = useRef(null);
  const viewedRef = useRef(false);
  const commentInputRef = useRef(null);

  // One native player is used for both the feed card and expanded preview.
  const player = useVideoPlayer(v?.url || null, (instance) => {
    instance.loop = false;
    instance.muted = true;
    instance.timeUpdateEventInterval = 0.25;
  });

  const playingEvent = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  const statusEvent = useEvent(player, "statusChange", {
    status: player.status,
  });

  const timeEvent = useEvent(player, "timeUpdate", {
    currentTime: player.currentTime,
  });

  useEffect(() => {
    setPlaying(Boolean(playingEvent.isPlaying));
  }, [playingEvent.isPlaying]);

  useEffect(() => {
    setVideoLoading(statusEvent.status === "loading");
  }, [statusEvent.status]);

  useEffect(() => {
    const time = Number(timeEvent.currentTime || 0);
    setCurrentTime(time);

    if (Number.isFinite(player.duration) && player.duration > 0) {
      setDuration(player.duration);
    }
  }, [timeEvent.currentTime, player]);

  // Feed autoplay: parent should pass isVisible from FlatList viewability.
  useEffect(() => {
    if (open) return;

    if (isVisible) {
      player.muted = true;
      player.play();
    } else {
      player.pause();
    }
  }, [isVisible, open, player]);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
      player.pause();
    };
  }, [player]);

  const showVideoControls = useCallback(() => {
    setShowOverlay(true);

    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
    }

    if (playing && !videoLoading && open) {
      controlsTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
        setShowSpeed(false);
      }, 2500);
    }
  }, [playing, videoLoading, open]);

  const closePreview = () => {
    player.pause();
    setOpen(false);
    setShowSpeed(false);
    setShowOverlay(true);
    setExpanded(false);
  };

  const openPreview = () => {
    setOpen(true);
    setShowOverlay(true);
    setShowSpeed(false);
    setCurrentTime(Number(player.currentTime || 0));

    // Start muted to avoid unexpected audio on opening.
    player.muted = isMuted;
    player.volume = volume;
    player.playbackRate = playbackRate;
    player.play().catch(() => {});
  };

  const togglePlay = () => {
    if (playing) {
      player.pause();
    } else {
      player.play().catch(() => {});
    }
    showVideoControls();
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    player.muted = next;
    showVideoControls();
  };

  const handleVolumeChange = (value) => {
    const next = Number(value);
    setVolume(next);
    player.volume = next;

    const muted = next <= 0;
    setIsMuted(muted);
    player.muted = muted;
    showVideoControls();
  };

  const handleSeek = (value) => {
    const next = Number(value);
    setCurrentTime(next);
    player.currentTime = next;
    showVideoControls();
  };

  const handlePlaybackRate = (value) => {
    setPlaybackRate(value);
    player.playbackRate = value;
    showVideoControls();
  };

  const handleFullscreen = () => {
    // The preview is already displayed in a native full-screen Modal.
    // This toggles between a contained and expanded video layout.
    setExpanded((prev) => !prev);
    showVideoControls();
  };

  // Mark video viewed once when playback starts.
  useEffect(() => {
    if (!playing || viewedRef.current) return;

    viewedRef.current = true;

    api.post(`/api/post/${post.id}/view`).catch((error) => {
      console.error("Failed to mark video as viewed:", error);
    });
  }, [playing, post.id]);

  // Fetch reactions.
  useEffect(() => {
    let active = true;

    const fetchReactions = async () => {
      try {
        const res = await api.get(`/api/post/${post.id}/reactions`);

        if (!active) return;

        setCounts(res.data.counts || {});
        setUsersPreview(res.data.users || []);
        setMyReaction(res.data.my_reaction || null);
      } catch (error) {
        console.error("Failed to fetch reactions:", error);
      }
    };

    fetchReactions();

    return () => {
      active = false;
    };
  }, [post.id]);

  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      Alert.alert("Login required", "Please log in to react.");
      return;
    }

    if (reactionLoading) return;

    setReactionLoading(true);

    const previousCounts = counts;
    const previousReaction = myReaction;

    try {
      if (myReaction === emoji) {
        setMyReaction(null);

        setCounts((prev) => {
          const copy = { ...prev };
          copy[emoji] = Number(copy[emoji] || 0) - 1;

          if (copy[emoji] <= 0) delete copy[emoji];

          return copy;
        });

        setUsersPreview((prev) =>
          prev.filter((item) => item.id !== currentUser.id)
        );

        await api.delete(`/api/post/${post.id}/reaction`);
        return;
      }

      setCounts((prev) => {
        const copy = { ...prev };

        if (myReaction) {
          copy[myReaction] = Number(copy[myReaction] || 1) - 1;
          if (copy[myReaction] <= 0) delete copy[myReaction];
        }

        copy[emoji] = Number(copy[emoji] || 0) + 1;
        return copy;
      });

      setMyReaction(emoji);

      const res = await api.post(`/api/post/${post.id}/reaction`, {
        emoji,
      });

      if (res?.data?.counts) setCounts(res.data.counts);
      if (res?.data?.users) setUsersPreview(res.data.users.slice(0, 6));
      if (res?.data?.my_reaction) {
        setMyReaction(res.data.my_reaction);
      }
    } catch (error) {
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

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const uniqueUsers = Array.from(
    new Map(usersPreview.map((item) => [item.id, item])).values()
  );

  const me = uniqueUsers.find((item) => item.id === currentUser?.id);
  const others = uniqueUsers.filter((item) => item.id !== currentUser?.id);
  const firstUser = others[0];
  const allUsers = uniqueUsers;

  const getColor = (value) => {
    if (!value) return "#9ca3af";

    const str = String(value);
    let hash = 0;

    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }

    return COLORS[Math.abs(hash) % COLORS.length];
  };

  const focusCommentInput = () => {
    setTimeout(() => commentInputRef.current?.focus(), 0);
  };

  const shareUrl =
    post?.share_url ||
    (shareBaseUrl
      ? `${shareBaseUrl.replace(/\/$/, "")}/post/${post.id}/share`
      : null);

  const handleShare = async (platform) => {
    if (!shareUrl) {
      Alert.alert(
        "Share link unavailable",
        "Pass your public website URL using the shareBaseUrl prop, or provide post.share_url."
      );
      return;
    }

    const encoded = encodeURIComponent(shareUrl);

    const urls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
      whatsapp: `https://wa.me/?text=${encoded}`,
      twitter: `https://twitter.com/intent/tweet?url=${encoded}`,
      telegram: `https://t.me/share/url?url=${encoded}`,
    };

    try {
      const url = urls[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({ message: shareUrl });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      Alert.alert("Error", "Unable to share post.");
    }
  };

  const shareToChat = async (chatId) => {
    if (!shareUrl) {
      throw new Error("Share URL is unavailable.");
    }

    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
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
      Alert.alert("Success", "Post shared to selected chats.");
    } catch (error) {
      Alert.alert("Error", "Unable to share to all selected chats.");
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

    const firstName = chatUser?.first_name || "";
    const lastName = chatUser?.last_name || "";

    const fullName =
      `${firstName} ${lastName}`.trim() ||
      chatUser?.name ||
      chat.name ||
      "Unknown User";

    const avatar =
      chatUser?.profile_image ||
      chatUser?.profile_picture ||
      chatUser?.avatar ||
      chat.image ||
      null;

    return { fullName, avatar };
  };

  const toggleChatSelection = (chatId) => {
    setSelectedChats((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId]
    );
  };

  return (
    <View className="w-full">
      {/* VIDEO CARD */}
      <Pressable
        onPress={openPreview}
        className="relative w-full aspect-video overflow-hidden rounded-lg bg-black"
      >
        <VideoView
          player={player}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
        />

        {!playing && (
          <View className="absolute inset-0 items-center justify-center bg-black/20">
            <View className="rounded-full bg-black/60 p-3">
              <Play color="white" size={25} fill="white" />
            </View>
          </View>
        )}

        <View className="absolute bottom-2 left-2 flex-row items-center rounded-lg bg-gray-200 px-2 py-1">
          <Eye size={14} color="black" />
          <Text className="ml-1 text-xs text-black">
            {post.views || 0}
          </Text>
        </View>
      </Pressable>

      {/* VIDEO PREVIEW MODAL */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 items-center justify-center bg-black">
          {/* TOP BAR */}
          <View className="absolute left-3 right-3 top-12 z-20 flex-row items-center justify-between">
            <Pressable
              onPress={closePreview}
              className="h-10 w-10 items-center justify-center rounded-full bg-white"
            >
              <X size={22} color="black" />
            </Pressable>

            <Pressable
              onPress={() => setOpenOptionId((prev) => !prev)}
              className="h-10 w-10 items-center justify-center rounded-full bg-white"
            >
              <MoreVertical size={22} color="black" />
            </Pressable>
          </View>

          {openOptionId && (
            <View className="absolute right-3 top-24 z-30 w-36 rounded-lg bg-white p-1">
              <Pressable
                onPress={() => {
                  setOpenOptionId(false);
                  setShares(true);
                }}
                className="p-3"
              >
                <Text className="font-semibold text-gray-800">Share</Text>
              </Pressable>
            </View>
          )}

          {/* VIDEO */}
          <View
            className="w-full items-center justify-center bg-neutral-900"
            style={{
              height: expanded ? height : Math.min(height * 0.72, 560),
            }}
          >
            <VideoView
              player={player}
              style={{
                width: "100%",
                height: "100%",
              }}
              contentFit="contain"
              nativeControls={false}
              allowsFullscreen={false}
            />

            {videoLoading && (
              <View className="absolute inset-0 items-center justify-center">
                <ActivityIndicator size="large" color="white" />
              </View>
            )}

            {/* VIDEO CONTROLS */}
            {showOverlay && (
              <>
                <View className="absolute right-3 top-3 flex-row items-center gap-3">
                  <Pressable
                    onPress={toggleMute}
                    className="rounded-full bg-black/60 p-3"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX color="white" size={21} />
                    ) : (
                      <Volume2 color="white" size={21} />
                    )}
                  </Pressable>

                  <Pressable
                    onPress={() => setShowSpeed((prev) => !prev)}
                    className="rounded-full bg-black/60 p-3"
                  >
                    <Gauge color="white" size={21} />
                  </Pressable>

                  <Pressable
                    onPress={handleFullscreen}
                    className="rounded-full bg-black/60 p-3"
                  >
                    <Maximize color="white" size={21} />
                  </Pressable>
                </View>

                {/* VOLUME */}
                <View className="absolute left-4 right-4 top-20 flex-row items-center">
                  <VolumeX color="white" size={16} />
                  <Slider
                    style={{ flex: 1, height: 30, marginHorizontal: 8 }}
                    minimumValue={0}
                    maximumValue={1}
                    step={0.01}
                    value={isMuted ? 0 : volume}
                    minimumTrackTintColor="#ffffff"
                    maximumTrackTintColor="#777777"
                    thumbTintColor="#ffffff"
                    onValueChange={handleVolumeChange}
                  />
                  <Volume2 color="white" size={16} />
                </View>

                {/* SPEED SELECTOR */}
                {showSpeed && (
                  <View className="absolute right-4 top-32 z-30 rounded-xl bg-black/90 p-3">
                    <Text className="mb-2 text-center text-white">
                      Playback speed: {playbackRate}x
                    </Text>

                    <View className="flex-row flex-wrap justify-center gap-2">
                      {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
                        <Pressable
                          key={rate}
                          onPress={() => {
                            handlePlaybackRate(rate);
                            setShowSpeed(false);
                          }}
                          className={`rounded-lg px-3 py-2 ${
                            playbackRate === rate
                              ? "bg-blue-600"
                              : "bg-gray-700"
                          }`}
                        >
                          <Text className="text-white">{rate}x</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}

                {/* CENTER PLAY / PAUSE */}
                <Pressable
                  onPress={togglePlay}
                  className="absolute items-center justify-center rounded-full bg-black/60 p-5"
                >
                  {playing ? (
                    <Pause color="white" size={30} fill="white" />
                  ) : (
                    <Play color="white" size={30} fill="white" />
                  )}
                </Pressable>

                {/* PROGRESS */}
                <View className="absolute bottom-3 left-3 right-3">
                  <View className="flex-row items-center">
                    <Text className="w-12 text-xs text-white">
                      {formatTime(currentTime)}
                    </Text>

                    <Slider
                      style={{ flex: 1, height: 30 }}
                      minimumValue={0}
                      maximumValue={duration > 0 ? duration : 1}
                      value={
                        duration > 0
                          ? Math.min(currentTime, duration)
                          : 0
                      }
                      minimumTrackTintColor="#ffffff"
                      maximumTrackTintColor="#777777"
                      thumbTintColor="#ffffff"
                      disabled={!duration}
                      onSlidingStart={() => {
                        setIsSeeking(true);
                        showVideoControls();
                      }}
                      onValueChange={handleSeek}
                      onSlidingComplete={() => {
                        setIsSeeking(false);
                        showVideoControls();
                      }}
                    />

                    <Text className="w-12 text-right text-xs text-white">
                      {formatTime(duration)}
                    </Text>
                  </View>
                </View>
              </>
            )}

            {!showOverlay && (
              <Pressable
                onPress={showVideoControls}
                className="absolute inset-0"
              />
            )}
          </View>

          {/* REACTIONS / COMMENTS / SHARE */}
          <View className="absolute right-2 top-1/2 z-40">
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
              reactionList={REACTION_LIST}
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

      {/* SHARE MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 p-5">
          <View className="w-full max-w-sm rounded-2xl bg-white p-5">
            <View className="mb-5 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-gray-900">Share</Text>
              <Pressable onPress={() => setShares(false)}>
                <X size={22} color="#374151" />
              </Pressable>
            </View>

            <Text className="mb-4 text-sm text-gray-500">
              Choose how you want to share this
            </Text>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="mb-4 flex-row items-center rounded-xl border border-gray-200 p-3"
            >
              <View className="mr-3 rounded-full bg-blue-100 p-3">
                <MessageCircle size={22} color="#2563eb" />
              </View>
              <View>
                <Text className="font-semibold text-gray-900">Chat List</Text>
                <Text className="text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>
            </Pressable>

            <View className="flex-row justify-between border-t border-gray-200 pt-4">
              {[
                { id: "facebook", label: "Facebook", color: "#1877F2" },
                { id: "whatsapp", label: "WhatsApp", color: "#16a34a" },
                { id: "twitter", label: "Twitter", color: "#0ea5e9" },
                { id: "telegram", label: "Telegram", color: "#0284c7" },
              ].map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => handleShare(item.id)}
                  className="items-center px-1"
                >
                  <View
                    className="mb-1 h-10 w-10 items-center justify-center rounded-full"
                    style={{ backgroundColor: item.color }}
                  >
                    <Send size={18} color="white" />
                  </View>
                  <Text className="text-center text-[10px] text-gray-700">
                    {item.label}
                  </Text>
                </Pressable>
              ))}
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
        <View className="flex-1 justify-center bg-black/70 p-4">
          <View className="max-h-[85%] rounded-2xl bg-white p-5">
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
              >
                <X size={22} color="#374151" />
              </Pressable>
            </View>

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

            <ScrollView className="flex-grow">
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const { fullName, avatar } = getChatDetails(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleChatSelection(chat.id)}
                    className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                      isSelected
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="mr-3 h-11 w-11 rounded-full"
                      />
                    ) : (
                      <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-blue-500">
                        <Text className="font-bold text-white">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-medium ${
                          isSelected ? "text-blue-600" : "text-gray-900"
                        }`}
                      >
                        {fullName}
                      </Text>
                      <Text className="mt-1 text-[11px] text-gray-500">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`h-7 w-7 items-center justify-center rounded-full ${
                        isSelected ? "bg-blue-600" : "border-2 border-gray-300"
                      }`}
                    >
                      {isSelected && <Check size={16} color="white" />}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="items-center py-10">
                  <MessageCircle size={32} color="#9ca3af" />
                  <Text className="mt-2 text-sm text-gray-500">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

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
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Send size={18} color="white" />
                  <Text className="ml-2 font-semibold text-white">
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
              className="mt-2 items-center rounded-xl bg-gray-200 py-3"
            >
              <Text className="font-medium text-gray-700">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* REACTION / USERS MODAL */}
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
          reactionList={REACTION_LIST}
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
