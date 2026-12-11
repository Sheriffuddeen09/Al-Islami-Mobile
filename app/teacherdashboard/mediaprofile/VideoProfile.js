
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
} from "react-native";

import api from "../../Api/axios";
import VideoCardProfile from "./VideoCardProfile";

export default function MyVideos({
  chats,
  editContent,
  selectedPost,
  showDeleteModal,
  showEditModal,
  setEditContent,
  setSelectedPost,
  setShowDeleteModal,
  setShowEditModal,
  emojiList,
  setEmojiList,
  newComment,
  postComments,
  setPostComments,
  setLoading,
  showEmoji,
  setShowEmoji,
  loading,
  setNewComment,
  user,
  image,
  setImage,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
}) {
  const [videoLoading, setVideoLoading] = useState(true);
  const [posts, setPosts] = useState([]);

  // Fetch videos
  const fetchVideos = useCallback(async () => {
    try {
      setVideoLoading(true);

      const res = await api.get("/api/posts-single");

      const onlyVideos = (res.data.posts || []).filter((post) =>
        post.media?.some((media) => media.type === "video")
      );

      setPosts(onlyVideos);
    } catch (error) {
      console.error("Failed to fetch videos:", error);
    } finally {
      setVideoLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // Convert posts into individual video items.
  const videoItems = posts.flatMap((post) =>
    (post.media || [])
      .filter((media) => media.type === "video")
      .map((media) => ({
        id: media.id,
        video: media,
        post,
      }))
  );

  const renderVideo = ({ item }) => (
    <View className="w-full overflow-hidden rounded-xl bg-white">
      <VideoCardProfile
        key={item.id}
        v={item.video}
        post={item.post}
        chats={chats}
        editContent={editContent}
        setEditContent={setEditContent}
        showDeleteModal={showDeleteModal}
        setShowDeleteModal={setShowDeleteModal}
        showEditModal={showEditModal}
        setShowEditModal={setShowEditModal}
        selectedPost={selectedPost}
        setSelectedPost={setSelectedPost}
        setPosts={setPosts}
        emojiList={emojiList}
        setEmojiList={setEmojiList}
        setLoading={setLoading}
        postComments={postComments}
        setPostComments={setPostComments}
        commentsByPost={commentsByPost}
        setCommentsByPost={setCommentsByPost}
        showEmoji={showEmoji}
        setShowEmoji={setShowEmoji}
        newComment={newComment}
        setNewComment={setNewComment}
        loading={loading}
        user={user}
        image={image}
        setImage={setImage}
        video={video}
        setVideo={setVideo}
        isVisible={true}
      />
    </View>
  );

  // Loading state
  if (videoLoading) {
    return (
      <View className="my-6 flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  // Empty state
  if (videoItems.length === 0) {
    return (
      <View className="my-8 flex-1 items-center justify-center">
        <Text className="text-center text-sm font-bold text-gray-900">
          No Video to Display
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={videoItems}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderVideo}
      numColumns={1}
      contentContainerStyle={{
        paddingBottom: 40,
        paddingHorizontal: 8,
      }}
      ItemSeparatorComponent={() => (
        <View className="h-4" />
      )}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={false}
    />
  );
}
