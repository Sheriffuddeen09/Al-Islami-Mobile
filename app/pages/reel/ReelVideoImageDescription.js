
import React, { useEffect, useMemo, useState } from "react";
import {
    View,
    Text,
    Image,
    Pressable,
    ScrollView,
    TextInput,
    Modal,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import Slider from "@react-native-community/slider";
import {
    VideoView,
    useVideoPlayer,
} from "expo-video";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../../Api/axios";
import ImageCrop from "./util/ImageCrop";


const MAX_VIDEO_DURATION = 90;
const MAX_DESCRIPTION_LENGTH = 700;


const formatTime = (seconds = 0) => {
    const value = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(value / 60);
    const remainingSeconds = value % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};


const getMediaFile = (asset, index) => {
    const extension = asset.uri?.split(".").pop()?.split("?")[0] || (
        asset.type === "video" ? "mp4" : "jpg"
    );

    return {
        uri: asset.uri,
        name:
            asset.fileName ||
            `reel-${Date.now()}-${index}.${extension}`,
        type:
            asset.mimeType ||
            (asset.type === "video"
                ? "video/mp4"
                : "image/jpeg"),
    };
};


function VideoTrimPreview({ uri }) {
    const player = useVideoPlayer(uri, (videoPlayer) => {
        videoPlayer.loop = false;
        videoPlayer.muted = false;
        videoPlayer.pause();
    });

    return (
        <View className="w-full h-72 bg-black rounded-xl overflow-hidden items-center justify-center">
            <VideoView
                player={player}
                style={{ width: "100%", height: "100%" }}
                contentFit="contain"
                nativeControls
            />
        </View>
    );
}


function MediaThumbnail({ item }) {
    if (item.type === "image") {
        return (
            <Image
                source={{ uri: item.preview }}
                className="w-full h-full"
                resizeMode="cover"
            />
        );
    }

    return (
        <View className="w-full h-full bg-gray-900 items-center justify-center">
            <Ionicons name="videocam" size={36} color="white" />
            <Text className="text-white text-xs mt-2">
                Video
            </Text>
        </View>
    );
}


export default function ReelVideoImageDescription({
    closeModal,
    onCreated,
}) {
    const [step, setStep] = useState(1);

    const [media, setMedia] = useState([]);
    const [visibility, setVisibility] = useState("public");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Image cropping
    const [selectedIndex, setSelectedIndex] = useState(null);
    const [showCrop, setShowCrop] = useState(false);

    // Video trimming
    const [selectedVideoIndex, setSelectedVideoIndex] = useState(null);
    const [showTrimModal, setShowTrimModal] = useState(false);
    const [videoTrim, setVideoTrim] = useState({
        start: 0,
        end: 0,
    });

    // Description options
    const [showDescriptionModal, setShowDescriptionModal] = useState(false);
    const [descriptionOptions, setDescriptionOptions] = useState({
        image: false,
        video: false,
    });

    const totalReelDuration = useMemo(() => {
        return media.reduce((total, item) => {
            if (item.type === "image") {
                return total + 30;
            }

            if (item.type === "video") {
                const start = Number(item.trimStart || 0);
                const end = Number(item.trimEnd || item.duration || 0);

                return total + Math.max(0, end - start);
            }

            return total;
        }, 0);
    }, [media]);

    const selectedVideo =
        selectedVideoIndex !== null
            ? media[selectedVideoIndex]
            : null;

    const selectedImage =
        selectedIndex !== null
            ? media[selectedIndex]
            : null;


    // --------------------------------------------------
    // PICK MEDIA
    // --------------------------------------------------

    const handleFileSelect = async () => {
        try {
            setError("");

            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                setError("Please allow access to your photo library.");
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images", "videos"],
                    allowsMultipleSelection: true,
                    selectionLimit: 20,
                    quality: 1,
                    videoMaxDuration: 300,
                });

            if (result.canceled || !result.assets?.length) {
                return;
            }

            const newMedia = [];

            for (let index = 0; index < result.assets.length; index++) {
                const asset = result.assets[index];

                const isVideo =
                    asset.type === "video" ||
                    asset.mimeType?.startsWith("video/");

                const type = isVideo ? "video" : "image";
                const duration = isVideo
                    ? Number(asset.duration || 0) / 1000
                    : 30;

                const file = getMediaFile(
                    { ...asset, type },
                    index
                );

                newMedia.push({
                    id: `${Date.now()}-${index}-${Math.random()}`,
                    file,
                    type,
                    preview: asset.uri,
                    duration: isVideo
                        ? Math.min(duration || MAX_VIDEO_DURATION, MAX_VIDEO_DURATION)
                        : 30,
                    videoDuration: duration,
                    trimStart: 0,
                    trimEnd: isVideo
                        ? Math.min(duration || MAX_VIDEO_DURATION, MAX_VIDEO_DURATION)
                        : 0,
                    trimApplied: false,
                    needsTrim: isVideo && duration > MAX_VIDEO_DURATION,
                    edited: false,
                    description: "",
                });

                if (isVideo && duration > MAX_VIDEO_DURATION) {
                    setError(
                        `${asset.fileName || "A selected video"} is longer than 90 seconds. Edit it and trim it before sharing.`
                    );
                }
            }

            setMedia((previous) => [...previous, ...newMedia]);
        } catch (err) {
            console.error("Media selection error:", err);
            setError("Unable to select your media.");
        }
    };


    // --------------------------------------------------
    // REMOVE MEDIA
    // --------------------------------------------------

    const removeMedia = (mediaId) => {
        setMedia((previous) =>
            previous.filter((item) => item.id !== mediaId)
        );
    };


    // --------------------------------------------------
    // IMAGE CROP
    // --------------------------------------------------

    const editMedia = (item, index) => {
        setError("");

        if (item.type === "image") {
            setSelectedIndex(index);
            setShowCrop(true);
            return;
        }

        if (item.type === "video") {
            const originalDuration =
                Number(item.videoDuration || item.duration || 0);

            setSelectedVideoIndex(index);

            setVideoTrim({
                start: Number(item.trimStart || 0),
                end: Number(
                    item.trimEnd ||
                    Math.min(originalDuration, MAX_VIDEO_DURATION)
                ),
            });

            setShowTrimModal(true);
        }
    };


    const handleCropDone = (croppedFile) => {
        if (!croppedFile || selectedIndex === null) {
            return;
        }

        const file = {
            uri: croppedFile.uri,
            name:
                croppedFile.name ||
                `reel-image-${Date.now()}.jpg`,
            type: croppedFile.type || "image/jpeg",
        };

        setMedia((previous) =>
            previous.map((item, index) =>
                index === selectedIndex
                    ? {
                        ...item,
                        file,
                        preview: croppedFile.uri,
                        type: "image",
                        duration: 30,
                        edited: true,
                    }
                    : item
            )
        );

        setShowCrop(false);
        setSelectedIndex(null);
    };


    // --------------------------------------------------
    // VIDEO TRIMMING
    // --------------------------------------------------

    const handleTrimStart = (value) => {
        const newStart = Number(value);

        if (newStart >= videoTrim.end) {
            return;
        }

        if (videoTrim.end - newStart > MAX_VIDEO_DURATION) {
            setVideoTrim((previous) => ({
                ...previous,
                start: Math.max(0, videoTrim.end - MAX_VIDEO_DURATION),
            }));
            return;
        }

        setVideoTrim((previous) => ({
            ...previous,
            start: newStart,
        }));
    };


    const handleTrimEnd = (value) => {
        const newEnd = Number(value);

        if (newEnd <= videoTrim.start) {
            return;
        }

        if (newEnd - videoTrim.start > MAX_VIDEO_DURATION) {
            setError("A reel video cannot exceed 90 seconds.");
            return;
        }

        setError("");

        setVideoTrim((previous) => ({
            ...previous,
            end: newEnd,
        }));
    };


    const applyVideoTrim = () => {
        if (selectedVideoIndex === null || !selectedVideo) {
            return;
        }

        const duration =
            videoTrim.end - videoTrim.start;

        if (duration <= 0) {
            setError("Please select a valid video duration.");
            return;
        }

        if (duration > MAX_VIDEO_DURATION) {
            setError("A reel video cannot exceed 90 seconds.");
            return;
        }

        setMedia((previous) =>
            previous.map((item, index) =>
                index === selectedVideoIndex
                    ? {
                        ...item,
                        trimStart: Number(videoTrim.start),
                        trimEnd: Number(videoTrim.end),
                        duration: Math.ceil(duration),
                        trimApplied: true,
                        needsTrim: false,
                        edited: true,
                    }
                    : item
            )
        );

        setError("");
        setShowTrimModal(false);
        setSelectedVideoIndex(null);
    };


    const removeSelectedVideo = () => {
        if (selectedVideoIndex === null) {
            return;
        }

        const item = media[selectedVideoIndex];

        if (item) {
            removeMedia(item.id);
        }

        setShowTrimModal(false);
        setSelectedVideoIndex(null);
    };


    // --------------------------------------------------
    // DESCRIPTIONS
    // --------------------------------------------------

    const updateMediaDescription = (mediaId, value) => {
        setMedia((previous) =>
            previous.map((item) =>
                item.id === mediaId
                    ? { ...item, description: value }
                    : item
            )
        );
    };


    // --------------------------------------------------
    // SUBMIT REEL
    // --------------------------------------------------

    const submitReel = async () => {
        if (!media.length) {
            setError("Please select at least one image or video.");
            return;
        }

        const untrimmedVideo = media.find(
            (item) =>
                item.type === "video" &&
                (
                    item.needsTrim ||
                    Number(item.trimEnd) - Number(item.trimStart) > MAX_VIDEO_DURATION
                )
        );

        if (untrimmedVideo) {
            setError("Please edit every video to 90 seconds or less.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const formData = new FormData();

            const hasImages = media.some(
                (item) => item.type === "image"
            );

            const hasVideos = media.some(
                (item) => item.type === "video"
            );

            let reelType = "image";

            if (hasImages && hasVideos) {
                reelType = "mixed";
            } else if (hasVideos) {
                reelType = "video";
            }

            formData.append("reel_type", reelType);

            media.forEach((item, index) => {
                if (!item.file?.uri) {
                    return;
                }

                formData.append(
                    `media[${index}][file]`,
                    {
                        uri: item.file.uri,
                        name: item.file.name,
                        type: item.file.type,
                    }
                );

                formData.append(
                    `media[${index}][type]`,
                    item.type
                );

                formData.append(
                    `media[${index}][duration]`,
                    String(item.duration || 0)
                );

                if (item.description?.trim()) {
                    formData.append(
                        `media[${index}][description]`,
                        item.description.trim()
                    );
                }

                if (item.type === "video") {
                    formData.append(
                        `media[${index}][trim_start]`,
                        String(item.trimStart || 0)
                    );

                    formData.append(
                        `media[${index}][trim_end]`,
                        String(item.trimEnd || item.duration || 0)
                    );
                }
            });

            formData.append("visibility", visibility);

            formData.append(
                "reel_duration",
                String(Math.ceil(totalReelDuration))
            );

            const response = await api.post(
                "/api/reels",
                formData
            );

            onCreated?.(response.data.post);
            closeModal?.();
        } catch (err) {
            console.error("REEL ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to create reel."
            );
        } finally {
            setLoading(false);
        }
    };


    // --------------------------------------------------
    // CROP MODAL
    // --------------------------------------------------

    if (showCrop && selectedImage) {
        return (
            <Modal
                visible
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => {
                    setShowCrop(false);
                    setSelectedIndex(null);
                }}
            >
                <View className="flex-1 bg-black">
                    <View className="flex-row items-center justify-between px-4 py-4 bg-white dark:bg-gray-950">
                        <Pressable
                            onPress={() => {
                                setShowCrop(false);
                                setSelectedIndex(null);
                            }}
                            className="flex-row items-center"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={23}
                                color="#2563eb"
                            />
                            <Text className="ml-2 text-blue-600 font-semibold">
                                Back
                            </Text>
                        </Pressable>

                        <Text className="text-lg font-bold text-gray-900 dark:text-white">
                            Crop Image
                        </Text>

                        <View className="w-12" />
                    </View>

                    <View className="flex-1">
                        <ImageCrop
                            url={selectedImage.preview}
                            onCropDone={handleCropDone}
                            selectedIndex={selectedIndex}
                            setCurrentIndex={() => {
                                setShowCrop(false);
                                setSelectedIndex(null);
                            }}
                            croppedImages={[]}
                            setSelectedIndex={setSelectedIndex}
                        />
                    </View>
                </View>
            </Modal>
        );
    }


    // --------------------------------------------------
    // VIDEO TRIM MODAL
    // --------------------------------------------------

    if (showTrimModal && selectedVideo) {
        const originalDuration = Number(
            selectedVideo.videoDuration ||
            selectedVideo.duration ||
            MAX_VIDEO_DURATION
        );

        const trimDuration =
            videoTrim.end - videoTrim.start;

        return (
            <Modal
                visible
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => {
                    setShowTrimModal(false);
                    setSelectedVideoIndex(null);
                }}
            >
                <View className="flex-1 bg-gray-950 px-4 pt-12 pb-6">
                    <View className="flex-row items-center justify-between mb-5">
                        <Pressable
                            onPress={() => {
                                setShowTrimModal(false);
                                setSelectedVideoIndex(null);
                            }}
                        >
                            <Ionicons
                                name="arrow-back"
                                size={25}
                                color="white"
                            />
                        </Pressable>

                        <Text className="text-white text-xl font-bold">
                            Trim Video
                        </Text>

                        <Pressable onPress={removeSelectedVideo}>
                            <Ionicons
                                name="trash-outline"
                                size={23}
                                color="#ef4444"
                            />
                        </Pressable>
                    </View>

                    <VideoTrimPreview uri={selectedVideo.preview} />

                    <View className="mt-7 rounded-2xl bg-gray-900 p-4">
                        <View className="flex-row justify-between items-center mb-3">
                            <Text className="text-white font-semibold">
                                Select video section
                            </Text>

                            <Text
                                className={
                                    trimDuration > MAX_VIDEO_DURATION
                                        ? "text-red-400 font-bold"
                                        : "text-green-400 font-bold"
                                }
                            >
                                {trimDuration.toFixed(1)}s / 90s
                            </Text>
                        </View>

                        <Text className="text-gray-300 text-sm mb-2">
                            Start: {formatTime(videoTrim.start)}
                        </Text>

                        <Slider
                            minimumValue={0}
                            maximumValue={Math.max(
                                0,
                                Math.min(
                                    originalDuration,
                                    videoTrim.end - 0.1
                                )
                            )}
                            step={0.1}
                            value={videoTrim.start}
                            onValueChange={handleTrimStart}
                            minimumTrackTintColor="#2563eb"
                            maximumTrackTintColor="#4b5563"
                            thumbTintColor="#ffffff"
                        />

                        <Text className="text-gray-300 text-sm mt-4 mb-2">
                            End: {formatTime(videoTrim.end)}
                        </Text>

                        <Slider
                            minimumValue={Math.min(
                                originalDuration,
                                videoTrim.start + 0.1
                            )}
                            maximumValue={Math.max(
                                originalDuration,
                                videoTrim.start + 0.1
                            )}
                            step={0.1}
                            value={videoTrim.end}
                            onValueChange={handleTrimEnd}
                            minimumTrackTintColor="#2563eb"
                            maximumTrackTintColor="#4b5563"
                            thumbTintColor="#ffffff"
                        />

                        <Text className="text-gray-400 text-xs mt-2">
                            Original video: {formatTime(originalDuration)}
                        </Text>

                        {error ? (
                            <Text className="text-red-400 mt-3 text-sm">
                                {error}
                            </Text>
                        ) : null}
                    </View>

                    <View className="flex-row gap-3 mt-auto">
                        <Pressable
                            onPress={removeSelectedVideo}
                            className="flex-1 bg-red-600 rounded-xl py-4 items-center"
                        >
                            <Text className="text-white font-bold">
                                Remove
                            </Text>
                        </Pressable>

                        <Pressable
                            disabled={
                                trimDuration <= 0 ||
                                trimDuration > MAX_VIDEO_DURATION
                            }
                            onPress={applyVideoTrim}
                            className={`flex-1 rounded-xl py-4 items-center ${
                                trimDuration <= 0 ||
                                trimDuration > MAX_VIDEO_DURATION
                                    ? "bg-gray-600"
                                    : "bg-green-600"
                            }`}
                        >
                            <Text className="text-white font-bold">
                                Apply Trim
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        );
    }


    // --------------------------------------------------
    // STEP 1: SELECT MEDIA
    // --------------------------------------------------

    if (step === 1) {
        return (
            <Modal
                visible
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={closeModal}
            >
                <View className="flex-1 bg-white dark:bg-gray-950">
                    <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">
                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                            Create Reel
                        </Text>

                        <Pressable onPress={closeModal}>
                            <Ionicons
                                name="close"
                                size={27}
                                color="#9ca3af"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{ padding: 18 }}
                        showsVerticalScrollIndicator={false}
                    >
                        <Pressable
                            onPress={handleFileSelect}
                            className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-7 items-center"
                        >
                            <View className="w-24 h-24 rounded-full bg-blue-100 dark:bg-blue-950 items-center justify-center mb-4">
                                <Ionicons
                                    name="images-outline"
                                    size={48}
                                    color="#2563eb"
                                />
                            </View>

                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Add Media
                            </Text>

                            <Text className="text-gray-500 dark:text-gray-400 text-sm mt-2 text-center">
                                Select multiple images or videos
                            </Text>

                            <Text className="text-gray-400 text-xs mt-2">
                                Each video must be 90 seconds or less
                            </Text>
                        </Pressable>

                        {error ? (
                            <View className="mt-4 bg-red-100 dark:bg-red-950 rounded-xl p-3">
                                <Text className="text-red-600 dark:text-red-300 text-sm">
                                    {error}
                                </Text>
                            </View>
                        ) : null}

                        {media.length > 0 && (
                            <View className="mt-7">
                                <View className="flex-row justify-between items-center mb-4">
                                    <Text className="font-bold text-gray-900 dark:text-white">
                                        Selected Media
                                    </Text>

                                    <Text className="text-gray-500 dark:text-gray-400 text-sm">
                                        {media.length} item{media.length === 1 ? "" : "s"}
                                    </Text>
                                </View>

                                <View className="flex-row flex-wrap gap-3">
                                    {media.map((item, index) => (
                                        <View
                                            key={item.id}
                                            className="w-[47%] h-48 rounded-xl overflow-hidden bg-black"
                                        >
                                            <MediaThumbnail item={item} />

                                            <View className="absolute top-2 left-2 bg-black/70 rounded-full w-7 h-7 items-center justify-center">
                                                <Text className="text-white text-xs font-bold">
                                                    {index + 1}
                                                </Text>
                                            </View>

                                            <View className="absolute bottom-2 left-2 bg-black/70 rounded-full px-2 py-1">
                                                <Text className="text-white text-xs">
                                                    {item.type === "video" ? "Video" : "Image"}
                                                </Text>
                                            </View>

                                            {item.needsTrim ? (
                                                <View className="absolute top-2 right-10 bg-red-600 rounded-full px-2 py-1">
                                                    <Text className="text-white text-[10px] font-bold">
                                                        Trim
                                                    </Text>
                                                </View>
                                            ) : null}

                                            <Pressable
                                                onPress={() => removeMedia(item.id)}
                                                className="absolute top-2 right-2 bg-red-600 rounded-full w-7 h-7 items-center justify-center"
                                            >
                                                <Ionicons
                                                    name="close"
                                                    size={17}
                                                    color="white"
                                                />
                                            </Pressable>

                                            <Pressable
                                                onPress={() => editMedia(item, index)}
                                                className="absolute bottom-2 right-2 bg-blue-600 rounded-lg px-3 py-2 flex-row items-center"
                                            >
                                                <Ionicons
                                                    name="create-outline"
                                                    size={14}
                                                    color="white"
                                                />
                                                <Text className="text-white text-xs font-semibold ml-1">
                                                    Edit
                                                </Text>
                                            </Pressable>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}
                    </ScrollView>

                    <View className="flex-row gap-3 p-4 border-t border-gray-200 dark:border-gray-800">
                        <Pressable
                            onPress={closeModal}
                            className="flex-1 bg-gray-600 rounded-xl py-3.5 items-center"
                        >
                            <Text className="text-white font-semibold">
                                Cancel
                            </Text>
                        </Pressable>

                        <Pressable
                            disabled={media.length === 0}
                            onPress={() => {
                                setError("");
                                setStep(3);
                            }}
                            className={`flex-1 rounded-xl py-3.5 items-center ${
                                media.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            <Text className="text-white font-bold">
                                Next
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        );
    }


    // --------------------------------------------------
    // STEP 3: DESCRIPTIONS AND SHARING
    // --------------------------------------------------

    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={closeModal}
        >
            <KeyboardAvoidingView
                className="flex-1 bg-white dark:bg-gray-950"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View className="flex-row items-center gap-3 px-4 py-4 border-b border-gray-200 dark:border-gray-800">
                    <Pressable onPress={() => setStep(1)}>
                        <Ionicons
                            name="arrow-back"
                            size={24}
                            color="#2563eb"
                        />
                    </Pressable>

                    <Text className="text-xl font-bold text-gray-900 dark:text-white">
                        New Reel
                    </Text>

                    <Pressable
                        onPress={closeModal}
                        className="ml-auto"
                    >
                        <Ionicons
                            name="close"
                            size={26}
                            color="#9ca3af"
                        />
                    </Pressable>
                </View>

                <ScrollView
                    className="flex-1"
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{ paddingBottom: 25 }}
                    showsVerticalScrollIndicator={false}
                >
                    {/* MEDIA PREVIEW */}

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 16,
                            paddingVertical: 16,
                            gap: 12,
                        }}
                    >
                        {media.map((item, index) => (
                            <Pressable
                                key={item.id}
                                onPress={() => editMedia(item, index)}
                                className="w-24 h-40 rounded-xl overflow-hidden bg-gray-900"
                            >
                                <MediaThumbnail item={item} />

                                <View className="absolute top-2 left-2 bg-black/70 rounded-full w-6 h-6 items-center justify-center">
                                    <Text className="text-white text-xs">
                                        {index + 1}
                                    </Text>
                                </View>

                                <View className="absolute bottom-2 right-2 bg-black/70 rounded-full p-1">
                                    <Ionicons
                                        name="create-outline"
                                        size={15}
                                        color="white"
                                    />
                                </View>
                            </Pressable>
                        ))}
                    </ScrollView>

                    {/* DESCRIPTION OPTIONS */}

                    <View className="px-4">
                        <Pressable
                            onPress={() => setShowDescriptionModal(true)}
                            className="border border-gray-300 dark:border-gray-700 rounded-xl p-4 flex-row items-center justify-between"
                        >
                            <View className="flex-1 pr-3">
                                <Text className="font-semibold text-gray-900 dark:text-white">
                                    Add Description
                                </Text>

                                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    Add different descriptions to your images or videos
                                </Text>
                            </View>

                            <Ionicons
                                name="add-circle-outline"
                                size={27}
                                color="#2563eb"
                            />
                        </Pressable>

                        <View className="mt-4">
                            {media.map((item, index) => {
                                const shouldShow =
                                    item.type === "image"
                                        ? descriptionOptions.image
                                        : descriptionOptions.video;

                                if (!shouldShow) {
                                    return null;
                                }

                                return (
                                    <View
                                        key={item.id}
                                        className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-4"
                                    >
                                        <View className="flex-row justify-between items-center mb-3">
                                            <View>
                                                <Text className="font-semibold text-gray-900 dark:text-white">
                                                    {item.type === "image" ? "Image" : "Video"} {index + 1}
                                                </Text>

                                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Add a description for this {item.type}.
                                                </Text>
                                            </View>

                                            <Text className="text-xs text-gray-500">
                                                {(item.description || "").length}/700
                                            </Text>
                                        </View>

                                        <TextInput
                                            value={item.description || ""}
                                            onChangeText={(value) =>
                                                updateMediaDescription(item.id, value)
                                            }
                                            placeholder={`Write a description for this ${item.type}...`}
                                            placeholderTextColor="#9ca3af"
                                            multiline
                                            maxLength={MAX_DESCRIPTION_LENGTH}
                                            textAlignVertical="top"
                                            className="min-h-28 border border-gray-300 dark:border-gray-700 rounded-xl p-3 text-gray-900 dark:text-white"
                                        />
                                    </View>
                                );
                            })}
                        </View>
                    </View>

                    {/* VISIBILITY */}

                    <View className="px-4 mt-5">
                        <Text className="font-semibold text-gray-900 dark:text-white mb-3">
                            Who can see this reel?
                        </Text>

                        <View className="flex-row gap-3">
                            {[
                                { value: "public", label: "Public", icon: "globe-outline" },
                                { value: "friends", label: "Friends", icon: "people-outline" },
                            ].map((option) => (
                                <Pressable
                                    key={option.value}
                                    onPress={() => setVisibility(option.value)}
                                    className={`flex-1 flex-row items-center justify-center gap-2 p-3 rounded-xl border ${
                                        visibility === option.value
                                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                                            : "border-gray-300 dark:border-gray-700"
                                    }`}
                                >
                                    <Ionicons
                                        name={option.icon}
                                        size={18}
                                        color={
                                            visibility === option.value
                                                ? "#2563eb"
                                                : "#9ca3af"
                                        }
                                    />

                                    <Text
                                        className={`font-semibold ${
                                            visibility === option.value
                                                ? "text-blue-600"
                                                : "text-gray-600 dark:text-gray-300"
                                        }`}
                                    >
                                        {option.label}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>

                    {error ? (
                        <View className="mx-4 mt-5 bg-red-100 dark:bg-red-950 rounded-xl p-3">
                            <Text className="text-red-600 dark:text-red-300 text-sm">
                                {error}
                            </Text>
                        </View>
                    ) : null}

                    <View className="px-4 mt-5">
                        <Text className="text-gray-500 dark:text-gray-400 text-xs">
                            Total reel duration: {formatTime(totalReelDuration)}
                        </Text>
                    </View>
                </ScrollView>

                {/* SHARE BUTTON */}

                <View className="p-4 border-t border-gray-200 dark:border-gray-800">
                    <Pressable
                        onPress={submitReel}
                        disabled={loading}
                        className={`w-full rounded-xl py-4 items-center justify-center ${
                            loading ? "bg-blue-400" : "bg-blue-600"
                        }`}
                    >
                        {loading ? (
                            <View className="flex-row items-center">
                                <ActivityIndicator color="white" />
                                <Text className="text-white font-bold ml-2">
                                    Sharing...
                                </Text>
                            </View>
                        ) : (
                            <Text className="text-white font-bold">
                                Share Reel
                            </Text>
                        )}
                    </Pressable>
                </View>

                {/* DESCRIPTION TYPE MODAL */}

                <Modal
                    visible={showDescriptionModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowDescriptionModal(false)}
                >
                    <View className="flex-1 bg-black/70 justify-center px-5">
                        <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
                            <View className="flex-row justify-between items-center mb-4">
                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                    Add Description
                                </Text>

                                <Pressable
                                    onPress={() => setShowDescriptionModal(false)}
                                >
                                    <Ionicons
                                        name="close"
                                        size={23}
                                        color="#9ca3af"
                                    />
                                </Pressable>
                            </View>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                Select where you want to add a description.
                            </Text>

                            {media.some((item) => item.type === "image") && (
                                <Pressable
                                    onPress={() =>
                                        setDescriptionOptions((previous) => ({
                                            ...previous,
                                            image: !previous.image,
                                        }))
                                    }
                                    className={`border rounded-xl p-4 mb-3 flex-row items-center justify-between ${
                                        descriptionOptions.image
                                            ? "border-green-500 bg-green-50 dark:bg-green-950"
                                            : "border-gray-300 dark:border-gray-700"
                                    }`}
                                >
                                    <View>
                                        <Text className="font-semibold text-gray-900 dark:text-white">
                                            Image Description
                                        </Text>
                                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            Description for your images
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name={
                                            descriptionOptions.image
                                                ? "checkmark-circle"
                                                : "ellipse-outline"
                                        }
                                        size={24}
                                        color={
                                            descriptionOptions.image
                                                ? "#16a34a"
                                                : "#9ca3af"
                                        }
                                    />
                                </Pressable>
                            )}

                            {media.some((item) => item.type === "video") && (
                                <Pressable
                                    onPress={() =>
                                        setDescriptionOptions((previous) => ({
                                            ...previous,
                                            video: !previous.video,
                                        }))
                                    }
                                    className={`border rounded-xl p-4 mb-3 flex-row items-center justify-between ${
                                        descriptionOptions.video
                                            ? "border-green-500 bg-green-50 dark:bg-green-950"
                                            : "border-gray-300 dark:border-gray-700"
                                    }`}
                                >
                                    <View>
                                        <Text className="font-semibold text-gray-900 dark:text-white">
                                            Video Description
                                        </Text>
                                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            Description for your videos
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name={
                                            descriptionOptions.video
                                                ? "checkmark-circle"
                                                : "ellipse-outline"
                                        }
                                        size={24}
                                        color={
                                            descriptionOptions.video
                                                ? "#16a34a"
                                                : "#9ca3af"
                                        }
                                    />
                                </Pressable>
                            )}

                            {media.some((item) => item.type === "image") &&
                                media.some((item) => item.type === "video") && (
                                    <Pressable
                                        onPress={() =>
                                            setDescriptionOptions({
                                                image: true,
                                                video: true,
                                            })
                                        }
                                        className="border border-gray-300 dark:border-gray-700 rounded-xl p-4"
                                    >
                                        <Text className="font-semibold text-gray-900 dark:text-white">
                                            Both
                                        </Text>
                                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            Add descriptions to images and videos
                                        </Text>
                                    </Pressable>
                                )}

                            <Pressable
                                disabled={
                                    !descriptionOptions.image &&
                                    !descriptionOptions.video
                                }
                                onPress={() => setShowDescriptionModal(false)}
                                className={`mt-5 rounded-xl py-3 items-center ${
                                    !descriptionOptions.image &&
                                    !descriptionOptions.video
                                        ? "bg-gray-400"
                                        : "bg-green-600"
                                }`}
                            >
                                <Text className="text-white font-semibold">
                                    Continue
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            </KeyboardAvoidingView>
        </Modal>
    );
}
