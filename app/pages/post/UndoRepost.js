
import React, { useState } from "react";

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function UndoRepost({ post, setPosts }) {
  const [openUndo, setOpenUndo] = useState(false);
  const [loadingUndo, setLoadingUndo] = useState(false);

  const handleUndo = async () => {
    if (loadingUndo || !post?.original_post_id) return;

    setLoadingUndo(true);

    try {
      await api.delete(
        `/api/posts/${post.original_post_id}/undo-repost`
      );

      // Close menu.
      setOpenUndo(false);

      // Remove repost from feed.
      setPosts((previousPosts) =>
        previousPosts.filter((item) => item.id !== post.id)
      );
    } catch (error) {
      console.error("Undo repost error:", error);

      Alert.alert(
        "Unable to undo repost",
        error.response?.data?.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoadingUndo(false);
    }
  };

  const confirmUndo = () => {
    Alert.alert(
      "Undo repost",
      "Are you sure you want to remove this repost?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Undo Repost",
          style: "destructive",
          onPress: handleUndo,
        },
      ]
    );
  };

  return (
    <View className="relative">
      {/* MENU BUTTON */}
      <Pressable
        onPress={() => setOpenUndo((previous) => !previous)}
        disabled={loadingUndo}
        className="p-2 rounded-full items-center justify-center"
      >
        <Ionicons
          name="ellipsis-vertical"
          size={25}
          color="#6b7280"
        />
      </Pressable>

      {/* UNDO REPOST MENU */}
      {openUndo && (
        <>
          {/* BACKDROP */}
          <Pressable
            className="absolute inset-0 z-40"
            onPress={() => setOpenUndo(false)}
          />

          <View className="absolute top-9 right-0 w-40 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 overflow-hidden">
            <Pressable
              onPress={confirmUndo}
              disabled={loadingUndo}
              className="flex-row items-center justify-center gap-2 py-3 px-3"
            >
              {loadingUndo ? (
                <ActivityIndicator
                  size="small"
                  color="#6b7280"
                />
              ) : (
                <Ionicons
                  name="arrow-undo-outline"
                  size={18}
                  color="#374151"
                />
              )}

              <Text className="text-sm font-semibold text-gray-800 dark:text-white">
                Undo Repost
              </Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}
