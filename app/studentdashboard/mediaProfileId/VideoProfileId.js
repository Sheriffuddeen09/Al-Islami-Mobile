
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import api from "../../Api/axios";
import VideoCardProfileId from "./VideoCardProfileId";

export default function MyVideosIdAdmin({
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
  route,
  id: propId,
  navigation,
  shareBaseUrl,
}) {
  const [videoLoading, setVideoLoading] = useState(true);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");

  // Get profile ID from props or React Navigation.
  const id = propId || route?.params?.id;

  const fetchVideos = useCallback(async () => {
    if (!id) {
      setError("User ID is missing.");
      setVideoLoading(false);
      return;
    }

    setVideoLoading(true);
    setError("");

    try {
      const res = await api.get(`/api/users/${id}/posts-single`);

      const onlyVideos = (res.data?.posts || []).filter((post) =>
        post.media?.some((media) => media.type === "video")
      );

      setPosts(onlyVideos);
    } catch (err) {
      console.error("Failed to fetch profile videos:", err);
      setError("Failed to load videos. Please try again.");
    } finally {
      setVideoLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  // Keep the original delete endpoint.
  const handleDelete = async (videoId) => {
    try {
      await api.delete(`/api/posts-single${videoId}`);

      setPosts((prev) => prev.filter((post) => post.id !== videoId));
    } catch (err) {
      console.error("Failed to delete video:", err);
    }
  };

  // Flatten posts into individual video items.
  const videoItems = posts.flatMap((post) =>
    (post.media || [])
      .filter((media) => media.type === "video")
      .map((media) => ({
        ...media,
        parentPost: post,
      }))
  );

  const renderItem = ({ item }) => {
    const post = item.parentPost;

    return (
      <View className="w-full mb-4">
        <VideoCardProfileId
          v={item}
          post={post}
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
          navigation={navigation}
          shareBaseUrl={shareBaseUrl}
        />
      </View>
    );
  };

  if (videoLoading) {
    return (
      <View className="flex-1 items-center justify-center py-8">
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 items-center justify-center px-5 py-8">
        <Text className="text-red-500 text-center mb-4">
          {error}
        </Text>

        <Text
          onPress={fetchVideos}
          className="text-blue-500 font-semibold"
        >
          Try again
        </Text>
      </View>
    );
  }

  if (videoItems.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-10">
        <Text className="text-[var(--text-color)] font-bold text-base">
          No Video to Display
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={videoItems}
      keyExtractor={(item, index) =>
        String(item.id || `${item.parentPost?.id}-${index}`)
      }
      renderItem={renderItem}
      contentContainerStyle={{
        paddingBottom: 40,
        paddingHorizontal: 4,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={videoLoading}
          onRefresh={fetchVideos}
          tintColor="#3B82F6"
        />
      }
    />
  );
}
