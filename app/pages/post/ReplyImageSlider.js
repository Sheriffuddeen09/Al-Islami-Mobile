
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import PostOptions from "./PostOption";
import PostOptionsId from "./PostOptionId";

export default function ReplyImageSlider({
  images = [],
  post,
  chats,
  showOverlay,
  showMore,
  text,
  shortText,
  hasLongText,
  showReactions,
  setShowReactions,
  handleCommentPop,
  setShowMore,
  reactionList = [],
  reactionLoading,
  toggleReaction,
  setShowEmoji,
  total,
  myReaction,
  setShares,
  setShowOverlay,
  getColor,
  getInitial,
  onOpenProfile,
}) {
  const { width: screenWidth, height: screenHeight } =
    useWindowDimensions();

  const [index, setIndex] = useState(0);

  const startX = useRef(0);
  const endX = useRef(0);
  const mouseTimerRef = useRef(null);

  const imageList = Array.isArray(images) ? images : [];

  const currentImage = imageList[index];

  const imageSource =
    typeof currentImage === "string"
      ? { uri: currentImage }
      : currentImage?.url
        ? { uri: currentImage.url }
        : currentImage;

  const next = useCallback(() => {
    setIndex((current) => (current + 1) % imageList.length);
  }, [imageList.length]);

  const prev = useCallback(() => {
    setIndex(
      (current) =>
        (current - 1 + imageList.length) % imageList.length
    );
  }, [imageList.length]);

  // Reset index when the image collection changes.
  useEffect(() => {
    setIndex(0);
  }, [imageList.length, post?.id]);

  // Show overlay while the user interacts with the image.
  const handleInteraction = useCallback(() => {
    setShowOverlay?.(true);

    if (mouseTimerRef.current) {
      clearTimeout(mouseTimerRef.current);
    }

    mouseTimerRef.current = setTimeout(() => {
      setShowOverlay?.(false);
    }, 3000);
  }, [setShowOverlay]);

  useEffect(() => {
    return () => {
      if (mouseTimerRef.current) {
        clearTimeout(mouseTimerRef.current);
      }
    };
  }, []);

  // Swipe navigation.
  const handleTouchStart = (event) => {
    startX.current = event.nativeEvent.pageX;
    endX.current = event.nativeEvent.pageX;
    handleInteraction();
  };

  const handleTouchMove = (event) => {
    endX.current = event.nativeEvent.pageX;
  };

  const handleTouchEnd = () => {
    const difference = startX.current - endX.current;

    if (Math.abs(difference) > 50 && imageList.length > 1) {
      if (difference > 0) {
        next();
      } else {
        prev();
      }
    }
  };

  const formatPostTime = (date) => {
    if (!date) return "";

    const created = new Date(date);

    if (Number.isNaN(created.getTime())) return "";

    const diffMs = Math.max(0, Date.now() - created.getTime());
    const diffSeconds = Math.floor(diffMs / 1000);

    if (diffSeconds < 60) {
      return `${diffSeconds} sec${diffSeconds === 1 ? "" : "s"}`;
    }

    const diffMinutes = Math.floor(diffSeconds / 60);

    if (diffMinutes < 60) {
      return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"}`;
    }

    const diffHours = Math.floor(diffMinutes / 60);

    if (diffHours < 24) {
      return `${diffHours} hour${diffHours === 1 ? "" : "s"}`;
    }

    const diffDays = Math.floor(diffHours / 24);

    return `${diffDays} day${diffDays === 1 ? "" : "s"}`;
  };

  if (!imageList.length) return null;

  const openProfile = () => {
    if (post?.user?.id) {
      onOpenProfile?.(post.user.id);
    }
  };

  const stopPropagation = (event) => {
    event.stopPropagation?.();
  };

  return (
    <View
      className="relative w-full h-full items-center justify-center bg-black overflow-hidden"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* IMAGE */}
      <Image
        source={imageSource}
        resizeMode="contain"
        className="w-full h-full"
        style={{
          maxWidth: screenWidth,
          maxHeight: screenHeight,
        }}
        onError={() => {
          console.warn("Unable to load post image:", currentImage);
        }}
      />

      {/* IMAGE NAVIGATION */}
      {imageList.length > 1 && (
        <>
          {/* PREVIOUS */}
          <Pressable
            onPress={(event) => {
              stopPropagation(event);
              prev();
              handleInteraction();
            }}
            className="absolute left-3 top-1/2 -mt-5 z-40 w-10 h-10 rounded-full bg-black/50 border border-white items-center justify-center"
          >
            <Ionicons
              name="chevron-back"
              size={25}
              color="white"
            />
          </Pressable>

          {/* NEXT */}
          <Pressable
            onPress={(event) => {
              stopPropagation(event);
              next();
              handleInteraction();
            }}
            className="absolute right-3 top-1/2 -mt-5 z-40 w-10 h-10 rounded-full bg-black/50 border border-white items-center justify-center"
          >
            <Ionicons
              name="chevron-forward"
              size={25}
              color="white"
            />
          </Pressable>

          {/* COUNTER AND POST OPTIONS */}
          <View className="absolute top-4 right-4 z-50 flex-row items-center gap-5">
            <View className="bg-white rounded-full px-3 py-2">
              <Text className="text-black text-xs font-bold">
                {index + 1} / {imageList.length}
              </Text>
            </View>

            <View className="bg-white rounded-full p-1">
              <PostOptions post={post} chats={chats} />
            </View>
          </View>
        </>
      )}

      {/* POST CAPTION OVERLAY */}
      {post?.content && showOverlay && (
        <View className="absolute bottom-16 left-3 right-3 z-[70]">
          <View className="flex-row items-start gap-3">
            {/* USER AVATAR */}
            <Pressable
              onPress={openProfile}
              className={`w-9 h-9 shrink-0 rounded-full bg-blue-700 items-center justify-center border border-white/20 ${
                getColor?.(post.user?.name) || ""
              }`}
            >
              <Text className="text-white text-lg font-bold">
                {getInitial?.(post?.user?.first_name)}
              </Text>
            </Pressable>

            <View className="flex-1 min-w-0">
              {/* USER NAME */}
              <Pressable onPress={openProfile}>
                <Text className="text-white font-bold text-xs mb-1">
                  {post?.user?.first_name || "Unknown User"}{" "}
                  {post?.user?.last_name || ""}
                </Text>
              </Pressable>

              {/* POST TIME */}
              <Text className="text-white text-xs mb-2">
                {formatPostTime(post?.created_at)}
              </Text>

              {/* CAPTION */}
              <View className="rounded-xl bg-black/40 px-3 py-2 max-h-56">
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator
                >
                  <Text className="text-white text-xs leading-5">
                    {showMore ? text : shortText}

                    {hasLongText && (
                      <Text
                        onPress={(event) => {
                          event.stopPropagation?.();
                          setShowMore?.((previous) => !previous);
                        }}
                        className="font-bold underline text-white"
                      >
                        {showMore ? " See less" : " See more"}
                      </Text>
                    )}
                  </Text>
                </ScrollView>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* RIGHT ACTION BAR */}
      <View className="absolute right-2 top-1/2 z-[100] items-center gap-4">
        {/* REACTIONS */}
        <View className="items-center">
          {/* REACTION PICKER */}
          {showReactions && (
            <View className="absolute right-12 top-0 bg-white rounded-full shadow-xl px-3 py-2 flex-row items-center gap-2 z-50">
              {reactionList.map((emoji) => (
                <Pressable
                  key={emoji}
                  disabled={reactionLoading}
                  onPress={(event) => {
                    stopPropagation(event);

                    if (!reactionLoading) {
                      toggleReaction?.(emoji);
                      setShowReactions?.(false);
                    }
                  }}
                >
                  <Text
                    className={`text-xl ${
                      reactionLoading ? "opacity-40" : ""
                    }`}
                  >
                    {emoji}
                  </Text>
                </Pressable>
              ))}

              {/* MORE EMOJIS */}
              <Pressable
                onPress={(event) => {
                  stopPropagation(event);
                  setShowReactions?.(false);
                  setShowEmoji?.(true);
                }}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Text className="text-xl font-bold text-gray-700">
                  +
                </Text>
              </Pressable>
            </View>
          )}

          {/* REACTION COUNT */}
          {total > 0 && (
            <Text className="text-white text-xs text-center mb-1">
              {total}
            </Text>
          )}

          {/* LIKE BUTTON */}
          <Pressable
            onPress={(event) => {
              stopPropagation(event);
              setShowReactions?.((previous) => !previous);
              handleInteraction();
            }}
            className={`w-10 h-10 rounded-full items-center justify-center border ${
              myReaction
                ? "bg-blue-600 border-blue-400"
                : "bg-black/30 border-gray-500"
            }`}
          >
            <Ionicons
              name="thumbs-up-outline"
              size={19}
              color="white"
            />
          </Pressable>

          {myReaction && (
            <Text className="text-white text-xs mt-1">
              {myReaction}
            </Text>
          )}
        </View>

        {/* COMMENT */}
        <Pressable
          onPress={(event) => {
            stopPropagation(event);
            handleCommentPop?.();
          }}
          className="w-10 h-10 rounded-full bg-black/30 border border-gray-500 items-center justify-center"
        >
          <Ionicons
            name="chatbubble-outline"
            size={19}
            color="white"
          />
        </Pressable>

        {/* SHARE */}
        <Pressable
          onPress={(event) => {
            stopPropagation(event);
            setShares?.((previous) => !previous);
          }}
          className="w-10 h-10 rounded-full bg-black/30 border border-gray-500 items-center justify-center"
        >
          <Ionicons
            name="share-social-outline"
            size={19}
            color="white"
          />
        </Pressable>

        {/* POST OPTIONS */}
        <View className="w-10 h-10 rounded-full bg-black/30 border border-gray-500 items-center justify-center overflow-hidden">
          <PostOptionsId post={post} />
        </View>
      </View>
    </View>
  );
}
