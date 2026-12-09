
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import Slider from "@react-native-community/slider";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import Toast from "react-native-toast-message";

import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  Gauge,
  Maximize,
  MoreVertical,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react-native";

import ReactionMediaPopup from "./ReactionMediaPopup";
import DeleteModal from "../chatcomponent/DeleteModal";
import { ReportModal } from "../chatcomponent/ReportModal";
import PreviewMessageText from "./PreviewMessageText";

import { useAuth } from "../../layout/AuthProvider";
import api from "../../Api/axios";


// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

const API_BASE = (
  api.defaults.baseURL ||
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000"
).replace(/\/api\/?$/, "").replace(/\/$/, "");

const AVATAR_COLORS = [
  "#2563eb",
  "#7c3aed",
  "#db2777",
  "#ea580c",
  "#059669",
  "#0891b2",
  "#4f46e5",
  "#be123c",
];

const getColor = (name = "") => {
  const value = String(name || "A");
  const index = value.charCodeAt(0) % AVATAR_COLORS.length;

  return {
    backgroundColor: AVATAR_COLORS[index],
  };
};

const getInitial = (name = "") => {
  return String(name || "U").trim().charAt(0).toUpperCase();
};

const formatTime = (seconds = 0) => {
  const value = Number(seconds) || 0;

  if (!Number.isFinite(value)) return "0:00";

  const mins = Math.floor(value / 60);
  const secs = Math.floor(value % 60);

  return `${mins}:${String(secs).padStart(2, "0")}`;
};

const getFileExtension = (type = "") => {
  const value = String(type).toLowerCase();

  if (value.includes("video")) return ".mp4";
  if (value.includes("image")) return ".jpg";
  if (value.includes("audio")) return ".mp3";

  return ".file";
};


// ------------------------------------------------------
// COMPONENT
// ------------------------------------------------------

