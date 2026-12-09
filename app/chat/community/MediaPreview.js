
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  StatusBar,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import Slider from "@react-native-community/slider";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import {
  ArrowLeft,
  Download,
  MoreVertical,
  Forward,
  Copy,
  Pin,
  PinOff,
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  ChevronDown,
} from "lucide-react-native";

import CommunityMediaReaction from "./CommunityMediaReaction";
import DeleteMessageModal from "./DeleteMessageModal";
import api from "../../Api/axios";
import PreviewMessageText from "../chatbox/PreviewMessageText";

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

export default function MediaPreview({
  showPreview,
  setShowPreview,
  previewMessage,
  authUser,
  isAdmin,
  react,
  msg,
  activeCommunity,
  reactionMsg,
  setReactionMsg,
  setMessages,
  openForward,
  setSelectedMessage,
  selectedMessage,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPinDuration, setShowPinDuration] = useState(false);
  const [pinningMessage, setPinningMessage] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [loadingPinId, setLoadingPinId] = useState(null);

  const [imageLoading, setImageLoading] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showVideoControls, setShowVideoControls] = useState(true);

  const controlsTimerRef = useRef(null);
  const playerReadyRef = useRef(false);

  const isImage = previewMessage?.type === "image";
  const isVideo = previewMessage?.type === "video";

  const mediaUrl = useMemo(() => {
    const file =
      previewMessage?.files?.[0]?.file_url ||
      previewMessage?.file_url ||
      previewMessage?.file;

    return getImage(file);
  }, [
    previewMessage?.files,
    previewMessage?.file_url,
    previewMessage?.file,
  ]);

  const player = useVideoPlayer(null, (instance) => {
    instance.loop = false;
  });

  // Load and play the selected video.
  useEffect(() => {
    if (!showPreview || !isVideo || !mediaUrl) {
      player.pause();
      setIsPlaying(false);
      setVideoLoading(false);
      return;
    }

    let cancelled = false;

    const loadVideo = async () => {
      try {
        setVideoLoading(true);
        setCurrentTime(0);
        setDuration(0);
        setShowVideoControls(true);

        player.pause();
        player.replace(mediaUrl);

        player.volume = volume;
        player.muted = isMuted;
        player.playbackRate = playbackRate;

        // Allow the player to load the new source before playback.
        await new Promise((resolve) => setTimeout(resolve, 250));

        if (!cancelled) {
          player.play();
        }
      } catch (error) {
        console.error("Video loading error:", error);
        if (!cancelled) {
          setVideoLoading(false);
          Toast.show({
            type: "error",
            text1: "Unable to load this video",
          });
        }
      }
    };

    loadVideo();

    return () => {
      cancelled = true;
      player.pause();
    };
  }, [showPreview, isVideo, mediaUrl, player]);

  // Listen for Expo Video player events.
  useEffect(() => {
    const playingSubscription = player.addListener(
      "playingChange",
      ({ isPlaying: playing }) => {
        setIsPlaying(playing);
      }
    );

    const statusSubscription = player.addListener(
      "statusChange",
      ({ status, error }) => {
        if (status === "readyToPlay") {
          setVideoLoading(false);
          setDuration(player.duration || 0);
        }

        if (status === "error") {
          console.error("Video player error:", error);
          setVideoLoading(false);
          Toast.show({
            type: "error",
            text1: "Unable to load this video",
          });
        }
      }
    );

    const timeSubscription = player.addListener(
      "timeUpdate",
      ({ currentTime: time }) => {
        setCurrentTime(time || 0);
        if (player.duration > 0) {
          setDuration(player.duration);
        }
      }
    );

    return () => {
      playingSubscription.remove();
      statusSubscription.remove();
      timeSubscription.remove();
    };
  }, [player]);

  // Reset preview state when the selected message changes.
  useEffect(() => {
    if (!showPreview) return;

    setMenuOpen(false);
    setShowSpeed(false);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);

    if (isImage) {
      setImageLoading(true);
      setVideoLoading(false);
    } else {
      setImageLoading(false);
    }

    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
    };
  }, [showPreview, previewMessage?.id, isImage]);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
      player.pause();
    };
  }, [player]);

  const formatTime = (time) => {
    const seconds = Number(time);

    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  const showVideoControlsNow = useCallback(() => {
    setShowVideoControls(true);

    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
    }

    if (isVideo && isPlaying && !videoLoading) {
      controlsTimerRef.current = setTimeout(() => {
        setShowVideoControls(false);
        setShowSpeed(false);
      }, 2500);
    }
  }, [isVideo, isPlaying, videoLoading]);

  useEffect(() => {
    if (!isVideo || !isPlaying || videoLoading) {
      setShowVideoControls(true);
      return;
    }

    showVideoControlsNow();

    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
    };
  }, [isVideo, isPlaying, videoLoading, showVideoControlsNow]);

  const togglePlay = () => {
    try {
      if (player.playing) {
        player.pause();
      } else {
        player.play();
      }
      showVideoControlsNow();
    } catch (error) {
      console.error("Video play error:", error);
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    player.muted = nextMuted;
    setIsMuted(nextMuted);

    if (!nextMuted && volume === 0) {
      player.volume = 1;
      setVolume(1);
    }

    showVideoControlsNow();
  };

  const handleVolumeChange = (value) => {
    const nextVolume = Number(value);

    setVolume(nextVolume);
    player.volume = nextVolume;
    player.muted = nextVolume === 0;
    setIsMuted(nextVolume === 0);

    showVideoControlsNow();
  };

  const handleSpeedChange = (value) => {
    const nextSpeed = Number(value);

    setPlaybackRate(nextSpeed);
    player.playbackRate = nextSpeed;

    showVideoControlsNow();
  };

  const handleSeek = (value) => {
    const nextTime = Number(value);

    setCurrentTime(nextTime);
    player.currentTime = nextTime;

    showVideoControlsNow();
  };

  const goFullScreen = () => {
    // Expo Video provides its native fullscreen control through VideoView.
    // This function reveals the controls so the user can access it.
    showVideoControlsNow();
  };

  const closePreview = () => {
    player.pause();
    setShowPreview(false);
    setMenuOpen(false);
    setShowSpeed(false);
    setReactionMsg(null);
  };

  const handlePin = async (message, days) => {
    if (!message?.id || loadingPinId !== null) return false;

    setLoadingPinId(message.id);

    try {
      await api.put("/api/communities/messages/pin", {
        message_id: message.id,
        community_id: activeCommunity?.id,
        days,
      });

      setMessages((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(message.id)
            ? {
                ...item,
                is_pinned: true,
                pin_expires_at: new Date(
                  Date.now() + days * 24 * 60 * 60 * 1000
                ).toISOString(),
              }
            : item
        )
      );

      setShowPinDuration(false);
      setPinningMessage(null);

      Toast.show({
        type: "success",
        text1: "Message pinned",
      });

      return true;
    } catch (error) {
      console.error("Pin error:", error);

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Failed to pin message",
      });

      return false;
    } finally {
      setLoadingPinId(null);
    }
  };

  const handleUnpin = async (message) => {
    if (!message?.id || loadingPinId !== null) return false;

    setLoadingPinId(message.id);

    try {
      await api.delete("/api/communities/messages/pin", {
        data: {
          message_id: message.id,
          community_id: activeCommunity?.id,
        },
      });

      setMessages((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(message.id)
            ? {
                ...item,
                is_pinned: false,
                pin_expires_at: null,
              }
            : item
        )
      );

      Toast.show({
        type: "success",
        text1: "Message unpinned",
      });

      return true;
    } catch (error) {
      console.error("Unpin error:", error);

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Failed to unpin message",
      });

      return false;
    } finally {
      setLoadingPinId(null);
    }
  };

  const openPinDuration = async (message) => {
    if (!message) return;

    if (message.is_pinned) {
      await handleUnpin(message);
      setSelectedMessage(null);
      setMenuOpen(false);
      return;
    }

    setPinningMessage(message);
    setShowPinDuration(true);
    setSelectedMessage(null);
    setMenuOpen(false);
  };

  const handleDownloadMessage = async (message) => {
    if (!message?.id) return;

    try {
      Toast.show({
        type: "info",
        text1: "Preparing download...",
      });

      const token = await AsyncStorage.getItem("token");

      const downloadUrl =
        `${API_BASE}/api/community/messages/download/${message.id}`;

      const fileName =
        message.file_name || `file-${message.id}`;

      const safeFileName = fileName.replace(/[^\w.-]/g, "_");
      const directory =
        FileSystem.cacheDirectory || FileSystem.documentDirectory;

      if (!directory) {
        throw new Error("Download directory is unavailable");
      }

      const destination = `${directory}${safeFileName}`;

      const result = await FileSystem.downloadAsync(
        downloadUrl,
        destination,
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );

      if (result.status < 200 || result.status >= 300) {
        throw new Error("Download failed");
      }

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType: message.type === "image"
            ? "image/*"
            : message.type === "video"
              ? "video/*"
              : undefined,
          dialogTitle: "Save or share media",
        });
      } else {
        Toast.show({
          type: "success",
          text1: "File downloaded",
          text2: "The file is in the app's cache directory.",
        });
      }
    } catch (error) {
      console.error("Download error:", error);

      Toast.show({
        type: "error",
        text1:
          error?.message || "Failed to download file",
      });
    }
  };

  const handleCopyLink = async (message) => {
    try {
      let file = null;

      if (message?.files?.length) {
        file = message.files[0]?.file_url;
      } else if (message?.file_url) {
        file = message.file_url;
      } else if (message?.file) {
        file = getImage(message.file);
      }

      if (!file) {
        Toast.show({
          type: "error",
          text1: "No media link found",
        });
        return;
      }

      await Clipboard.setStringAsync(file);

      Toast.show({
        type: "success",
        text1: "Media link copied",
      });
    } catch (error) {
      console.error(error);

      Toast.show({
        type: "error",
        text1: "Failed to copy link",
      });
    }
  };

  const handleCopyText = async (message) => {
    try {
      let text = "";

      if (message?.approvals?.length > 0) {
        const latestApproval =
          message.approvals[message.approvals.length - 1];

        text = latestApproval?.admin_response || "";
      } else {
        text = message?.message || "";
      }

      if (!text) {
        Toast.show({
          type: "error",
          text1: "No text found",
        });
        return;
      }

      await Clipboard.setStringAsync(text);

      Toast.show({
        type: "success",
        text1: "Text copied",
      });
    } catch (error) {
      console.error(error);

      Toast.show({
        type: "error",
        text1: "Failed to copy text",
      });
    }
  };

  function getImage(file) {
    if (!file || typeof file !== "string") return null;

    if (
      file.startsWith("http://") ||
      file.startsWith("https://") ||
      file.startsWith("file://") ||
      file.startsWith("content://")
    ) {
      return file;
    }

    return `${API_BASE}/storage/${file.replace(/^\/+/, "")}`;
  }

  const createdAt = previewMessage?.created_at
    ? new Date(previewMessage.created_at).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "";

  const groupedReactions = useMemo(() => {
    const reactions = msg?.reactions || [];
    const grouped = {};

    reactions.forEach((reaction) => {
      const emoji = reaction.emoji;

      if (!grouped[emoji]) {
        grouped[emoji] = {
          emoji,
          count: 0,
        };
      }

      grouped[emoji].count += 1;
    });

    return Object.values(grouped);
  }, [msg?.reactions]);

  if (!showPreview || !previewMessage) {
    return null;
  }

  return (
    <>
      <Modal
        visible={showPreview}
        animationType="fade"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <StatusBar hidden />

        <View className="flex-1 bg-black">
          {/* HEADER */}
          <View className="h-[70px] px-4 flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-2">
              <Pressable
                onPress={closePreview}
                className="mr-3 p-2"
              >
                <ArrowLeft size={25} color="#fff" />
              </Pressable>

              {activeCommunity?.community_image ? (
                <Image
                  source={{
                    uri: getImage(activeCommunity.community_image),
                  }}
                  className="w-10 h-10 rounded-full mr-2"
                />
              ) : null}

              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  className="text-white font-bold text-base"
                >
                  {activeCommunity?.community_name || "Community"}
                </Text>

                <Text className="text-white/60 text-xs mt-1">
                  {createdAt}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center">
              <Pressable
                onPress={() => handleDownloadMessage(previewMessage)}
                className="p-2 mr-1"
              >
                <Download size={23} color="#fff" />
              </Pressable>

              <Pressable
                onPress={() => setMenuOpen((prev) => !prev)}
                className="p-2"
              >
                <MoreVertical size={24} color="#fff" />
              </Pressable>
            </View>
          </View>

          {/* MENU */}
          {menuOpen && (
            <>
              <Pressable
                className="absolute inset-0 z-10"
                onPress={() => setMenuOpen(false)}
              />

              <View className="absolute right-4 top-[65px] z-20 w-48 bg-[#171717] rounded-xl overflow-hidden border border-white/10">
                <MenuItem
                  label="Forward"
                  icon={<Forward size={18} color="#fff" />}
                  onPress={() => {
                    openForward?.(previewMessage);
                    setMenuOpen(false);
                    setShowPreview(false);
                  }}
                />

                {(isImage || isVideo) && (
                  <MenuItem
                    label="Copy Link"
                    icon={<Copy size={17} color="#fff" />}
                    onPress={() => {
                      handleCopyLink(previewMessage);
                      setMenuOpen(false);
                    }}
                  />
                )}

                {(previewMessage?.message ||
                  previewMessage?.approvals?.length > 0) && (
                  <MenuItem
                    label="Copy Text"
                    icon={<Copy size={17} color="#fff" />}
                    onPress={() => {
                      handleCopyText(previewMessage);
                      setMenuOpen(false);
                    }}
                  />
                )}

                {isAdmin && (
                  <MenuItem
                    label={previewMessage.is_pinned ? "Unpin" : "Pin"}
                    icon={
                      previewMessage.is_pinned
                        ? <PinOff size={18} color="#fff" />
                        : <Pin size={18} color="#fff" />
                    }
                    onPress={() => openPinDuration(previewMessage)}
                  />
                )}
              </View>
            </>
          )}

          {/* MEDIA AREA */}
          <View className="flex-1 bg-black items-center justify-center">
            {isImage && mediaUrl ? (
              <View className="w-full h-full items-center justify-center">
                <Image
                  source={{ uri: mediaUrl }}
                  resizeMode="contain"
                  className="w-full h-full"
                  onLoadStart={() => setImageLoading(true)}
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    Toast.show({
                      type: "error",
                      text1: "Unable to load this image",
                    });
                  }}
                />

                {imageLoading && (
                  <View className="absolute">
                    <ActivityIndicator size="large" color="#fff" />
                  </View>
                )}
              </View>
            ) : null}

            {isVideo && mediaUrl ? (
              <View className="w-full h-full items-center justify-center">
                <VideoView
                  player={player}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                  contentFit="contain"
                  nativeControls={false}
                  allowsFullscreen
                  allowsPictureInPicture
                />

                {videoLoading && (
                  <View className="absolute">
                    <ActivityIndicator size="large" color="#fff" />
                  </View>
                )}

                {/* VIDEO TOP CONTROLS */}
                {showVideoControls && !videoLoading && (
                  <View className="absolute top-4 left-4 right-4 flex-row justify-end items-center">
                    <View className="flex-row items-center bg-black/70 rounded-full px-3 py-2 mr-2">
                      <Pressable onPress={toggleMute} className="mr-2">
                        {isMuted || volume === 0 ? (
                          <VolumeX size={20} color="#fff" />
                        ) : (
                          <Volume2 size={20} color="#fff" />
                        )}
                      </Pressable>

                      <View className="w-20">
                        <Slider
                          minimumValue={0}
                          maximumValue={1}
                          value={isMuted ? 0 : volume}
                          minimumTrackTintColor="#fff"
                          maximumTrackTintColor="#777"
                          thumbTintColor="#fff"
                          onValueChange={handleVolumeChange}
                        />
                      </View>
                    </View>

                    <Pressable
                      onPress={() => setShowSpeed((prev) => !prev)}
                      className="bg-black/70 rounded-full px-3 py-2 mr-2"
                    >
                      <Text className="text-white text-xs font-semibold">
                        {playbackRate}x
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={goFullScreen}
                      className="bg-black/70 rounded-full p-2"
                    >
                      <Maximize size={19} color="#fff" />
                    </Pressable>
                  </View>
                )}

                {/* SPEED OPTIONS */}
                {showSpeed && showVideoControls && (
                  <View className="absolute top-[65px] right-4 bg-[#171717] rounded-xl p-3 w-40 border border-white/10">
                    <Text className="text-white text-xs mb-2">
                      Playback speed
                    </Text>

                    {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                      <Pressable
                        key={speed}
                        onPress={() => {
                          handleSpeedChange(speed);
                          setShowSpeed(false);
                        }}
                        className="py-2 flex-row items-center justify-between"
                      >
                        <Text className="text-white">
                          {speed}x
                        </Text>

                        {playbackRate === speed && (
                          <Text className="text-green-400">✓</Text>
                        )}
                      </Pressable>
                    ))}
                  </View>
                )}

                {/* CENTER PLAY / PAUSE */}
                <Pressable
                  onPress={togglePlay}
                  onLongPress={showVideoControlsNow}
                  className="absolute items-center justify-center w-16 h-16 rounded-full bg-black/50 border border-white/30"
                >
                  {isPlaying ? (
                    <Pause size={30} color="#fff" fill="#fff" />
                  ) : (
                    <Play size={30} color="#fff" fill="#fff" />
                  )}
                </Pressable>

                {/* PROGRESS */}
                {showVideoControls && (
                  <View className="absolute bottom-4 left-4 right-4 bg-black/60 rounded-xl px-3 py-2">
                    <View className="flex-row items-center">
                      <Text className="text-white text-[10px] w-10">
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
                          disabled={duration <= 0}
                          minimumTrackTintColor="#fff"
                          maximumTrackTintColor="#666"
                          thumbTintColor="#fff"
                          onSlidingStart={showVideoControlsNow}
                          onValueChange={(value) => {
                            setCurrentTime(value);
                          }}
                          onSlidingComplete={handleSeek}
                        />
                      </View>

                      <Text className="text-white text-[10px] w-10 text-right">
                        {formatTime(duration)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            ) : null}

            {!mediaUrl && (
              <Text className="text-white/70 text-sm">
                No media available
              </Text>
            )}
          </View>

          {/* CAPTION */}
          {!!previewMessage.message && (
            <View className="mx-4 my-3 p-4 bg-[#111] rounded-xl">
              <PreviewMessageText msg={previewMessage} />
            </View>
          )}

          {/* REACTIONS */}
          <View className="px-4 pt-2 pb-6 flex-row items-center">
            {reactionMsg?.id === msg?.id && (
              <View className="mr-2">
                <CommunityMediaReaction
                  onReact={react}
                  message={reactionMsg}
                  isMine={
                    reactionMsg?.sender_id === authUser?.id
                  }
                  setShowReactions={() => setReactionMsg(null)}
                />
              </View>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="flex-1"
            >
              {groupedReactions.map((reaction) => (
                <View
                  key={reaction.emoji}
                  className="bg-[#1e1e1e] rounded-full px-3 py-2 mr-2 flex-row items-center"
                >
                  <Text className="text-white">
                    {reaction.emoji}
                    {reaction.count > 1
                      ? ` ${reaction.count}`
                      : ""}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <Pressable
              onPress={() => setReactionMsg(msg)}
              className="w-11 h-11 rounded-full bg-[#1e1e1e] items-center justify-center ml-2"
            >
              <Text className="text-xl">😊</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* DELETE MESSAGE MODAL */}
      <DeleteMessageModal
        open={showDeleteModal}
        message={selectedMessage}
        setMessages={setMessages}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedMessage(null);
        }}
      />

      {/* PIN DURATION MODAL */}
      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (loadingPinId === null) {
            setShowPinDuration(false);
            setPinningMessage(null);
          }
        }}
      >
        <View className="flex-1 bg-black/60 items-center justify-center px-5">
          <View className="w-full max-w-sm bg-white dark:bg-[#171717] rounded-2xl p-5">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-black dark:text-white font-semibold text-lg">
                Pin message
              </Text>

              <Pressable
                disabled={loadingPinId !== null}
                onPress={() => {
                  setShowPinDuration(false);
                  setPinningMessage(null);
                }}
              >
                <X
                  size={22}
                  color={loadingPinId !== null ? "#888" : "#999"}
                />
              </Pressable>
            </View>

            <Text className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              How long should this message stay pinned?
            </Text>

            {[7, 14, 30].map((days) => (
              <Pressable
                key={days}
                disabled={loadingPinId !== null}
                onPress={() => handlePin(pinningMessage, days)}
                className="border border-gray-300 dark:border-gray-700 rounded-xl p-4 mb-2"
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-black dark:text-white font-semibold">
                      {days} days
                    </Text>

                    <Text className="text-gray-500 text-xs mt-1">
                      Message will expire after {days} days
                    </Text>
                  </View>

                  {loadingPinId === pinningMessage?.id ? (
                    <ActivityIndicator color="#16a34a" />
                  ) : (
                    <ChevronDown
                      size={18}
                      color="#888"
                      style={{ transform: [{ rotate: "-90deg" }] }}
                    />
                  )}
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

function MenuItem({ label, onPress, icon }) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-4 py-3 active:bg-white/10"
    >
      {icon ? <View className="mr-3">{icon}</View> : null}
      <Text className="text-white text-sm">{label}</Text>
    </Pressable>
  );
}
