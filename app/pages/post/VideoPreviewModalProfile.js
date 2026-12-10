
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
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  StatusBar,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";

import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

import api from "../../Api/axios";

import ProfileVideoModalCommentReactionShare from "./previewimagevideo/ProfileVideoModalCommentReactionShare";

export default function VideoPreviewModalProfile({
  open,
  setOpen,
  media = [],
  index = 0,
  setIndex,
  commentsByPost,
  setCommentsByPost,
  setPosts,
  chats = [],
  post,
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
  setMessageOpenShare,
  handleShare,
  sending,
  messageOpenShare,
  selectedChats = [],
  setSelectedChats,
  setSending,
  shareToChat,
  postIdModal,
}) {
  const [showOptions, setShowOptions] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);

  const [deleting, setDeleting] = useState(false);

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

  const controlsTimerRef = useRef(null);

  const current = media?.[index];

  // -----------------------------------------------------
  // VIDEO PLAYER
  // -----------------------------------------------------

  const player = useVideoPlayer(null, (videoPlayer) => {
    videoPlayer.loop = false;
    videoPlayer.muted = true;
    videoPlayer.volume = 1;
    videoPlayer.playbackRate = 1;
  });

  // -----------------------------------------------------
  // FORMAT TIME
  // -----------------------------------------------------

  const formatTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${String(mins).padStart(2, "0")}:${String(
      secs
    ).padStart(2, "0")}`;
  };

  // -----------------------------------------------------
  // SHOW / HIDE CONTROLS
  // -----------------------------------------------------

  const showVideoControls = useCallback(() => {
    setShowOverlay(true);

    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
    }

    if (isPlaying && !videoLoading) {
      controlsTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
        setShowSpeed(false);
      }, 2500);
    }
  }, [isPlaying, videoLoading]);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
    };
  }, []);

  // -----------------------------------------------------
  // OPEN / CHANGE VIDEO
  // -----------------------------------------------------

  useEffect(() => {
    if (!open || !current?.url) {
      player.pause();
      return;
    }

    let cancelled = false;

    const loadVideo = async () => {
      try {
        setCurrentTime(0);
        setDuration(0);
        setIsPlaying(false);
        setVideoLoading(true);
        setShowOverlay(true);
        setShowSpeed(false);
        setIsSeeking(false);

        player.pause();

        await player.replaceAsync(current.url);

        if (cancelled) return;

        player.currentTime = 0;
        player.volume = volume;
        player.muted = isMuted;
        player.playbackRate = playbackRate;

        // Attempt playback. Muted playback is more reliable
        // on mobile devices.
        player.play();
      } catch (error) {
        console.error("Video loading error:", error);

        if (!cancelled) {
          setVideoLoading(false);
          Alert.alert(
            "Video error",
            "Unable to load this video."
          );
        }
      }
    };

    loadVideo();

    return () => {
      cancelled = true;
      player.pause();
    };
  }, [open, current?.id, current?.url]);

  // -----------------------------------------------------
  // PLAYER EVENTS
  // -----------------------------------------------------

  useEffect(() => {
    const statusSubscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          setVideoLoading(false);

          if (player.duration > 0) {
            setDuration(player.duration);
          }
        }

        if (event.status === "error") {
          setVideoLoading(false);
          setIsPlaying(false);
        }
      }
    );

    const playingSubscription = player.addListener(
      "playingChange",
      (event) => {
        setIsPlaying(event.isPlaying);

        if (event.isPlaying) {
          setVideoLoading(false);
          showVideoControls();
        } else {
          setShowOverlay(true);
        }
      }
    );

    const timeSubscription = player.addListener(
      "timeUpdate",
      (event) => {
        if (!isSeeking) {
          setCurrentTime(event.currentTime || 0);
        }

        if (player.duration > 0) {
          setDuration(player.duration);
        }
      }
    );

    const endSubscription = player.addListener(
      "playToEnd",
      () => {
        setCurrentTime(player.duration || 0);
        setIsPlaying(false);
        setShowOverlay(true);
        setShowSpeed(false);
      }
    );

    return () => {
      statusSubscription.remove();
      playingSubscription.remove();
      timeSubscription.remove();
      endSubscription.remove();
    };
  }, [player, isSeeking, showVideoControls]);

  // -----------------------------------------------------
  // VOLUME SYNC
  // -----------------------------------------------------

  useEffect(() => {
    player.volume = volume;
    player.muted = isMuted;
  }, [volume, isMuted, player]);

  // -----------------------------------------------------
  // PLAYBACK SPEED SYNC
  // -----------------------------------------------------

  useEffect(() => {
    player.playbackRate = playbackRate;
  }, [playbackRate, player]);

  // -----------------------------------------------------
  // PLAY / PAUSE
  // -----------------------------------------------------

  const togglePlay = async () => {
    try {
      if (player.playing) {
        player.pause();
      } else {
        if (player.currentTime >= player.duration && player.duration > 0) {
          player.currentTime = 0;
        }

        player.play();
      }

      showVideoControls();
    } catch (error) {
      console.error("Video play error:", error);
    }
  };

  // -----------------------------------------------------
  // MUTE
  // -----------------------------------------------------

  const toggleMute = () => {
    const nextMuted = !isMuted;

    setIsMuted(nextMuted);
    player.muted = nextMuted;

    showVideoControls();
  };

  // -----------------------------------------------------
  // VOLUME
  // -----------------------------------------------------

  const handleVolumeChange = (value) => {
    const nextVolume = Number(value);

    if (!Number.isFinite(nextVolume)) return;

    setVolume(nextVolume);
    player.volume = nextVolume;

    const muted = nextVolume === 0;

    setIsMuted(muted);
    player.muted = muted;

    showVideoControls();
  };

  // -----------------------------------------------------
  // SEEK
  // -----------------------------------------------------

  const handleSeekStart = () => {
    setIsSeeking(true);
    showVideoControls();
  };

  const handleSeekChange = (value) => {
    const nextTime = Number(value);

    if (!Number.isFinite(nextTime)) return;

    setCurrentTime(nextTime);
    player.currentTime = nextTime;

    showVideoControls();
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
    showVideoControls();
  };

  // -----------------------------------------------------
  // CLOSE
  // -----------------------------------------------------

  const closePreview = () => {
    player.pause();

    setOpen(false);
    setShowOptions(false);
    setShowSpeed(false);
    setShowOverlay(true);
  };

  // -----------------------------------------------------
  // PREVIOUS
  // -----------------------------------------------------

  const goPrevious = () => {
    if (index <= 0) return;

    setIndex((previous) => Math.max(previous - 1, 0));

    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setShowOverlay(true);
    setShowSpeed(false);
  };

  // -----------------------------------------------------
  // NEXT
  // -----------------------------------------------------

  const goNext = () => {
    if (index >= media.length - 1) return;

    setIndex((previous) =>
      Math.min(previous + 1, media.length - 1)
    );

    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setShowOverlay(true);
    setShowSpeed(false);
  };

  // -----------------------------------------------------
  // DELETE VIDEO
  // -----------------------------------------------------

  const handleDelete = async () => {
    if (!current?.id || !post?.id || deleting) return;

    try {
      setDeleting(true);

      const res = await api.delete(
        `/api/video/media/${current.id}`
      );

      if (res.data?.post_deleted) {
        setPosts((previous) =>
          previous.filter((item) => item.id !== post.id)
        );

        setShowDeleteModal(false);
        closePreview();

        return;
      }

      setPosts((previous) =>
        previous.map((item) => {
          if (item.id !== post.id) return item;

          return {
            ...item,
            media: (item.media || []).filter(
              (mediaItem) => mediaItem.id !== current.id
            ),
          };
        })
      );

      setShowDeleteModal(false);

      if (media.length <= 1) {
        closePreview();
      } else if (index >= media.length - 1) {
        setIndex(Math.max(index - 1, 0));
      }
    } catch (error) {
      console.error("Video delete error:", error);

      Alert.alert(
        "Delete failed",
        error.response?.data?.message ||
          "Unable to delete this video. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  // -----------------------------------------------------
  // SHARE
  // -----------------------------------------------------

  const handleSocialShare = (platform) => {
    setShowShareModal(false);

    if (handleShare) {
      handleShare(platform);
    }
  };

  // -----------------------------------------------------
  // CHAT SELECTION
  // -----------------------------------------------------

  const toggleChatSelection = (chatId) => {
    setSelectedChats?.((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const getChatName = (chat) => {
    const user =
      chat.other_user ||
      chat.teacher ||
      chat.student;

    if (!user) return "Unknown User";

    return `${user.first_name || ""} ${
      user.last_name || ""
    }`.trim() || "Unknown User";
  };

  // -----------------------------------------------------
  // RENDER GUARD
  // -----------------------------------------------------

  if (!open || !current) {
    return null;
  }

  return (
    <Modal
      visible={open}
      animationType="fade"
      presentationStyle="fullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closePreview}
    >
      <StatusBar hidden />

      <View className="flex-1 bg-black">
        {/* VIDEO */}
        <Pressable
          onPress={showVideoControls}
          className="flex-1 items-center justify-center"
        >
          <VideoView
            player={player}
            style={{
              width: "100%",
              height: "100%",
            }}
            contentFit="contain"
            nativeControls={false}
            allowsPictureInPicture
          />

          {/* LOADING */}
          {videoLoading && (
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator
                size="large"
                color="#ffffff"
              />
            </View>
          )}

          {/* CENTER PLAY / PAUSE */}
          {showOverlay && !videoLoading && (
            <Pressable
              onPress={togglePlay}
              className="absolute w-16 h-16 rounded-full bg-black/60 items-center justify-center"
            >
              <Ionicons
                name={
                  isPlaying
                    ? "pause"
                    : "play"
                }
                size={34}
                color="white"
              />
            </Pressable>
          )}
        </Pressable>

        {/* TOP ACTIONS */}
        <View className="absolute top-12 right-4 z-50 flex-row items-center gap-3">
          <Pressable
            onPress={closePreview}
            className="w-10 h-10 rounded-full bg-white items-center justify-center"
          >
            <Ionicons
              name="close"
              size={25}
              color="black"
            />
          </Pressable>

          <Pressable
            onPress={() => {
              setShowOptions((previous) => !previous);
              showVideoControls();
            }}
            className="w-10 h-10 rounded-full bg-white items-center justify-center"
          >
            <Ionicons
              name="ellipsis-vertical"
              size={23}
              color="black"
            />
          </Pressable>
        </View>

        {/* OPTIONS MENU */}
        {showOptions && (
          <View className="absolute top-24 right-4 z-[60] w-40 bg-white rounded-xl overflow-hidden">
            <Pressable
              onPress={() => {
                setShowOptions(false);
                setShowDeleteModal(true);
              }}
              className="flex-row items-center gap-3 px-4 py-3"
            >
              <Ionicons
                name="trash-outline"
                size={19}
                color="#dc2626"
              />

              <Text className="text-red-600 font-semibold">
                Delete
              </Text>
            </Pressable>

            <View className="h-px bg-gray-200" />

            <Pressable
              onPress={() => {
                setShowOptions(false);
                setShowShareModal(true);
              }}
              className="flex-row items-center gap-3 px-4 py-3"
            >
              <Ionicons
                name="share-social-outline"
                size={19}
                color="#374151"
              />

              <Text className="text-gray-800 font-semibold">
                Share
              </Text>
            </Pressable>
          </View>
        )}

        {/* PREVIOUS / NEXT */}
        {media.length > 1 && (
          <>
            {index > 0 && (
              <Pressable
                onPress={goPrevious}
                className="absolute left-3 top-1/2 w-10 h-10 rounded-full bg-black/60 items-center justify-center"
              >
                <Ionicons
                  name="chevron-back"
                  size={26}
                  color="white"
                />
              </Pressable>
            )}

            {index < media.length - 1 && (
              <Pressable
                onPress={goNext}
                className="absolute right-3 top-1/2 w-10 h-10 rounded-full bg-black/60 items-center justify-center"
              >
                <Ionicons
                  name="chevron-forward"
                  size={26}
                  color="white"
                />
              </Pressable>
            )}
          </>
        )}

        {/* TOP VIDEO CONTROLS */}
        {showOverlay && (
          <View className="absolute top-28 left-4 right-4 z-40 flex-row items-center gap-3">
            {/* MUTE */}
            <Pressable
              onPress={toggleMute}
              className="w-9 h-9 rounded-full bg-black/70 items-center justify-center"
            >
              <Ionicons
                name={
                  isMuted
                    ? "volume-mute"
                    : "volume-high"
                }
                size={20}
                color="white"
              />
            </Pressable>

            {/* VOLUME */}
            <View className="flex-1 max-w-28">
              <Slider
                minimumValue={0}
                maximumValue={1}
                value={isMuted ? 0 : volume}
                onValueChange={handleVolumeChange}
                minimumTrackTintColor="#ffffff"
                maximumTrackTintColor="#777777"
                thumbTintColor="#ffffff"
              />
            </View>

            {/* SPEED */}
            <Pressable
              onPress={() =>
                setShowSpeed((previous) => !previous)
              }
              className="px-3 py-2 rounded-full bg-black/70"
            >
              <Text className="text-white text-xs font-bold">
                {playbackRate}x
              </Text>
            </Pressable>

            {/* SPEED MENU */}
            {showSpeed && (
              <View className="absolute top-12 right-0 bg-black/90 rounded-xl p-2">
                {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                  (speed) => (
                    <Pressable
                      key={speed}
                      onPress={() => {
                        setPlaybackRate(speed);
                        player.playbackRate = speed;
                        setShowSpeed(false);
                      }}
                      className={`px-5 py-2 rounded-lg ${
                        playbackRate === speed
                          ? "bg-blue-600"
                          : ""
                      }`}
                    >
                      <Text className="text-white text-sm">
                        {speed}x
                      </Text>
                    </Pressable>
                  )
                )}
              </View>
            )}
          </View>
        )}

        {/* COMMENT / REACTION / SHARE ACTIONS */}
        <View className="absolute right-1 top-1/2 z-40">
          <ProfileVideoModalCommentReactionShare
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

        {/* BOTTOM VIDEO CONTROLS */}
        {showOverlay && (
          <View className="absolute bottom-12 left-4 right-4 z-40">
            <View className="flex-row items-center gap-2">
              <Text className="text-white text-xs">
                {formatTime(currentTime)}
              </Text>

              <View className="flex-1">
                <Slider
                  minimumValue={0}
                  maximumValue={duration || 1}
                  value={Math.min(currentTime, duration || 0)}
                  onSlidingStart={handleSeekStart}
                  onValueChange={handleSeekChange}
                  onSlidingComplete={handleSeekEnd}
                  minimumTrackTintColor="#ffffff"
                  maximumTrackTintColor="#777777"
                  thumbTintColor="#ffffff"
                />
              </View>

              <Text className="text-white text-xs">
                {formatTime(duration)}
              </Text>
            </View>
          </View>
        )}

        {/* VIDEO COUNTER */}
        {media.length > 1 && (
          <View className="absolute bottom-3 self-center bg-black/70 rounded-full px-3 py-1">
            <Text className="text-white text-xs">
              {index + 1} / {media.length}
            </Text>
          </View>
        )}

        {/* DELETE CONFIRMATION */}
        <Modal
          visible={showDeleteModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}
        >
          <View className="flex-1 bg-black/70 items-center justify-center px-5">
            <View className="w-full max-w-sm bg-white rounded-2xl p-5">
              <Text className="text-lg font-bold text-gray-900">
                Delete Video
              </Text>

              <Text className="text-sm text-gray-600 mt-2">
                Are you sure you want to delete this video?
              </Text>

              <View className="flex-row justify-end gap-3 mt-6">
                <Pressable
                  onPress={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  className="px-4 py-3 rounded-lg bg-gray-200"
                >
                  <Text className="text-gray-800 font-semibold">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleDelete}
                  disabled={deleting}
                  className="px-4 py-3 rounded-lg bg-red-600 min-w-20 items-center"
                >
                  {deleting ? (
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
        </Modal>

        {/* SHARE MODAL */}
        <Modal
          visible={showShareModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowShareModal(false)}
        >
          <View className="flex-1 bg-black/70 items-center justify-center px-5">
            <View className="w-full max-w-sm bg-white rounded-2xl p-5">
              <View className="flex-row justify-between items-center mb-6">
                <Text className="text-lg font-bold text-gray-900">
                  Share Video
                </Text>

                <Pressable
                  onPress={() => setShowShareModal(false)}
                >
                  <Ionicons
                    name="close"
                    size={24}
                    color="#374151"
                  />
                </Pressable>
              </View>

              {/* CHAT SHARE */}
              <Pressable
                onPress={() => {
                  setShowShareModal(false);
                  setShowChatModal(true);
                }}
                className="items-center py-3"
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={35}
                  color="#2563eb"
                />

                <Text className="text-sm font-bold text-gray-800 mt-1">
                  Chat List
                </Text>
              </Pressable>

              <View className="h-px bg-gray-200 my-4" />

              {/* SOCIAL SHARE */}
              <View className="flex-row justify-around">
                <Pressable
                  onPress={() => handleSocialShare("facebook")}
                  className="items-center"
                >
                  <Ionicons
                    name="logo-facebook"
                    size={28}
                    color="#1877F2"
                  />
                  <Text className="text-xs text-gray-700 mt-1">
                    Facebook
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSocialShare("whatsapp")}
                  className="items-center"
                >
                  <Ionicons
                    name="logo-whatsapp"
                    size={28}
                    color="#25D366"
                  />
                  <Text className="text-xs text-gray-700 mt-1">
                    WhatsApp
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSocialShare("twitter")}
                  className="items-center"
                >
                  <Ionicons
                    name="logo-twitter"
                    size={28}
                    color="#1DA1F2"
                  />
                  <Text className="text-xs text-gray-700 mt-1">
                    Twitter
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSocialShare("telegram")}
                  className="items-center"
                >
                  <Ionicons
                    name="paper-plane"
                    size={28}
                    color="#229ED9"
                  />
                  <Text className="text-xs text-gray-700 mt-1">
                    Telegram
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* CHAT SHARE MODAL */}
        <Modal
          visible={showChatModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowChatModal(false)}
        >
          <View className="flex-1 bg-black/60 justify-center px-5">
            <View className="bg-white rounded-2xl p-5 max-h-[80%]">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-lg font-bold text-gray-900">
                  Share to chat
                </Text>

                <Pressable
                  onPress={() => setShowChatModal(false)}
                >
                  <Ionicons
                    name="close"
                    size={24}
                    color="#374151"
                  />
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {chats.map((chat) => {
                  const selected = selectedChats.includes(chat.id);

                  return (
                    <Pressable
                      key={chat.id}
                      onPress={() => toggleChatSelection(chat.id)}
                      className={`flex-row items-center gap-3 p-3 rounded-lg mb-1 ${
                        selected
                          ? "bg-blue-100"
                          : "bg-white"
                      }`}
                    >
                      <Ionicons
                        name={
                          selected
                            ? "checkbox"
                            : "square-outline"
                        }
                        size={22}
                        color={
                          selected
                            ? "#2563eb"
                            : "#9ca3af"
                        }
                      />

                      <Text className="flex-1 text-sm text-gray-900">
                        {getChatName(chat)}
                      </Text>
                    </Pressable>
                  );
                })}

                {chats.length === 0 && (
                  <Text className="text-center text-gray-500 py-6">
                    No chats available.
                  </Text>
                )}
              </ScrollView>

              <Pressable
                disabled={
                  sending || selectedChats.length === 0
                }
                onPress={shareToChat}
                className={`mt-4 py-3 rounded-lg items-center ${
                  sending || selectedChats.length === 0
                    ? "bg-gray-400"
                    : "bg-blue-600"
                }`}
              >
                {sending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold">
                    Send ({selectedChats.length})
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => setShowChatModal(false)}
                className="mt-2 py-3 rounded-lg bg-gray-200 items-center"
              >
                <Text className="text-gray-800 font-semibold">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
}