export default function MediaPreview({
  preview,
  setPreview,
  activeChat,
  react,
  setSelectedMessages,
  setUiState,
  isMine,
  setSelectedMsg,
  messages = [],
  selectedMessages = [],
  setForwardMessage,
  togglePin,
  setMessages,
  setActiveMenuId,
}) {
  const { user } = useAuth();

  // ----------------------------------------------------
  // PREVIEW DATA
  // ----------------------------------------------------

  const items = preview?.items || [];
  const index = preview?.index ?? 0;
  const current = items[index];

  // Find the original chat message associated with this
  // media item. MediaGrid items may have their own file ID.
  const msg = useMemo(() => {
    if (preview?.message) return preview.message;
    if (preview?.msg) return preview.msg;

    const found = messages.find(message => {
      if (message.id === current?.message_id) return true;
      if (message.id === current?.id) return true;

      return message.files?.some(file =>
        file.id === current?.id
      );
    });

    return found || current || null;
  }, [preview, messages, current]);

  const currentType = String(
    current?.type ||
    current?.media_type ||
    current?.mime_type ||
    ""
  ).toLowerCase();

  const isVideo =
    currentType === "video" ||
    currentType === "video_message" ||
    currentType.startsWith("video/");

  const isImage =
    currentType === "image" ||
    currentType.startsWith("image/");

  const isGroup = activeChat?.type === "group";

  const hasPrevious = index > 0;
  const hasNext = index < items.length - 1;

  // ----------------------------------------------------
  // MEDIA URL
  // ----------------------------------------------------

  const mediaUrl = useMemo(() => {
    if (!current) return null;

    const file =
      current.file ||
      current.file_url ||
      current.url ||
      current.path;

    if (!file || typeof file !== "string") return null;

    if (
      file.startsWith("http://") ||
      file.startsWith("https://")
    ) {
      return file;
    }

    if (file.startsWith("file://")) {
      return file;
    }

    if (file.startsWith("/")) {
      return `${API_BASE}${file}`;
    }

    if (file.startsWith("storage/")) {
      return `${API_BASE}/${file}`;
    }

    return `${API_BASE}/storage/${file}`;
  }, [current]);

  // ----------------------------------------------------
  // STATE
  // ----------------------------------------------------

  const [showMenu, setShowMenu] = useState(null);

  const [showReactionPopupId, setShowReactionPopupId] =
    useState(null);

  const [openDelete, setOpenDelete] = useState(false);
  const [reportMessage, setReportMessage] = useState(false);

  const [showPinDuration, setShowPinDuration] =
    useState(false);

  const [pinningMessage, setPinningMessage] = useState(null);
  const [pinLoading, setPinLoading] = useState(false);

  const [mediaLoading, setMediaLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [showSpeed, setShowSpeed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [copied, setCopied] = useState(false);
  const [seeking, setSeeking] = useState(false);

  // ----------------------------------------------------
  // REFS
  // ----------------------------------------------------

  const videoViewRef = useRef(null);
  const hideControlsTimer = useRef(null);

  const touchStart = useRef({
    x: 0,
    y: 0,
  });

  const navigationLockRef = useRef(false);

  // ----------------------------------------------------
  // VIDEO PLAYER
  // ----------------------------------------------------

  const player = useVideoPlayer(
    isVideo && mediaUrl ? { uri: mediaUrl } : null,
    videoPlayer => {
      videoPlayer.loop = false;
      videoPlayer.muted = false;
      videoPlayer.volume = 1;
      videoPlayer.playbackRate = 1;
    }
  );

  // ----------------------------------------------------
  // DISPLAY NAME
  // ----------------------------------------------------

  const displayName = useMemo(() => {
    if (isGroup) {
      return activeChat?.name || "Group";
    }

    const otherUser =
      activeChat?.other_user ||
      activeChat?.recipient ||
      activeChat?.user;

    if (otherUser) {
      const name = [
        otherUser.first_name,
        otherUser.last_name,
      ].filter(Boolean).join(" ");

      return name || otherUser.name || "User";
    }

    return activeChat?.name || "Media";
  }, [activeChat, isGroup]);

  const avatarName = displayName;

  // ----------------------------------------------------
  // NAVIGATION
  // ----------------------------------------------------

  const onBack = useCallback(() => {
    try {
      player.pause();
    } catch {}

    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }

    setPreview(null);
  }, [player, setPreview]);

  const prev = useCallback(() => {
    if (!hasPrevious || navigationLockRef.current) return;

    setShowMenu(null);
    setShowSpeed(false);
    setShowOverlay(true);

    setPreview(old => ({
      ...old,
      index: Math.max(0, (old?.index ?? 0) - 1),
    }));
  }, [hasPrevious, setPreview]);

  const next = useCallback(() => {
    if (!hasNext || navigationLockRef.current) return;

    setShowMenu(null);
    setShowSpeed(false);
    setShowOverlay(true);

    setPreview(old => ({
      ...old,
      index: Math.min(
        (old?.index ?? 0) + 1,
        (old?.items?.length ?? 1) - 1
      ),
    }));
  }, [hasNext, setPreview]);

  // ----------------------------------------------------
  // BACK BUTTON
  // ----------------------------------------------------

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onBack();
        return true;
      }
    );

    return () => subscription.remove();
  }, [onBack]);

  // ----------------------------------------------------
  // RESET WHEN MEDIA CHANGES
  // ----------------------------------------------------

  useEffect(() => {
    setMediaLoading(true);
    setImageLoading(isImage);
    setVideoLoading(isVideo);

    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    setShowSpeed(false);
    setShowOverlay(true);
    setShowMenu(null);

    navigationLockRef.current = isVideo;

    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }

    if (!mediaUrl) {
      setMediaLoading(false);
      setImageLoading(false);
      setVideoLoading(false);
      navigationLockRef.current = false;
    }

    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, [index, mediaUrl, isImage, isVideo]);

  // ----------------------------------------------------
  // VIDEO PLAYER STATUS
  // ----------------------------------------------------

  useEffect(() => {
    if (!isVideo || !mediaUrl || !player) return;

    let active = true;

    const updatePlayer = () => {
      if (!active) return;

      try {
        const status = player.status;

        if (status === "readyToPlay") {
          setVideoLoading(false);
          setMediaLoading(false);
          navigationLockRef.current = false;

          setDuration(Number(player.duration) || 0);
        }

        if (status === "error") {
          setVideoLoading(false);
          setMediaLoading(false);
          navigationLockRef.current = false;

          Toast.show({
            type: "error",
            text1: "Video could not be loaded",
          });
        }

        setIsPlaying(Boolean(player.playing));

        if (!seeking) {
          setCurrentTime(Number(player.currentTime) || 0);
        }

        const videoDuration = Number(player.duration) || 0;

        if (videoDuration > 0) {
          setDuration(videoDuration);
        }
      } catch {}
    };

    updatePlayer();

    const interval = setInterval(updatePlayer, 400);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [player, isVideo, mediaUrl, seeking]);

  // ----------------------------------------------------
  // PLAYER CLEANUP
  // ----------------------------------------------------

  useEffect(() => {
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }

      try {
        player.pause();
      } catch {}
    };
  }, [player]);

  // ----------------------------------------------------
  // IMAGE EVENTS
  // ----------------------------------------------------

  const handleImageLoad = () => {
    setImageLoading(false);
    setMediaLoading(false);
    navigationLockRef.current = false;
  };

  const handleImageError = () => {
    setImageLoading(false);
    setMediaLoading(false);
    navigationLockRef.current = false;

    Toast.show({
      type: "error",
      text1: "Unable to load image",
    });
  };

  // ----------------------------------------------------
  // VIDEO CONTROLS
  // ----------------------------------------------------

  const showVideoControls = useCallback(() => {
    setShowOverlay(true);

    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }

    if (isPlaying) {
      hideControlsTimer.current = setTimeout(() => {
        setShowOverlay(false);
        setShowSpeed(false);
      }, 3000);
    }
  }, [isPlaying]);

  const togglePlay = useCallback(() => {
    if (!player || videoLoading) return;

    try {
      if (player.playing) {
        player.pause();
        setIsPlaying(false);
        setShowOverlay(true);
      } else {
        player.play();
        setIsPlaying(true);
        showVideoControls();
      }
    } catch {
      Toast.show({
        type: "error",
        text1: "Unable to play this video",
      });
    }
  }, [player, videoLoading, showVideoControls]);

  const toggleMute = () => {
    const nextMuted = !isMuted;

    setIsMuted(nextMuted);

    try {
      player.muted = nextMuted;
    } catch {}
  };

  const handleVolumeChange = value => {
    const nextVolume = Math.max(0, Math.min(1, value));

    setVolume(nextVolume);

    const muted = nextVolume === 0;

    setIsMuted(muted);

    try {
      player.volume = nextVolume;
      player.muted = muted;
    } catch {}
  };

  const handleSpeedChange = value => {
    const nextRate = Number(value);

    setPlaybackRate(nextRate);

    try {
      player.playbackRate = nextRate;
    } catch {}
  };

  const handleSeekStart = () => {
    setSeeking(true);
  };

  const handleSeekChange = value => {
    setCurrentTime(Number(value));
  };

  const handleSeekEnd = value => {
    const seekTo = Number(value);

    try {
      player.currentTime = seekTo;
    } catch {}

    setCurrentTime(seekTo);
    setSeeking(false);
    showVideoControls();
  };

  const goFullScreen = async () => {
    try {
      await videoViewRef.current?.enterFullscreen();
    } catch {
      Toast.show({
        type: "info",
        text1: "Fullscreen is not available on this device",
      });
    }
  };

  // ----------------------------------------------------
  // SWIPE NAVIGATION
  // ----------------------------------------------------

  const handleTouchStart = event => {
    const touch = event.nativeEvent.touches?.[0];

    if (!touch) return;

    touchStart.current = {
      x: touch.pageX,
      y: touch.pageY,
    };
  };

  const handleTouchEnd = event => {
    const touch = event.nativeEvent.changedTouches?.[0];

    if (!touch) return;

    const dx = touch.pageX - touchStart.current.x;
    const dy = touch.pageY - touchStart.current.y;

    const threshold = 65;

    if (isVideo) {
      if (Math.abs(dy) < threshold) return;

      if (Math.abs(dy) > Math.abs(dx)) {
        if (dy < 0) {
          next();
        } else {
          prev();
        }
      }

      return;
    }

    if (Math.abs(dx) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) {
        next();
      } else {
        prev();
      }
    }
  };

  // ----------------------------------------------------
  // COPY
  // ----------------------------------------------------

  const copyText = async () => {
    const text = msg?.message || msg?.description;

    if (!text) return;

    try {
      await Clipboard.setStringAsync(String(text));

      setCopied(true);

      Toast.show({
        type: "success",
        text1: "Text copied",
      });

      setTimeout(() => setCopied(false), 2500);
    } catch {
      Toast.show({
        type: "error",
        text1: "Unable to copy text",
      });
    }
  };

  const copyMediaLink = async () => {
    if (!mediaUrl) return;

    try {
      await Clipboard.setStringAsync(mediaUrl);

      Toast.show({
        type: "success",
        text1: "Media link copied",
      });
    } catch {
      Toast.show({
        type: "error",
        text1: "Unable to copy link",
      });
    }
  };

  // ----------------------------------------------------
  // DOWNLOAD / SHARE
  // ----------------------------------------------------

  const handleDownload = async (type, message) => {
    if (!message?.id) {
      Toast.show({
        type: "error",
        text1: "Unable to identify this media",
      });
      return;
    }

    try {
      const token = await AsyncStorage.getItem("token");

      const downloadUrl =
        `${API_BASE}/api/messages/download/` +
        `${encodeURIComponent(type || "file")}/` +
        `${message.id}`;

      const extension = getFileExtension(type);

      const filename =
        `al-islami-${message.id}-${Date.now()}${extension}`;

      const directory =
        FileSystem.cacheDirectory || FileSystem.documentDirectory;

      if (!directory) {
        throw new Error("Storage directory unavailable");
      }

      const destination = `${directory}${filename}`;

      Toast.show({
        type: "info",
        text1: "Preparing media...",
      });

      const result = await FileSystem.downloadAsync(
        downloadUrl,
        destination,
        {
          headers: {
            Accept: "*/*",
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
          },
        }
      );

      if (result.status < 200 || result.status >= 300) {
        throw new Error("Download failed");
      }

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri);
      } else {
        Toast.show({
          type: "success",
          text1: "Media downloaded",
        });
      }
    } catch (error) {
      console.error("Media download error:", error);

      Toast.show({
        type: "error",
        text1: "Download failed",
        text2: error?.message || "Please try again",
      });
    }
  };

  // ----------------------------------------------------
  // FORWARD
  // ----------------------------------------------------

  const handleForward = () => {
    const selected = selectedMessages?.length
      ? messages.filter(message =>
          selectedMessages.some(
            selectedMessage =>
              selectedMessage.id === message.id ||
              selectedMessage === message.id
          )
        )
      : [msg].filter(Boolean);

    if (!selected.length) {
      Toast.show({
        type: "error",
        text1: "No messages selected",
      });
      return;
    }

    setForwardMessage?.({
      open: true,
      messages: selected,
    });

    setSelectedMessages?.([]);
    setShowMenu(null);
  };

  // ----------------------------------------------------
  // PIN
  // ----------------------------------------------------

  const openPinDuration = message => {
    if (message?.is_pinned) {
      togglePin?.(message);
      setShowMenu(null);
      return;
    }

    setPinningMessage(message);
    setShowPinDuration(true);
    setShowMenu(null);
  };

  const confirmPin = async days => {
    if (!pinningMessage?.id || pinLoading) return;

    try {
      setPinLoading(true);

      await api.put("/api/messages/pin", {
        message_id: pinningMessage.id,
        days,
      });

      setMessages?.(previous =>
        previous.map(message =>
          message.id === pinningMessage.id
            ? {
                ...message,
                is_pinned: true,
                pin_expires_at: new Date(
                  Date.now() + days * 24 * 60 * 60 * 1000
                ).toISOString(),
              }
            : message
        )
      );

      setShowPinDuration(false);
      setPinningMessage(null);

      Toast.show({
        type: "success",
        text1: `Message pinned for ${days} days`,
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Unable to pin message",
      });
    } finally {
      setPinLoading(false);
    }
  };

  // ----------------------------------------------------
  // ACTIONS
  // ----------------------------------------------------

  const actions = useMemo(() => {
    const result = [];

    const type = String(msg?.type || "").toLowerCase();

    if (
      msg?.message ||
      msg?.description
    ) {
      result.push({
        label: copied ? "Copied" : "Copy text",
        onClick: copyText,
      });
    }

    if (
      ["image", "video", "audio", "file", "document"].includes(type) ||
      isImage ||
      isVideo
    ) {
      result.push({
        label: "Copy media link",
        onClick: copyMediaLink,
      });
    }

    result.push({
      label: "Forward",
      onClick: handleForward,
    });

    if (isMine) {
      result.push({
        label: msg?.is_pinned ? "Unpin message" : "Pin message",
        onClick: () => openPinDuration(msg),
      });

      result.push({
        label: "Delete",
        onClick: () => setOpenDelete(true),
      });
    } else {
      result.push({
        label: "Report",
        onClick: () => setReportMessage(true),
      });
    }

    return result;
  }, [
    msg,
    copied,
    isMine,
    isImage,
    isVideo,
    selectedMessages,
    messages,
  ]);

  // ----------------------------------------------------
  // EMPTY STATE
  // ----------------------------------------------------

  if (!items.length || !current) {
    return null;
  }

  // ----------------------------------------------------
  // RENDER
  // ----------------------------------------------------

  return (
    <View className="flex-1 bg-black">
      {/* HEADER */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-white/10">
        <View className="flex-row items-center flex-1 gap-3">
          <Pressable onPress={onBack} className="p-1">
            <ArrowLeft color="white" size={25} />
          </Pressable>

          <View
            style={getColor(avatarName)}
            className="w-10 h-10 rounded-full overflow-hidden items-center justify-center"
          >
            {isGroup && activeChat?.image_url ? (
              <Image
                source={{ uri: activeChat.image_url }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Text className="text-white font-bold text-lg">
                {getInitial(avatarName)}
              </Text>
            )}
          </View>

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-white font-bold text-base"
            >
              {displayName}
            </Text>

            {isGroup && (
              <Text className="text-white/60 text-xs">
                {activeChat.members_count ||
                  activeChat.members?.length ||
                  0}{" "}
                members
              </Text>
            )}
          </View>
        </View>

        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => handleDownload(msg?.type, msg)}
          >
            <Download color="white" size={23} />
          </Pressable>

          <Pressable
            onPress={() =>
              setShowMenu(previous =>
                previous === msg?.id ? null : msg?.id
              )
            }
          >
            <MoreVertical color="white" size={24} />
          </Pressable>
        </View>
      </View>

      {/* ACTION MENU */}
      {showMenu === msg?.id && (
        <View className="absolute top-16 right-3 z-50 w-48 rounded-xl bg-[#1d1d1d] overflow-hidden">
          {actions.map((action, i) => (
            <Pressable
              key={i}
              onPress={() => {
                action.onClick();
                setShowMenu(null);
              }}
              className="px-4 py-3 border-b border-white/5"
            >
              <Text className="text-white text-sm">
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* MEDIA AREA */}
      <View className="flex-1 bg-black items-center justify-center">
        <View
          className="w-full flex-1 items-center justify-center overflow-hidden bg-neutral-900"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* PREVIOUS */}
          {hasPrevious && (
            <Pressable
              onPress={prev}
              disabled={navigationLockRef.current}
              className="absolute left-3 top-1/2 z-20 p-2 rounded-full bg-black/60"
            >
              <ChevronUp color="white" size={30} />
            </Pressable>
          )}

          {/* NEXT */}
          {hasNext && (
            <Pressable
              onPress={next}
              disabled={navigationLockRef.current}
              className="absolute right-3 top-1/2 z-20 p-2 rounded-full bg-black/60"
            >
              <ChevronDown color="white" size={30} />
            </Pressable>
          )}

          {/* IMAGE */}
          {isImage && mediaUrl && (
            <Image
              source={{ uri: mediaUrl }}
              resizeMode="contain"
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="w-full h-full"
            />
          )}

          {/* VIDEO */}
          {isVideo && mediaUrl && (
            <View className="w-full h-full items-center justify-center">
              <VideoView
                ref={videoViewRef}
                player={player}
                style={{
                  width: "100%",
                  height: "100%",
                }}
                contentFit="contain"
                nativeControls={false}
                allowsFullscreen
              />

              {/* VIDEO TAP AREA */}
              <Pressable
                onPress={showVideoControls}
                className="absolute inset-0"
              />

              {/* PLAY / PAUSE */}
              {showOverlay && (
                <Pressable
                  onPress={togglePlay}
                  disabled={videoLoading}
                  className="absolute w-16 h-16 rounded-full bg-black/50 items-center justify-center"
                >
                  {isPlaying ? (
                    <Pause color="white" size={30} />
                  ) : (
                    <Play color="white" size={30} />
                  )}
                </Pressable>
              )}

              {/* VIDEO TOP CONTROLS */}
              {showOverlay && (
                <View className="absolute top-4 right-3 flex-row items-center gap-3">
                  <Pressable
                    onPress={goFullScreen}
                    className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                  >
                    <Maximize color="white" size={20} />
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      setShowSpeed(previous => !previous)
                    }
                    className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                  >
                    <Gauge color="white" size={20} />
                  </Pressable>

                  <Pressable
                    onPress={toggleMute}
                    className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX color="white" size={20} />
                    ) : (
                      <Volume2 color="white" size={20} />
                    )}
                  </Pressable>
                </View>
              )}

              {/* SPEED CONTROL */}
              {showSpeed && showOverlay && (
                <View className="absolute top-16 right-3 w-52 rounded-xl bg-black/90 p-3">
                  <View className="flex-row justify-between mb-2">
                    <Text className="text-white text-xs">
                      Playback speed
                    </Text>

                    <Text className="text-white text-xs font-bold">
                      {playbackRate}x
                    </Text>
                  </View>

                  <Slider
                    minimumValue={0.5}
                    maximumValue={2}
                    step={0.25}
                    value={playbackRate}
                    minimumTrackTintColor="#ffffff"
                    maximumTrackTintColor="#666666"
                    thumbTintColor="#ffffff"
                    onValueChange={handleSpeedChange}
                  />

                  <View className="flex-row justify-between">
                    {["0.5x", "1x", "1.5x", "2x"].map(speed => (
                      <Text
                        key={speed}
                        className="text-white/50 text-xs"
                      >
                        {speed}
                      </Text>
                    ))}
                  </View>
                </View>
              )}

              {/* VOLUME CONTROL */}
              {showOverlay && (
                <View className="absolute top-16 left-3 right-3 rounded-xl bg-black/80 p-2 flex-row items-center">
                  <Volume2 color="white" size={18} />

                  <View className="flex-1 ml-2">
                    <Slider
                      minimumValue={0}
                      maximumValue={1}
                      step={0.01}
                      value={isMuted ? 0 : volume}
                      minimumTrackTintColor="#ffffff"
                      maximumTrackTintColor="#666666"
                      thumbTintColor="#ffffff"
                      onValueChange={handleVolumeChange}
                    />
                  </View>
                </View>
              )}

              {/* VIDEO PROGRESS */}
              {showOverlay && (
                <View className="absolute bottom-4 left-3 right-3 flex-row items-center gap-2">
                  <Text className="text-white text-xs">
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
                      disabled={!duration}
                      minimumTrackTintColor="#ffffff"
                      maximumTrackTintColor="#777777"
                      thumbTintColor="#ffffff"
                      onSlidingStart={handleSeekStart}
                      onValueChange={handleSeekChange}
                      onSlidingComplete={handleSeekEnd}
                    />
                  </View>

                  <Text className="text-white text-xs">
                    {formatTime(duration)}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* NO MEDIA */}
          {!mediaUrl && (
            <View className="flex-1 items-center justify-center">
              <Text className="text-white/70 text-sm">
                No media available
              </Text>
            </View>
          )}

          {/* LOADING */}
          {(mediaLoading || imageLoading || videoLoading) && (
            <View className="absolute inset-0 items-center justify-center bg-black/30">
              <ActivityIndicator size="large" color="white" />
            </View>
          )}

          {/* SWIPE HINT */}
          {items.length > 1 && (
            <View className="absolute bottom-3 self-center">
              <Text className="text-white/50 text-xs">
                {isVideo
                  ? "Swipe up / down"
                  : "Swipe left / right"}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* BOTTOM INFORMATION */}
      <View className="bg-[#0c0c0c] px-4 py-3 border-t border-white/10">
        <View className="flex-row items-center justify-center gap-3">
          <View className="bg-[#1d1d1d] rounded-full px-3 py-2">
            {msg?.reactions?.length ? (
              <View className="flex-row flex-wrap">
                {Object.values(
                  msg.reactions.reduce((acc, reaction) => {
                    if (!acc[reaction.emoji]) {
                      acc[reaction.emoji] = {
                        emoji: reaction.emoji,
                        count: 0,
                      };
                    }

                    acc[reaction.emoji].count++;
                    return acc;
                  }, {})
                ).map((reaction, i) => (
                  <Text
                    key={i}
                    className="text-white mr-2"
                  >
                    {reaction.emoji}
                    {reaction.count > 1
                      ? ` ${reaction.count}`
                      : ""}
                  </Text>
                ))}
              </View>
            ) : (
              <Text className="text-white text-sm">
                No reaction
              </Text>
            )}
          </View>

          {/* REACTION BUTTON */}
          <Pressable
            onPress={() =>
              setShowReactionPopupId(previous =>
                previous === msg?.id ? null : msg?.id
              )
            }
            className="w-10 h-10 rounded-full bg-[#1d1d1d] items-center justify-center"
          >
            <Text className="text-xl">😊</Text>
          </Pressable>

          {/* MEDIA COUNTER */}
          {items.length > 1 && (
            <View className="w-12 h-10 rounded-full bg-[#1d1d1d] items-center justify-center">
              <Text className="text-white text-xs">
                {index + 1} / {items.length}
              </Text>
            </View>
          )}
        </View>

        {/* REACTION POPUP */}
        {showReactionPopupId === msg?.id && (
          <View className="mt-3 items-center">
            <ReactionMediaPopup
              onReact={react}
              setShowReactions={setShowReactionPopupId}
              message={msg}
              showReactions={showReactionPopupId}
              setSelectedMessages={setSelectedMessages}
              setSelectedMsg={setSelectedMsg}
              isMine={isMine}
              setUiState={setUiState}
            />
          </View>
        )}

        {/* MESSAGE DESCRIPTION */}
        {(msg?.message ||
          msg?.description ||
          current?.description ||
          msg?.files?.some(file =>
            typeof file?.description === "string" &&
            file.description.trim() !== ""
          )) && (
          <View className="px-5 py-3 w-full max-w-md self-center">
            <PreviewMessageText
              msg={{
                ...msg,
                description:
                  current?.description ||
                  msg?.description ||
                  "",
                files: msg?.files || [],
              }}
            />
          </View>
        )}
      </View>

      {/* DELETE MODAL */}
      {openDelete && (
        <DeleteModal
          message={msg}
          onClose={() => setOpenDelete(false)}
          setMessages={setMessages}
          currentUserId={user?.id}
        />
      )}

      {/* REPORT MODAL */}
      {reportMessage && (
        <ReportModal
          activeChat={activeChat}
          onClose={() => setReportMessage(false)}
        />
      )}

      {/* PIN DURATION MODAL */}
      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (pinLoading) return;

          setShowPinDuration(false);
          setPinningMessage(null);
        }}
      >
        <Pressable
          onPress={() => {
            if (pinLoading) return;

            setShowPinDuration(false);
            setPinningMessage(null);
          }}
          className="flex-1 bg-black/60 items-center justify-center px-4"
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-sm rounded-2xl bg-[#202020] p-5"
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-white font-semibold text-lg">
                Pin message
              </Text>

              <Pressable
                disabled={pinLoading}
                onPress={() => {
                  setShowPinDuration(false);
                  setPinningMessage(null);
                }}
              >
                <X color="white" size={22} />
              </Pressable>
            </View>

            <Text className="text-white/70 text-sm mb-4">
              How long should this message stay pinned?
            </Text>

            {[7, 14, 30].map(days => (
              <Pressable
                key={days}
                disabled={pinLoading}
                onPress={() => confirmPin(days)}
                className="border border-white/20 rounded-xl p-4 mb-2"
              >
                <Text className="text-white font-medium">
                  {days} days
                </Text>

                <Text className="text-white/50 text-xs mt-1">
                  Expires after {days} days
                </Text>
              </Pressable>
            ))}

            {pinLoading && (
              <ActivityIndicator
                color="white"
                className="mt-3"
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
