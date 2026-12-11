
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  ActivityIndicator,
  FlatList,
} from "react-native";

import api from "../../Api/axios";
import ImageGridProfileId from "./ImageGridProfileId";

export default function MyImagesIdAdmin({
  route,
  userId,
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
  shareBaseUrl,
}) {
  const id = userId ?? route?.params?.id;

  const [posts, setPosts] = useState([]);
  const [imageLoading, setImageLoading] = useState(false);

  const fetchImages = useCallback(async () => {
    if (!id) {
      setPosts([]);
      return;
    }

    setImageLoading(true);

    try {
      const response = await api.get(
        `/api/users/${id}/posts-single`
      );

      const allPosts = response.data?.posts || [];

      const onlyImages = allPosts.filter((post) =>
        post.media?.some((item) => item.type === "image")
      );

      setPosts(onlyImages);
    } catch (error) {
      console.error("Fetch user images error:", error);
    } finally {
      setImageLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  if (imageLoading) {
    return (
      <View className="flex-1 items-center justify-center py-8">
        <ActivityIndicator
          size="small"
          color="#3B82F6"
        />
      </View>
    );
  }

  if (posts.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-8">
        <Text className="text-center text-gray-600 dark:text-gray-300 font-bold text-sm">
          No Photo to Display
        </Text>
      </View>
    );
  }

  const renderPost = ({ item: post }) => {
    const imageMedia = (post.media || []).filter(
      (mediaItem) => mediaItem.type === "image"
    );

    if (imageMedia.length === 0) return null;

    return (
      <View className="w-full">
        <ImageGridProfileId
          media={imageMedia}
          post={post}
          setPosts={setPosts}
          chats={chats}
          editContent={editContent}
          setEditContent={setEditContent}
          showDeleteModal={showDeleteModal}
          setShowDeleteModal={setShowDeleteModal}
          showEditModal={showEditModal}
          setShowEditModal={setShowEditModal}
          selectedPost={selectedPost}
          setSelectedPost={setSelectedPost}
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
          shareBaseUrl={shareBaseUrl}
        />
      </View>
    );
  };

  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderPost}
      contentContainerClassName="pb-5"
      ItemSeparatorComponent={() => (
        <View className="h-3" />
      )}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={false}
      onRefresh={fetchImages}
      refreshing={imageLoading}
    />
  );
}
