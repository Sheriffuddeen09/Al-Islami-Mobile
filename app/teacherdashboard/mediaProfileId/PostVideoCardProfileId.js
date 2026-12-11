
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
  StatusBar,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
  useEventListener,
} from "expo-video";

import Slider from "@react-native-community/slider";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";

import ProfileVideoCommentReactionShare
  from "../../pages/post/previewimagevideo/ProfileVideoCommentReactionShare";

export default function PostVideoCardProfileId({
  v,
  post,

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
  selectedChats,
  setSelectedChats,

  shareToChat,
  postIdModal,

  setSending,
  setMessageOpenShare,

  chats = [],

  // Pass true only when this card is visible.
  isVisible = false,
}) {
  const videoViewRef = useRef(null);
  const viewedRef = useRef(false);

  const [open, setOpen] = useState(false);
  const [openOption, setOpenOption] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  const selectedChatIds = selectedChats || [];

  const videoSource = v?.url
    ? { uri: v.url }
    : null;

  // Card player.
  const cardPlayer = useVideoPlayer(videoSource, (player) => {
    player.loop = true;
    player.muted = true;
  });

  // Preview player.
  const previewPlayer = useVideoPlayer(videoSource, (player) => {
    player.loop = false;
    player.muted = false;
  });

  const formatTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const markViewed = useCallback(async () => {
    if (viewedRef.current || !post?.id) return;

    viewedRef.current = true;

    try {
      await import("../../Api/axios").then(({ default: api }) =>
        api.post(`/api/post/${post.id}/view`)
      );
    } catch (error) {
      console.error("Failed to mark video viewed:", error);
    }
  }, [post?.id]);

  // Card autoplay is controlled by the parent list.
  useEffect(() => {
    if (open) {
      cardPlayer.pause();
      return;
    }

    if (isVisible && videoSource) {
      cardPlayer.muted = true;
      cardPlayer.play();
    } else {
      cardPlayer.pause();
    }

    return () => {
      cardPlayer.pause();
    };
  }, [isVisible, open, cardPlayer, v?.url]);

  // Track card playback and mark the video viewed.
  useEventListener(cardPlayer, "playingChange", ({ isPlaying: playing }) => {
    if (playing) {
      markViewed();
    }
  });

  // Preview playback events.
  useEventListener(previewPlayer, "playingChange", ({ isPlaying: playing }) => {
    setIsPlaying(playing);
    setVideoLoading(false);
  });

  useEventListener(previewPlayer, "statusChange", ({ status }) => {
    setVideoLoading(status === "loading");
  });

  useEventListener(previewPlayer, "timeUpdate", (event) => {
    const time = event.currentTime || 0;
    const videoDuration = event.duration || previewPlayer.duration || 0;

    setCurrentTime(time);

    if (Number.isFinite(videoDuration) && videoDuration > 0) {
      setDuration(videoDuration);
    }
  });

  useEventListener(previewPlayer, "playToEnd", () => {
    setIsPlaying(false);
    setShowOverlay(true);
    setCurrentTime(previewPlayer.duration || 0);
  });

  const showVideoControls = () => {
    setShowOverlay(true);
  };

  const openPreview = () => {
    if (!videoSource) return;

    cardPlayer.pause();

    setOpen(true);
    setOpenOption(false);
    setShowOverlay(true);
    setShowSpeed(false);
    setCurrentTime(0);
    setDuration(0);
    setVideoLoading(true);

    previewPlayer.currentTime = 0;
    previewPlayer.volume = volume;
    previewPlayer.muted = isMuted;
    previewPlayer.playbackRate = playbackRate;

    previewPlayer.play();
    markViewed();
  };

  const closePreview = () => {
    previewPlayer.pause();

    setOpen(false);
    setOpenOption(false);
    setShowSpeed(false);
    setShowOverlay(true);
    setIsPlaying(false);
    setVideoLoading(false);
    setCurrentTime(0);
  };

  const togglePlayPause = () => {
    showVideoControls();

    if (isPlaying) {
      previewPlayer.pause();
    } else {
      previewPlayer.play();
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    setIsMuted(nextMuted);
    previewPlayer.muted = nextMuted;

    showVideoControls();
  };

  const handleVolumeChange = (value) => {
    const nextVolume = Math.max(0, Math.min(1, value));

    setVolume(nextVolume);
    previewPlayer.volume = nextVolume;

    const muted = nextVolume === 0;
    setIsMuted(muted);
    previewPlayer.muted = muted;

    showVideoControls();
  };

  const handleSeek = (value) => {
    setCurrentTime(value);
    previewPlayer.seekTo(value);
    showVideoControls();
  };

  const handleSpeedChange = (value) => {
    setPlaybackRate(value);
    previewPlayer.playbackRate = value;
    showVideoControls();
  };

  const handleFullscreen = async () => {
    try {
      await videoViewRef.current?.enterFullscreen();
    } catch (error) {
      console.log("Fullscreen error:", error);
    }
  };

  const handleOption = () => {
    setOpenOption((previous) => !previous);
    showVideoControls();
  };

  const closeShareToChat = () => {
    setMessageOpenShare(false);
    setSelectedChats([]);
  };

  const toggleChatSelection = (chatId) => {
    setSelectedChats((previous) => {
      const selected = previous || [];

      return selected.includes(chatId)
        ? selected.filter((id) => id !== chatId)
        : [...selected, chatId];
    });
  };

  const sendToSelectedChats = async () => {
    if (!selectedChatIds.length || sending) return;

    try {
      setSending(true);

      for (const chatId of selectedChatIds) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);
    } catch (error) {
      console.error("Share to chat failed:", error);
      Alert.alert("Sharing failed", "Unable to share this video to all selected chats.");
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

  return (
    <View className="w-full">

      {/* VIDEO CARD */}
      <Pressable
        onPress={openPreview}
        className="relative w-full aspect-video bg-black rounded-xl overflow-hidden"
      >
        <VideoView
          player={cardPlayer}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
        />

        {!isVisible && (
          <View className="absolute inset-0 items-center justify-center bg-black/20">
            <View className="w-12 h-12 rounded-full bg-black/60 items-center justify-center">
              <Ionicons name="play" size={25} color="white" />
            </View>
          </View>
        )}
      </Pressable>

      {/* VIDEO PREVIEW MODAL */}
      <Modal
        visible={open}
        animationType="fade"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <StatusBar hidden />

        <View className="flex-1 bg-black">

          {/* TOP ACTIONS */}
          <View className="absolute top-12 left-4 z-30 flex-row items-center gap-3">
            <Pressable
              onPress={closePreview}
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons name="close" size={25} color="black" />
            </Pressable>

            <View>
              <Pressable
                onPress={handleOption}
                className="w-10 h-10 rounded-full bg-white items-center justify-center"
              >
                <Ionicons name="ellipsis-vertical" size={22} color="black" />
              </Pressable>

              {openOption && (
                <View className="absolute top-12 left-0 w-36 rounded-xl bg-white p-2 shadow-lg">
                  <Pressable
                    onPress={() => {
                      setOpenOption(false);
                      setShares(!shares);
                    }}
                    className="flex-row items-center p-3"
                  >
                    <Ionicons name="share-social-outline" size={19} color="#222" />
                    <Text className="ml-2 text-gray-900 font-semibold">
                      Share
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* VIDEO */}
          <Pressable
            onPress={showVideoControls}
            className="flex-1 justify-center items-center"
          >
            <VideoView
              ref={videoViewRef}
              player={previewPlayer}
              style={{ width: "100%", height: "100%" }}
              contentFit="contain"
              nativeControls={false}
              allowsPictureInPicture
            />

            {/* LOADING */}
            {videoLoading && (
              <View className="absolute inset-0 items-center justify-center">
                <ActivityIndicator size="large" color="white" />
              </View>
            )}

            {/* PLAY / PAUSE */}
            {showOverlay && (
              <Pressable
                onPress={togglePlayPause}
                className="absolute w-16 h-16 rounded-full bg-black/60 items-center justify-center"
              >
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={32}
                  color="white"
                />
              </Pressable>
            )}

            {/* TOP VIDEO CONTROLS */}
            {showOverlay && (
              <View className="absolute top-28 right-3 flex-row items-center gap-2">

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

                <View className="w-24">
                  <Slider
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

                <Pressable
                  onPress={() => setShowSpeed((previous) => !previous)}
                  className="px-3 py-2 rounded-full bg-black/60"
                >
                  <Text className="text-white font-bold">
                    {playbackRate}x
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleFullscreen}
                  className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                >
                  <Ionicons name="scan" size={21} color="white" />
                </Pressable>
              </View>
            )}

            {/* SPEED SELECTOR */}
            {showOverlay && showSpeed && (
              <View className="absolute top-40 right-4 bg-black/90 rounded-xl p-3">
                <Text className="text-white text-center mb-2 font-semibold">
                  Playback speed
                </Text>

                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                  <Pressable
                    key={speed}
                    onPress={() => {
                      handleSpeedChange(speed);
                      setShowSpeed(false);
                    }}
                    className="px-5 py-2"
                  >
                    <Text
                      className={`text-center ${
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

            {/* BOTTOM PROGRESS */}
            {showOverlay && (
              <View className="absolute bottom-8 left-3 right-3 bg-black/70 rounded-xl px-3 py-2">
                <View className="flex-row items-center">
                  <Text className="text-white text-xs w-12">
                    {formatTime(currentTime)}
                  </Text>

                  <View className="flex-1">
                    <Slider
                      minimumValue={0}
                      maximumValue={duration > 0 ? duration : 1}
                      value={Math.min(currentTime, duration || 1)}
                      disabled={!duration}
                      minimumTrackTintColor="#ffffff"
                      maximumTrackTintColor="#777777"
                      thumbTintColor="#ffffff"
                      onSlidingStart={showVideoControls}
                      onValueChange={handleSeek}
                    />
                  </View>

                  <Text className="text-white text-xs w-12 text-right">
                    {formatTime(duration)}
                  </Text>
                </View>
              </View>
            )}
          </Pressable>

          {/* REACTIONS / COMMENTS / SHARE */}
          <View className="absolute right-2 top-1/2">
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
      </Modal>

      {/* SOCIAL SHARE MODAL */}
      <Modal
        visible={!!shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center px-5">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">

            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-gray-900 dark:text-white text-lg font-bold">
                Share video
              </Text>

              <Pressable onPress={() => setShares(false)}>
                <Ionicons name="close-circle" size={28} color="#888" />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-5"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons name="chatbubbles" size={23} color="#2563eb" />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-bold text-gray-900 dark:text-white">
                  Chat List
                </Text>
                <Text className="text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={20} color="#888" />
            </Pressable>

            <View className="flex-row justify-around border-t border-gray-200 dark:border-gray-700 pt-5">

              <Pressable
                onPress={() => handleShare("facebook")}
                className="items-center"
              >
                <FontAwesome5 name="facebook" size={27} color="#1877F2" />
                <Text className="text-xs mt-2 text-gray-700 dark:text-gray-200">
                  Facebook
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("whatsapp")}
                className="items-center"
              >
                <FontAwesome5 name="whatsapp" size={27} color="#25D366" />
                <Text className="text-xs mt-2 text-gray-700 dark:text-gray-200">
                  WhatsApp
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("twitter")}
                className="items-center"
              >
                <FontAwesome5 name="twitter" size={27} color="#1DA1F2" />
                <Text className="text-xs mt-2 text-gray-700 dark:text-gray-200">
                  Twitter
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleShare("telegram")}
                className="items-center"
              >
                <FontAwesome5 name="telegram" size={27} color="#229ED9" />
                <Text className="text-xs mt-2 text-gray-700 dark:text-gray-200">
                  Telegram
                </Text>
              </Pressable>

            </View>
          </View>
        </View>
      </Modal>

      {/* SHARE TO CHAT MODAL */}
      <Modal
        visible={!!messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={closeShareToChat}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 flex-1 max-h-[85%]">

            {/* HEADER */}
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Share to chat
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable onPress={closeShareToChat}>
                <Ionicons name="close-circle" size={28} color="#888" />
              </Pressable>
            </View>

            {/* SELECTED COUNT */}
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-xs text-gray-500">
                {selectedChatIds.length === 0
                  ? "No chat selected"
                  : `${selectedChatIds.length} chat${selectedChatIds.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChatIds.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-xs text-red-500 font-semibold">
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
                const selected = selectedChatIds.includes(chat.id);
                const { fullName, avatar } = getChatDetails(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleChatSelection(chat.id)}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      selected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`font-semibold text-sm ${
                          selected
                            ? "text-blue-600"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-xs text-gray-500 mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        selected
                          ? "bg-blue-600"
                          : "border-2 border-gray-300"
                      }`}
                    >
                      {selected && (
                        <Ionicons name="checkmark" size={18} color="white" />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="items-center justify-center py-12">
                  <Ionicons name="chatbubbles-outline" size={38} color="#999" />
                  <Text className="text-gray-500 mt-3">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* SEND */}
            <Pressable
              disabled={sending || selectedChatIds.length === 0}
              onPress={sendToSelectedChats}
              className={`mt-4 rounded-xl py-4 flex-row items-center justify-center ${
                sending || selectedChatIds.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <>
                  <ActivityIndicator color="white" />
                  <Text className="text-white font-semibold ml-2">
                    Sending...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="send" size={18} color="white" />
                  <Text className="text-white font-semibold ml-2">
                    Send
                    {selectedChatIds.length > 0
                      ? ` (${selectedChatIds.length})`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>

            {/* CANCEL */}
            <Pressable
              disabled={sending}
              onPress={closeShareToChat}
              className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
            >
              <Text className="text-gray-800 dark:text-white font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
