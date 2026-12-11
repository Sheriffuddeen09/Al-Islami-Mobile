
import React, {
  useCallback,
  useEffect,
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
  BackHandler,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
  useEvent,
} from "expo-video";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";

import ProfileVideoCommentReactionShare from "../../pages/post/previewimagevideo/ProfileVideoCommentReactionShare";


/* =========================================================
   FORMAT VIDEO TIME
========================================================= */

const formatTime = (value) => {
  const seconds = Number(value);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};


/* =========================================================
   PROFILE VIDEO CARD
========================================================= */

function ProfileVideoCardPlayer({
  url,
  isVisible = true,
  onPlay,
  onPress,
}) {
  const player = useVideoPlayer(url, (player) => {
    player.loop = true;
    player.muted = true;
    player.timeUpdateEventInterval = 1;
  });

  const [playing, setPlaying] = useState(false);

  const playingEvent = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  useEffect(() => {
    setPlaying(playingEvent.isPlaying);
  }, [playingEvent.isPlaying]);

  useEffect(() => {
    if (isVisible) {
      player.play();
    } else {
      player.pause();
    }
  }, [isVisible, player]);

  useEffect(() => {
    const subscription = player.addListener("playingChange", (event) => {
      if (event.isPlaying && onPlay) {
        onPlay();
      }
    });

    return () => subscription.remove();
  }, [player, onPlay]);

  return (
    <Pressable
      onPress={onPress}
      className="w-full aspect-video bg-black rounded-xl overflow-hidden"
    >
      <VideoView
        player={player}
        style={{ width: "100%", height: "100%" }}
        contentFit="cover"
        nativeControls={false}
      />

      {!playing && (
        <View className="absolute inset-0 items-center justify-center bg-black/20">
          <View className="w-12 h-12 rounded-full bg-black/60 items-center justify-center">
            <Ionicons name="play" size={25} color="white" />
          </View>
        </View>
      )}
    </Pressable>
  );
}


/* =========================================================
   VIDEO PREVIEW PLAYER
========================================================= */

