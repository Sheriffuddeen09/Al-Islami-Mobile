
import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import Slider from "@react-native-community/slider";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import {
  Play,
  Pause,
  Volume2,
} from "lucide-react-native";
import api from "../../Api/axios";

export default function VoiceUI({
  msg,
  isMine,
  uiMode = "default",
}) {
  const [speed, setSpeed] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const audioSrc = useMemo(() => {
    const baseURL = api.defaults.baseURL || "";

    const resolveUrl = (url) => {
      if (!url) return null;

      if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("file://") ||
        url.startsWith("content://")
      ) {
        return url;
      }

      return `${baseURL.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
    };

    if (msg?.voice_url) {
      return resolveUrl(msg.voice_url);
    }

    if (msg?.file_url) {
      const fileUrl = msg.file_url.startsWith("storage/")
        ? msg.file_url
        : `storage/${msg.file_url}`;

      return resolveUrl(fileUrl);
    }

    if (msg?.local) {
      return typeof msg.local === "string"
        ? msg.local
        : msg.local.uri || null;
    }

    return null;
  }, [msg?.voice_url, msg?.file_url, msg?.local]);

  const player = useAudioPlayer(
    audioSrc ? { uri: audioSrc } : null
  );

  const status = useAudioPlayerStatus(player);

  const playing = status.playing;
  const currentTime = status.currentTime || 0;
  const duration = status.duration || 0;

  useEffect(() => {
    if (!audioSrc) return;

    let mounted = true;

    const loadAudio = async () => {
      try {
        setIsLoading(true);

        await player.replace({ uri: audioSrc });

        if (mounted) {
          setSpeed(1);
          setIsLoading(false);
        }
      } catch (error) {
        console.error("Voice loading error:", error);

        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    loadAudio();

    return () => {
      mounted = false;
    };
  }, [audioSrc, player]);

  useEffect(() => {
    player.setPlaybackRate(speed);
  }, [speed, player]);

  const togglePlay = async () => {
    if (!audioSrc || isLoading) return;

    try {
      if (playing) {
        player.pause();
      } else {
        if (status.didJustFinish) {
          await player.seekTo(0);
        }

        player.play();
      }
    } catch (error) {
      console.error("Voice playback error:", error);
    }
  };

  const handleSeek = async (value) => {
    if (!duration || !Number.isFinite(value)) return;

    try {
      await player.seekTo(value);

      if (!playing) {
        player.play();
      }
    } catch (error) {
      console.error("Voice seek error:", error);
    }
  };

  const cycleSpeed = () => {
    setSpeed((prev) => {
      if (prev === 1) return 1.5;
      if (prev === 1.5) return 2;
      return 1;
    });
  };

  const format = (time) => {
    if (!Number.isFinite(time) || time < 0) {
      return "0:00";
    }

    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);

    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const progress =
    duration > 0
      ? Math.min(1, Math.max(0, currentTime / duration))
      : 0;

  const containerWidth =
    uiMode === "full" ? "w-64" : "w-56";

  return (
    <View
      className={`${containerWidth} p-2 rounded-2xl ${
        isMine ? "bg-green-200" : "bg-gray-100"
      }`}
    >
      <View className="flex-row items-center gap-2">
        {/* PLAY / PAUSE */}
        <Pressable
          onPress={togglePlay}
          disabled={!audioSrc || isLoading}
          className="w-10 h-10 items-center justify-center rounded-full"
        >
          {isLoading ? (
            <ActivityIndicator
              size="small"
              color="#16A34A"
            />
          ) : playing ? (
            <Pause size={23} color="#15803D" fill="#15803D" />
          ) : (
            <Play size={23} color="#15803D" fill="#15803D" />
          )}
        </Pressable>

        {/* PROGRESS */}
        <View className="flex-1">
          <Slider
            style={{ width: "100%", height: 25 }}
            minimumValue={0}
            maximumValue={duration > 0 ? duration : 1}
            value={Math.min(currentTime, duration || 0)}
            onSlidingComplete={handleSeek}
            minimumTrackTintColor="#16A34A"
            maximumTrackTintColor="#D1D5DB"
            thumbTintColor="#15803D"
            disabled={!audioSrc || duration <= 0}
          />
        </View>

        <Volume2 size={16} color="#6B7280" />
      </View>

      {/* TIME AND SPEED */}
      <View className="flex-row items-center justify-between px-2 mt-1">
        <Text className="text-[10px] text-gray-700">
          {format(currentTime)} / {format(duration)}
        </Text>

        <Pressable
          onPress={cycleSpeed}
          className="px-2 py-1 rounded-full bg-black/5"
        >
          <Text className="text-[10px] font-semibold text-gray-700">
            {speed}x
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
