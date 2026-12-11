
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
} from "react-native";

import PostProfileCard from "./PostProfileCard";
import api from "../../Api/axios";

export default function MyPosts({
  chats,
  image,
  setImage,
  postComments,
  setPostComments,
  loading,
  setLoading,
  showUsersPopup,
  setShowUsersPopup,
  editContent,
  selectedPost,
  showDeleteModal,
  showEditModal,
  setEditContent,
  setSelectedPost,
  setShowDeleteModal,
  setShowEditModal,
  newComment,
  setNewComment,
  showEmoji,
  setShowEmoji,
  emojiList,
  setEmojiList,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
}) {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");
  const [postLoading, setPostLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    setPostLoading(true);
    setError("");

    try {
      const res = await api.get("/api/posts-single");

      if (!res.data.status) {
        setError(res.data.message || "Failed to load posts");
      } else {
        setPosts(
          (res.data.posts || []).map((post) => ({
            ...post,
            media: (post.media || []).filter(
              (item) => item && item.url
            ),
          }))
        );
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Teacher profile not completed");
      } else {
        setError("Failed to load profile");
      }
    } finally {
      setPostLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (postLoading) {
    return (
      <View className="flex-1 items-center justify-center py-8">
        <ActivityIndicator size="small" color="#3B82F6" />
      </View>
    );
  }

  if (error) {
    return (
      <View className="items-center justify-center px-4 py-6">
        <Text className="text-center text-sm font-medium text-red-600">
          {error}
        </Text>

        <Text
          onPress={fetchProfile}
          className="mt-3 font-semibold text-blue-500"
        >
          Try again
        </Text>
      </View>
    );
  }

  if (posts.length === 0) {
    return (
      <View className="items-center justify-center py-8">
        <Text className="text-center text-base font-bold text-gray-600 dark:text-gray-300">
          No Feed Post to Display
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 20 }}
    >
      <View className="flex flex-col">
        {posts.map((post) => (
          <View key={post.id} className="w-full">
            <PostProfileCard
              post={post}
              editable={true}
              chats={chats}
              image={image}
              setImage={setImage}
              video={video}
              setVideo={setVideo}
              postComments={postComments}
              setPostComments={setPostComments}
              loading={loading}
              commentsByPost={commentsByPost}
              setCommentsByPost={setCommentsByPost}
              setLoading={setLoading}
              showUsersPopup={showUsersPopup}
              setShowUsersPopup={setShowUsersPopup}
              newComment={newComment}
              setNewComment={setNewComment}
              showEmoji={showEmoji}
              setShowEmoji={setShowEmoji}
              emojiList={emojiList}
              setEmojiList={setEmojiList}
              setPosts={setPosts}
              editContent={editContent}
              setEditContent={setEditContent}
              showDeleteModal={showDeleteModal}
              setShowDeleteModal={setShowDeleteModal}
              showEditModal={showEditModal}
              setShowEditModal={setShowEditModal}
              selectedPost={selectedPost}
              setSelectedPost={setSelectedPost}
              setPostLoading={setPostLoading}
              fetchProfile={fetchProfile}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