function ProfileVideoPreview({
  url,
  onClose,
}) {
  const player = useVideoPlayer(url, (player) => {
    player.loop = false;
    player.muted = true;
    player.volume = 1;
    player.playbackRate = 1;
    player.timeUpdateEventInterval = 0.25;
  });

  const [showControls, setShowControls] = useState(true);
  const [showSpeed, setShowSpeed] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [buffering, setBuffering] = useState(true);

  const playingEvent = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  const timeEvent = useEvent(player, "timeUpdate", {
    currentTime: player.currentTime,
  });

  const statusEvent = useEvent(player, "statusChange", {
    status: player.status,
  });

  const isPlaying = playingEvent.isPlaying;

  useEffect(() => {
    player.play();

    return () => {
      player.pause();
    };
  }, [player]);

  useEffect(() => {
    if (Number.isFinite(timeEvent.currentTime)) {
      setCurrentTime(timeEvent.currentTime);
    }

    if (Number.isFinite(player.duration) && player.duration > 0) {
      setDuration(player.duration);
    }
  }, [timeEvent.currentTime, player]);

  useEffect(() => {
    if (statusEvent.status === "readyToPlay") {
      setBuffering(false);

      if (Number.isFinite(player.duration) && player.duration > 0) {
        setDuration(player.duration);
      }
    } else if (statusEvent.status === "loading") {
      setBuffering(true);
    }
  }, [statusEvent.status, player]);

  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true);
      return;
    }

    const timer = setTimeout(() => {
      setShowControls(false);
      setShowSpeed(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, [isPlaying, currentTime]);

  const showVideoControls = useCallback(() => {
    setShowControls(true);
  }, []);

  const togglePlay = () => {
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }

    showVideoControls();
  };

  const toggleMute = () => {
    const nextMuted = !muted;

    setMuted(nextMuted);
    player.muted = nextMuted;

    showVideoControls();
  };

  const changeVolume = (value) => {
    const nextValue = Math.max(0, Math.min(1, value));

    setVolume(nextValue);
    player.volume = nextValue;

    const nextMuted = nextValue === 0;

    setMuted(nextMuted);
    player.muted = nextMuted;

    showVideoControls();
  };

  const changeSpeed = (value) => {
    setPlaybackRate(value);
    player.playbackRate = value;

    showVideoControls();
  };

  const seek = (value) => {
    const nextValue = Math.max(0, Math.min(duration, value));

    player.currentTime = nextValue;
    setCurrentTime(nextValue);

    showVideoControls();
  };

  const toggleFullscreen = () => {
    // VideoView allows native fullscreen through its fullscreen button.
    // The native player remains usable without the browser Fullscreen API.
    showVideoControls();
  };

  return (
    <View className="flex-1 bg-black justify-center">
      <Pressable
        onPress={showVideoControls}
        className="flex-1 justify-center"
      >
        <VideoView
          player={player}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
          nativeControls={false}
          allowsFullscreen
          allowsPictureInPicture
        />

        {buffering && (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        {showControls && (
          <>
            {/* TOP CONTROLS */}

            <View className="absolute top-5 right-3 left-3 flex-row items-center justify-end">
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={toggleMute}
                  className="w-10 h-10 rounded-full bg-black/70 items-center justify-center"
                >
                  <Ionicons
                    name={muted ? "volume-mute" : "volume-high"}
                    size={21}
                    color="white"
                  />
                </Pressable>

                <Pressable
                  onPress={() => changeVolume(volume >= 1 ? 0 : 1)}
                  className="px-3 h-10 rounded-full bg-black/70 flex-row items-center justify-center"
                >
                  <Text className="text-white text-xs">
                    Volume {Math.round((muted ? 0 : volume) * 100)}%
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setShowSpeed((prev) => !prev)}
                  className="px-3 h-10 rounded-full bg-black/70 items-center justify-center"
                >
                  <Text className="text-white text-xs font-semibold">
                    {playbackRate}x
                  </Text>
                </Pressable>

                <Pressable
                  onPress={toggleFullscreen}
                  className="w-10 h-10 rounded-full bg-black/70 items-center justify-center"
                >
                  <Ionicons name="expand" size={20} color="white" />
                </Pressable>
              </View>
            </View>

            {/* SPEED OPTIONS */}

            {showSpeed && (
              <View className="absolute top-20 right-3 bg-black/90 rounded-xl p-3">
                <Text className="text-white text-xs mb-3 font-semibold">
                  Playback speed
                </Text>

                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                  <Pressable
                    key={speed}
                    onPress={() => {
                      changeSpeed(speed);
                      setShowSpeed(false);
                    }}
                    className="py-2 px-3"
                  >
                    <Text
                      className={`text-sm ${
                        playbackRate === speed
                          ? "text-blue-400 font-bold"
                          : "text-white"
                      }`}
                    >
                      {speed}x
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* CENTER PLAY / PAUSE */}

            <View className="absolute inset-0 items-center justify-center">
              <Pressable
                onPress={togglePlay}
                className="w-16 h-16 rounded-full bg-black/60 items-center justify-center"
              >
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={34}
                  color="white"
                />
              </Pressable>
            </View>

            {/* BOTTOM PROGRESS */}

            <View className="absolute bottom-5 left-4 right-4">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-white text-xs">
                  {formatTime(currentTime)}
                </Text>

                <Text className="text-white text-xs">
                  {formatTime(duration)}
                </Text>
              </View>

              <View className="h-2 bg-white/30 rounded-full overflow-hidden">
                <View
                  className="h-full bg-white rounded-full"
                  style={{
                    width: `${
                      duration > 0
                        ? Math.min((currentTime / duration) * 100, 100)
                        : 0
                    }%`,
                  }}
                />
              </View>

              <View className="flex-row items-center justify-between mt-3">
                <Pressable
                  onPress={() => seek(Math.max(0, currentTime - 10))}
                  className="px-3 py-2 rounded-lg bg-black/60"
                >
                  <Text className="text-white text-xs">-10s</Text>
                </Pressable>

                <Pressable
                  onPress={() => seek(Math.min(duration, currentTime + 10))}
                  className="px-3 py-2 rounded-lg bg-black/60"
                >
                  <Text className="text-white text-xs">+10s</Text>
                </Pressable>
              </View>

              {/* VOLUME CONTROLS */}

              <View className="flex-row items-center mt-3 gap-3">
                <Pressable onPress={toggleMute}>
                  <Ionicons
                    name={muted ? "volume-mute" : "volume-medium"}
                    size={20}
                    color="white"
                  />
                </Pressable>

                <View className="flex-1 flex-row gap-1">
                  {[0, 0.25, 0.5, 0.75, 1].map((level) => (
                    <Pressable
                      key={level}
                      onPress={() => changeVolume(level)}
                      className={`flex-1 h-2 rounded-full ${
                        !muted && volume >= level
                          ? "bg-white"
                          : "bg-white/30"
                      }`}
                    />
                  ))}
                </View>

                <Text className="text-white text-xs">
                  {muted ? "Muted" : `${Math.round(volume * 100)}%`}
                </Text>
              </View>
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function PostVideoCardProfile({
  v,
  post,
  setEditContent,
  setSelectedPost,
  setShowEditModal,
  setShowDeleteModal,
  chats = [],
  selectedPost,
  loadingProfile,
  showDeleteModal,
  handleDelete,
  setPosts,
  fetchProfile,
  commentsByPost,
  setCommentsByPost,
  currentUser,
  total_reaction,
  me,
  reactionList,
  reactionLoading,
  myReaction,
  toggleReaction,
  onLikeClick,
  setEmojiList,
  focusCommentInput,
  emojiList,
  showEmoji,
  setShowEmoji,
  loading,
  newComment,
  setNewComment,
  commentInputRef,
  postComments,
  setPostComments,
  getColor,
  setShowReactions,
  showReactions,
  showUsersPopup,
  setShowUsersPopup,
  showEmojiPicker,
  setShowEmojiPicker,
  allUsers,
  firstUser,
  counts,
  others,
  setLoading,
  setPostIdModal,
  setShares,
  shares,
  handleShare,
  sending,
  messageOpenShare,
  selectedChats = [],
  setSelectedChats,
  shareToChat,
  postIdModal,
  setSending,
  setMessageOpenShare,

  // Pass false when this card is outside the visible feed area.
  isVisible = true,
}) {
  const [open, setOpen] = useState(false);
  const [openOption, setOpenOption] = useState(false);

  const [viewed, setViewed] = useState(false);

  const markVideoViewed = useCallback(async () => {
    if (viewed || !post?.id) return;

    setViewed(true);

    try {
      await api.post(`/api/post/${post.id}/view`);
    } catch (error) {
      console.error("Failed to mark video as viewed:", error);
      setViewed(false);
    }
  }, [viewed, post?.id]);

  const closePreview = () => {
    setOpen(false);
    setOpenOption(false);
  };

  const closeShareToChat = () => {
    setMessageOpenShare(false);
    setSelectedChats([]);
  };

  const toggleSelectedChat = (chatId) => {
    setSelectedChats((previous) => {
      const current = Array.isArray(previous) ? previous : [];

      return current.includes(chatId)
        ? current.filter((id) => id !== chatId)
        : [...current, chatId];
    });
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
    } catch (error) {
      console.error("Failed to share video to chats:", error);
    } finally {
      setSending(false);
    }
  };

  const handleEdit = () => {
    setSelectedPost(post);
    setEditContent(post?.content || "");
    setShowEditModal(true);
    setOpenOption(false);
    closePreview();
  };

  const handleDeleteOption = () => {
    setSelectedPost(post);
    setShowDeleteModal(true);
    setOpenOption(false);
  };

  const handleShareOption = () => {
    setOpenOption(false);
    setShares(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedPost?.id || loadingProfile) return;

    await handleDelete(selectedPost.id);
  };

  const getChatUser = (chat) => {
    return (
      chat?.other_user ||
      chat?.other ||
      chat?.teacher ||
      chat?.student
    );
  };

  const getChatName = (chat) => {
    const user = getChatUser(chat);

    const firstName = user?.first_name || "";
    const lastName = user?.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      user?.name ||
      chat?.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const user = getChatUser(chat);

    return (
      user?.profile_image ||
      user?.profile_picture ||
      user?.avatar ||
      chat?.image ||
      null
    );
  };

  const modalVisible =
    open ||
    shares ||
    messageOpenShare ||
    showDeleteModal;

  return (
    <View className="w-full">

      {/* =====================================================
          VIDEO CARD
      ===================================================== */}

      <ProfileVideoCardPlayer
        url={v?.url}
        isVisible={isVisible && !open}
        onPlay={markVideoViewed}
        onPress={() => setOpen(true)}
      />

      {/* =====================================================
          MAIN MODAL

          Share, chat-share and delete screens are rendered
          inside this same Modal to avoid stacking native
          Modal components on Android.
      ===================================================== */}

      <Modal
        visible={!!modalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (messageOpenShare) {
            closeShareToChat();
          } else if (shares) {
            setShares(false);
          } else if (showDeleteModal) {
            setShowDeleteModal(false);
          } else {
            closePreview();
          }
        }}
      >
        <View className="flex-1 bg-black/90 justify-center">

          {/* =================================================
              SHARE TO CHAT SCREEN
          ================================================= */}

          {messageOpenShare ? (
            <View className="flex-1 bg-white dark:bg-neutral-950 mt-12 rounded-t-3xl p-5">

              <View className="flex-row items-center justify-between mb-5">
                <View>
                  <Text className="text-xl font-bold text-gray-900 dark:text-white">
                    Share to chat
                  </Text>

                  <Text className="text-xs text-gray-500 mt-1">
                    Select one or more chats
                  </Text>
                </View>

                <Pressable
                  onPress={closeShareToChat}
                  className="w-9 h-9 rounded-full bg-gray-200 dark:bg-neutral-800 items-center justify-center"
                >
                  <Ionicons name="close" size={21} color="white" />
                </Pressable>
              </View>

              {/* SELECTED COUNT */}

              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-xs text-gray-500">
                  {selectedChats.length === 0
                    ? "No chat selected"
                    : `${selectedChats.length} chat${
                        selectedChats.length > 1 ? "s" : ""
                      } selected`}
                </Text>

                {selectedChats.length > 0 && (
                  <Pressable onPress={() => setSelectedChats([])}>
                    <Text className="text-red-500 text-xs font-semibold">
                      Clear
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* CHAT LIST */}

              <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
              >
                {chats.map((chat) => {
                  const isSelected = selectedChats.includes(chat.id);
                  const name = getChatName(chat);
                  const avatar = getChatAvatar(chat);

                  return (
                    <Pressable
                      key={chat.id}
                      onPress={() => toggleSelectedChat(chat.id)}
                      className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                        isSelected
                          ? "bg-blue-50 dark:bg-blue-950 border-blue-500"
                          : "border-gray-200 dark:border-neutral-800"
                      }`}
                    >
                      {avatar ? (
                        <Image
                          source={{ uri: avatar }}
                          className="w-12 h-12 rounded-full"
                        />
                      ) : (
                        <View className="w-12 h-12 rounded-full bg-blue-600 items-center justify-center">
                          <Text className="text-white font-bold text-lg">
                            {name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}

                      <View className="flex-1 ml-3">
                        <Text
                          numberOfLines={1}
                          className={`font-semibold text-sm ${
                            isSelected
                              ? "text-blue-600"
                              : "text-gray-900 dark:text-white"
                          }`}
                        >
                          {name}
                        </Text>

                        <Text className="text-xs text-gray-500 mt-1">
                          {chat.type === "group" ? "Group" : "Chat"}
                        </Text>
                      </View>

                      <View
                        className={`w-7 h-7 rounded-full items-center justify-center ${
                          isSelected
                            ? "bg-blue-600"
                            : "border border-gray-400"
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
                  <View className="py-12 items-center">
                    <Ionicons
                      name="chatbubbles-outline"
                      size={40}
                      color="gray"
                    />

                    <Text className="text-gray-500 mt-3">
                      No chats available
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* SEND */}

              <Pressable
                disabled={sending || selectedChats.length === 0}
                onPress={sendToSelectedChats}
                className={`mt-4 rounded-xl py-4 flex-row items-center justify-center ${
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
                      size={17}
                      color="white"
                    />

                    <Text className="text-white font-semibold ml-2">
                      Send
                      {selectedChats.length > 0
                        ? ` (${selectedChats.length})`
                        : ""}
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={closeShareToChat}
                disabled={sending}
                className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-neutral-800 items-center"
              >
                <Text className="text-gray-800 dark:text-white font-semibold">
                  Cancel
                </Text>
              </Pressable>
            </View>

          ) : showDeleteModal ? (

            /* =================================================
               DELETE CONFIRMATION
            ================================================= */

            <View className="flex-1 items-center justify-center px-6">
              <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 w-full max-w-sm">

                <View className="items-center mb-3">
                  <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">
                    <Ionicons
                      name="trash-outline"
                      size={27}
                      color="#ef4444"
                    />
                  </View>
                </View>

                <Text className="text-center text-base font-semibold text-gray-900 dark:text-white">
                  Are you sure you want to delete this post?
                </Text>

                <View className="flex-row justify-end gap-3 mt-6">
                  <Pressable
                    onPress={() => setShowDeleteModal(false)}
                    className="px-4 py-3 rounded-lg bg-gray-200 dark:bg-neutral-700"
                  >
                    <Text className="text-gray-800 dark:text-white font-semibold">
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleConfirmDelete}
                    disabled={loadingProfile}
                    className="px-4 py-3 rounded-lg bg-red-500 min-w-20 items-center"
                  >
                    {loadingProfile ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="text-white font-semibold">
                        Delete
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            </View>

          ) : shares ? (

            /* =================================================
               SHARE OPTIONS
            ================================================= */

            <View className="flex-1 items-center justify-center px-5">
              <View className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-2xl p-5">

                <View className="flex-row items-center justify-between mb-5">
                  <View className="flex-1 items-center">
                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                      Share
                    </Text>

                    <Text className="text-xs text-gray-500 mt-1">
                      Choose how you want to share this
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setShares(false)}
                    className="absolute right-0 top-0 w-8 h-8 rounded-full bg-gray-800 items-center justify-center"
                  >
                    <Ionicons name="close" size={18} color="white" />
                  </Pressable>
                </View>

                {/* CHAT SHARE */}

                <Pressable
                  onPress={() => {
                    setMessageOpenShare(true);
                    setShares(false);
                  }}
                  className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-neutral-700 mb-5"
                >
                  <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center">
                    <Ionicons
                      name="chatbubble-ellipses"
                      size={24}
                      color="#2563eb"
                    />
                  </View>

                  <View className="ml-3 flex-1">
                    <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                      Chat List
                    </Text>

                    <Text className="text-xs text-gray-500 mt-1">
                      Share with your chats
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={19}
                    color="gray"
                  />
                </Pressable>

                {/* SOCIAL SHARE */}

                <View className="border-t border-gray-200 dark:border-neutral-700 pt-4">
                  <View className="flex-row justify-between">

                    <Pressable
                      onPress={() => handleShare("facebook")}
                      className="flex-1 items-center py-2"
                    >
                      <FontAwesome5
                        name="facebook"
                        size={25}
                        color="#1877F2"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 text-xs mt-2">
                        Facebook
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleShare("whatsapp")}
                      className="flex-1 items-center py-2"
                    >
                      <FontAwesome5
                        name="whatsapp"
                        size={25}
                        color="#25D366"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 text-xs mt-2">
                        WhatsApp
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleShare("twitter")}
                      className="flex-1 items-center py-2"
                    >
                      <FontAwesome5
                        name="twitter"
                        size={25}
                        color="#1DA1F2"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 text-xs mt-2">
                        Twitter
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleShare("telegram")}
                      className="flex-1 items-center py-2"
                    >
                      <FontAwesome5
                        name="telegram"
                        size={25}
                        color="#229ED9"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 text-xs mt-2">
                        Telegram
                      </Text>
                    </Pressable>

                  </View>
                </View>
              </View>
            </View>

          ) : (

            /* =================================================
               VIDEO PREVIEW
            ================================================= */

            <View className="flex-1 bg-black">

              {/* TOP BUTTONS */}

              <View className="absolute top-12 left-4 right-4 z-50 flex-row items-center justify-between">
                <Pressable
                  onPress={closePreview}
                  className="w-10 h-10 rounded-full bg-white items-center justify-center"
                >
                  <Ionicons name="close" size={23} color="black" />
                </Pressable>

                <Pressable
                  onPress={() => setOpenOption((prev) => !prev)}
                  className="w-10 h-10 rounded-full bg-white items-center justify-center"
                >
                  <Ionicons
                    name="ellipsis-vertical"
                    size={21}
                    color="black"
                  />
                </Pressable>
              </View>

              {/* OPTIONS MENU */}

              {openOption && (
                <View className="absolute top-24 right-4 z-50 bg-white rounded-xl w-44 overflow-hidden shadow-xl">

                  {post?.content?.trim() !== "" && post?.content && (
                    <Pressable
                      onPress={handleEdit}
                      className="px-4 py-3 border-b border-gray-100"
                    >
                      <Text className="text-gray-900 font-semibold">
                        Edit
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={handleDeleteOption}
                    className="px-4 py-3 border-b border-gray-100"
                  >
                    <Text className="text-gray-900 font-semibold">
                      Delete
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleShareOption}
                    className="px-4 py-3"
                  >
                    <Text className="text-gray-900 font-semibold">
                      Share
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* VIDEO PLAYER */}

              <View className="flex-1 justify-center">
                <ProfileVideoPreview
                  key={v?.url}
                  url={v?.url}
                  onClose={closePreview}
                />
              </View>

              {/* REACTIONS / COMMENTS / SHARE */}

              <View className="absolute right-2 top-1/2 z-40">
                <ProfileVideoCommentReactionShare
                  post={post}
                  counts={counts}
                  total={total_reaction}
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
                  setOpen={setOpen}
                />
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
