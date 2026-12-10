
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  AppState,
  RefreshControl,
} from "react-native";

import api from "../../Api/axios";
import Library from "./Library";

export default function PostLibrary() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [downloading, setDownLoading] = useState(null);

  const mountedRef = useRef(true);
  const appStateRef = useRef(AppState.currentState);

  const fetchLibrary = useCallback(async (showLoader = false) => {
    if (showLoader && mountedRef.current) {
      setRefreshing(true);
    }

    try {
      const res = await api.get("/api/post/library", {
        withCredentials: true,
      });

      if (mountedRef.current) {
        setPosts(res.data.posts || []);
      }
    } catch (err) {
      console.error("Library fetch failed:", err);
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    fetchLibrary();

    const subscription = AppState.addEventListener(
      "change",
      (nextAppState) => {
        const wasBackgrounded =
          appStateRef.current === "background" ||
          appStateRef.current === "inactive";

        if (wasBackgrounded && nextAppState === "active") {
          fetchLibrary();
        }

        appStateRef.current = nextAppState;
      }
    );

    return () => {
      mountedRef.current = false;
      subscription.remove();
    };
  }, [fetchLibrary]);

  const handleRefresh = useCallback(() => {
    fetchLibrary(true);
  }, [fetchLibrary]);

  const handleRemove = async (postId) => {
    setDeleteLoading(postId);

    try {
      await api.delete(`/api/post/library/${postId}`, {
        withCredentials: true,
      });

      if (mountedRef.current) {
        setPosts((prev) =>
          prev.filter((post) => post.id !== postId)
        );
      }
    } catch (err) {
      console.error("Failed to remove library post:", err);
    } finally {
      if (mountedRef.current) {
        setDeleteLoading(null);
      }
    }
  };

  const renderSkeleton = () => (
    <View className="flex-1">
      <View className="px-4 mb-4">
        <View className="w-36 h-8 rounded-md bg-neutral-200 dark:bg-neutral-800" />
      </View>

      <View className="p-4 flex-row flex-wrap justify-between">
        {Array.from({ length: 6 }).map((_, index) => (
          <View
            key={index}
            className="w-[48%] mb-4 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden"
          >
            <View className="h-44 bg-neutral-200 dark:bg-neutral-800" />

            <View className="p-3">
              <View className="h-4 w-[70%] rounded bg-neutral-200 dark:bg-neutral-800 mb-3" />

              <View className="h-3 w-[90%] rounded bg-neutral-200 dark:bg-neutral-800 mb-2" />

              <View className="h-3 w-[60%] rounded bg-neutral-200 dark:bg-neutral-800 mb-4" />

              <View className="flex-row gap-2">
                <View className="h-8 w-16 rounded bg-neutral-200 dark:bg-neutral-800" />
                <View className="h-8 w-16 rounded bg-neutral-200 dark:bg-neutral-800" />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return renderSkeleton();
  }

  if (!posts.length) {
    return (
      <View className="flex-1 justify-center items-center p-6 border-b-2 border-blue-600">
        <Text className="text-neutral-800 dark:text-white text-2xl font-bold text-center">
          Library is Empty.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <Text className="text-neutral-900 dark:text-white text-xl border-b-2 border-blue-600 pb-2 font-bold px-4">
        Library
      </Text>

      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        contentContainerStyle={{
          padding: 12,
          paddingBottom: 30,
        }}
        columnWrapperStyle={{
          justifyContent: "space-between",
        }}
        renderItem={({ item }) => (
          <View className="w-[48%] mb-4 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden">
            <Library
              post={item}
              handleRemove={handleRemove}
              deleteLoading={deleteLoading}
              downloading={downloading}
              setDownLoading={setDownLoading}
            />
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#2563eb"
            colors={["#2563eb"]}
          />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
