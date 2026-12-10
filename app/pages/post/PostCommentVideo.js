
import React, { useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    Pressable,
    Modal,
    ActivityIndicator,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { VideoView, useVideoPlayer, useEvent } from "expo-video";
import api from "../../Api/axios";

export default function PostCommentVideo({ video }) {
    const [open, setOpen] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [muted, setMuted] = useState(false);
    const [volume, setVolume] = useState(1);
    const [speed, setSpeed] = useState(1);
    const [showSpeedOptions, setShowSpeedOptions] = useState(false);

    const controlsTimerRef = useRef(null);

    // Use the configured Laravel URL rather than hardcoding localhost.
    const BASE_URL = (
        api.defaults?.baseURL || "http://127.0.0.1:8000/api"
    ).replace(/\/api\/?$/, "");

    const src = video
        ? `${BASE_URL}/storage/${String(video).replace(/^\/+/, "")}`
        : null;

    const player = useVideoPlayer(src, (player) => {
        player.loop = false;
        player.muted = true;
        player.volume = 1;
    });

    const playingEvent = useEvent(player, "playingChange", {
        isPlaying: player.playing,
    });

    const timeEvent = useEvent(player, "timeUpdate", {
        currentTime: 0,
    });

    const statusEvent = useEvent(player, "statusChange", {
        status: player.status,
    });

    const playing = playingEvent.isPlaying;
    const currentTime = timeEvent.currentTime || 0;
    const duration = player.duration || 0;

    const loading =
        statusEvent.status === "loading" ||
        statusEvent.status === "idle";

    const formatTime = (time) => {
        if (!Number.isFinite(time)) return "00:00";

        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);

        return `${String(minutes).padStart(2, "0")}:${String(
            seconds
        ).padStart(2, "0")}`;
    };

    const clearControlsTimer = () => {
        if (controlsTimerRef.current) {
            clearTimeout(controlsTimerRef.current);
            controlsTimerRef.current = null;
        }
    };

    const showVideoControls = () => {
        setShowControls(true);
        clearControlsTimer();

        controlsTimerRef.current = setTimeout(() => {
            setShowControls(false);
        }, 3000);
    };

    const togglePlay = () => {
        if (playing) {
            player.pause();
        } else {
            player.play();
        }

        showVideoControls();
    };

    const toggleMute = () => {
        const nextMuted = !muted;

        setMuted(nextMuted);
        player.muted = nextMuted;

        showVideoControls();
    };

    const handleVolume = (value) => {
        setVolume(value);
        player.volume = value;

        const shouldMute = value === 0;

        setMuted(shouldMute);
        player.muted = shouldMute;
    };

    const handleSeek = (value) => {
        player.currentTime = value;
    };

    const handleSpeed = (value) => {
        setSpeed(value);
        player.playbackRate = value;
        setShowSpeedOptions(false);
        showVideoControls();
    };

    const openVideo = () => {
        setOpen(true);
        setShowControls(true);
    };

    const closeVideo = () => {
        player.pause();
        player.currentTime = 0;

        setOpen(false);
        setShowControls(true);
        setShowSpeedOptions(false);

        clearControlsTimer();
    };

    useEffect(() => {
        if (open) {
            player.muted = muted;
            player.volume = volume;
            player.playbackRate = speed;

            player.play();
            showVideoControls();
        } else {
            player.pause();
        }

        return () => {
            clearControlsTimer();
        };
    }, [open]);

    useEffect(() => {
        return () => {
            clearControlsTimer();
        };
    }, []);

    if (!video) return null;

    return (
        <>
            {/* VIDEO THUMBNAIL */}
            <Pressable
                onPress={openVideo}
                className="w-40 h-32 mx-auto mt-2 rounded-xl overflow-hidden bg-black items-center justify-center"
            >
                <VideoView
                    player={player}
                    style={{
                        width: "100%",
                        height: "100%",
                    }}
                    contentFit="cover"
                    nativeControls={false}
                    allowsPictureInPicture={false}
                />

                <View className="absolute inset-0 bg-black/20 items-center justify-center">
                    <View className="w-11 h-11 rounded-full bg-black/60 items-center justify-center">
                        <Ionicons
                            name="play"
                            size={23}
                            color="#ffffff"
                        />
                    </View>
                </View>
            </Pressable>

            {/* FULL VIDEO MODAL */}
            <Modal
                visible={open}
                animationType="fade"
                presentationStyle="fullScreen"
                statusBarTranslucent
                navigationBarTranslucent
                onRequestClose={closeVideo}
            >
                <View className="flex-1 bg-black justify-center">
                    {/* VIDEO */}
                    <Pressable
                        onPress={showVideoControls}
                        className="flex-1 justify-center"
                    >
                        <VideoView
                            player={player}
                            style={{
                                width: "100%",
                                height: "100%",
                            }}
                            contentFit="contain"
                            nativeControls={false}
                            allowsPictureInPicture={false}
                        />
                    </Pressable>

                    {/* LOADING */}
                    {loading && (
                        <View className="absolute inset-0 items-center justify-center">
                            <ActivityIndicator
                                size="large"
                                color="#ffffff"
                            />
                        </View>
                    )}

                    {/* TOP CONTROLS */}
                    {showControls && (
                        <View className="absolute top-0 left-0 right-0 px-4 pt-12 pb-8 bg-black/60">
                            <View className="flex-row items-center justify-between">
                                {/* LEFT CONTROLS */}
                                <View className="flex-row items-center gap-3">
                                    <Pressable
                                        onPress={toggleMute}
                                        className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                                    >
                                        <Ionicons
                                            name={
                                                muted || volume === 0
                                                    ? "volume-mute"
                                                    : "volume-high"
                                            }
                                            size={21}
                                            color="#ffffff"
                                        />
                                    </Pressable>

                                    {/* VOLUME */}
                                    <View className="w-20">
                                        <Slider
                                            minimumValue={0}
                                            maximumValue={1}
                                            step={0.01}
                                            value={muted ? 0 : volume}
                                            onValueChange={handleVolume}
                                            minimumTrackTintColor="#ffffff"
                                            maximumTrackTintColor="#777777"
                                            thumbTintColor="#ffffff"
                                        />
                                    </View>

                                    {/* PLAYBACK SPEED */}
                                    <Pressable
                                        onPress={() =>
                                            setShowSpeedOptions((prev) => !prev)
                                        }
                                        className="px-3 h-9 rounded-lg bg-black/70 border border-white/20 items-center justify-center"
                                    >
                                        <Text className="text-white text-xs font-semibold">
                                            {speed}x
                                        </Text>
                                    </Pressable>
                                </View>

                                {/* CLOSE */}
                                <Pressable
                                    onPress={closeVideo}
                                    className="w-10 h-10 rounded-full bg-black/60 items-center justify-center"
                                >
                                    <Ionicons
                                        name="close"
                                        size={25}
                                        color="#ffffff"
                                    />
                                </Pressable>
                            </View>

                            {/* SPEED OPTIONS */}
                            {showSpeedOptions && (
                                <View className="mt-3 self-start bg-gray-900 rounded-xl p-2">
                                    {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                                        (value) => (
                                            <Pressable
                                                key={value}
                                                onPress={() =>
                                                    handleSpeed(value)
                                                }
                                                className={`px-5 py-2 rounded-lg ${
                                                    speed === value
                                                        ? "bg-blue-600"
                                                        : ""
                                                }`}
                                            >
                                                <Text className="text-white text-sm">
                                                    {value}x
                                                </Text>
                                            </Pressable>
                                        )
                                    )}
                                </View>
                            )}
                        </View>
                    )}

                    {/* CENTER PLAY BUTTON */}
                    {showControls && !playing && !loading && (
                        <Pressable
                            onPress={togglePlay}
                            className="absolute self-center w-16 h-16 rounded-full bg-black/60 items-center justify-center"
                        >
                            <Ionicons
                                name="play"
                                size={34}
                                color="#ffffff"
                                style={{ marginLeft: 4 }}
                            />
                        </Pressable>
                    )}

                    {/* BOTTOM CONTROLS */}
                    {showControls && (
                        <View className="absolute bottom-0 left-0 right-0 px-4 pt-8 pb-10 bg-black/70">
                            <View className="flex-row items-center gap-3 mb-2">
                                <Pressable
                                    onPress={togglePlay}
                                    className="w-9 h-9 items-center justify-center"
                                >
                                    <Ionicons
                                        name={
                                            playing ? "pause" : "play"
                                        }
                                        size={22}
                                        color="#ffffff"
                                    />
                                </Pressable>

                                <Text className="text-white text-xs">
                                    {formatTime(currentTime)}
                                </Text>

                                <Text className="text-white/50 text-xs">
                                    /
                                </Text>

                                <Text className="text-white text-xs">
                                    {formatTime(duration)}
                                </Text>
                            </View>

                            {/* VIDEO PROGRESS */}
                            <Slider
                                minimumValue={0}
                                maximumValue={duration > 0 ? duration : 1}
                                step={0.1}
                                value={Math.min(
                                    currentTime,
                                    duration || 1
                                )}
                                onSlidingComplete={handleSeek}
                                minimumTrackTintColor="#ffffff"
                                maximumTrackTintColor="#777777"
                                thumbTintColor="#ffffff"
                                disabled={!duration}
                            />
                        </View>
                    )}

                    {/* TAP TO SHOW CONTROLS */}
                    {!showControls && (
                        <Pressable
                            onPress={showVideoControls}
                            className="absolute inset-0"
                        />
                    )}
                </View>
            </Modal>
        </>
    );
}
