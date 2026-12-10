
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import api from "../../Api/axios";
import imagePost from "../post/image/image.jpg";
import ImageCrop from "./util/ImageCrop";
import CreateReelModal from "./CreateReelModal";
import VideoTrimModal from "./VideoTrimModal";

const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

const getMediaFile = (asset, index = 0, fallbackType = "image/jpeg") => {
  const extension =
    asset.fileName?.split(".").pop() ||
    (fallbackType.startsWith("video/") ? "mp4" : "jpg");

  return {
    uri: asset.uri,
    name: asset.fileName || `media-${index + 1}.${extension}`,
    type: asset.mimeType || fallbackType,
  };
};

export default function CreateReel({
  handleReelCreated,
  setCreateReel,
  handlePostCreated,
}) {
  const [text, setText] = useState("");

  const [images, setImages] = useState([]);
  const [croppedImages, setCroppedImages] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCrop, setShowCrop] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(null);

  const [video, setVideo] = useState(null);
  const [showTrimModal, setShowTrimModal] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);

  const [videoTrim, setVideoTrim] = useState({
    start: 0,
    end: 0,
  });

  const [trimApplied, setTrimApplied] = useState(false);

  const [loading, setLoading] = useState(false);
  const [showVisibilityModal, setShowVisibilityModal] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [selected, setSelected] = useState(null);

  // ------------------------------------
  // IMAGE PICKER
  // ------------------------------------

  const handleSelectImages = async (assets) => {
    try {
      let selectedAssets = assets;

      if (!Array.isArray(selectedAssets) || selectedAssets.length === 0) {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Permission required",
            "Please allow photo library access to select images."
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: true,
          quality: 1,
          selectionLimit: 20,
        });

        if (result.canceled) return;

        selectedAssets = result.assets;
      }

      if (!selectedAssets?.length) {
        Alert.alert("No images", "Please select at least one image.");
        return;
      }

      const formattedImages = selectedAssets.map((asset, index) =>
        getMediaFile(asset, index, "image/jpeg")
      );

      setImages(formattedImages);
      setCroppedImages([]);
      setCurrentIndex(0);
      setSelectedIndex(null);
      setSelected(null);
      setShowCrop(true);
    } catch (error) {
      console.log("Image selection error:", error);
      Alert.alert("Error", "Unable to select images.");
    }
  };

  // ------------------------------------
  // VIDEO PICKER
  // ------------------------------------

  const handleVideoUpload = async (asset) => {
    try {
      let selectedAsset = asset;

      if (!selectedAsset?.uri) {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Permission required",
            "Please allow media library access to select a video."
          );
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["videos"],
          allowsMultipleSelection: false,
          quality: 1,
          videoMaxDuration: 300,
        });

        if (result.canceled || !result.assets?.length) return;

        selectedAsset = result.assets[0];
      }

      if (video) {
        Alert.alert(
          "Video limit",
          "You can only upload one video per post."
        );
        return;
      }

      if (
        selectedAsset.fileSize &&
        selectedAsset.fileSize > MAX_VIDEO_SIZE
      ) {
        Alert.alert("Video too large", "Video must not exceed 50MB.");
        return;
      }

      const formattedVideo = getMediaFile(
        selectedAsset,
        0,
        "video/mp4"
      );

      setVideo(formattedVideo);

      const duration = selectedAsset.duration
        ? selectedAsset.duration > 1000
          ? selectedAsset.duration / 1000
          : selectedAsset.duration
        : 0;

      setVideoDuration(duration);

      setVideoTrim({
        start: 0,
        end: duration,
      });

      setTrimApplied(false);
      setShowTrimModal(true);
      setSelected(null);
    } catch (error) {
      console.log("Video selection error:", error);
      Alert.alert("Error", "Unable to select video.");
    }
  };

  // ------------------------------------
  // IMAGE CROPPING
  // ------------------------------------

  const handleCropDone = (croppedImage) => {
    if (!croppedImage?.uri || selectedIndex === null) return;

    setCroppedImages((previous) => {
      const updated = [...previous];

      updated[selectedIndex] = {
        uri: croppedImage.uri,
        name: croppedImage.name || `image-${selectedIndex + 1}.jpg`,
        type: croppedImage.type || "image/jpeg",
      };

      return updated;
    });
  };

  const handleSelectImage = (index) => {
    setSelectedIndex(index);
  };

  const getImageForPreview = (index) => {
    return croppedImages[index]?.uri || images[index]?.uri;
  };

  // ------------------------------------
  // VIDEO TRIMMING
  // ------------------------------------

  const applyTrim = () => {
    if (!video) {
      Alert.alert("Missing video", "Please select a video first.");
      return;
    }

    if (!videoDuration) {
      Alert.alert(
        "Video loading",
        "Video duration is not ready yet."
      );
      return;
    }

    if (
      videoTrim.start < 0 ||
      videoTrim.end > videoDuration ||
      videoTrim.end <= videoTrim.start ||
      videoTrim.end - videoTrim.start < 0.5
    ) {
      Alert.alert("Invalid range", "Please select a valid video range.");
      return;
    }

    setTrimApplied(true);
    Alert.alert("Success", "Video trim applied.");
  };

  const handleVideoDuration = (duration) => {
    if (!duration || !Number.isFinite(duration)) return;

    setVideoDuration(duration);

    setVideoTrim((previous) => {
      if (previous.end > 0 && previous.end <= duration) {
        return previous;
      }

      return {
        start: 0,
        end: duration,
      };
    });
  };

  const handleTrimChange = (key, value) => {
    setVideoTrim((previous) => {
      let start = previous.start;
      let end = previous.end;

      if (key === "start") {
        start = Math.min(value, end - 0.5);
        start = Math.max(0, start);
      }

      if (key === "end") {
        end = Math.max(value, start + 0.5);
        end = Math.min(durationLimit, end);
      }

      return { start, end };
    });

    setTrimApplied(false);
  };

  const durationLimit = videoDuration || 0;

  const isTrimmed =
    videoDuration > 0 &&
    (videoTrim.start > 0 || videoTrim.end < videoDuration);

  const removeVideo = () => {
    setVideo(null);
    setVideoDuration(0);
    setVideoTrim({
      start: 0,
      end: 0,
    });
    setTrimApplied(false);
    setShowTrimModal(false);
  };

  // ------------------------------------
  // SUBMIT POST / REEL
  // ------------------------------------

  const submitPost = async () => {
    const finalImages = images.map(
      (image, index) => croppedImages[index] || image
    );

    if (!text.trim() && finalImages.length === 0 && !video) {
      Alert.alert(
        "Missing content",
        "Please add some text, an image, or a video."
      );
      return;
    }

    if (finalImages.length > 0 && video) {
      Alert.alert(
        "Upload error",
        "You can upload images OR a video, not both."
      );
      return;
    }

    const formData = new FormData();

    formData.append("visibility", visibility);

    if (text.trim()) {
      formData.append("content", text);
    }

    finalImages.forEach((file, index) => {
      formData.append("images[]", {
        uri: file.uri,
        name: file.name || `image-${index + 1}.jpg`,
        type: file.type || "image/jpeg",
      });
    });

    if (video) {
      formData.append("video", {
        uri: video.uri,
        name: video.name || "reel-video.mp4",
        type: video.type || "video/mp4",
      });

      if (trimApplied) {
        formData.append("trim_start", String(videoTrim.start));
        formData.append("trim_end", String(videoTrim.end));
      }
    }

    setLoading(true);

    try {
      const res = await api.post("/api/posts", formData, {
        headers: {
          Accept: "application/json",
        },
      });

      if (res.data.success) {
        if (res.data.post) {
          handlePostCreated?.(res.data.post);
        }

        if (res.data.reel) {
          handleReelCreated?.(res.data.reel);
        }

        Alert.alert("Success", "Uploaded successfully!");

        setText("");
        setImages([]);
        setCroppedImages([]);
        setCurrentIndex(0);
        setSelectedIndex(null);

        setVideo(null);
        setVideoDuration(0);
        setVideoTrim({
          start: 0,
          end: 0,
        });

        setTrimApplied(false);
        setShowTrimModal(false);
        setShowVisibilityModal(false);
        setShowCrop(false);
      }
    } catch (error) {
      console.error("Upload error:", error);

      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.images?.[0] ||
        error.response?.data?.errors?.video?.[0] ||
        "Upload failed.";

      Alert.alert("Upload failed", message);
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------
  // RENDER
  // ------------------------------------

  return (
    <View className="flex-1 px-3">
      <CreateReelModal
        text={text}
        setText={setText}
        showVisibilityModal={showVisibilityModal}
        setShowVisibilityModal={setShowVisibilityModal}
        submitPost={submitPost}
        loading={loading}
        handleSelectImages={handleSelectImages}
        imagePost={imagePost}
        video={video}
        images={images}
        visibility={visibility}
        setVisibility={setVisibility}
        handleVideoUpload={handleVideoUpload}
        selected={selected}
        setSelected={setSelected}
        setCreateReel={setCreateReel}
      />

      {/* IMAGE CROP MODAL */}
      <Modal
        visible={showCrop && images.length > 0}
        animationType="slide"
        onRequestClose={() => setShowCrop(false)}
        statusBarTranslucent
      >
        <View className="flex-1 bg-white dark:bg-gray-950 px-3 pt-10">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-bold text-gray-900 dark:text-white">
              Edit Images
            </Text>

            <Pressable
              onPress={() => setShowCrop(false)}
              className="w-10 h-10 rounded-full items-center justify-center bg-gray-200 dark:bg-gray-800"
            >
              <Ionicons name="close" size={24} color="#6b7280" />
            </Pressable>
          </View>

          <View className="flex-1 border border-green-500 rounded-xl p-3 mb-4">
            {selectedIndex !== null ? (
              <ImageCrop
                url={getImageForPreview(selectedIndex)}
                onCropDone={handleCropDone}
                selectedIndex={selectedIndex}
                setSelectedIndex={setSelectedIndex}
                setCurrentIndex={setCurrentIndex}
                croppedImages={croppedImages}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                {images[currentIndex] && (
                  <Image
                    source={{ uri: getImageForPreview(currentIndex) }}
                    resizeMode="contain"
                    className="w-full flex-1"
                  />
                )}

                <Pressable
                  onPress={() => setSelectedIndex(currentIndex)}
                  className="mt-3 bg-green-600 px-6 py-3 rounded-lg"
                >
                  <Text className="text-white font-semibold">
                    Crop Image
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* IMAGE THUMBNAILS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="max-h-24 mb-4"
            contentContainerClassName="items-center gap-3 px-1"
          >
            {images.map((image, index) => {
              const isSelected = selectedIndex === index;
              const isCropped = Boolean(croppedImages[index]);

              return (
                <Pressable
                  key={`${image.uri}-${index}`}
                  onPress={() => handleSelectImage(index)}
                  className={`relative rounded-xl border-2 ${
                    isSelected
                      ? "border-green-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                >
                  <Image
                    source={{ uri: getImageForPreview(index) }}
                    className="w-20 h-16 rounded-lg"
                    resizeMode="cover"
                  />

                  {isSelected && (
                    <View className="absolute inset-0 bg-green-500/20 items-end p-1">
                      <View className="bg-green-600 rounded-full w-6 h-6 items-center justify-center">
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="white"
                        />
                      </View>
                    </View>
                  )}

                  {isCropped && !isSelected && (
                    <View className="absolute bottom-0 left-0 right-0 bg-green-600 rounded-b-lg py-1">
                      <Text className="text-white text-center text-xs">
                        Cropped
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* SUBMIT */}
          <View className="items-end pb-5">
            <Pressable
              onPress={() => setShowVisibilityModal(true)}
              disabled={images.length === 0 || loading}
              className={`px-8 py-3 rounded-lg ${
                images.length === 0 || loading
                  ? "bg-gray-400"
                  : "bg-green-600"
              }`}
            >
              <Text className="text-white font-bold">
                Submit
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* VIDEO TRIM MODAL */}
      <VideoTrimModal
        visible={showTrimModal && Boolean(video)}
        video={video}
        videoDuration={videoDuration}
        videoTrim={videoTrim}
        trimApplied={trimApplied}
        isTrimmed={isTrimmed}
        onDuration={handleVideoDuration}
        onTrimChange={handleTrimChange}
        onApplyTrim={applyTrim}
        onRemove={removeVideo}
        onClose={() => setShowTrimModal(false)}
        onSubmit={() => {
          setShowVisibilityModal(true);
          setShowTrimModal(false);
        }}
      />
    </View>
  );
}
