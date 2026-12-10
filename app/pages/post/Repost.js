
import React, { useState } from "react";

import {
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export function Repost({ post, setPosts, onClose }) {
  const [showModal, setShowModal] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [loading, setLoading] = useState(false);

  const openModal = () => {
    if (loading) return;

    setShowModal(true);
    onClose?.();
  };

  const closeModal = () => {
    if (loading) return;
    setShowModal(false);
  };

  const handleRepost = async () => {
    if (loading || !post?.id) return;

    setLoading(true);

    try {
      const res = await api.post(
        `/api/posts/${post.id}/repost`,
        {
          visibility,
        }
      );

      const repost = res.data.repost;

      if (repost) {
        setPosts?.((previousPosts) => [
          repost,
          ...previousPosts.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  shares_count:
                    Number(item.shares_count || 0) + 1,
                }
              : item
          ),
        ]);
      }

      setShowModal(false);

      Alert.alert(
        "Success",
        "Reposted successfully!"
      );
    } catch (error) {
      console.error("Repost error:", error);

      const message =
        error.response?.data?.message ||
        "Something went wrong";

      Alert.alert("Repost failed", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      {/* REPOST BUTTON */}
      <Pressable
        onPress={openModal}
        disabled={loading}
        className={`items-center justify-center gap-2 p-2 ${
          loading ? "opacity-50" : ""
        }`}
      >
        <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
          <Ionicons
            name="repeat-outline"
            size={25}
            color="#2563eb"
          />
        </View>

        <Text className="text-sm font-semibold text-gray-800 dark:text-white">
          Repost
        </Text>
      </Pressable>

      {/* REPOST VISIBILITY MODAL */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          {/* BACKDROP */}
          <Pressable
            className="absolute inset-0"
            onPress={closeModal}
            disabled={loading}
          />

          {/* MODAL CONTENT */}
          <View className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-xl">
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-5">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Who can see your post?
              </Text>

              <Pressable
                onPress={closeModal}
                disabled={loading}
                className="p-1"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#9ca3af"
                />
              </Pressable>
            </View>

            {/* PUBLIC OPTION */}
            <Pressable
              onPress={() => setVisibility("public")}
              disabled={loading}
              className="flex-row items-center gap-3 py-3"
            >
              <Ionicons
                name={
                  visibility === "public"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={22}
                color={
                  visibility === "public"
                    ? "#2563eb"
                    : "#9ca3af"
                }
              />

              <View className="flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Public
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Everyone can see this post
                </Text>
              </View>
            </Pressable>

            {/* FRIENDS OPTION */}
            <Pressable
              onPress={() => setVisibility("friends")}
              disabled={loading}
              className="flex-row items-center gap-3 py-3"
            >
              <Ionicons
                name={
                  visibility === "friends"
                    ? "radio-button-on"
                    : "radio-button-off"
                }
                size={22}
                color={
                  visibility === "friends"
                    ? "#2563eb"
                    : "#9ca3af"
                }
              />

              <View className="flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Friends
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Only accepted friends
                </Text>
              </View>
            </Pressable>

            {/* ACTION BUTTONS */}
            <View className="flex-row justify-end gap-3 mt-6">
              <Pressable
                onPress={closeModal}
                disabled={loading}
                className="px-4 py-3 rounded-lg bg-gray-200 dark:bg-gray-700"
              >
                <Text className="font-semibold text-gray-800 dark:text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleRepost}
                disabled={loading}
                className={`px-5 py-3 rounded-lg bg-green-600 flex-row items-center justify-center ${
                  loading ? "opacity-70" : ""
                }`}
              >
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />
                ) : (
                  <Text className="font-semibold text-white">
                    Repost
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
