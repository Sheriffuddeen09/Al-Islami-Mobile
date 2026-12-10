
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  useWindowDimensions,
} from "react-native";
import Slider from "@react-native-community/slider";
import {
  VideoView,
  useVideoPlayer,
} from "expo-video";
import { Ionicons } from "@expo/vector-icons";

import PostOptionsId from "./PostOptionId";
import VideoCommentReactionShare from "./previewimagevideo/VideoCommentReactionShare";

// --------------------------------------------------
// VIDEO GALLERY ITEM
// --------------------------------------------------

function VideoGalleryItem({ video, onPress }) {
  const player = useVideoPlayer(video.url, (player) => {
    player.muted = true;
    player.loop = true;
  });

  return (
    <Pressable
      onPress={onPress}
      className="px-4 mb-3"
    >
      <View className="w-full h-64 overflow-hidden rounded-xl bg-neutral-900">
        <VideoView
          player={player}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          nativeControls={false}
          allowsFullscreen={false}
          allowsPictureInPicture={false}
        />

        <View className="absolute inset-0 items-center justify-center bg-black/10">
          <View className="w-14 h-14 rounded-full bg-black/60 items-center justify-center">
            <Ionicons name="play" size={30} color="white" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// --------------------------------------------------
// FULLSCREEN VIDEO PLAYER
// --------------------------------------------------

function VideoPreviewPlayer({
  video,
  post,
  chats,
  previewIndex,
  videosLength,
  onClose,
  onPrevious,
  onNext,
  ...props
}) {
  const { width, height } = useWindowDimensions();

  const [isPlaying, setIsPlaying] = useState(true);
  const [videoLoading, setVideoLoading] = useState(true);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeed, setShowSpeed] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [isSeeking, setIsSeeking] = useState(false);

  const controlsTimerRef = useRef(null);
  const touchStartX = useRef(null);

  const player = useVideoPlayer(video.url, (player) => {
    player.muted = true;
    player.volume = 1;
    player.playbackRate = 1;
    player.play();
  });

  const formatTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds < 0) {
      return "00:00";
    }

    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const clearControlsTimer = () => {
    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
      controlsTimerRef.current = null;
    }
  };

  const showVideoControls = useCallback(() => {
    setShowOverlay(true);
    clearControlsTimer();

    if (isPlaying && !videoLoading) {
      controlsTimerRef.current = setTimeout(() => {
        setShowOverlay(false);
        setShowSpeed(false);
      }, 2500);
    }
  }, [isPlaying, videoLoading]);

  useEffect(() => {
    const statusSubscription = player.addListener(
      "statusChange",
      (event) => {
        if (event.status === "readyToPlay") {
          setVideoLoading(false);

          if (player.duration > 0) {
            setDuration(player.duration);
          }
        } else if (event.status === "loading") {
          setVideoLoading(true);
        }
      }
    );

    const playingSubscription = player.addListener(
      "playingChange",
      (event) => {
        setIsPlaying(event.isPlaying);

        if (event.isPlaying) {
          setVideoLoading(false);
        } else {
          setShowOverlay(true);
        }
      }
    );

    const timeSubscription = player.addListener(
      "timeUpdate",
      (event) => {
        if (!isSeeking) {
          setCurrentTime(event.currentTime || 0);
        }

        if (player.duration > 0) {
          setDuration(player.duration);
        }
      }
    );

    const endSubscription = player.addListener(
      "playToEnd",
      () => {
        setIsPlaying(false);
        setShowOverlay(true);
        setShowSpeed(false);
        setCurrentTime(player.duration || 0);
      }
    );

    return () => {
      statusSubscription.remove();
      playingSubscription.remove();
      timeSubscription.remove();
      endSubscription.remove();
      clearControlsTimer();
      player.pause();
    };
  }, [player, isSeeking]);

  useEffect(() => {
    player.timeUpdateEventInterval = 0.25;
  }, [player]);

  useEffect(() => {
    player.muted = isMuted;
    player.volume = volume;
  }, [player, isMuted, volume]);

  useEffect(() => {
    player.playbackRate = playbackRate;
  }, [player, playbackRate]);

  const togglePlay = async () => {
    try {
      if (player.playing) {
        player.pause();
      } else {
        await player.play();
      }
    } catch (error) {
      console.warn("Video playback error:", error);
    }

    showVideoControls();
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;

    setIsMuted(nextMuted);
    player.muted = nextMuted;
    showVideoControls();
  };

  const changeVolume = (value) => {
    setVolume(value);

    if (value > 0) {
      setIsMuted(false);
      player.muted = false;
    } else {
      setIsMuted(true);
      player.muted = true;
    }

    player.volume = value;
    showVideoControls();
  };

  const seekTo = (value) => {
    if (!Number.isFinite(value)) return;

    setCurrentTime(value);
    player.seekTo(value);
    showVideoControls();
  };

  const changeSpeed = (value) => {
    setPlaybackRate(value);
    player.playbackRate = value;
    showVideoControls();
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.nativeEvent.pageX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const endX = event.nativeEvent.pageX;
    const deltaX = endX - touchStartX.current;

    touchStartX.current = null;

    if (Math.abs(deltaX) < 60) return;

    if (deltaX < 0 && previewIndex < videosLength - 1) {
      onNext();
    } else if (deltaX > 0 && previewIndex > 0) {
      onPrevious();
    }
  };

  const overlayButtonClass =
    "w-10 h-10 rounded-full bg-black/70 items-center justify-center";

  return (
    <View
      className="flex-1 bg-black"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <StatusBar hidden />

      {/* VIDEO */}
      <View className="flex-1 items-center justify-center bg-neutral-950">
        <VideoView
          player={player}
          style={{
            width,
            height: height * 0.88,
          }}
          contentFit="contain"
          nativeControls={false}
          allowsFullscreen={false}
          allowsPictureInPicture={false}
        />

        {/* LOADING */}
        {videoLoading && (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator size="large" color="white" />
          </View>
        )}

        {/* TAP TO SHOW CONTROLS */}
        <Pressable
          onPress={showVideoControls}
          className="absolute inset-0"
        />

        {/* TOP CONTROLS */}
        {showOverlay && (
          <View className="absolute top-4 left-3 right-3 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={toggleMute}
                className={overlayButtonClass}
              >
                <Ionicons
                  name={isMuted || volume === 0 ? "volume-mute" : "volume-high"}
                  size={21}
                  color="white"
                />
              </Pressable>

              <View className="w-24">
                <Slider
                  minimumValue={0}
                  maximumValue={1}
                  step={0.01}
                  value={isMuted ? 0 : volume}
                  onValueChange={changeVolume}
                  minimumTrackTintColor="white"
                  maximumTrackTintColor="#777"
                  thumbTintColor="white"
                />
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={() => setShowSpeed((prev) => !prev)}
                className={overlayButtonClass}
              >
                <Ionicons name="speedometer-outline" size={21} color="white" />
              </Pressable>

              <Pressable
                onPress={onClose}
                className={overlayButtonClass}
              >
                <Ionicons name="close" size={25} color="white" />
              </Pressable>
            </View>
          </View>
        )}

        {/* SPEED OPTIONS */}
        {showOverlay && showSpeed && (
          <View className="absolute top-16 right-3 w-48 rounded-xl bg-black/90 p-3">
            <Text className="text-white text-xs mb-2 text-center">
              Playback speed: {playbackRate}x
            </Text>

            <View className="flex-row flex-wrap justify-center gap-2">
              {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                <Pressable
                  key={speed}
                  onPress={() => changeSpeed(speed)}
                  className={`px-3 py-2 rounded-lg ${
                    playbackRate === speed
                      ? "bg-white"
                      : "bg-neutral-700"
                  }`}
                >
                  <Text
                    className={`text-xs font-semibold ${
                      playbackRate === speed
                        ? "text-black"
                        : "text-white"
                    }`}
                  >
                    {speed}x
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* CENTER PLAY / PAUSE */}
        {showOverlay && (
          <Pressable
            onPress={togglePlay}
            className="absolute self-center top-1/2 w-16 h-16 rounded-full bg-black/70 items-center justify-center"
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={34}
              color="white"
            />
          </Pressable>
        )}

        {/* POST OPTIONS */}
        {showOverlay && (
          <View className="absolute top-4 right-16">
            <PostOptionsId post={post} chats={chats} />
          </View>
        )}

        {/* REACTION / COMMENT / SHARE */}
        <View className="absolute right-1 top-1/2">
          <VideoCommentReactionShare
            {...props}
            post={post}
            chats={chats}
            setOpen={onClose}
          />
        </View>

        {/* BOTTOM PROGRESS */}
        {showOverlay && (
          <View className="absolute bottom-5 left-3 right-3">
            <View className="flex-row items-center gap-2">
              <Text className="text-white text-xs w-11">
                {formatTime(currentTime)}
              </Text>

              <View className="flex-1">
                <Slider
                  minimumValue={0}
                  maximumValue={duration > 0 ? duration : 1}
                  value={
                    duration > 0
                      ? Math.min(currentTime, duration)
                      : 0
                  }
                  disabled={!duration}
                  onSlidingStart={() => setIsSeeking(true)}
                  onValueChange={seekTo}
                  onSlidingComplete={() => {
                    setIsSeeking(false);
                    showVideoControls();
                  }}
                  minimumTrackTintColor="white"
                  maximumTrackTintColor="#777"
                  thumbTintColor="white"
                />
              </View>

              <Text className="text-white text-xs w-11 text-right">
                {formatTime(duration)}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* PREVIOUS / NEXT */}
      {videosLength > 1 && (
        <View className="absolute bottom-20 left-0 right-0 flex-row justify-between px-4">
          <Pressable
            disabled={previewIndex === 0}
            onPress={onPrevious}
            className="w-11 h-11 rounded-full bg-black/70 items-center justify-center"
          >
            <Ionicons
              name="chevron-back"
              size={26}
              color={previewIndex === 0 ? "#666" : "white"}
            />
          </Pressable>

          <Pressable
            disabled={previewIndex === videosLength - 1}
            onPress={onNext}
            className="w-11 h-11 rounded-full bg-black/70 items-center justify-center"
          >
            <Ionicons
              name="chevron-forward"
              size={26}
              color={previewIndex === videosLength - 1 ? "#666" : "white"}
            />
          </Pressable>
        </View>
      )}

      {/* VIDEO COUNTER */}
      {videosLength > 1 && (
        <View className="absolute bottom-5 self-center rounded-full bg-black/70 px-4 py-2">
          <Text className="text-white text-xs">
            {previewIndex + 1} / {videosLength}
          </Text>
        </View>
      )}
    </View>
  );
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function PostVideoPreview(props) {
  const { post, chats } = props;

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);

  const videos = Array.isArray(post?.media)
    ? post.media.filter((media) => media.type === "video")
    : [];

  const currentVideo = videos[previewIndex];

  const openPreview = (index) => {
    setPreviewIndex(index);
    setPreviewOpen(true);
  };

  const closePreview = () => {
    setPreviewOpen(false);
  };

  const goPrevious = () => {
    setPreviewIndex((previous) => Math.max(previous - 1, 0));
  };

  const goNext = () => {
    setPreviewIndex((previous) =>
      Math.min(previous + 1, videos.length - 1)
    );
  };

  if (!videos.length) {
    return null;
  }

  return (
    <>
      {/* VIDEO GALLERY */}
      <View>
        {videos.map((video, index) => (
          <VideoGalleryItem
            key={video.id ?? `${post?.id}-${index}`}
            video={video}
            onPress={() => openPreview(index)}
          />
        ))}
      </View>

      {/* FULLSCREEN PREVIEW */}
      <Modal
        visible={previewOpen && !!currentVideo}
        animationType="fade"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        {currentVideo && (
          <VideoPreviewPlayer
            key={currentVideo.id ?? previewIndex}
            video={currentVideo}
            post={post}
            chats={chats}
            previewIndex={previewIndex}
            videosLength={videos.length}
            onClose={closePreview}
            onPrevious={goPrevious}
            onNext={goNext}
            {...props}
          />
        )}
      </Modal>
    </>
  );
}
