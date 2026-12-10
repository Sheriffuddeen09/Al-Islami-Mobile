
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    Pressable,
    ActivityIndicator,
    Modal,
    StatusBar,
    useWindowDimensions,
} from "react-native";

import {
    useVideoPlayer,
    VideoView,
} from "expo-video";

import { Ionicons } from "@expo/vector-icons";

import { useNavigation } from "@react-navigation/native";

import api from "../../Api/axios";

const SPEEDS = [1, 1.25, 1.5, 1.75, 2];

const formatTime = (seconds) => {
    if (!Number.isFinite(seconds)) return "0:00";

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${mins}:${secs.toString().padStart(2, "0")}`;
};

function VideoPlayerContent({
    v,
    post,
    onClose,
    onViewed,
}) {
    const { width, height } = useWindowDimensions();

    const player = useVideoPlayer(v.url, (player) => {
        player.loop = false;
        player.muted = false;
        player.play();
    });

    const viewedRef = useRef(false);
    const hideControlsTimer = useRef(null);

    const [playing, setPlaying] = useState(true);
    const [videoLoading, setVideoLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [isSeeking, setIsSeeking] = useState(false);

    const revealControls = useCallback(() => {
        setShowControls(true);

        if (hideControlsTimer.current) {
            clearTimeout(hideControlsTimer.current);
        }

        if (playing) {
            hideControlsTimer.current = setTimeout(() => {
                setShowControls(false);
            }, 3000);
        }
    }, [playing]);

    useEffect(() => {
        const subscription = player.addListener(
            "statusChange",
            ({ status }) => {
                if (status === "readyToPlay") {
                    setVideoLoading(false);

                    const videoDuration = player.duration || 0;
                    setDuration(videoDuration);
                } else if (status === "loading") {
                    setVideoLoading(true);
                } else if (status === "error") {
                    setVideoLoading(false);
                }
            }
        );

        return () => subscription.remove();
    }, [player]);

    useEffect(() => {
        const subscription = player.addListener(
            "playingChange",
            ({ isPlaying }) => {
                setPlaying(isPlaying);

                if (isPlaying && !viewedRef.current) {
                    viewedRef.current = true;
                    onViewed();
                }
            }
        );

        return () => subscription.remove();
    }, [player, onViewed]);

    useEffect(() => {
        const interval = setInterval(() => {
            if (!isSeeking) {
                setCurrentTime(player.currentTime || 0);
                setDuration(player.duration || 0);
            }
        }, 500);

        return () => clearInterval(interval);
    }, [player, isSeeking]);

    useEffect(() => {
        return () => {
            if (hideControlsTimer.current) {
                clearTimeout(hideControlsTimer.current);
            }
        };
    }, []);

    const togglePlay = () => {
        if (playing) {
            player.pause();
        } else {
            player.play();
        }

        revealControls();
    };

    const toggleMute = () => {
        const nextMuted = !isMuted;

        player.muted = nextMuted;
        setIsMuted(nextMuted);

        revealControls();
    };

    const changeSpeed = () => {
        const currentIndex = SPEEDS.indexOf(playbackRate);
        const nextIndex = (currentIndex + 1) % SPEEDS.length;
        const nextSpeed = SPEEDS[nextIndex];

        player.playbackRate = nextSpeed;
        setPlaybackRate(nextSpeed);

        revealControls();
    };

    const handleSeek = (value) => {
        setCurrentTime(value);
        player.currentTime = value;
        revealControls();
    };

    const handleClose = () => {
        player.pause();

        if (hideControlsTimer.current) {
            clearTimeout(hideControlsTimer.current);
        }

        onClose();
    };

    return (
        <View className="flex-1 bg-black justify-center">
            <StatusBar hidden />

            <Pressable
                className="absolute inset-0"
                onPress={revealControls}
            >
                <VideoView
                    player={player}
                    style={{
                        width,
                        height,
                    }}
                    contentFit="contain"
                    nativeControls={false}
                />
            </Pressable>

            {videoLoading && (
                <View className="absolute inset-0 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#ffffff"
                    />
                </View>
            )}

            {showControls && (
                <>
                    {/* TOP CONTROLS */}

                    <View className="absolute top-12 left-4 right-4 flex-row justify-between items-center z-20">
                        <Pressable
                            onPress={handleClose}
                            className="w-10 h-10 rounded-full bg-black/50 items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={26}
                                color="white"
                            />
                        </Pressable>

                        {playbackRate !== 1 && (
                            <View className="px-3 py-2 rounded-full bg-black/50">
                                <Text className="text-white text-xs font-semibold">
                                    {playbackRate}x
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* CENTER PLAY BUTTON */}

                    <View className="absolute inset-0 items-center justify-center z-10">
                        <Pressable
                            onPress={togglePlay}
                            className="w-16 h-16 rounded-full bg-black/50 items-center justify-center"
                        >
                            <Ionicons
                                name={playing ? "pause" : "play"}
                                size={32}
                                color="white"
                            />
                        </Pressable>
                    </View>

                    {/* BOTTOM CONTROLS */}

                    <View className="absolute bottom-8 left-4 right-4 z-20">
                        {/* PROGRESS */}

                        <View className="mb-4">
                            <View className="h-1 bg-white/30 rounded-full overflow-hidden">
                                <View
                                    className="h-full bg-white rounded-full"
                                    style={{
                                        width: `${
                                            duration > 0
                                                ? Math.min(
                                                    100,
                                                    (currentTime / duration) * 100
                                                )
                                                : 0
                                        }%`,
                                    }}
                                />
                            </View>

                            <View className="flex-row justify-between mt-2">
                                <Text className="text-white text-xs">
                                    {formatTime(currentTime)}
                                </Text>

                                <Text className="text-white text-xs">
                                    {formatTime(duration)}
                                </Text>
                            </View>

                            {/* Seek buttons */}

                            <View className="flex-row justify-between mt-2">
                                <Pressable
                                    onPress={() =>
                                        handleSeek(
                                            Math.max(0, currentTime - 10)
                                        )
                                    }
                                    className="flex-row items-center"
                                >
                                    <Ionicons
                                        name="play-back"
                                        size={20}
                                        color="white"
                                    />
                                    <Text className="text-white text-xs ml-1">
                                        -10s
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() =>
                                        handleSeek(
                                            Math.min(
                                                duration,
                                                currentTime + 10
                                            )
                                        )
                                    }
                                    className="flex-row items-center"
                                >
                                    <Text className="text-white text-xs mr-1">
                                        +10s
                                    </Text>
                                    <Ionicons
                                        name="play-forward"
                                        size={20}
                                        color="white"
                                    />
                                </Pressable>
                            </View>
                        </View>

                        {/* ACTION BUTTONS */}

                        <View className="flex-row items-center justify-between">
                            <Pressable
                                onPress={toggleMute}
                                className="flex-row items-center"
                            >
                                <Ionicons
                                    name={
                                        isMuted
                                            ? "volume-mute"
                                            : "volume-high"
                                    }
                                    size={23}
                                    color="white"
                                />

                                <Text className="text-white text-xs ml-2">
                                    {isMuted ? "Muted" : "Sound"}
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={changeSpeed}
                                className="px-3 py-2 rounded-full bg-black/50 flex-row items-center"
                            >
                                <Ionicons
                                    name="speedometer-outline"
                                    size={18}
                                    color="white"
                                />

                                <Text className="text-white text-xs font-semibold ml-2">
                                    {playbackRate}x
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </>
            )}
        </View>
    );
}

export default function PostVideoCard({ v, post }) {
    const navigation = useNavigation();

    const [showFullscreen, setShowFullscreen] = useState(false);
    const [videoLoading, setVideoLoading] = useState(true);

    const viewedRef = useRef(false);

    const player = useVideoPlayer(v.url, (player) => {
        player.loop = true;
        player.muted = true;
        player.pause();
    });

    useEffect(() => {
        const subscription = player.addListener(
            "statusChange",
            ({ status }) => {
                if (status === "readyToPlay") {
                    setVideoLoading(false);
                } else if (status === "loading") {
                    setVideoLoading(true);
                }
            }
        );

        return () => subscription.remove();
    }, [player]);

    const onViewed = useCallback(async () => {
        if (viewedRef.current) return;

        viewedRef.current = true;

        try {
            await api.post(`/api/post/${post.id}/view`);
        } catch (error) {
            console.error(
                "VIDEO VIEW ERROR:",
                error.response?.data || error
            );

            viewedRef.current = false;
        }
    }, [post?.id]);

    const openVideo = () => {
        player.pause();
        setShowFullscreen(true);
    };

    const closeVideo = () => {
        setShowFullscreen(false);
    };

    const handleCardPress = () => {
        player.pause();

        navigation.navigate("PostVideo", {
            postId: post.id,
        });
    };

    return (
        <>
            <Pressable
                onPress={openVideo}
                className="relative aspect-video bg-black overflow-hidden rounded-xl shadow-md"
            >
                <VideoView
                    player={player}
                    style={{
                        width: "100%",
                        height: "100%",
                    }}
                    contentFit="cover"
                    nativeControls={false}
                />

                {/* Gradient-like overlay */}

                <View className="absolute inset-0 bg-black/20" />

                {/* Loading */}

                {videoLoading && (
                    <View className="absolute inset-0 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="white"
                        />
                    </View>
                )}

                {/* Play icon */}

                <View className="absolute inset-0 items-center justify-center">
                    <View className="w-12 h-12 rounded-full bg-black/50 items-center justify-center border border-white/30">
                        <Ionicons
                            name="play"
                            size={24}
                            color="white"
                        />
                    </View>
                </View>

                {/* Bottom overlay */}

                <View className="absolute bottom-0 left-0 right-0 px-3 py-3 bg-black/30">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-white text-xs font-medium">
                            Watch video
                        </Text>

                        <Ionicons
                            name="expand-outline"
                            size={20}
                            color="white"
                        />
                    </View>
                </View>
            </Pressable>

            {/* FULLSCREEN VIDEO */}

            <Modal
                visible={showFullscreen}
                animationType="fade"
                presentationStyle="fullScreen"
                onRequestClose={closeVideo}
            >
                <VideoPlayerContent
                    key={v.id}
                    v={v}
                    post={post}
                    onClose={closeVideo}
                    onViewed={onViewed}
                />
            </Modal>
        </>
    );
}
