
import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
} from "react-native";
import {
  Ionicons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";

import ReelOptions from "./ReelOption";

export default function MyReelModal({
  myReels,
  setReactionUsers,
  setMyMediaIndex,
  currentUser,
  setMyProgress,
  onClose,
  setSelectedMyIndex,
  setShowMyReelReview,
  chats,
  onReelDeleted,
  shares,
  setShares,
  showImagePicker,
  setShowImagePicker,
  messageOpenShare,
  setMessageOpenShare,
  openReport,
  setOpenReport,
}) {
  const [openOptionId, setOpenOptionId] = useState(null);

  const reelItems = useMemo(() => {
    const items = [];

    (myReels || [])
      .slice()
      .sort(
        (a, b) =>
          new Date(a.created_at) - new Date(b.created_at)
      )
      .forEach((reel) => {
        // Standalone text content
        if (
          typeof reel.content === "string" &&
          reel.content.trim()
        ) {
          items.push({
            id: `content-${reel.id}`,
            listId: `content-${reel.id}`,
            type: "content",
            reelId: Number(reel.id),
            mediaId: null,
            content: reel.content,
            description: null,
            url: null,
            created_at: reel.created_at,
            user_reaction: reel.user_reaction ?? null,
            has_viewed: Boolean(reel.has_viewed),
            views_count: reel.views_count ?? 0,
            user: reel.user,
            reel,
          });
        }

        // Media
        if (Array.isArray(reel.media)) {
          reel.media
            .slice()
            .sort(
              (a, b) =>
                Number(a.order || 0) -
                Number(b.order || 0)
            )
            .forEach((media) => {
              items.push({
                id: `media-${reel.id}-${media.id}`,
                listId: `media-${reel.id}-${media.id}`,
                type: media.type,
                reelId: Number(reel.id),
                mediaId: Number(media.id),
                url: media.url,
                path: media.path,
                description: media.description ?? null,
                content: null,
                created_at: reel.created_at,
                user_reaction: media.user_reaction ?? null,
                has_viewed: Boolean(media.has_viewed),
                views_count: media.views_count ?? 0,
                user: reel.user,
                reel,
              });
            });
        }
      });

    return items;
  }, [myReels]);

  const openMyReels = useCallback(
    (itemIndex) => {
      const item = reelItems[itemIndex];

      if (!item) return;

      const reelIndex = (myReels || []).findIndex(
        (reel) =>
          Number(reel.id) === Number(item.reelId)
      );

      if (reelIndex === -1) return;

      setSelectedMyIndex(reelIndex);
      setMyMediaIndex(itemIndex);
      setMyProgress(0);
      setShowMyReelReview(true);
      setReactionUsers(false);
    },
    [
      reelItems,
      myReels,
      setSelectedMyIndex,
      setMyMediaIndex,
      setMyProgress,
      setShowMyReelReview,
      setReactionUsers,
    ]
  );

  const formatCreatedTime = (date) => {
    if (!date) return "";

    const created = new Date(date);

    if (Number.isNaN(created.getTime())) return "";

    const now = new Date();

    const difference = Math.max(
      0,
      now.getTime() - created.getTime()
    );

    const totalSeconds = Math.floor(difference / 1000);

    if (totalSeconds < 60) {
      return `${totalSeconds}s`;
    }

    const totalMinutes = Math.floor(totalSeconds / 60);

    if (totalMinutes < 60) {
      return `${totalMinutes}m`;
    }

    const totalHours = Math.floor(totalMinutes / 60);

    if (totalHours < 24) {
      return `${totalHours}h`;
    }

    const totalDays = Math.floor(totalHours / 24);

    if (totalDays === 1) return "Yesterday";

    if (totalDays < 7) return `${totalDays}d`;

    return created.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
    });
  };

  const renderPreview = (item) => {
    if (item.type === "image" && item.url) {
      return (
        <Image
          source={{ uri: item.url }}
          className="w-full h-full"
          resizeMode="cover"
        />
      );
    }

    if (item.type === "video") {
      return (
        <View className="w-full h-full bg-gray-800 items-center justify-center">
          <MaterialCommunityIcons
            name="video"
            size={22}
            color="#ffffff"
          />
          <View className="absolute inset-0 items-center justify-center bg-black/20">
            <Ionicons
              name="play"
              size={16}
              color="#ffffff"
            />
          </View>
        </View>
      );
    }

    if (item.type === "content") {
      return (
        <View className="w-full h-full bg-purple-700 items-center justify-center p-1">
          <Text
            numberOfLines={4}
            className="text-white text-center text-[9px] leading-3"
          >
            {item.content}
          </Text>
        </View>
      );
    }

    return (
      <View className="w-full h-full bg-gray-800 items-center justify-center">
        <Ionicons
          name="image-outline"
          size={20}
          color="#ffffff"
        />
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      {/* Header */}
      <View className="h-16 shrink-0 border-b border-gray-200 dark:border-gray-800 flex-row items-center px-4 gap-4 bg-white dark:bg-gray-900">
        <Pressable
          onPress={onClose}
          className="w-10 h-10 rounded-full items-center justify-center active:bg-gray-100 dark:active:bg-gray-800"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color="#9ca3af"
          />
        </Pressable>

        <View className="flex-1">
          <Text className="font-semibold text-lg text-gray-900 dark:text-white">
            My status
          </Text>

          <Text className="text-xs text-gray-500 dark:text-gray-400">
            {(myReels || []).length}{" "}
            {(myReels || []).length === 1
              ? "status"
              : "statuses"}
          </Text>
        </View>
      </View>

      {/* Status list */}
      <ScrollView
        className="flex-1 bg-white dark:bg-gray-950"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        {reelItems.length === 0 ? (
          <View className="flex-1 items-center justify-center px-5 py-10">
            <View className="w-20 h-20 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center mb-4">
              <Text className="text-2xl font-bold text-gray-700 dark:text-white">
                {currentUser?.initial || "?"}
              </Text>
            </View>

            <Text className="font-semibold text-gray-900 dark:text-white">
              No status updates
            </Text>

            <Text className="text-sm mt-1 text-center text-gray-500 dark:text-gray-400">
              Your status updates will appear here.
            </Text>
          </View>
        ) : (
          <View className="w-full max-w-2xl self-center">
            {reelItems.map((item, index) => {
              const optionId =
                `${item.type}-${item.reelId}-${item.mediaId ?? "content"}`;

              return (
                <View
                  key={optionId}
                  className="w-full flex-row items-center gap-2 px-3 py-3 border-b border-green-900/40"
                >
                  {/* Clickable status area */}
                  <Pressable
                    onPress={() => openMyReels(index)}
                    className="flex-1 min-w-0 flex-row items-center gap-3"
                  >
                    {/* Preview */}
                    <View className="w-12 h-12 rounded-full overflow-hidden bg-gray-800 shrink-0">
                      {renderPreview(item)}
                    </View>

                    {/* Status details */}
                    <View className="flex-1 min-w-0">
                      <View className="flex-row items-center gap-2">
                        {item.user_reaction && (
                          <Ionicons
                            name="heart"
                            size={17}
                            color="#22c55e"
                          />
                        )}
                      </View>

                      <View className="flex-row items-center gap-2 mt-1">
                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                          {formatCreatedTime(item.created_at)}
                        </Text>

                        <Text className="text-gray-500">•</Text>

                        <Ionicons
                          name="eye-outline"
                          size={15}
                          color="#9ca3af"
                        />

                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                          {item.views_count || 0}
                        </Text>
                      </View>

                      {item.type === "content" &&
                        item.content?.trim() && (
                          <Text
                            numberOfLines={1}
                            className="mt-1 text-xs text-gray-700 dark:text-gray-300"
                          >
                            {item.content}
                          </Text>
                        )}

                      {item.type !== "content" &&
                        item.description?.content && (
                          <Text
                            numberOfLines={1}
                            className="mt-1 text-xs text-gray-700 dark:text-gray-300"
                          >
                            {item.description.content}
                          </Text>
                        )}
                    </View>
                  </Pressable>

                  {/* Reel options */}
                  <View className="shrink-0">
                    <ReelOptions
                      post={item.reel}
                      currentItem={item}
                      selectedPostId={item.reelId}
                      selectedMediaId={item.mediaId}
                      selectedType={item.type}
                      chats={chats}
                      onReelDeleted={onReelDeleted}
                      open={openOptionId === optionId}
                      setOpen={(value) => {
                        setOpenOptionId(
                          value ? optionId : null
                        );
                      }}
                      showImagePicker={showImagePicker}
                      setShowImagePicker={setShowImagePicker}
                      messageOpenShare={messageOpenShare}
                      setMessageOpenShare={setMessageOpenShare}
                      openReport={openReport}
                      setOpenReport={setOpenReport}
                      shares={shares}
                      setShares={setShares}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Privacy footer */}
      {(myReels || []).length > 0 && (
        <View className="shrink-0 py-6 px-6 items-center bg-white dark:bg-gray-900">
          <View className="flex-row justify-center items-center gap-1 mb-1">
            <Ionicons
              name="lock-closed-outline"
              size={13}
              color="#9ca3af"
            />

            <Text className="text-xs text-gray-600 dark:text-gray-300">
              Your statuses are
            </Text>

            <Text className="text-xs text-green-500 font-semibold">
              end-to-end encrypted
            </Text>
          </View>

          <Text className="text-xs text-gray-500 dark:text-gray-400">
            They will disappear after 24 hours.
          </Text>
        </View>
      )}
    </View>
  );
}
