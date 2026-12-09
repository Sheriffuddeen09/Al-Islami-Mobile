
import React, { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Alert,
  Dimensions,
} from "react-native";

import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import {
  X,
  Check,
  Crop,
  Send,
  Smile,
  Scissors,
  Play,
  MessageCircle,
} from "lucide-react-native";

const EMOJIS = [
  "😀", "😂", "🥰", "😍", "😊", "😉",
  "😭", "😢", "😮", "😎", "🤔", "😡",
  "❤️", "🔥", "👍", "🙏", "👏", "🎉",
  "💯", "✨", "💖", "🥺", "🤣", "🙌",
];

const SCREEN_WIDTH = Dimensions.get("window").width;

export default function MediaCommunityPreviewModal({
  show,
  files = [],
  previewUrls = [],
  caption,
  setCaption,
  onClose,
  onSend,

  crop = {},
  setCrop,
  cropAppliedMap = {},
  croppedImages = {},
  selected = {},

  setCropAppliedMap,
  setTrimMap,
  setDurationMap,
  trimMap = {},
  durationMap = {},

  dragType,
  setDragType,

  setTrimAppliedMap,
  trimAppliedMap = {},
  setCroppedImages,

  showSendOptions,
  setShowSendOptions,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [showEmoji, setShowEmoji] = useState(false);
  const [cropModeMap, setCropModeMap] = useState({});
  const [imageDimensions, setImageDimensions] = useState({});
  const [cropping, setCropping] = useState(false);

  const activeFile = files[activeIndex];
  const activeUri = previewUrls?.[activeIndex] || activeFile?.uri || "";

  const isImage = activeFile?.type?.startsWith("image/");
  const isVideo = activeFile?.type?.startsWith("video/");

  const selectedCount = files.filter(
    (_, index) => selected?.[index]
  ).length;

  const isLimitExceeded = selectedCount > 1;

  const duration = durationMap?.[activeIndex] ?? 0;

  const currentTrim = trimMap?.[activeIndex] || {
    start: 0,
    end: duration,
  };

  const isTrimmed =
    currentTrim.start > 0 ||
    (duration > 0 && currentTrim.end < duration);

  const player = useVideoPlayer(
    isVideo && activeUri ? activeUri : null,
    (videoPlayer) => {
      videoPlayer.loop = false;
    }
  );

  useEffect(() => {
    setActiveIndex(0);
    setCropModeMap({});
  }, [files]);

  useEffect(() => {
    if (!isVideo || !duration) return;

    try {
      player.pause();
      player.currentTime = currentTrim.start || 0;
    } catch (error) {
      console.log("Video position update:", error);
    }
  }, [activeIndex, isVideo]);

  useEffect(() => {
    if (!isVideo || !duration) return;

    const interval = setInterval(() => {
      try {
        if (
          player.playing &&
          player.currentTime >= currentTrim.end
        ) {
          player.currentTime = currentTrim.start;
        }
      } catch (error) {
        // Ignore temporary player state changes.
      }
    }, 250);

    return () => clearInterval(interval);
  }, [
    isVideo,
    duration,
    currentTrim.start,
    currentTrim.end,
    player,
  ]);

  const addEmoji = (emoji) => {
    setCaption((previous) => previous + emoji);
    setShowEmoji(false);
  };

  const updateTrim = (field, value) => {
    if (!duration) return;

    setTrimMap((previous) => {
      const current = previous?.[activeIndex] || {
        start: 0,
        end: duration,
      };

      let start = current.start;
      let end = current.end;

      if (field === "start") {
        start = Math.min(value, end - 0.5);
        start = Math.max(0, start);
      }

      if (field === "end") {
        end = Math.max(value, start + 0.5);
        end = Math.min(duration, end);
      }

      return {
        ...previous,
        [activeIndex]: { start, end },
      };
    });
  };

  const applyTrim = () => {
    if (!duration) return;

    setTrimAppliedMap((previous) => ({
      ...previous,
      [activeIndex]: true,
    }));

    try {
      player.pause();
      player.currentTime = currentTrim.start;
    } catch (error) {
      console.log(error);
    }
  };

  const playVideo = () => {
    try {
      player.currentTime = currentTrim.start || 0;
      player.play();
    } catch (error) {
      console.error("Video playback error:", error);
    }
  };

  const getImageSize = (uri) => {
    return new Promise((resolve, reject) => {
      Image.getSize(
        uri,
        (width, height) => resolve({ width, height }),
        reject
      );
    });
  };

  const getCropValues = () => {
    const currentCrop = crop?.[activeIndex] || {
      x: 10,
      y: 10,
      width: 80,
      height: 80,
    };

    return {
      x: Math.max(0, Math.min(99, currentCrop.x ?? 10)),
      y: Math.max(0, Math.min(99, currentCrop.y ?? 10)),
      width: Math.max(1, Math.min(100, currentCrop.width ?? 80)),
      height: Math.max(1, Math.min(100, currentCrop.height ?? 80)),
    };
  };

  const updateCrop = (field, value) => {
    const current = getCropValues();

    let next = {
      ...current,
      [field]: value,
    };

    if (field === "x") {
      next.width = Math.min(next.width, 100 - value);
    }

    if (field === "y") {
      next.height = Math.min(next.height, 100 - value);
    }

    if (field === "width") {
      next.width = Math.min(value, 100 - next.x);
    }

    if (field === "height") {
      next.height = Math.min(value, 100 - next.y);
    }

    setCrop((previous) => ({
      ...previous,
      [activeIndex]: next,
    }));
  };

  const applyCrop = async () => {
    if (!activeUri || cropping) return;

    try {
      setCropping(true);

      const dimensions =
        imageDimensions?.[activeIndex] ||
        await getImageSize(activeUri);

      const values = getCropValues();

      const originX = Math.round(
        (values.x / 100) * dimensions.width
      );

      const originY = Math.round(
        (values.y / 100) * dimensions.height
      );

      const cropWidth = Math.max(
        1,
        Math.round((values.width / 100) * dimensions.width)
      );

      const cropHeight = Math.max(
        1,
        Math.round((values.height / 100) * dimensions.height)
      );

      const result = await ImageManipulator.manipulateAsync(
        activeUri,
        [
          {
            crop: {
              originX,
              originY,
              width: Math.min(cropWidth, dimensions.width - originX),
              height: Math.min(cropHeight, dimensions.height - originY),
            },
          },
        ],
        {
          compress: 0.95,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      const croppedFile = {
        uri: result.uri,
        name: `cropped-${Date.now()}.jpg`,
        type: "image/jpeg",
        width: result.width,
        height: result.height,
      };

      setCroppedImages((previous) => ({
        ...previous,
        [activeIndex]: croppedFile,
      }));

      setCropAppliedMap((previous) => ({
        ...previous,
        [activeIndex]: true,
      }));

      setCropModeMap((previous) => ({
        ...previous,
        [activeIndex]: false,
      }));
    } catch (error) {
      console.error("Crop failed:", error);

      Alert.alert(
        "Crop failed",
        "Unable to crop this image. Please try again."
      );
    } finally {
      setCropping(false);
    }
  };

  const getPreviewSrc = (index) => {
    return croppedImages?.[index]?.uri ||
      previewUrls?.[index] ||
      files?.[index]?.uri ||
      "";
  };

  const handleImageLoad = async (uri, index) => {
    if (!uri || imageDimensions?.[index]) return;

    try {
      const dimensions = await getImageSize(uri);

      setImageDimensions((previous) => ({
        ...previous,
        [index]: dimensions,
      }));
    } catch (error) {
      console.log("Image dimensions unavailable:", error);
    }
  };

  const sendSelected = () => {
    if (isLimitExceeded) return;

    const selectedFiles = files.filter(
      (_, index) => selected?.[index]
    );

    if (!selectedFiles.length) {
      Alert.alert(
        "No media selected",
        "Please select a file to send."
      );
      return;
    }

    onSend({
      selectedFiles,
      cropData: croppedImages,
      trimData: trimMap,
    });

    setShowSendOptions(false);
  };

  if (!show) return null;

  

return (
  <Modal
    visible={show}
    animationType="slide"
    presentationStyle="fullScreen"
    onRequestClose={onClose}
  >
    <View className="flex-1 bg-black">
      {/* HEADER */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-800">
        <Pressable onPress={onClose} className="p-2">
          <X color="#ffffff" size={24} />
        </Pressable>

        <Text className="text-white font-semibold text-base">
          Preview Media
        </Text>

        <View className="w-10" />
      </View>

      {/* MAIN PREVIEW */}
      <View className="flex-1 justify-center">
        {/* IMAGE PREVIEW */}
        {activeFile?.type?.startsWith("image/") && (
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
              alignItems: "center",
            }}
            maximumZoomScale={4}
            minimumZoomScale={1}
            centerContent
          >
            <Image
              source={{ uri: activeFile.uri }}
              className="w-full h-full"
              resizeMode="contain"
            />
          </ScrollView>
        )}

        {/* VIDEO PREVIEW */}
        {activeFile?.type?.startsWith("video/") && player && (
          <View className="flex-1 justify-center">
            <VideoView
              player={player}
              style={{
                width: "100%",
                height: "100%",
              }}
              contentFit="contain"
              nativeControls
            />

            {/* VIDEO TRIM CONTROLS */}
            <View className="absolute bottom-5 left-4 right-4 bg-black/80 rounded-xl p-4">
              <Text className="text-white font-semibold mb-3">
                Trim Video
              </Text>

              <Text className="text-gray-300 text-xs mb-1">
                Start: {Number(trimStart || 0).toFixed(1)}s
              </Text>

              <Slider
                minimumValue={0}
                maximumValue={Math.max(0, (duration || 0) - 0.5)}
                value={trimStart || 0}
                onValueChange={setTrimStart}
                minimumTrackTintColor="#22c55e"
                maximumTrackTintColor="#6b7280"
                thumbTintColor="#ffffff"
                disabled={!duration || duration < 0.5}
              />

              <Text className="text-gray-300 text-xs mb-1 mt-2">
                End: {Number(trimEnd || duration || 0).toFixed(1)}s
              </Text>

              <Slider
                minimumValue={Math.min(
                  (trimStart || 0) + 0.5,
                  duration || 0
                )}
                maximumValue={duration || 1}
                value={Math.min(
                  Math.max(trimEnd || duration || 0, (trimStart || 0) + 0.5),
                  duration || 1
                )}
                onValueChange={setTrimEnd}
                minimumTrackTintColor="#22c55e"
                maximumTrackTintColor="#6b7280"
                thumbTintColor="#ffffff"
                disabled={!duration || duration < 0.5}
              />

              <View className="flex-row items-center justify-between mt-3">
                <Pressable
                  onPress={previewTrim}
                  className="bg-gray-700 px-4 py-2 rounded-lg"
                >
                  <Text className="text-white text-sm">
                    Preview Trim
                  </Text>
                </Pressable>

                <Pressable
                  onPress={applyTrim}
                  className="bg-green-600 px-4 py-2 rounded-lg"
                  disabled={!duration || duration < 0.5}
                >
                  <Text className="text-white text-sm font-semibold">
                    Apply Trim
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* OTHER FILE TYPES */}
        {!activeFile?.type?.startsWith("image/") &&
          !activeFile?.type?.startsWith("video/") && (
            <View className="flex-1 items-center justify-center px-6">
              <FileText color="#9ca3af" size={64} />

              <Text className="text-white text-base font-semibold mt-4">
                {activeFile?.name || "File preview"}
              </Text>

              <Text className="text-gray-400 text-sm mt-2 text-center">
                Preview is not available for this file type.
              </Text>
            </View>
          )}
      </View>

      {/* FILE THUMBNAILS */}
      {files?.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="max-h-24 border-t border-gray-800"
          contentContainerStyle={{
            alignItems: "center",
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          {files.map((file, index) => (
            <Pressable
              key={`${file.uri}-${index}`}
              onPress={() => setActiveIndex(index)}
              className={`mr-2 rounded-lg overflow-hidden border-2 ${
                activeIndex === index
                  ? "border-green-500"
                  : "border-gray-700"
              }`}
            >
              {file.type?.startsWith("image/") ? (
                <Image
                  source={{ uri: file.uri }}
                  className="w-16 h-16"
                  resizeMode="cover"
                />
              ) : file.type?.startsWith("video/") ? (
                <View className="w-16 h-16 bg-gray-800 items-center justify-center">
                  <Video color="#ffffff" size={24} />
                </View>
              ) : (
                <View className="w-16 h-16 bg-gray-800 items-center justify-center">
                  <FileText color="#ffffff" size={24} />
                </View>
              )}
            </Pressable>
          ))}
        </ScrollView>
      )}

      {/* CAPTION */}
      <View className="px-4 py-3 border-t border-gray-800">
        <TextInput
          value={caption}
          onChangeText={setCaption}
          placeholder="Write a caption..."
          placeholderTextColor="#9ca3af"
          multiline
          className="text-white bg-gray-900 rounded-xl px-4 py-3 min-h-12 max-h-28"
        />

        {/* EMOJI PICKER */}
        {showEmojiPicker && (
          <View className="flex-row flex-wrap mt-3 bg-gray-900 rounded-xl p-3">
            {emojis.map((emoji, index) => (
              <Pressable
                key={`${emoji}-${index}`}
                onPress={() => setCaption((prev) => prev + emoji)}
                className="p-2"
              >
                <Text className="text-2xl">{emoji}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View className="flex-row items-center justify-between mt-3">
          <Pressable
            onPress={() => setShowEmojiPicker((prev) => !prev)}
            className="p-2"
          >
            <Smile color="#ffffff" size={23} />
          </Pressable>

          <Text className="text-gray-400 text-xs">
            {files?.length || 0} file(s) selected
          </Text>
        </View>

        {/* SEND OPTIONS */}
        <View className="flex-row items-center justify-between mt-3">
          <Pressable
            onPress={onClose}
            className="px-5 py-3 rounded-xl bg-gray-800"
          >
            <Text className="text-white font-medium">Cancel</Text>
          </Pressable>

          <Pressable
            onPress={handleSend}
            disabled={loading}
            className={`px-6 py-3 rounded-xl flex-row items-center ${
              loading ? "bg-green-800" : "bg-green-600"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <Send color="#ffffff" size={18} />
                <Text className="text-white font-semibold ml-2">
                  Send
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);
}