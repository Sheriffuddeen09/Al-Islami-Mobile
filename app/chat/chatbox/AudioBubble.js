
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
} from "react-native";

import Slider from "@react-native-community/slider";

import {
  Play,
  Pause,
} from "lucide-react-native";

import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";

// Keep only one audio message playing at a time.
let activeAudioPlayer = null;

export default function AudioBubble({
  toggleSelect,
  file,
  msg,
  isMine,
  index,
  uiMode,
}) {
  const [speed, setSpeed] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);

  const draggingRef = useRef(false);
  const longPressTimer = useRef(null);
  const longPressTriggered = useRef(false);

  const isAudio =
    file?.type === "audio" ||
    file?.type === "voice";

  const audioSrc =
    msg?.local ||
    msg?.voice_url ||
    (isAudio ? file?.file_url : null) ||
    null;

  const audioId = `${msg?.id}_${index}`;

  const player = useAudioPlayer(
    audioSrc ? { uri: audioSrc } : null
  );

  const status = useAudioPlayerStatus(player);

  const playing = status?.playing ?? false;
  const currentTime = status?.currentTime ?? 0;
  const duration = status?.duration ?? 0;

  const colors = [
    "#F87171",
    "#60A5FA",
    "#4ADE80",
    "#C084FC",
    "#F472B6",
    "#FACC15",
    "#FB923C",
    "#818CF8",
    "#2DD4BF",
    "#22D3EE",
    "#34D399",
    "#A3E635",
    "#FBBF24",
    "#FB7185",
    "#E879F9",
    "#A78BFA",
    "#38BDF8",
    "#94A3B8",
    "#9CA3AF",
    "#A1A1AA",
    "#A8A29E",
    "#A3A3A3",
    "#EF4444",
    "#3B82F6",
  ];

  const avatarColor = useMemo(() => {
    const name = msg?.sender?.first_name || "U";
    return colors[name.charCodeAt(0) % colors.length];
  }, [msg?.sender?.first_name]);

  const initial = (
    msg?.sender?.first_name || "U"
  ).charAt(0).toUpperCase();

  const formatDuration = (seconds) => {
    const sec = Number(seconds);

    if (!Number.isFinite(sec) || sec <= 0) {
      return "0:00";
    }

    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);

    return `${mins}:${String(secs).padStart(2, "0")}`;
  };

  const fallbackDuration =
    Number(
      msg?.files?.[0]?.duration ||
      msg?.duration ||
      0
    );

  const displayedDuration =
    duration > 0 ? duration : fallbackDuration;

  const progress =
    displayedDuration > 0
      ? Math.min(
          1,
          Math.max(0, currentTime / displayedDuration)
        )
      : 0;

  // Stop the previous audio when this one starts.
  const togglePlay = async () => {
    try {
      if (playing) {
        player.pause();

        if (activeAudioPlayer === player) {
          activeAudioPlayer = null;
        }

        return;
      }

      if (activeAudioPlayer && activeAudioPlayer !== player) {
        activeAudioPlayer.pause();
      }

      activeAudioPlayer = player;

      await player.play();
    } catch (error) {
      console.log("Audio playback error:", error);
    }
  };

  // Apply playback speed.
  useEffect(() => {
    try {
      player.setPlaybackRate(speed);
    } catch (error) {
      console.log("Unable to change playback speed:", error);
    }
  }, [speed, player]);

  // Reset when the audio source changes.
  useEffect(() => {
    setSpeed(1);
    setShowSpeed(false);
    draggingRef.current = false;
  }, [audioSrc]);

  // Release the active player when this component unmounts.
  useEffect(() => {
    return () => {
      clearTimeout(longPressTimer.current);

      if (activeAudioPlayer === player) {
        player.pause();
        activeAudioPlayer = null;
      }
    };
  }, [player]);

  // Reset progress when playback finishes.
  useEffect(() => {
    if (status?.didJustFinish) {
      player.seekTo(0);

      if (activeAudioPlayer === player) {
        activeAudioPlayer = null;
      }
    }
  }, [status?.didJustFinish, player]);

  // Long press to select the message.
  const handleTouchStart = () => {
    longPressTriggered.current = false;

    clearTimeout(longPressTimer.current);

    longPressTimer.current = setTimeout(() => {
      longPressTriggered.current = true;

      if (toggleSelect && msg) {
        toggleSelect(msg);
      }
    }, 500);
  };

  const clearLongPress = () => {
    clearTimeout(longPressTimer.current);
  };

  const handleTouchEnd = () => {
    clearLongPress();
  };

  const handleSeek = async (value) => {
    if (!displayedDuration) return;

    try {
      await player.seekTo(value);
    } catch (error) {
      console.log("Audio seek error:", error);
    }
  };

  const changeSpeed = (value) => {
    setSpeed(value);
    setShowSpeed(false);
  };

  const widthClass =
    uiMode === "full"
      ? "w-64"
      : "w-56";

  return (
    <Pressable
      onTouchStart={handleTouchStart}
      onTouchMove={clearLongPress}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={clearLongPress}
      onPress={() => {
        if (longPressTriggered.current) {
          longPressTriggered.current = false;
        }
      }}
      className={`
        p-2
        rounded-2xl
        my-1
        shadow-sm
        border
        overflow-visible
        ${widthClass}
        ${
          isMine
            ? "bg-green-200 border-green-300"
            : "bg-gray-100 border-gray-200"
        }
      `}
    >
      {/* AUDIO ROW */}
      <View className="flex-row items-center gap-1">

        {/* AVATAR / SPEED */}
        {!playing ? (
          <View
            style={{ backgroundColor: avatarColor }}
            className="w-9 h-9 shrink-0 rounded-full items-center justify-center ml-1"
          >
            <Text className="text-white font-bold text-base">
              {initial}
            </Text>
          </View>
        ) : (
          <View className="relative items-center justify-center w-10">
            <TouchableOpacity
              onPress={() => setShowSpeed((prev) => !prev)}
              activeOpacity={0.7}
              className="px-1 py-2"
            >
              <Text className="text-[11px] font-bold text-gray-700">
                {speed}x
              </Text>
            </TouchableOpacity>

            {showSpeed && (
              <View className="absolute bottom-10 left-0 bg-white border border-gray-200 shadow-xl rounded-xl overflow-hidden z-50 min-w-[65px]">
                {[1, 1.5, 2].map((value) => (
                  <TouchableOpacity
                    key={value}
                    onPress={() => changeSpeed(value)}
                    className="px-3 py-2"
                  >
                    <Text
                      className={`text-xs ${
                        speed === value
                          ? "font-bold text-green-600"
                          : "text-gray-700"
                      }`}
                    >
                      {value}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* PLAY / PAUSE */}
        <TouchableOpacity
          onPress={togglePlay}
          activeOpacity={0.7}
          className="w-9 h-9 items-center justify-center"
        >
          {playing ? (
            <Pause
              size={22}
              color="#4B5563"
              fill="#4B5563"
            />
          ) : (
            <Play
              size={22}
              color="#16A34A"
              fill="#16A34A"
            />
          )}
        </TouchableOpacity>

        {/* PROGRESS SLIDER */}
        <View className="flex-1 min-w-0 justify-center px-1">
          <Slider
            style={{
              width: "100%",
              height: 30,
            }}
            minimumValue={0}
            maximumValue={displayedDuration || 1}
            value={Math.min(
              currentTime,
              displayedDuration || 1
            )}
            disabled={!displayedDuration}
            minimumTrackTintColor="#16A34A"
            maximumTrackTintColor="#D1D5DB"
            thumbTintColor="#16A34A"
            onSlidingStart={() => {
              draggingRef.current = true;
              clearLongPress();
            }}
            onValueChange={(value) => {
              if (draggingRef.current) {
                // Slider displays the preview position.
                // Actual seeking happens on release.
              }
            }}
            onSlidingComplete={(value) => {
              draggingRef.current = false;
              handleSeek(value);
            }}
          />
        </View>
      </View>

      {/* TIME */}
      <View className="flex-row justify-between items-center px-10">
        <Text className="text-[10px] font-semibold text-gray-500">
          {formatDuration(currentTime)}
        </Text>

        <Text className="text-[10px] font-semibold text-gray-500">
          {formatDuration(displayedDuration)}
        </Text>
      </View>
    </Pressable>
  );
}
