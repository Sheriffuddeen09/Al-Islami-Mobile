
import { useState, useRef, useEffect, useMemo } from "react";
import {
  Modal,
  View,
  Text,
  Image,
  TextInput,
  Pressable,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from "react-native";

import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";
import { VideoView, useVideoPlayer } from "expo-video";

import {
  Check,
  Send,
  Maximize,
  CheckCircle2,
  X,
  Image as ImageIcon,
  Film,
  Smile,
  Scissors,
  Crop,
} from "lucide-react-native";

const SCREEN_WIDTH = Dimensions.get("window").width;

const EMOJIS = [
  "😀", "😂", "🥰", "😍", "😊",
  "🔥", "❤️", "👍", "🙏", "🎉",
  "😎", "😭", "👏", "💯", "✨",
];

const clamp = (value, min, max) =>
  Math.min(Math.max(value, min), max);

const isImage = (file) =>
  String(file?.type || file?.mimeType || "").startsWith("image/");

const isVideo = (file) =>
  String(file?.type || file?.mimeType || "").startsWith("video/");

const formatTime = (seconds = 0) => {
  if (!Number.isFinite(seconds)) return "0:00";

  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${mins}:${String(secs).padStart(2, "0")}`;
};

/**
 * Video editor.
 *
 * Uses expo-video for playback and native controls.
 * The selected trim range is returned to the parent through trimMap.
 */
function VideoEditor({
  uri,
  activeIndex,
  durationMap,
  setDurationMap,
  trimMap,
  setTrimMap,
  trimAppliedMap,
  setTrimAppliedMap,
}) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  const duration = durationMap?.[activeIndex] || 0;

  const currentTrim = trimMap?.[activeIndex] || {
    start: 0,
    end: duration,
  };

  const [currentTime, setCurrentTime] = useState(0);
  const [playerReady, setPlayerReady] = useState(false);

  useEffect(() => {
    if (!player) return;

    let mounted = true;

    const checkPlayback = () => {
      if (!mounted) return;

      const videoDuration = Number(player.duration) || 0;
      const time = Number(player.currentTime) || 0;

      if (videoDuration > 0) {
        setPlayerReady(true);

        setDurationMap((prev) => ({
          ...prev,
          [activeIndex]: videoDuration,
        }));

        setTrimMap((prev) => {
          if (prev?.[activeIndex]) return prev;

          return {
            ...prev,
            [activeIndex]: {
              start: 0,
              end: videoDuration,
            },
          };
        });
      }

      setCurrentTime(time);

      const trim = trimMap?.[activeIndex];

      if (
        trim &&
        trim.end > trim.start &&
        time >= trim.end
      ) {
        player.currentTime = trim.start;
      }
    };

    const interval = setInterval(checkPlayback, 400);

    return () => {
      mounted = false;
      clearInterval(interval);

      try {
        player.pause();
      } catch {}
    };
  }, [
    player,
    activeIndex,
    setDurationMap,
    setTrimMap,
    trimMap,
  ]);

  const updateStart = (value) => {
    const start = clamp(value, 0, Math.max(0, currentTrim.end - 0.5));

    setTrimMap((prev) => ({
      ...prev,
      [activeIndex]: {
        ...currentTrim,
        start,
      },
    }));

    setTrimAppliedMap((prev) => ({
      ...prev,
      [activeIndex]: false,
    }));

    player.currentTime = start;
  };

  const updateEnd = (value) => {
    const end = clamp(
      value,
      currentTrim.start + 0.5,
      duration
    );

    setTrimMap((prev) => ({
      ...prev,
      [activeIndex]: {
        ...currentTrim,
        end,
      },
    }));

    setTrimAppliedMap((prev) => ({
      ...prev,
      [activeIndex]: false,
    }));
  };

  const isTrimmed =
    duration > 0 &&
    (currentTrim.start > 0 || currentTrim.end < duration);

  const applyTrim = () => {
    setTrimAppliedMap((prev) => ({
      ...prev,
      [activeIndex]: true,
    }));

    player.currentTime = currentTrim.start;
  };

  return (
    <View className="w-full max-w-2xl self-center px-3">
      <View className="w-full overflow-hidden rounded-xl bg-black">
        <VideoView
          player={player}
          style={{
            width: "100%",
            height: Math.min(SCREEN_WIDTH * 0.85, 360),
          }}
          contentFit="contain"
          nativeControls
          allowsFullscreen
          allowsPictureInPicture={false}
        />
      </View>

      <View className="mt-5 rounded-xl border border-white/10 bg-neutral-900 p-4">
        <View className="mb-4 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Scissors size={18} color="#22c55e" />
            <Text className="text-base font-semibold text-white">
              Trim video
            </Text>
          </View>

          <Text className="text-xs text-white/50">
            {playerReady ? formatTime(duration) : "Loading..."}
          </Text>
        </View>

        {!playerReady || duration <= 0 ? (
          <View className="items-center py-5">
            <ActivityIndicator color="#22c55e" />
            <Text className="mt-2 text-xs text-white/50">
              Loading video duration...
            </Text>
          </View>
        ) : (
          <>
            <View className="mb-4">
              <View className="mb-2 flex-row justify-between">
                <Text className="text-xs text-white/70">
                  Start: {currentTrim.start.toFixed(1)}s
                </Text>
                <Text className="text-xs text-white/70">
                  End: {currentTrim.end.toFixed(1)}s
                </Text>
              </View>

              <View className="mb-3">
                <Text className="mb-1 text-xs text-white/60">
                  Start position
                </Text>

                <Slider
                  minimumValue={0}
                  maximumValue={Math.max(0, currentTrim.end - 0.5)}
                  value={currentTrim.start}
                  onValueChange={updateStart}
                  minimumTrackTintColor="#22c55e"
                  maximumTrackTintColor="#525252"
                  thumbTintColor="#ffffff"
                />
              </View>

              <View>
                <Text className="mb-1 text-xs text-white/60">
                  End position
                </Text>

                <Slider
                  minimumValue={Math.min(duration, currentTrim.start + 0.5)}
                  maximumValue={duration}
                  value={currentTrim.end}
                  onValueChange={updateEnd}
                  minimumTrackTintColor="#22c55e"
                  maximumTrackTintColor="#525252"
                  thumbTintColor="#ffffff"
                />
              </View>
            </View>

            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xs text-white/50">
                Playback: {formatTime(currentTime)}
              </Text>

              <Text className="text-xs text-white/50">
                Selected: {Math.max(0, currentTrim.end - currentTrim.start).toFixed(1)}s
              </Text>
            </View>

            <Pressable
              onPress={applyTrim}
              className={`flex-row items-center justify-center gap-2 rounded-xl py-3 ${
                trimAppliedMap?.[activeIndex]
                  ? "bg-green-800"
                  : "bg-green-600"
              }`}
            >
              {trimAppliedMap?.[activeIndex] ? (
                <CheckCircle2 size={18} color="white" />
              ) : (
                <Check size={18} color="white" />
              )}

              <Text className="font-semibold text-white">
                {trimAppliedMap?.[activeIndex]
                  ? "Trim Applied"
                  : "Apply Trim"}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

export default function MediaPreviewModal({
  show,
  files = [],
  previewUrls = [],
  setCaption,
  onClose,
  onSend,

  crop,
  setCrop,
  cropAppliedMap,
  croppedImages,
  selected,
  setCropAppliedMap,
  setTrimMap,
  setDurationMap,
  trimMap,
  durationMap,
  dragType,
  setDragType,
  setTrimAppliedMap,
  trimAppliedMap,
  setCroppedImages,
  descriptions,
  setDescriptions,
  activeIndex,
  setActiveIndex,
}) {
  const [showEmoji, setShowEmoji] = useState(false);
  const [cropModeMap, setCropModeMap] = useState({});
  const [imageDimensions, setImageDimensions] = useState({});
  const [cropLoading, setCropLoading] = useState(false);

  const activeFile = files?.[activeIndex];
  const activeUri = previewUrls?.[activeIndex] || activeFile?.uri || "";

  const activeDescription = descriptions?.[activeIndex] || "";

  const image = isImage(activeFile);
  const video = isVideo(activeFile);

  const currentCrop = crop?.[activeIndex] || {
    unit: "%",
    x: 10,
    y: 10,
    width: 80,
    height: 80,
  };

  const duration = durationMap?.[activeIndex] || 0;

  const currentTrim = trimMap?.[activeIndex] || {
    start: 0,
    end: duration,
  };

  const isTrimmed =
    duration > 0 &&
    (currentTrim.start > 0 || currentTrim.end < duration);

  // ------------------------------------------------------------
  // RESET INDEX WHEN FILES CHANGE
  // ------------------------------------------------------------

  useEffect(() => {
    if (files?.length > 0) {
      setActiveIndex(0);
    }
  }, [files, setActiveIndex]);

  // ------------------------------------------------------------
  // LOAD IMAGE DIMENSIONS
  // ------------------------------------------------------------

  useEffect(() => {
    if (!activeUri || !image) return;

    Image.getSize(
      activeUri,
      (width, height) => {
        setImageDimensions((prev) => ({
          ...prev,
          [activeIndex]: { width, height },
        }));
      },
      () => {}
    );
  }, [activeUri, activeIndex, image]);

  // ------------------------------------------------------------
  // DESCRIPTION
  // ------------------------------------------------------------

  const updateDescription = (value) => {
    if (value.length > 700) return;

    setDescriptions((prev) => ({
      ...prev,
      [activeIndex]: value,
    }));
  };

  // ------------------------------------------------------------
  // EMOJI
  // ------------------------------------------------------------

  const addEmoji = (emoji) => {
    setCaption?.((prev) => `${prev || ""}${emoji}`);
    setShowEmoji(false);
  };

  // ------------------------------------------------------------
  // CHANGE MEDIA
  // ------------------------------------------------------------

  const handleActiveMediaChange = (index) => {
    setActiveIndex(index);
    setShowEmoji(false);
    setDragType(null);
  };

  // ------------------------------------------------------------
  // CROP CONTROL
  // ------------------------------------------------------------

  const updateCrop = (key, value) => {
    setCrop((prev) => {
      const existing = prev?.[activeIndex] || {
        unit: "%",
        x: 10,
        y: 10,
        width: 80,
        height: 80,
      };

      const next = {
        ...existing,
        [key]: value,
      };

      // Keep the crop inside the image.
      if (key === "x") {
        next.x = clamp(value, 0, 100 - next.width);
      }

      if (key === "y") {
        next.y = clamp(value, 0, 100 - next.height);
      }

      if (key === "width") {
        next.width = clamp(value, 5, 100 - next.x);
      }

      if (key === "height") {
        next.height = clamp(value, 5, 100 - next.y);
      }

      return {
        ...prev,
        [activeIndex]: next,
      };
    });

    setCropAppliedMap((prev) => ({
      ...prev,
      [activeIndex]: false,
    }));
  };

  // ------------------------------------------------------------
  // APPLY IMAGE CROP
  // ------------------------------------------------------------

  const applyCrop = async () => {
    try {
      const dimensions = imageDimensions?.[activeIndex];

      if (!activeUri || !dimensions) {
        return;
      }

      const activeCrop = crop?.[activeIndex] || currentCrop;

      if (
        !activeCrop ||
        !activeCrop.width ||
        !activeCrop.height
      ) {
        return;
      }

      setCropLoading(true);

      const sourceWidth = dimensions.width;
      const sourceHeight = dimensions.height;

      // Convert percentage crop to original image pixels.
      const originX = Math.round(
        (activeCrop.x / 100) * sourceWidth
      );

      const originY = Math.round(
        (activeCrop.y / 100) * sourceHeight
      );

      const cropWidth = Math.max(
        1,
        Math.round((activeCrop.width / 100) * sourceWidth)
      );

      const cropHeight = Math.max(
        1,
        Math.round((activeCrop.height / 100) * sourceHeight)
      );

      const safeCrop = {
        originX: clamp(originX, 0, sourceWidth - 1),
        originY: clamp(originY, 0, sourceHeight - 1),
        width: Math.min(cropWidth, sourceWidth - originX),
        height: Math.min(cropHeight, sourceHeight - originY),
      };

      const result = await ImageManipulator.manipulateAsync(
        activeUri,
        [{ crop: safeCrop }],
        {
          compress: 0.92,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );

      // Native replacement for the browser File object.
      // Store the resulting URI and dimensions.
      setCroppedImages((prev) => ({
        ...prev,
        [activeIndex]: {
          uri: result.uri,
          type: "image/jpeg",
          name: `cropped-${Date.now()}.jpg`,
          width: result.width,
          height: result.height,
        },
      }));

      setCropAppliedMap((prev) => ({
        ...prev,
        [activeIndex]: true,
      }));

      setCropModeMap((prev) => ({
        ...prev,
        [activeIndex]: false,
      }));
    } catch (error) {
      console.error("Crop failed:", error);
    } finally {
      setCropLoading(false);
    }
  };

  // ------------------------------------------------------------
  // IMAGE PREVIEW URI
  // ------------------------------------------------------------

  const getPreviewSrc = (index) => {
    const cropped = croppedImages?.[index];

    if (cropped?.uri) {
      return cropped.uri;
    }

    // Supports a URI string if the parent stores one.
    if (typeof cropped === "string") {
      return cropped;
    }

    return previewUrls?.[index] || files?.[index]?.uri || "";
  };

  // ------------------------------------------------------------
  // APPLY TRIM
  // ------------------------------------------------------------

  const applyTrim = () => {
    setTrimAppliedMap((prev) => ({
      ...prev,
      [activeIndex]: true,
    }));
  };

  // ------------------------------------------------------------
  // SEND
  // ------------------------------------------------------------

  const handleSend = () => {
    const selectedFiles = files.filter(
      (_, index) => selected?.[index]
    );

    onSend({
      selectedFiles,
      cropData: croppedImages,
      trimData: trimMap,
      descriptions,
    });
  };

  if (!show) return null;

  return (
    <Modal
      visible={show}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black">
        {/* --------------------------------------------------
            HEADER
        -------------------------------------------------- */}

        <View className="flex-row items-center justify-between border-b border-white/10 bg-black px-4 py-3">
          <Pressable
            onPress={onClose}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-900"
          >
            <X size={22} color="white" />
          </Pressable>

          <View className="flex-row items-center gap-2">
            {image && (
              <View className="flex-row items-center gap-2">
                <Crop size={17} color="#22c55e" />
                <Text className="text-sm font-bold text-white">
                  Crop
                </Text>
              </View>
            )}

            {video && (
              <View className="flex-row items-center gap-2">
                <Scissors size={17} color="#22c55e" />
                <Text className="text-sm font-bold text-white">
                  Trim
                </Text>
              </View>
            )}
          </View>

          <Text className="text-xs text-white/50">
            {files.length
              ? `${activeIndex + 1} / ${files.length}`
              : ""}
          </Text>
        </View>

        {/* --------------------------------------------------
            MAIN MEDIA AREA
        -------------------------------------------------- */}

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            paddingVertical: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* IMAGE EDITOR */}

          {image && activeUri && (
            <View className="w-full self-center px-3">
              <View className="mb-3 flex-row items-center justify-center">
                {!cropModeMap?.[activeIndex] ? (
                  <Pressable
                    onPress={() => {
                      setCropModeMap((prev) => ({
                        ...prev,
                        [activeIndex]: true,
                      }));
                    }}
                    className="h-11 w-11 items-center justify-center rounded-xl bg-green-600"
                  >
                    <Maximize size={20} color="white" />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={applyCrop}
                    disabled={cropLoading}
                    className={`h-11 w-11 items-center justify-center rounded-xl ${
                      cropAppliedMap?.[activeIndex]
                        ? "bg-green-800"
                        : "bg-green-600"
                    }`}
                  >
                    {cropLoading ? (
                      <ActivityIndicator color="white" />
                    ) : cropAppliedMap?.[activeIndex] ? (
                      <CheckCircle2 size={20} color="white" />
                    ) : (
                      <Check size={20} color="white" />
                    )}
                  </Pressable>
                )}
              </View>

              <View className="min-h-[280px] w-full items-center justify-center overflow-hidden rounded-xl bg-neutral-950">
                <Image
                  source={{ uri: getPreviewSrc(activeIndex) }}
                  resizeMode="contain"
                  style={{
                    width: "100%",
                    height: Math.min(
                      Dimensions.get("window").height * 0.42,
                      420
                    ),
                  }}
                />
              </View>

              {/* CROP SETTINGS */}

              {cropModeMap?.[activeIndex] && (
                <View className="mt-4 rounded-xl border border-white/10 bg-neutral-900 p-4">
                  <Text className="mb-3 text-sm font-semibold text-white">
                    Adjust crop area
                  </Text>

                  {[
                    {
                      key: "x",
                      label: "Horizontal position",
                      max: 95,
                    },
                    {
                      key: "y",
                      label: "Vertical position",
                      max: 95,
                    },
                    {
                      key: "width",
                      label: "Crop width",
                      max: 100 - currentCrop.x,
                    },
                    {
                      key: "height",
                      label: "Crop height",
                      max: 100 - currentCrop.y,
                    },
                  ].map((item) => (
                    <View key={item.key} className="mb-3">
                      <View className="mb-1 flex-row justify-between">
                        <Text className="text-xs text-white/70">
                          {item.label}
                        </Text>

                        <Text className="text-xs text-white">
                          {Math.round(currentCrop[item.key])}%
                        </Text>
                      </View>

                      <Slider
                        minimumValue={0}
                        maximumValue={item.max}
                        value={currentCrop[item.key]}
                        onValueChange={(value) =>
                          updateCrop(item.key, value)
                        }
                        minimumTrackTintColor="#22c55e"
                        maximumTrackTintColor="#525252"
                        thumbTintColor="white"
                      />
                    </View>
                  ))}

                  <Pressable
                    onPress={() => {
                      setCrop((prev) => ({
                        ...prev,
                        [activeIndex]: {
                          unit: "%",
                          x: 10,
                          y: 10,
                          width: 80,
                          height: 80,
                        },
                      }));
                    }}
                    className="mt-1 rounded-lg border border-white/20 py-2"
                  >
                    <Text className="text-center text-xs text-white">
                      Reset crop area
                    </Text>
                  </Pressable>
                </View>
              )}

              {cropAppliedMap?.[activeIndex] && (
                <Text className="mt-2 text-center text-xs text-green-400">
                  Cropped image applied
                </Text>
              )}
            </View>
          )}

          {/* VIDEO EDITOR */}

          {video && activeUri && (
            <VideoEditor
              key={`${activeIndex}-${activeUri}`}
              uri={activeUri}
              activeIndex={activeIndex}
              durationMap={durationMap}
              setDurationMap={setDurationMap}
              trimMap={trimMap}
              setTrimMap={setTrimMap}
              trimAppliedMap={trimAppliedMap}
              setTrimAppliedMap={setTrimAppliedMap}
            />
          )}

          {!image && !video && (
            <View className="items-center justify-center py-16">
              <Text className="text-sm text-white/60">
                Unsupported media type
              </Text>
            </View>
          )}

          {!activeUri && (
            <View className="items-center justify-center py-16">
              <Text className="text-sm text-white/60">
                Media preview unavailable
              </Text>
            </View>
          )}
        </ScrollView>

        {/* --------------------------------------------------
            BOTTOM PANEL
        -------------------------------------------------- */}

        <View className="shrink-0 border-t border-white/10 bg-black px-3 pb-4 pt-3">
          {/* MEDIA THUMBNAILS */}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              alignItems: "center",
              paddingHorizontal: 4,
              paddingVertical: 8,
              gap: 10,
            }}
          >
            {files.map((file, index) => {
              const uri = getPreviewSrc(index);
              const active = index === activeIndex;

              return (
                <Pressable
                  key={`${file?.name || file?.uri || "media"}-${index}`}
                  onPress={() => handleActiveMediaChange(index)}
                  className={`relative h-16 w-16 overflow-hidden rounded-lg border-2 ${
                    active ? "border-green-500" : "border-neutral-600"
                  }`}
                >
                  {isImage(file) ? (
                    <Image
                      source={{ uri }}
                      resizeMode="cover"
                      className="h-full w-full"
                    />
                  ) : (
                    <View className="h-full w-full items-center justify-center bg-neutral-800">
                      <Film size={23} color="white" />
                    </View>
                  )}

                  {active && (
                    <View className="absolute right-1 top-1 rounded-full bg-green-700 p-1">
                      <Check size={10} color="white" />
                    </View>
                  )}

                  {!!descriptions?.[index]?.trim() && (
                    <View className="absolute bottom-1 left-1 h-2 w-2 rounded-full bg-green-400" />
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* DESCRIPTION LABEL */}

          <View className="mb-2 mt-2 flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-white">
              {video ? "Video description" : "Image description"}
            </Text>

            <Text
              className={`text-[11px] ${
                activeDescription.length >= 650
                  ? "text-red-400"
                  : "text-white/50"
              }`}
            >
              {activeDescription.length}/700
            </Text>
          </View>

          {/* DESCRIPTION INPUT */}

          <View className="flex-row items-end gap-2">
            <View className="min-h-[76px] flex-1 rounded-xl border border-white/10 bg-neutral-900">
              <TextInput
                value={activeDescription}
                onChangeText={updateDescription}
                multiline
                maxLength={700}
                textAlignVertical="top"
                placeholder={
                  video
                    ? "Add a description for this video..."
                    : "Add a description for this image..."
                }
                placeholderTextColor="#888888"
                className="min-h-[76px] px-3 py-3 pr-10 text-sm text-white"
              />

              <Pressable
                onPress={() => setShowEmoji((prev) => !prev)}
                className="absolute bottom-2 right-2 h-8 w-8 items-center justify-center rounded-full"
              >
                <Smile size={21} color="white" />
              </Pressable>
            </View>

            {/* SEND */}

            <Pressable
              onPress={handleSend}
              disabled={!files.length}
              className="h-12 w-12 items-center justify-center rounded-full bg-green-600"
            >
              <Send size={20} color="white" />
            </Pressable>
          </View>

          {/* SIMPLE NATIVE EMOJI PICKER */}

          {showEmoji && (
            <View className="mt-3 rounded-xl border border-white/10 bg-neutral-900 p-3">
              <View className="flex-row flex-wrap gap-3">
                {EMOJIS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => addEmoji(emoji)}
                    className="p-1"
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
