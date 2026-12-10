
import React, {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import imagePost from "./image/image.jpg";

import ImageCrop from "./util/ImageCrop";
import CreatePostModal from "./CreatePostModal";


export default function CreatePost({ handlePostCreated }) {

    const [text, setText] = useState("");

    const [images, setImages] = useState([]);
    const [croppedImages, setCroppedImages] = useState([]);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [showCrop, setShowCrop] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(null);

    const [video, setVideo] = useState(null);
    const [videoDuration, setVideoDuration] = useState(0);

    const [showTrimModal, setShowTrimModal] = useState(false);

    const [videoTrim, setVideoTrim] = useState({
        start: 0,
        end: 0,
    });

    const [trimApplied, setTrimApplied] = useState(false);
    const [playing, setPlaying] = useState(false);

    const [loading, setLoading] = useState(false);

    const [visibility, setVisibility] = useState("public");

    const [selected, setSelected] = useState(null);

    const videoTrimRef = useRef(videoTrim);

    useEffect(() => {
        videoTrimRef.current = videoTrim;
    }, [videoTrim]);

    // Native video player.
    const player = useVideoPlayer(video?.uri ?? null, (player) => {
        player.loop = false;
        player.timeUpdateEventInterval = 0.25;
    });


    // --------------------------------------------------
    // HELPERS
    // --------------------------------------------------

    const showError = (message) => {
        Alert.alert("Al-Islami", message || "Something went wrong.");
    };

    const showSuccess = (message) => {
        Alert.alert("Al-Islami", message);
    };

    const getAsset = (item) => {
        if (!item?.uri) return null;

        return {
            uri: item.uri,
            name: item.fileName || `upload-${Date.now()}`,
            type: item.mimeType || (
                item.type === "video"
                    ? "video/mp4"
                    : "image/jpeg"
            ),
        };
    };

    const normalizeAssets = (input) => {

        if (!input) return [];

        if (Array.isArray(input)) {
            return input;
        }

        if (Array.isArray(input.assets)) {
            return input.assets;
        }

        if (input.uri) {
            return [input];
        }

        return [];
    };


    // --------------------------------------------------
    // IMAGE PICKER
    // --------------------------------------------------

    const handleSelectImages = async (input) => {

        let selectedFiles = normalizeAssets(input);

        // If no assets were passed, open the native picker.
        if (!selectedFiles.length) {

            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showError("Please allow photo library access to select images.");
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["images"],
                    allowsMultipleSelection: true,
                    quality: 1,
                    selectionLimit: 10,
                });

            if (result.canceled) return;

            selectedFiles = result.assets || [];
        }

        if (!selectedFiles.length) {
            showError("Please select at least one image.");
            return;
        }

        const validImages = selectedFiles.filter(
            (item) => item?.uri && item.type !== "video"
        );

        if (!validImages.length) {
            showError("No valid images were selected.");
            return;
        }

        const maxSize = 15 * 1024 * 1024;

        const oversized = validImages.find(
            (item) => item.fileSize && item.fileSize > maxSize
        );

        if (oversized) {
            showError("Each image must not exceed 15MB.");
            return;
        }

        if (video) {
            showError("You can upload images OR a video, not both.");
            return;
        }

        setImages(validImages);
        setCroppedImages([]);

        setCurrentIndex(0);
        setSelectedIndex(null);

        setSelected(null);
        setShowCrop(true);
    };


    // --------------------------------------------------
    // VIDEO PICKER
    // --------------------------------------------------

    const handleVideoUpload = async (input) => {

        let selectedVideo = normalizeAssets(input)[0];

        if (!selectedVideo) {

            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showError("Please allow photo library access to select a video.");
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ["videos"],
                    allowsMultipleSelection: false,
                    quality: 1,
                });

            if (result.canceled) return;

            selectedVideo = result.assets?.[0];
        }

        if (!selectedVideo?.uri) return;

        if (images.length > 0) {
            showError("You can upload images OR a video, not both.");
            return;
        }

        const maxSize = 50 * 1024 * 1024;

        if (selectedVideo.fileSize && selectedVideo.fileSize > maxSize) {
            showError("Video must not exceed 50MB.");
            return;
        }

        setVideo({
            uri: selectedVideo.uri,
            fileName: selectedVideo.fileName || `video-${Date.now()}.mp4`,
            mimeType: selectedVideo.mimeType || "video/mp4",
            fileSize: selectedVideo.fileSize,
        });

        setVideoDuration(0);

        setVideoTrim({
            start: 0,
            end: 0,
        });

        setTrimApplied(false);
        setPlaying(false);

        setShowTrimModal(true);
        setSelected(null);
    };


    // --------------------------------------------------
    // VIDEO PLAYER EVENTS
    // --------------------------------------------------

    useEffect(() => {

        if (!video) return;

        const statusSubscription = player.addListener(
            "statusChange",
            ({ status }) => {

                if (status === "readyToPlay") {

                    const duration = player.duration;

                    if (duration && Number.isFinite(duration)) {

                        setVideoDuration(duration);

                        setVideoTrim({
                            start: 0,
                            end: duration,
                        });

                        setTrimApplied(false);
                    }
                }
            }
        );

        const timeSubscription = player.addListener(
            "timeUpdate",
            ({ currentTime }) => {

                const trim = videoTrimRef.current;

                if (
                    trim.end > trim.start &&
                    currentTime >= trim.end
                ) {
                    player.currentTime = trim.start;
                }
            }
        );

        return () => {
            statusSubscription.remove();
            timeSubscription.remove();
        };

    }, [video?.uri, player]);


    // --------------------------------------------------
    // VIDEO TRIMMING
    // --------------------------------------------------

    const updateTrim = (field, value) => {

        const parsedValue = Number(value);

        if (!Number.isFinite(parsedValue)) return;

        setVideoTrim((current) => {

            let start = current.start;
            let end = current.end;

            if (field === "start") {
                start = Math.max(
                    0,
                    Math.min(parsedValue, end - 0.5)
                );
            }

            if (field === "end") {
                end = Math.min(
                    videoDuration,
                    Math.max(parsedValue, start + 0.5)
                );
            }

            const updated = { start, end };

            videoTrimRef.current = updated;

            return updated;
        });

        setTrimApplied(false);
    };


    const applyTrim = () => {

        if (!video) {
            showError("Please select a video first.");
            return;
        }

        if (!videoDuration) {
            showError("Video duration is not ready yet.");
            return;
        }

        if (
            videoTrim.start < 0 ||
            videoTrim.end > videoDuration ||
            videoTrim.end <= videoTrim.start ||
            videoTrim.end - videoTrim.start < 0.5
        ) {
            showError("Please select a valid video range.");
            return;
        }

        player.pause();
        player.currentTime = videoTrim.start;

        setPlaying(false);
        setTrimApplied(true);

        showSuccess("Video trim applied.");
    };


    const playVideo = () => {

        if (!video) return;

        if (
            player.currentTime < videoTrim.start ||
            player.currentTime >= videoTrim.end
        ) {
            player.currentTime = videoTrim.start;
        }

        player.play();
        setPlaying(true);
    };


    const pauseVideo = () => {
        player.pause();
        setPlaying(false);
    };


    const removeVideo = () => {

        player.pause();

        setVideo(null);
        setVideoDuration(0);

        setVideoTrim({
            start: 0,
            end: 0,
        });

        setTrimApplied(false);
        setPlaying(false);

        setShowTrimModal(false);
    };


    // --------------------------------------------------
    // IMAGE CROPPING
    // --------------------------------------------------

    const handleCropDone = (result) => {

        if (!result?.uri || selectedIndex === null) return;

        setCroppedImages((previous) => {

            const updated = [...previous];

            updated[selectedIndex] = result;

            return updated;
        });
    };


    const handleSelectImage = (index) => {
        setSelectedIndex(index);
    };


    const getImageUri = (index) => {

        return (
            croppedImages[index]?.uri ||
            images[index]?.uri ||
            null
        );
    };


    // --------------------------------------------------
    // POST SUBMISSION
    // --------------------------------------------------

    const submitPost = async () => {

        const finalImages = images.map(
            (image, index) => croppedImages[index] || image
        );

        if (
            !text.trim() &&
            finalImages.length === 0 &&
            !video
        ) {
            showError("Please add some text, an image, or a video.");
            return;
        }

        if (finalImages.length > 0 && video) {
            showError("You can upload images OR a video, not both.");
            return;
        }

        if (video && trimApplied && !videoDuration) {
            showError("Video duration is not ready yet.");
            return;
        }

        const formData = new FormData();

        formData.append("visibility", visibility);

        if (text.trim()) {
            formData.append("content", text.trim());
        }

        finalImages.forEach((image, index) => {

            const file = getAsset({
                ...image,
                fileName: image.fileName || `image-${index + 1}.jpg`,
                mimeType: image.mimeType || "image/jpeg",
            });

            if (file) {
                formData.append("images[]", file);
            }
        });

        if (video) {

            const videoFile = getAsset({
                ...video,
                type: "video",
            });

            formData.append("video", videoFile);

            if (trimApplied) {

                formData.append(
                    "trim_start",
                    String(videoTrim.start)
                );

                formData.append(
                    "trim_end",
                    String(videoTrim.end)
                );
            }
        }

        setLoading(true);

        try {

            const res = await api.post(
                "/api/posts",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            handlePostCreated?.(res.data?.post);

            showSuccess("Uploaded successfully!");

            // Reset form.
            setText("");

            setImages([]);
            setCroppedImages([]);

            setCurrentIndex(0);
            setSelectedIndex(null);

            removeVideo();

            setShowCrop(false);
            setSelected(null);

        } catch (err) {

            console.error("Post upload error:", err);

            const message =
                err.response?.data?.message ||
                err.response?.data?.errors?.images?.[0] ||
                err.response?.data?.errors?.video?.[0] ||
                "Upload failed.";

            showError(message);

        } finally {
            setLoading(false);
        }
    };


    // --------------------------------------------------
    // RENDER
    // --------------------------------------------------

    return (
        <View className="flex-1 w-full">

            <CreatePostModal
                text={text}
                setText={setText}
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
            />


            {/* =========================================
                IMAGE CROP MODAL
            ========================================= */}

            <Modal
                visible={showCrop}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setShowCrop(false)}
            >

                <View className="flex-1 bg-white dark:bg-gray-950 px-3 pt-10">

                    {/* HEADER */}
                    <View className="flex-row items-center justify-between mb-4">

                        <Text className="text-lg font-bold text-gray-900 dark:text-white">
                            Edit Images
                        </Text>

                        <TouchableOpacity
                            onPress={() => setShowCrop(false)}
                            className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={24}
                                color="#888888"
                            />
                        </TouchableOpacity>

                    </View>


                    {/* MAIN IMAGE AREA */}
                    <View className="flex-1 border border-green-500 rounded-xl p-3 mb-4">

                        {selectedIndex !== null ? (

                            <ImageCrop
                                key={`crop-${selectedIndex}`}
                                url={getImageUri(selectedIndex)}
                                onCropDone={handleCropDone}
                                selectedIndex={selectedIndex}
                                setSelectedIndex={setSelectedIndex}
                                croppedImages={croppedImages}
                                setCurrentIndex={setCurrentIndex}
                            />

                        ) : (

                            <View className="flex-1 items-center justify-center">

                                {getImageUri(currentIndex) ? (
                                    <Image
                                        source={{
                                            uri: getImageUri(currentIndex),
                                        }}
                                        resizeMode="contain"
                                        className="w-full flex-1"
                                    />
                                ) : null}

                                <TouchableOpacity
                                    onPress={() => {
                                        setSelectedIndex(currentIndex);
                                    }}
                                    className="mt-4 bg-green-600 px-6 py-3 rounded-lg"
                                >

                                    <Text className="text-white font-semibold">
                                        Crop Image
                                    </Text>

                                </TouchableOpacity>

                            </View>

                        )}

                    </View>


                    {/* IMAGE THUMBNAILS */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        className="max-h-24 mb-4"
                        contentContainerStyle={{
                            alignItems: "center",
                            gap: 10,
                            paddingBottom: 8,
                        }}
                    >

                        {images.map((image, index) => {

                            const isSelected = selectedIndex === index;
                            const isCropped = Boolean(croppedImages[index]);

                            return (

                                <TouchableOpacity
                                    key={`image-${index}`}
                                    onPress={() => handleSelectImage(index)}
                                    className={`relative rounded-lg overflow-hidden border-2 ${
                                        isSelected
                                            ? "border-green-500"
                                            : "border-gray-300"
                                    }`}
                                >

                                    <Image
                                        source={{
                                            uri: getImageUri(index),
                                        }}
                                        className="w-20 h-16"
                                        resizeMode="cover"
                                    />

                                    {isCropped && (
                                        <View className="absolute bottom-0 left-0 right-0 bg-green-600 py-1">

                                            <Text className="text-white text-center text-[9px] font-bold">
                                                CROPPED
                                            </Text>

                                        </View>
                                    )}

                                    {isSelected && (
                                        <View className="absolute top-1 right-1 bg-green-600 rounded-full w-5 h-5 items-center justify-center">

                                            <Ionicons
                                                name="checkmark"
                                                size={13}
                                                color="#FFFFFF"
                                            />

                                        </View>
                                    )}

                                </TouchableOpacity>
                            );
                        })}

                    </ScrollView>


                    {/* SUBMIT */}
                    <View className="pb-5">

                        <TouchableOpacity
                            onPress={submitPost}
                            disabled={images.length === 0 || loading}
                            className={`rounded-xl py-4 items-center flex-row justify-center gap-2 ${
                                loading || images.length === 0
                                    ? "bg-gray-400"
                                    : "bg-green-600"
                            }`}
                        >

                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons
                                        name="send"
                                        size={19}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-bold">
                                        Send Post
                                    </Text>
                                </>
                            )}

                        </TouchableOpacity>

                    </View>

                </View>

            </Modal>


            {/* =========================================
                VIDEO TRIM MODAL
            ========================================= */}

            <Modal
                visible={showTrimModal}
                animationType="slide"
                transparent
                onRequestClose={() => setShowTrimModal(false)}
            >

                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    className="flex-1 bg-black/70 justify-center px-4"
                >

                    <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 max-h-[90%]">

                        {/* HEADER */}
                        <View className="flex-row items-center justify-between mb-4">

                            <View className="flex-1">

                                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                                    {trimApplied ? "Video Trimmed" : "Trim Video"}
                                </Text>

                                <Text className="text-gray-500 text-sm mt-1">
                                    Choose the start and end of your video.
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={() => setShowTrimModal(false)}
                                className="p-2"
                            >

                                <Ionicons
                                    name="close"
                                    size={25}
                                    color="#888888"
                                />

                            </TouchableOpacity>

                        </View>


                        {/* VIDEO PREVIEW */}
                        <View className="w-full bg-black rounded-xl overflow-hidden">

                            <VideoView
                                player={player}
                                style={{
                                    width: "100%",
                                    height: 220,
                                }}
                                contentFit="contain"
                                nativeControls
                                allowsFullscreen={false}
                            />

                        </View>


                        {/* PLAY / PAUSE */}
                        <TouchableOpacity
                            onPress={playing ? pauseVideo : playVideo}
                            className="mt-3 bg-gray-800 rounded-lg py-3 flex-row items-center justify-center gap-2"
                        >

                            <Ionicons
                                name={playing ? "pause" : "play"}
                                size={20}
                                color="#FFFFFF"
                            />

                            <Text className="text-white font-semibold">
                                {playing ? "Pause Preview" : "Play Preview"}
                            </Text>

                        </TouchableOpacity>


                        {/* DURATION */}
                        <View className="mt-5">

                            <Text className="text-gray-900 dark:text-white font-semibold mb-3">
                                Video duration: {videoDuration.toFixed(1)} seconds
                            </Text>

                            {!videoDuration ? (

                                <View className="py-4 items-center">

                                    <ActivityIndicator color="#16A34A" />

                                    <Text className="text-gray-500 mt-2">
                                        Loading video information...
                                    </Text>

                                </View>

                            ) : (

                                <>
                                    {/* START TIME */}
                                    <Text className="text-gray-700 dark:text-gray-300 text-sm mb-2">
                                        Start time (seconds)
                                    </Text>

                                    <TextInput
                                        value={String(videoTrim.start)}
                                        onChangeText={(value) => updateTrim("start", value)}
                                        keyboardType="decimal-pad"
                                        className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-3 text-gray-900 dark:text-white mb-4"
                                    />


                                    {/* END TIME */}
                                    <Text className="text-gray-700 dark:text-gray-300 text-sm mb-2">
                                        End time (seconds)
                                    </Text>

                                    <TextInput
                                        value={String(videoTrim.end)}
                                        onChangeText={(value) => updateTrim("end", value)}
                                        keyboardType="decimal-pad"
                                        className="border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-3 text-gray-900 dark:text-white"
                                    />

                                    <Text className="text-center text-gray-500 text-sm mt-3">
                                        Selected: {videoTrim.start.toFixed(1)}s — {videoTrim.end.toFixed(1)}s
                                    </Text>

                                    <Text className="text-center text-gray-500 text-xs mt-1">
                                        Selected length: {Math.max(0, videoTrim.end - videoTrim.start).toFixed(1)} seconds
                                    </Text>
                                </>
                            )}

                        </View>


                        {/* VIDEO ACTIONS */}
                        <View className="flex-row items-center justify-between gap-2 mt-6">

                            <TouchableOpacity
                                onPress={removeVideo}
                                className="bg-red-500 px-4 py-3 rounded-lg"
                            >

                                <Text className="text-white font-semibold">
                                    Remove
                                </Text>

                            </TouchableOpacity>


                            <TouchableOpacity
                                onPress={applyTrim}
                                disabled={!videoDuration}
                                className={`px-4 py-3 rounded-lg ${
                                    trimApplied
                                        ? "bg-green-800"
                                        : "bg-green-600"
                                }`}
                            >

                                <Text className="text-white font-semibold">
                                    {trimApplied ? "Trimmed ✓" : "Apply Trim"}
                                </Text>

                            </TouchableOpacity>

                        </View>


                        {/* SUBMIT POST */}
                        <TouchableOpacity
                            onPress={submitPost}
                            disabled={!video || loading}
                            className="mt-3 bg-green-600 rounded-lg py-4 items-center flex-row justify-center gap-2"
                        >

                            {loading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons
                                        name="send"
                                        size={18}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-bold">
                                        Send Post
                                    </Text>
                                </>
                            )}

                        </TouchableOpacity>

                    </View>

                </KeyboardAvoidingView>

            </Modal>

        </View>
    );
}
