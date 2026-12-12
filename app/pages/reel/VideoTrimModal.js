
import { Ionicons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { VideoView, useVideoPlayer } from "expo-video";
import { useEffect } from "react";
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

const formatTime = (seconds = 0) => {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainingSeconds
  ).padStart(2, "0")}`;
};

export default function VideoTrimModal({
  visible,
  video,
  videoDuration = 0,
  videoTrim = { start: 0, end: 0 },
  trimApplied,
  isTrimmed,
  onDuration,
  onTrimChange,
  onApplyTrim,
  onRemove,
  onClose,
  onSubmit,
}) {
  const player = useVideoPlayer(video?.uri || null, (instance) => {
    instance.loop = false;
  });

  useEffect(() => {
    if (visible && video?.uri) {
      player.play();
    } else {
      player.pause();
    }

    return () => {
      player.pause();
    };
  }, [visible, video?.uri, player]);

  const handleApplyTrim = () => {
    if (!videoDuration) {
      Alert.alert("Please wait", "Video duration is not available yet.");
      return;
    }

    if (
      videoTrim.start < 0 ||
      videoTrim.end > videoDuration ||
      videoTrim.end - videoTrim.start < 0.5
    ) {
      Alert.alert("Invalid range", "Please select a valid video range.");
      return;
    }

    onApplyTrim?.();
  };

  const handleContinue = () => {
    if (isTrimmed && !trimApplied) {
      Alert.alert(
        "Apply video trim",
        "Please apply your selected trim range before continuing."
      );
      return;
    }

    player.pause();
    onSubmit?.();
  };

  const handleRemove = () => {
    player.pause();
    onRemove?.();
  };

  const durationReady = videoDuration > 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-white dark:bg-gray-950">
        {/* HEADER */}
        <View className="flex-row items-center justify-between px-4 pt-12 pb-4 border-b border-gray-200 dark:border-gray-800">
          <Pressable
            onPress={onClose}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
          >
            <Ionicons name="close" size={24} color="#888888" />
          </Pressable>

          <Text className="text-lg font-bold text-gray-900 dark:text-white">
            Trim Video
          </Text>

          <Pressable onPress={handleRemove}>
            <Ionicons name="trash-outline" size={23} color="#ef4444" />
          </Pressable>
        </View>

        <ScrollView
          className="flex-1 px-4"
          contentContainerClassName="pb-8"
          showsVerticalScrollIndicator={false}
        >
          {/* VIDEO PREVIEW */}
          <View className="mt-5 overflow-hidden rounded-2xl bg-black">
            {video?.uri ? (
              <VideoView
                player={player}
                style={{
                  width: "100%",
                  height: 300,
                }}
                contentFit="contain"
                nativeControls
              />
            ) : (
              <View className="h-[300px] items-center justify-center">
                <Ionicons name="videocam-outline" size={45} color="white" />
                <Text className="text-white mt-2">
                  No video selected
                </Text>
              </View>
            )}
          </View>

          {/* DURATION */}
          <View className="mt-5 p-4 rounded-xl bg-gray-100 dark:bg-gray-900">
            <View className="flex-row justify-between">
              <Text className="text-gray-600 dark:text-gray-300">
                Video duration
              </Text>

              <Text className="font-bold text-gray-900 dark:text-white">
                {formatTime(videoDuration)}
              </Text>
            </View>

            <View className="h-px bg-gray-300 dark:bg-gray-700 my-4" />

            {/* START POSITION */}
            <View className="flex-row justify-between items-center">
              <Text className="font-semibold text-gray-800 dark:text-white">
                Start time
              </Text>

              <Text className="font-bold text-green-600">
                {formatTime(videoTrim.start)}
              </Text>
            </View>

            <Slider
              style={{ width: "100%", height: 40 }}
              minimumValue={0}
              maximumValue={
                durationReady
                  ? Math.max(0, videoTrim.end - 0.5)
                  : 1
              }
              value={videoTrim.start}
              step={0.1}
              minimumTrackTintColor="#16a34a"
              maximumTrackTintColor="#9ca3af"
              thumbTintColor="#16a34a"
              disabled={!durationReady}
              onValueChange={(value) => onTrimChange?.("start", value)}
            />

            {/* END POSITION */}
            <View className="flex-row justify-between items-center mt-3">
              <Text className="font-semibold text-gray-800 dark:text-white">
                End time
              </Text>

              <Text className="font-bold text-green-600">
                {formatTime(videoTrim.end)}
              </Text>
            </View>

            <Slider
              style={{ width: "100%", height: 40 }}
              minimumValue={
                durationReady
                  ? Math.min(videoDuration, videoTrim.start + 0.5)
                  : 0
              }
              maximumValue={durationReady ? videoDuration : 1}
              value={videoTrim.end}
              step={0.1}
              minimumTrackTintColor="#16a34a"
              maximumTrackTintColor="#9ca3af"
              thumbTintColor="#16a34a"
              disabled={!durationReady}
              onValueChange={(value) => onTrimChange?.("end", value)}
            />

            <View className="flex-row justify-between mt-2">
              <Text className="text-xs text-gray-500">
                Selected length
              </Text>

              <Text className="text-xs font-bold text-gray-800 dark:text-white">
                {formatTime(
                  Math.max(0, videoTrim.end - videoTrim.start)
                )}
              </Text>
            </View>
          </View>

          {/* TRIM STATUS */}
          {isTrimmed && (
            <View className="mt-4 flex-row items-center p-3 rounded-xl bg-green-50 dark:bg-green-950">
              <Ionicons
                name={trimApplied ? "checkmark-circle" : "information-circle"}
                size={22}
                color="#16a34a"
              />

              <Text className="ml-2 flex-1 text-sm text-green-700 dark:text-green-300">
                {trimApplied
                  ? "Your trim selection has been applied."
                  : "You have selected a custom video range. Apply it before continuing."}
              </Text>
            </View>
          )}

          {!isTrimmed && (
            <Text className="text-center text-gray-500 text-sm mt-4">
              Your video will use its full duration.
            </Text>
          )}
        </ScrollView>

        {/* ACTION BUTTONS */}
        <View className="px-4 py-4 border-t border-gray-200 dark:border-gray-800">
          {isTrimmed && (
            <Pressable
              onPress={handleApplyTrim}
              disabled={!durationReady}
              className={`rounded-xl py-3 mb-3 items-center ${
                !durationReady ? "bg-gray-400" : "bg-gray-800"
              }`}
            >
              <Text className="text-white font-bold">
                {trimApplied ? "Update Trim" : "Apply Trim"}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleContinue}
            disabled={!durationReady}
            className={`rounded-xl py-4 items-center ${
              durationReady ? "bg-green-600" : "bg-gray-400"
            }`}
          >
            <Text className="text-white font-bold text-base">
              Continue
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
