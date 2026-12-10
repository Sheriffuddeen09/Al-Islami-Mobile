
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    Image,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import Slider from "@react-native-community/slider";
import {
    useVideoPlayer,
    VideoView,
} from "expo-video";

import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../layout/AuthProvider";
import api from "../../Api/axios";

import ImageGridLibrary from "./ImageGridLibrary";
import ImageGridLibraryPreview from "./ImageGridLibraryPreview";
import DownloadImageFlex from "./DownloadImageFlex";

const API_URL = "http://127.0.0.1:8000";

const formatVideoTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
        return "00:00";
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

// ============================================================
// MAIN LIBRARY COMPONENT
// ============================================================

export default function Library({
    post,
    handleRemove,
    deleteLoading,
    downloading,
}) {
    const { user } = useAuth();
    const navigation = useNavigation();

    const [showImagePicker, setShowImagePicker] = useState(false);
    const [showContentModal, setShowContentModal] = useState(false);
    const [selectedReel, setSelectedReel] = useState(null);

    const [progressMap, setProgressMap] = useState({});
    const [token, setToken] = useState(null);

    const [videoDownloadLoading, setVideoDownloadLoading] = useState(false);

    const [videoDuration, setVideoDuration] = useState(0);
    const [videoCurrentTime, setVideoCurrentTime] = useState(0);
    const [videoPlaying, setVideoPlaying] = useState(false);
    const [videoLoading, setVideoLoading] = useState(false);
    const [videoMuted, setVideoMuted] = useState(true);
    const [videoVolume, setVideoVolume] = useState(1);
    const [videoSpeed, setVideoSpeed] = useState(1);

    const [showVideoSpeed, setShowVideoSpeed] = useState(false);

    const text = post?.content || "";
    const media = post?.media || [];

    const hasImage = media.some((item) => item.type === "image");
    const hasVideo = media.some((item) => item.type === "video");
    const hasMedia = hasImage || hasVideo;

    const contentLimit = hasMedia ? 22 : 560;
    const shouldShowMore = text.length > contentLimit;

    const shortText = shouldShowMore
        ? text.substring(0, contentLimit) + "..."
        : text;

    const imageMedia = media.filter((item) => item.type === "image");

    const selectedMedia = selectedReel?.media || [];
    const selectedImages = selectedMedia.filter(
        (item) => item.type === "image"
    );

    const selectedHasVideo = selectedMedia.some(
        (item) => item.type === "video"
    );

    const selectedHasImage = selectedImages.length > 0;

    useEffect(() => {
        AsyncStorage.getItem("token")
            .then(setToken)
            .catch(() => setToken(null));
    }, []);

    // ========================================================
    // PROFILE NAVIGATION
    // ========================================================

    const openProfile = (userId) => {
        if (!userId) return;

        navigation.navigate("UserProfile", {
            userId,
        });
    };

    // ========================================================
    // POST NAVIGATION
    // ========================================================

    const navigateToPost = useCallback((targetPost) => {
        if (!targetPost?.id) return;

        const hasPostVideo = targetPost.media?.some(
            (item) => item.type === "video"
        );

        const hasPostImage = targetPost.media?.some(
            (item) => item.type === "image"
        );

        if (targetPost.post_type === "reel") {
            if (hasPostVideo) {
                navigation.navigate("ReelVideo", {
                    postId: targetPost.id,
                });
            } else {
                setSelectedReel(targetPost);
                setShowContentModal(true);
            }

            return;
        }

        if (targetPost.post_type === "post") {
            if (hasPostVideo) {
                navigation.navigate("PostVideo", {
                    postId: targetPost.id,
                });
            } else if (hasPostImage) {
                navigation.navigate("PostImage", {
                    postId: targetPost.id,
                });
            } else {
                navigation.navigate("PostText", {
                    postId: targetPost.id,
                });
            }
        }
    }, [navigation]);

    const handlePostClick = () => {
        navigateToPost(post);
    };

    const handleViewPost = () => {
        navigateToPost(post);
    };

    const handleModalView = () => {
        if (!selectedReel) return;

        const selected = selectedReel;

        if (
            selected.post_type === "reel" &&
            !selected.media?.some((item) => item.type === "video")
        ) {
            return;
        }

        closeContentModal();
        navigateToPost(selected);
    };

    // ========================================================
    // CLOSE CONTENT MODAL
    // ========================================================

    const closeContentModal = () => {
        setShowContentModal(false);
        setSelectedReel(null);

        setVideoPlaying(false);
        setVideoLoading(false);
        setVideoCurrentTime(0);
        setVideoDuration(0);

        setVideoMuted(true);
        setVideoVolume(1);
        setVideoSpeed(1);

        setShowVideoSpeed(false);
    };

    // ========================================================
    // DELETE
    // ========================================================

    const handleCardDelete = () => {
        Alert.alert(
            "Remove saved post",
            "Are you sure you want to remove this post from your library?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {
                        await handleRemove(post.id);
                    },
                },
            ]
        );
    };

    const handleModalDelete = () => {
        const postId = selectedReel?.id;

        if (!postId) return;

        Alert.alert(
            "Remove saved post",
            "Are you sure you want to remove this post from your library?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Remove",
                    style: "destructive",
                    onPress: async () => {
                        closeContentModal();
                        await handleRemove(postId);
                    },
                },
            ]
        );
    };

    // ========================================================
    // SAVE DOWNLOADED FILE TO GALLERY
    // ========================================================

    const saveToGallery = async (uri) => {
        const permission =
            await MediaLibrary.requestPermissionsAsync();

        if (!permission.granted) {
            Alert.alert(
                "Permission required",
                "Allow Al-Islami to access your media library to save downloads."
            );
            return false;
        }

        await MediaLibrary.saveToLibraryAsync(uri);
        return true;
    };

    // ========================================================
    // DOWNLOAD VIDEO
    // ========================================================

    const handleDownloadVideo = async (targetPost = post) => {
        if (!targetPost?.id) return;

        try {
            setVideoDownloadLoading(true);

            const authToken =
                token || await AsyncStorage.getItem("token");

            const downloadUrl =
                `${API_URL}/api/download/video/${targetPost.id}`;

            const fileUri =
                `${FileSystem.documentDirectory}IPK-video-${targetPost.id}.mp4`;

            const result =
                await FileSystem.downloadAsync(
                    downloadUrl,
                    fileUri,
                    {
                        headers: authToken
                            ? {
                                Authorization: `Bearer ${authToken}`,
                            }
                            : {},
                    }
                );

            if (result.status !== 200) {
                throw new Error("Video download failed");
            }

            await saveToGallery(result.uri);

            Alert.alert(
                "Download complete",
                "Video saved to your gallery."
            );
        } catch (error) {
            console.error("Video download error:", error);

            Alert.alert(
                "Download failed",
                "Unable to download this video. Please try again."
            );
        } finally {
            setVideoDownloadLoading(false);
        }
    };

    // ========================================================
    // DOWNLOAD SINGLE IMAGE
    // ========================================================

    const downloadSingleImage = async (img) => {
        if (!img?.id) return;

        try {
            setProgressMap((prev) => ({
                ...prev,
                [img.id]: 0,
            }));

            const authToken =
                token || await AsyncStorage.getItem("token");

            const downloadUrl =
                `${API_URL}/api/download/image/${img.id}`;

            const filename =
                img.path?.split("/").pop() || `image-${img.id}.jpg`;

            const fileUri =
                `${FileSystem.documentDirectory}${filename}`;

            const result =
                await FileSystem.downloadAsync(
                    downloadUrl,
                    fileUri,
                    {
                        headers: authToken
                            ? {
                                Authorization: `Bearer ${authToken}`,
                            }
                            : {},
                    }
                );

            if (result.status !== 200) {
                throw new Error("Image download failed");
            }

            await saveToGallery(result.uri);

            setProgressMap((prev) => ({
                ...prev,
                [img.id]: 100,
            }));

            Alert.alert(
                "Download complete",
                "Image saved to your gallery."
            );
        } catch (error) {
            console.error("Image download error:", error);

            Alert.alert(
                "Download failed",
                "Unable to download this image."
            );

            setProgressMap((prev) => ({
                ...prev,
                [img.id]: 0,
            }));
        }
    };

    // ========================================================
    // IMAGE PICKER MODAL
    // ========================================================

    const openImagePicker = () => {
        setShowImagePicker(true);
    };

    const closeImagePicker = () => {
        setShowImagePicker(false);
    };

    const imagesForDownload = selectedReel
        ? selectedImages
        : imageMedia;

    // ========================================================
    // VIDEO MODAL
    // ========================================================

    const videoUrl = selectedReel?.id
        ? `${API_URL}/api/video/stream/${selectedReel.id}`
        : null;

    return (
        <>
            {/* =================================================
                LIBRARY CARD
            ================================================== */}

            <TouchableOpacity
                activeOpacity={0.95}
                onPress={handlePostClick}
                className="bg-white dark:bg-gray-900 border border-blue-500 relative p-2 min-h-64"
            >
                {/* USER HEADER */}

                <View className="flex-row items-center gap-2 pr-28">
                    <TouchableOpacity
                        onPress={() => openProfile(post.user?.id)}
                        className="w-12 h-12 rounded-full bg-black items-center justify-center"
                    >
                        <Text className="text-white text-2xl font-bold">
                            {post.user?.first_name?.[0] || "U"}
                        </Text>
                    </TouchableOpacity>

                    <View className="flex-1">
                        <TouchableOpacity
                            onPress={() => openProfile(post.user?.id)}
                        >
                            <Text className="font-semibold text-gray-900 dark:text-white">
                                {post.user?.first_name}{" "}
                                {post.user?.last_name}
                            </Text>
                        </TouchableOpacity>

                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                            {post.created_at
                                ? new Date(post.created_at).toLocaleString()
                                : ""}
                        </Text>
                    </View>
                </View>

                {/* CONTENT */}

                {!!post.content && (
                    <View className="px-3 pt-2 pb-2">
                        <Text className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                            {shouldShowMore ? shortText : text}
                        </Text>

                        {shouldShowMore && (
                            <TouchableOpacity
                                onPress={handlePostClick}
                            >
                                <Text className="text-blue-600 font-bold text-xs mt-1">
                                    See more
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {/* MEDIA */}

                <View className="px-1">
                    {hasImage && (
                        <ImageGridLibrary
                            media={imageMedia}
                            postId={post.id}
                        />
                    )}

                    {media[0]?.type === "video" && (
                        <TouchableOpacity
                            activeOpacity={0.9}
                            onPress={handlePostClick}
                        >
                            <View className="h-40 bg-black rounded-lg items-center justify-center">
                                <Ionicons
                                    name="play-circle"
                                    size={55}
                                    color="#fff"
                                />
                                <Text className="text-white text-xs mt-1">
                                    Play video
                                </Text>
                            </View>
                        </TouchableOpacity>
                    )}
                </View>

                {/* CARD ACTIONS */}

                <View className="absolute top-2 right-2 flex-row items-center gap-2">

                    {/* VIEW */}

                    <TouchableOpacity
                        onPress={handleViewPost}
                        className="flex-row items-center gap-1 bg-gray-200 px-2 py-1 rounded-lg"
                    >
                        <Ionicons
                            name="eye-outline"
                            size={16}
                            color="#111"
                        />

                        <Text className="text-xs text-black">
                            {post.views || 0}
                        </Text>
                    </TouchableOpacity>

                    {/* DELETE */}

                    <TouchableOpacity
                        onPress={handleCardDelete}
                        disabled={deleteLoading === post.id}
                        className="p-2 rounded-lg bg-gray-100"
                    >
                        {deleteLoading === post.id ? (
                            <ActivityIndicator
                                size="small"
                                color="#dc2626"
                            />
                        ) : (
                            <Ionicons
                                name="trash-outline"
                                size={18}
                                color="#dc2626"
                            />
                        )}
                    </TouchableOpacity>

                    {/* VIDEO DOWNLOAD */}

                    {hasVideo && (
                        <TouchableOpacity
                            onPress={() => handleDownloadVideo(post)}
                            disabled={
                                downloading === post.id ||
                                videoDownloadLoading
                            }
                            className="p-2 rounded-lg bg-gray-100"
                        >
                            {downloading === post.id ||
                            videoDownloadLoading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#2563eb"
                                />
                            ) : (
                                <Ionicons
                                    name="download-outline"
                                    size={18}
                                    color="#2563eb"
                                />
                            )}
                        </TouchableOpacity>
                    )}

                    {/* IMAGE DOWNLOAD */}

                    {hasImage && (
                        <TouchableOpacity
                            onPress={openImagePicker}
                            className="p-2 rounded-lg bg-gray-100"
                        >
                            <Ionicons
                                name="download-outline"
                                size={18}
                                color="#2563eb"
                            />
                        </TouchableOpacity>
                    )}
                </View>
            </TouchableOpacity>

            {/* =================================================
                REEL / IMAGE / TEXT CONTENT MODAL
            ================================================== */}

            <Modal
                visible={showContentModal && !!selectedReel}
                animationType="slide"
                onRequestClose={closeContentModal}
                statusBarTranslucent
            >
                <View className="flex-1 bg-white dark:bg-gray-950">

                    {/* MODAL HEADER */}

                    <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">

                        <View className="flex-row items-center gap-3 flex-1">
                            <TouchableOpacity
                                onPress={() =>
                                    openProfile(selectedReel?.user?.id)
                                }
                                className="w-10 h-10 rounded-full bg-black items-center justify-center"
                            >
                                <Text className="text-white text-lg font-bold">
                                    {selectedReel?.user?.first_name?.[0] || "U"}
                                </Text>
                            </TouchableOpacity>

                            <View className="flex-1">
                                <Text className="font-bold text-gray-900 dark:text-white">
                                    {selectedReel?.user?.first_name}{" "}
                                    {selectedReel?.user?.last_name}
                                </Text>

                                <Text className="text-xs text-gray-500">
                                    {selectedReel?.created_at
                                        ? new Date(
                                            selectedReel.created_at
                                        ).toLocaleString()
                                        : ""}
                                </Text>
                            </View>
                        </View>

                        <View className="flex-row items-center gap-3">

                            <TouchableOpacity
                                onPress={handleModalView}
                                className="items-center"
                            >
                                <Ionicons
                                    name="eye-outline"
                                    size={21}
                                    color="#6b7280"
                                />
                                <Text className="text-[10px] text-gray-500">
                                    {selectedReel?.views || 0}
                                </Text>
                            </TouchableOpacity>

                            {selectedHasVideo && (
                                <TouchableOpacity
                                    onPress={() =>
                                        handleDownloadVideo(selectedReel)
                                    }
                                >
                                    {videoDownloadLoading ? (
                                        <ActivityIndicator color="#2563eb" />
                                    ) : (
                                        <Ionicons
                                            name="download-outline"
                                            size={22}
                                            color="#2563eb"
                                        />
                                    )}
                                </TouchableOpacity>
                            )}

                            {selectedHasImage && (
                                <TouchableOpacity
                                    onPress={openImagePicker}
                                >
                                    <Ionicons
                                        name="images-outline"
                                        size={22}
                                        color="#2563eb"
                                    />
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                onPress={handleModalDelete}
                                disabled={
                                    deleteLoading === selectedReel?.id
                                }
                            >
                                {deleteLoading === selectedReel?.id ? (
                                    <ActivityIndicator color="#dc2626" />
                                ) : (
                                    <Ionicons
                                        name="trash-outline"
                                        size={22}
                                        color="#dc2626"
                                    />
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={closeContentModal}
                            >
                                <Ionicons
                                    name="close"
                                    size={27}
                                    color="#6b7280"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* MODAL BODY */}

                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{
                            padding: 16,
                            paddingBottom: 30,
                        }}
                    >
                        {!!selectedReel?.content && (
                            <Text className="text-sm leading-6 text-gray-900 dark:text-gray-100 mb-5">
                                {selectedReel.content}
                            </Text>
                        )}

                        {/* IMAGES */}

                        {selectedHasImage && (
                            <View className="mb-5">
                                <ImageGridLibraryPreview
                                    media={selectedImages}
                                    postId={selectedReel.id}
                                />
                            </View>
                        )}

                        {/* VIDEO */}

                        {selectedHasVideo && (
                            <LibraryVideoPlayer
                                key={selectedReel.id}
                                videoUrl={videoUrl}
                                token={token}
                                onStateChange={(state) => {
                                    setVideoPlaying(state.playing);
                                    setVideoLoading(state.loading);
                                    setVideoCurrentTime(state.currentTime);
                                    setVideoDuration(state.duration);
                                }}
                            />
                        )}
                    </ScrollView>

                    {/* FOOTER */}

                    <View className="border-t border-gray-200 dark:border-gray-800 p-3 items-end">
                        <TouchableOpacity
                            onPress={closeContentModal}
                            className="bg-blue-600 px-6 py-3 rounded-lg"
                        >
                            <Text className="text-white font-semibold">
                                Close
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* =================================================
                IMAGE DOWNLOAD MODAL
            ================================================== */}

            <Modal
                visible={showImagePicker}
                transparent
                animationType="fade"
                onRequestClose={closeImagePicker}
            >
                <View className="flex-1 bg-black/70 justify-center items-center px-5">
                    <View className="bg-white w-full max-w-md rounded-xl p-4 max-h-[80%]">

                        <View className="flex-row items-center justify-between mb-4">
                            <Text className="font-bold text-black text-base">
                                Select image to download
                            </Text>

                            <TouchableOpacity
                                onPress={closeImagePicker}
                            >
                                <Ionicons
                                    name="close"
                                    size={25}
                                    color="#111"
                                />
                            </TouchableOpacity>
                        </View>

                        <ScrollView>
                            {imagesForDownload.length > 0 ? (
                                <DownloadImageFlex
                                    downloadSingleImage={downloadSingleImage}
                                    progressMap={progressMap}
                                    media={imagesForDownload}
                                />
                            ) : (
                                <Text className="text-gray-500 text-center py-5">
                                    No images available.
                                </Text>
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </>
    );
}

// ============================================================
// NATIVE VIDEO PLAYER
// ============================================================

function LibraryVideoPlayer({
    videoUrl,
    token,
    onStateChange,
}) {
    const [playing, setPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [muted, setMuted] = useState(true);
    const [volume, setVolume] = useState(1);
    const [speed, setSpeed] = useState(1);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [showSpeedOptions, setShowSpeedOptions] = useState(false);

    const player = useVideoPlayer(null, (videoPlayer) => {
        videoPlayer.loop = false;
        videoPlayer.muted = true;
        videoPlayer.volume = 1;
        videoPlayer.playbackRate = 1;
    });

    useEffect(() => {
        if (!videoUrl) return;

        let mounted = true;

        const loadVideo = async () => {
            try {
                setLoading(true);

                player.replace({
                    uri: videoUrl,
                    headers: token
                        ? {
                            Authorization: `Bearer ${token}`,
                        }
                        : {},
                });

                player.muted = true;
                player.volume = 1;
                player.playbackRate = 1;

                player.play();
            } catch (error) {
                console.error("Video loading error:", error);

                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadVideo();

        return () => {
            mounted = false;

            try {
                player.pause();
            } catch {}
        };
    }, [videoUrl, token, player]);

    useEffect(() => {
        const statusSubscription = player.addListener(
            "statusChange",
            (event) => {
                if (event.status === "readyToPlay") {
                    setLoading(false);
                    setDuration(player.duration || 0);
                } else if (event.status === "loading") {
                    setLoading(true);
                } else if (event.status === "error") {
                    setLoading(false);
                    Alert.alert(
                        "Video error",
                        "Unable to play this video."
                    );
                }
            }
        );

        const timeSubscription = player.addListener(
            "timeUpdate",
            (event) => {
                const time = event.currentTime || 0;
                const total = player.duration || 0;

                setCurrentTime(time);
                setDuration(total);
            }
        );

        const playingSubscription = player.addListener(
            "playingChange",
            (event) => {
                setPlaying(event.isPlaying);
            }
        );

        return () => {
            statusSubscription.remove();
            timeSubscription.remove();
            playingSubscription.remove();
        };
    }, [player]);

    useEffect(() => {
        onStateChange?.({
            playing,
            loading,
            currentTime,
            duration,
        });
    }, [
        playing,
        loading,
        currentTime,
        duration,
        onStateChange,
    ]);

    const togglePlay = () => {
        if (playing) {
            player.pause();
        } else {
            player.play();
        }
    };

    const toggleMute = () => {
        const nextMuted = !muted;

        setMuted(nextMuted);
        player.muted = nextMuted;

        if (!nextMuted && volume === 0) {
            setVolume(1);
            player.volume = 1;
        }
    };

    const changeVolume = (value) => {
        setVolume(value);

        player.volume = value;
        player.muted = value === 0;

        setMuted(value === 0);
    };

    const changeSpeed = (value) => {
        setSpeed(value);
        player.playbackRate = value;
        setShowSpeedOptions(false);
    };

    const seekVideo = (value) => {
        setCurrentTime(value);
        player.currentTime = value;
    };

    return (
        <View className="w-full bg-black rounded-xl overflow-hidden">

            <VideoView
                player={player}
                style={{
                    width: "100%",
                    height: 320,
                    backgroundColor: "#000",
                }}
                contentFit="contain"
                nativeControls={false}
                allowsFullscreen
                allowsPictureInPicture
            />

            {/* LOADING */}

            {loading && (
                <View className="absolute inset-0 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#fff"
                    />
                </View>
            )}

            {/* CENTER PLAY / PAUSE */}

            <TouchableOpacity
                onPress={togglePlay}
                className="absolute self-center top-[42%] w-14 h-14 rounded-full bg-black/60 items-center justify-center"
            >
                <Ionicons
                    name={playing ? "pause" : "play"}
                    size={30}
                    color="#fff"
                />
            </TouchableOpacity>

            {/* TOP CONTROLS */}

            <View className="absolute top-3 left-3 right-3 flex-row justify-between items-center">

                <TouchableOpacity
                    onPress={toggleMute}
                    className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                >
                    <Ionicons
                        name={muted ? "volume-mute" : "volume-high"}
                        size={21}
                        color="#fff"
                    />
                </TouchableOpacity>

                <View className="flex-row items-center gap-2">
                    <TouchableOpacity
                        onPress={() =>
                            setShowSpeedOptions((prev) => !prev)
                        }
                        className="bg-black/60 rounded-full px-3 py-2"
                    >
                        <Text className="text-white text-xs font-bold">
                            {speed}x
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => {
                            player.enterFullscreen();
                        }}
                        className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                    >
                        <Ionicons
                            name="expand"
                            size={20}
                            color="#fff"
                        />
                    </TouchableOpacity>
                </View>
            </View>

            {/* SPEED OPTIONS */}

            {showSpeedOptions && (
                <View className="absolute top-16 right-3 bg-black/90 rounded-lg p-3 z-20">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((value) => (
                        <TouchableOpacity
                            key={value}
                            onPress={() => changeSpeed(value)}
                            className="py-2 px-3"
                        >
                            <Text
                                className={`text-sm ${
                                    speed === value
                                        ? "text-blue-400 font-bold"
                                        : "text-white"
                                }`}
                            >
                                {value}x
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {/* BOTTOM CONTROLS */}

            <View className="px-3 pt-2 pb-3 bg-black/80">

                {/* SEEK */}

                <Slider
                    minimumValue={0}
                    maximumValue={Math.max(duration, 1)}
                    value={Math.min(currentTime, duration || 0)}
                    onSlidingComplete={seekVideo}
                    minimumTrackTintColor="#fff"
                    maximumTrackTintColor="#777"
                    thumbTintColor="#fff"
                />

                <View className="flex-row justify-between">
                    <Text className="text-white text-xs">
                        {formatVideoTime(currentTime)}
                    </Text>

                    <Text className="text-white text-xs">
                        {formatVideoTime(duration)}
                    </Text>
                </View>

                {/* VOLUME */}

                <View className="flex-row items-center gap-2 mt-2">
                    <Ionicons
                        name="volume-low"
                        size={17}
                        color="#fff"
                    />

                    <Slider
                        style={{ flex: 1, height: 30 }}
                        minimumValue={0}
                        maximumValue={1}
                        value={muted ? 0 : volume}
                        onValueChange={changeVolume}
                        minimumTrackTintColor="#fff"
                        maximumTrackTintColor="#777"
                        thumbTintColor="#fff"
                    />

                    <Ionicons
                        name="volume-high"
                        size={17}
                        color="#fff"
                    />
                </View>
            </View>
        </View>
    );
}
