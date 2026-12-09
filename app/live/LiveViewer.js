
import React, {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
    StatusBar,
    BackHandler,
} from "react-native";

import {
    LiveKitRoom,
    VideoTrack,
    useTracks,
    useLocalParticipant,
    useRoom,
} from "@livekit/react-native";

import {
    Track,
    FacingMode,
} from "livekit-client";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../Api/axios";

export default function LiveBroadcaster({
    liveData,
    post,
    onEnded,
}) {
    const [connectionError, setConnectionError] = useState(null);
    const [connected, setConnected] = useState(false);

    if (!liveData?.token || !liveData?.server_url) {
        return (
            <View className="flex-1 bg-black items-center justify-center p-6">
                <Ionicons
                    name="alert-circle-outline"
                    size={45}
                    color="#ef4444"
                />

                <Text className="text-white font-bold text-lg mt-4">
                    Live connection failed
                </Text>

                <Text className="text-white/60 text-sm text-center mt-2">
                    Live connection information is missing.
                </Text>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-black">
            <StatusBar
                backgroundColor="#000000"
                barStyle="light-content"
                hidden
            />

            <LiveKitRoom
                serverUrl={liveData.server_url}
                token={liveData.token}
                connect={true}
                audio={true}
                video={true}
                options={{
                    adaptiveStream: true,
                    dynacast: true,
                }}
                onConnected={() => {
                    setConnected(true);
                    setConnectionError(null);
                }}
                onDisconnected={() => {
                    setConnected(false);
                }}
                onError={(error) => {
                    console.error("LiveKit error:", error);
                    setConnectionError(
                        error?.message ||
                        "Unable to connect to the live session."
                    );
                }}
            >
                <LiveBroadcasterControls
                    liveData={liveData}
                    post={post}
                    onEnded={onEnded}
                    connected={connected}
                    connectionError={connectionError}
                />
            </LiveKitRoom>
        </View>
    );
}

function LiveBroadcasterControls({
    liveData,
    post,
    onEnded,
    connected,
    connectionError,
}) {
    const { localParticipant } = useLocalParticipant();
    const { room } = useRoom();

    const cameraTracks = useTracks(
        [Track.Source.Camera],
        { onlySubscribed: false }
    );

    const cameraTrack = cameraTracks.find(
        (track) => track.participant.isLocal
    );

    const recordingStartedRef = useRef(false);
    const endingRef = useRef(false);

    const [recording, setRecording] = useState(false);
    const [connecting, setConnecting] = useState(true);
    const [cameraLoading, setCameraLoading] = useState(true);

    const [ending, setEnding] = useState(false);
    const [ended, setEnded] = useState(false);
    const [showEndModal, setShowEndModal] = useState(false);

    const [liveDuration, setLiveDuration] = useState(0);

    const [micEnabled, setMicEnabled] = useState(true);
    const [cameraEnabled, setCameraEnabled] = useState(true);
    const [videoPaused, setVideoPaused] = useState(false);

    const [cameraPosition, setCameraPosition] = useState("user");

    const [description, setDescription] = useState(
        post?.content || ""
    );

    const [originalDescription, setOriginalDescription] = useState(
        post?.content || ""
    );

    const [editingDescription, setEditingDescription] = useState(false);
    const [savingDescription, setSavingDescription] = useState(false);

    // Synchronize the post description.
    useEffect(() => {
        const value = post?.content || "";

        setDescription(value);
        setOriginalDescription(value);
    }, [post?.id, post?.content]);

    // Connection status.
    useEffect(() => {
        setConnecting(!connected);
    }, [connected]);

    // Synchronize microphone and camera states.
    useEffect(() => {
        if (!localParticipant) return;

        setMicEnabled(localParticipant.isMicrophoneEnabled);
        setCameraEnabled(localParticipant.isCameraEnabled);
    }, [
        localParticipant,
        localParticipant?.isMicrophoneEnabled,
        localParticipant?.isCameraEnabled,
    ]);

    // Camera preview loading.
    useEffect(() => {
        if (!connected) return;

        if (cameraTrack?.publication?.track) {
            setCameraLoading(false);
        } else if (!cameraEnabled || videoPaused) {
            setCameraLoading(false);
        } else {
            setCameraLoading(true);
        }
    }, [
        connected,
        cameraTrack,
        cameraEnabled,
        videoPaused,
    ]);

    // Start recording after LiveKit has connected and published camera.
    const startRecording = useCallback(async () => {
        if (
            !post?.id ||
            recordingStartedRef.current ||
            ended
        ) {
            return;
        }

        try {
            const response = await api.post(
                `/api/live/${post.id}/record`
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to start live recording."
                );
            }

            recordingStartedRef.current = true;
            setRecording(true);

            console.log(
                "Live recording started:",
                response.data
            );
        } catch (error) {
            console.error(
                "Live recording failed:",
                error?.response?.data || error
            );

            Alert.alert(
                "Recording Error",
                error?.response?.data?.message ||
                error?.message ||
                "Live recording could not be started."
            );
        }
    }, [post?.id, ended]);

    useEffect(() => {
        if (!connected || !cameraTrack || ended) return;

        startRecording();
    }, [
        connected,
        cameraTrack,
        ended,
        startRecording,
    ]);

    // Live duration.
    useEffect(() => {
        if (!connected || ended) return;

        const startedAt = post?.live_started_at
            ? new Date(post.live_started_at).getTime()
            : Date.now();

        const updateDuration = () => {
            const seconds = Math.max(
                0,
                Math.floor((Date.now() - startedAt) / 1000)
            );

            setLiveDuration(seconds);
        };

        updateDuration();

        const interval = setInterval(updateDuration, 1000);

        return () => clearInterval(interval);
    }, [
        connected,
        ended,
        post?.live_started_at,
    ]);

    // Format duration.
    const formatDuration = (seconds) => {
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        const pad = (value) => String(value).padStart(2, "0");

        if (hrs > 0) {
            return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
        }

        return `${pad(mins)}:${pad(secs)}`;
    };

    // Toggle microphone.
    const toggleMicrophone = async () => {
        if (!connected || !localParticipant) return;

        try {
            const nextState = !micEnabled;

            await localParticipant.setMicrophoneEnabled(nextState);

            setMicEnabled(nextState);
        } catch (error) {
            console.error("Microphone toggle failed:", error);

            Alert.alert(
                "Microphone Error",
                "Unable to change microphone."
            );
        }
    };

    // Toggle camera.
    const toggleCamera = async () => {
        if (!connected || !localParticipant) return;

        try {
            const nextState = !cameraEnabled;

            setCameraLoading(nextState);

            await localParticipant.setCameraEnabled(nextState);

            setCameraEnabled(nextState);
            setVideoPaused(false);

            if (!nextState) {
                setCameraLoading(false);
            }
        } catch (error) {
            console.error("Camera toggle failed:", error);
            setCameraLoading(false);

            Alert.alert(
                "Camera Error",
                "Unable to change camera."
            );
        }
    };

    // Pause and resume video.
    const togglePauseVideo = async () => {
        if (!connected || !localParticipant) return;

        try {
            const nextPaused = !videoPaused;

            if (nextPaused) {
                await localParticipant.setCameraEnabled(false);

                setVideoPaused(true);
                setCameraLoading(false);
            } else if (cameraEnabled) {
                setCameraLoading(true);

                await localParticipant.setCameraEnabled(true);

                setVideoPaused(false);
            } else {
                Alert.alert(
                    "Camera is off",
                    "Turn on your camera before resuming video."
                );
            }
        } catch (error) {
            console.error("Pause/resume failed:", error);

            Alert.alert(
                "Video Error",
                "Unable to pause or resume video."
            );
        }
    };

    // Switch between front and back cameras.
    const selectCamera = async (position) => {
        if (
            !connected ||
            !localParticipant ||
            videoPaused ||
            !cameraEnabled ||
            cameraLoading
        ) {
            return;
        }

        try {
            setCameraLoading(true);

            const facingMode =
                position === "user"
                    ? FacingMode.User
                    : FacingMode.Environment;

            await localParticipant.setCameraEnabled(
                true,
                { facingMode }
            );

            setCameraPosition(position);
            setCameraEnabled(true);
        } catch (error) {
            console.error("Camera switch failed:", error);

            Alert.alert(
                "Camera Error",
                position === "user"
                    ? "Unable to switch to the front camera."
                    : "Unable to switch to the back camera."
            );
        } finally {
            setCameraLoading(false);
        }
    };

    // Clear video by turning the camera off.
    const cancelVideo = async () => {
        if (!connected || !localParticipant) return;

        try {
            await localParticipant.setCameraEnabled(false);

            setCameraEnabled(false);
            setVideoPaused(false);
            setCameraLoading(false);
        } catch (error) {
            console.error("Cancel video failed:", error);

            Alert.alert(
                "Camera Error",
                "Unable to clear video."
            );
        }
    };

    // Description editing.
    const startEditingDescription = () => {
        setOriginalDescription(description);
        setEditingDescription(true);
    };

    const cancelEditingDescription = () => {
        setDescription(originalDescription);
        setEditingDescription(false);
    };

    const saveDescription = async () => {
        if (!post?.id || savingDescription) return;

        try {
            setSavingDescription(true);

            const value = description.trim();

            const response = await api.patch(
                `/api/live/${post.id}/description`,
                { content: value }
            );

            const updatedContent =
                response.data?.post?.content ?? value;

            setDescription(updatedContent);
            setOriginalDescription(updatedContent);
            setEditingDescription(false);

            Alert.alert(
                "Success",
                "Description updated."
            );
        } catch (error) {
            console.error(
                "Description update failed:",
                error
            );

            Alert.alert(
                "Update Failed",
                error.response?.data?.message ||
                "Unable to update description."
            );
        } finally {
            setSavingDescription(false);
        }
    };

    // End live session.
    const endLive = async () => {
        if (
            !post?.id ||
            endingRef.current ||
            ended
        ) {
            return;
        }

        endingRef.current = true;

        try {
            setEnding(true);

            const response = await api.post(
                `/api/live/${post.id}/end`
            );

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message ||
                    "Unable to end live."
                );
            }

            setEnded(true);
            setRecording(false);
            setConnected(false);
            setShowEndModal(false);

            // Disconnect the native LiveKit room.
            try {
                await room?.disconnect();
            } catch (error) {
                console.log("Room disconnect:", error);
            }

            Alert.alert(
                "Live Ended",
                "Your live session has ended. The recording may still be processing."
            );

            if (typeof onEnded === "function") {
                await onEnded(response.data?.post);
            }
        } catch (error) {
            console.error("End live failed:", error);

            Alert.alert(
                "Unable to End Live",
                error.response?.data?.message ||
                error.message ||
                "Unable to end live."
            );
        } finally {
            setEnding(false);
            endingRef.current = false;
        }
    };

    // Android back button while confirmation is open.
    useEffect(() => {
        if (!showEndModal) return;

        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                if (!ending) {
                    setShowEndModal(false);
                }

                return true;
            }
        );

        return () => subscription.remove();
    }, [showEndModal, ending]);

    // Avatar helpers.
    const getInitial = (name) => {
        if (!name) return "?";

        return name.trim().charAt(0).toUpperCase();
    };

    const avatarColors = [
        "#ef4444",
        "#3b82f6",
        "#22c55e",
        "#a855f7",
        "#ec4899",
        "#eab308",
        "#f97316",
        "#6366f1",
        "#14b8a6",
        "#06b6d4",
    ];

    const getAvatarColor = (value) => {
        if (!value) return "#9ca3af";

        let hash = 0;

        String(value).split("").forEach((character) => {
            hash = character.charCodeAt(0) + ((hash << 5) - hash);
        });

        return avatarColors[
            Math.abs(hash) % avatarColors.length
        ];
    };

    const userName = post?.user?.name || "User";

    return (
        <View className="flex-1 bg-black">

            {/* CAMERA PREVIEW */}
            <View className="absolute inset-0 bg-black">
                {connectionError ? (
                    <View className="flex-1 items-center justify-center p-6">
                        <Ionicons
                            name="alert-circle-outline"
                            size={45}
                            color="#ef4444"
                        />

                        <Text className="text-white font-bold text-lg mt-4">
                            Live connection failed
                        </Text>

                        <Text className="text-white/60 text-sm text-center mt-2">
                            {connectionError}
                        </Text>
                    </View>
                ) : cameraTrack && cameraEnabled && !videoPaused ? (
                    <VideoTrack
                        trackRef={cameraTrack}
                        style={{
                            flex: 1,
                            width: "100%",
                            height: "100%",
                        }}
                        mirror={cameraPosition === "user"}
                    />
                ) : (
                    <View className="flex-1 items-center justify-center bg-black">
                        <View
                            className="w-24 h-24 rounded-full items-center justify-center"
                            style={{
                                backgroundColor: getAvatarColor(
                                    post?.user?.name ||
                                    post?.user_id ||
                                    post?.id
                                ),
                            }}
                        >
                            <Text className="text-white text-4xl font-bold">
                                {getInitial(userName)}
                            </Text>
                        </View>

                        <Text className="text-white/60 text-sm mt-4">
                            {videoPaused
                                ? "Video paused"
                                : cameraEnabled
                                    ? "Waiting for camera..."
                                    : "Camera is off"}
                        </Text>
                    </View>
                )}

                {cameraLoading && connected && cameraEnabled && !videoPaused && (
                    <View className="absolute inset-0 items-center justify-center bg-black/30">
                        <ActivityIndicator
                            size="large"
                            color="#ffffff"
                        />
                    </View>
                )}
            </View>

            {/* TOP BAR */}
            <View className="absolute top-0 left-0 right-0 z-20 p-4">
                <View className="flex-row items-center justify-between">

                    <View className="flex-row items-center gap-2">
                        <View className="flex-row items-center rounded-full bg-black/60 px-3 py-2">
                            <View className="w-2.5 h-2.5 rounded-full bg-red-500 mr-2" />

                            <Text className="text-xs font-bold text-white">
                                LIVE
                            </Text>
                        </View>

                        {recording && (
                            <View className="flex-row items-center rounded-full bg-black/60 px-3 py-2">
                                <Ionicons
                                    name="radio"
                                    size={14}
                                    color="#ef4444"
                                />

                                <Text className="text-xs text-white ml-2">
                                    Recording
                                </Text>
                            </View>
                        )}
                    </View>

                    <View className="rounded-full bg-black/60 px-3 py-2">
                        <Text className="text-xs font-semibold text-white">
                            {formatDuration(liveDuration)}
                        </Text>
                    </View>
                </View>
            </View>

            {/* BOTTOM CONTROLS */}
            <View className="absolute bottom-0 left-0 right-0 z-20 px-4 pt-12 pb-6 bg-black/70">

                {/* DESCRIPTION */}
                <View className="mb-5">
                    {!editingDescription ? (
                        <View className="flex-row items-start">
                            <Text className="flex-1 text-sm leading-6 text-white">
                                {description || "No description"}
                            </Text>

                            <TouchableOpacity
                                onPress={startEditingDescription}
                                className="p-2 rounded-full bg-white/15 ml-3"
                            >
                                <Ionicons
                                    name="pencil"
                                    size={17}
                                    color="#ffffff"
                                />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View>
                            <TextInput
                                value={description}
                                onChangeText={(value) =>
                                    setDescription(value.slice(0, 700))
                                }
                                maxLength={700}
                                multiline
                                textAlignVertical="top"
                                placeholder="Write a description..."
                                placeholderTextColor="#9ca3af"
                                className="rounded-xl bg-white/10 border border-white/20 px-4 py-3 text-sm text-white min-h-[90px]"
                            />

                            <View className="flex-row items-center justify-between mt-2">
                                <Text className="text-xs text-white/50">
                                    {description.length}/700
                                </Text>

                                <View className="flex-row gap-3">
                                    <TouchableOpacity
                                        onPress={cancelEditingDescription}
                                        disabled={savingDescription}
                                        className="p-2 rounded-full bg-white/15"
                                    >
                                        <Ionicons
                                            name="close"
                                            size={19}
                                            color="#ffffff"
                                        />
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        onPress={saveDescription}
                                        disabled={savingDescription}
                                        className="p-2 rounded-full bg-green-600"
                                    >
                                        {savingDescription ? (
                                            <ActivityIndicator
                                                size="small"
                                                color="#ffffff"
                                            />
                                        ) : (
                                            <Ionicons
                                                name="checkmark"
                                                size={19}
                                                color="#ffffff"
                                            />
                                        )}
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    )}
                </View>

                {/* MAIN CONTROLS */}
                <View className="flex-row flex-wrap items-center justify-center gap-3">

                    {/* MICROPHONE */}
                    <ControlButton
                        icon={micEnabled ? "mic" : "mic-off"}
                        active={!micEnabled}
                        onPress={toggleMicrophone}
                        disabled={!connected}
                    />

                    {/* PAUSE VIDEO */}
                    <ControlButton
                        icon={videoPaused ? "play" : "pause"}
                        active={videoPaused}
                        onPress={togglePauseVideo}
                        disabled={!connected || !cameraEnabled}
                    />

                    {/* CAMERA */}
                    <ControlButton
                        icon={cameraEnabled ? "videocam" : "videocam-off"}
                        active={!cameraEnabled}
                        onPress={toggleCamera}
                        disabled={!connected}
                    />

                    {/* FRONT CAMERA */}
                    <TouchableOpacity
                        onPress={() => selectCamera("user")}
                        disabled={
                            !connected ||
                            videoPaused ||
                            !cameraEnabled ||
                            cameraLoading
                        }
                        className="h-12 px-4 rounded-full bg-white/15 items-center justify-center"
                        style={{
                            opacity: cameraLoading ? 0.4 : 1,
                        }}
                    >
                        <Text className="text-white text-sm font-semibold">
                            Front
                        </Text>
                    </TouchableOpacity>

                    {/* BACK CAMERA */}
                    <TouchableOpacity
                        onPress={() => selectCamera("environment")}
                        disabled={
                            !connected ||
                            videoPaused ||
                            !cameraEnabled ||
                            cameraLoading
                        }
                        className="h-12 px-4 rounded-full bg-white/15 items-center justify-center"
                        style={{
                            opacity: cameraLoading ? 0.4 : 1,
                        }}
                    >
                        <Text className="text-white text-sm font-semibold">
                            Back
                        </Text>
                    </TouchableOpacity>

                    {/* END LIVE */}
                    <TouchableOpacity
                        onPress={() => setShowEndModal(true)}
                        disabled={ending || ended}
                        className="h-12 px-5 rounded-full bg-red-600 items-center justify-center"
                    >
                        <Text className="text-white font-bold text-sm">
                            End Live
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* SAFETY */}
                <View className="flex-row items-center justify-center mt-4">
                    <Ionicons
                        name="shield-checkmark-outline"
                        size={14}
                        color="#9ca3af"
                    />

                    <Text className="text-[11px] text-white/50 ml-2">
                        Your live session is protected.
                    </Text>
                </View>
            </View>

            {/* CONNECTING OVERLAY */}
            {connecting && !connectionError && (
                <View className="absolute inset-0 z-40 bg-black/85 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#ffffff"
                    />

                    <Text className="text-white font-bold mt-4">
                        Starting live
                    </Text>

                    <Text className="text-white/60 text-sm mt-1">
                        Connecting to LiveKit
                    </Text>
                </View>
            )}

            {/* END LIVE CONFIRMATION */}
            {showEndModal && (
                <View className="absolute inset-0 z-50 bg-black/75 items-center justify-center px-5">
                    <View className="w-full max-w-sm rounded-3xl bg-white p-6">

                        <View className="items-center">
                            <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">
                                <Ionicons
                                    name="stop-circle-outline"
                                    size={30}
                                    color="#dc2626"
                                />
                            </View>

                            <Text className="text-lg font-bold text-gray-900 mt-4">
                                End live session?
                            </Text>

                            <Text className="text-sm text-gray-500 text-center mt-2 leading-5">
                                Your live recording will be processed after the session ends.
                            </Text>
                        </View>

                        {recording && (
                            <View className="flex-row items-center justify-center mt-4">
                                <Ionicons
                                    name="radio"
                                    size={15}
                                    color="#16a34a"
                                />

                                <Text className="text-xs text-green-600 ml-2">
                                    Recording is active
                                </Text>
                            </View>
                        )}

                        <View className="flex-row gap-3 mt-6">
                            <TouchableOpacity
                                onPress={() => setShowEndModal(false)}
                                disabled={ending}
                                className="flex-1 rounded-xl bg-gray-100 py-3 items-center"
                            >
                                <Text className="font-semibold text-gray-700">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={endLive}
                                disabled={ending}
                                className="flex-1 rounded-xl bg-red-600 py-3 items-center justify-center"
                            >
                                {ending ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />
                                ) : (
                                    <Text className="font-bold text-white">
                                        End Live
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </View>
    );
}

function ControlButton({
    icon,
    active,
    onPress,
    disabled,
}) {
    return (
        <TouchableOpacity
            onPress={onPress}
            disabled={disabled}
            activeOpacity={0.8}
            className={`w-12 h-12 rounded-full items-center justify-center ${
                active ? "bg-red-600" : "bg-white/15"
            }`}
            style={{
                opacity: disabled ? 0.4 : 1,
            }}
        >
            <Ionicons
                name={icon}
                size={21}
                color="#ffffff"
            />
        </TouchableOpacity>
    );
}
