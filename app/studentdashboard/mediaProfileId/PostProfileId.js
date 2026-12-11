
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from "react-native";

import PostProfileCardId from "./PostProfileCardId";
import api from "../../Api/axios";

export default function MyPostsIdAdmin({
  route,
  id: propId,
  navigation,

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

  shareBaseUrl,
}) {
  const id = propId || route?.params?.id;

  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");
  const [postLoading, setPostLoading] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!id) {
      setError("Profile ID is missing.");
      return;
    }

    setPostLoading(true);
    setError("");

    try {
      const res = await api.get(
        `/api/users/${id}/posts-single`
      );

      if (!res.data.status) {
        setError(
          res.data.message || "Unable to load posts."
        );
        setPosts([]);
      } else {
        const formattedPosts = (res.data.posts || []).map(
          (post) => ({
            ...post,
            media: (post.media || []).filter(
              (media) => media && media.url
            ),
          })
        );

        setPosts(formattedPosts);
      }
    } catch (err) {
      console.error("Failed to load profile posts:", err);

      if (err.response?.status === 403) {
        setError("Teacher profile not completed");
      } else {
        setError("Failed to load profile");
      }
    } finally {
      setPostLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const renderPost = ({ item }) => (
    <View className="mb-3">
      <PostProfileCardId
        post={item}
        editable={true}
        chats={chats}
        image={image}
        setImage={setImage}
        commentsByPost={commentsByPost}
        setCommentsByPost={setCommentsByPost}
        video={video}
        setVideo={setVideo}
        postComments={postComments}
        setPostComments={setPostComments}
        loading={loading}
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
        navigation={navigation}
        shareBaseUrl={shareBaseUrl}
      />
    </View>
  );

  if (postLoading && posts.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-10">
        <ActivityIndicator
          size="large"
          color="#3b82f6"
        />
        <Text className="text-gray-500 text-sm mt-3">
          Loading posts...
        </Text>
      </View>
    );
  }

  if (error && posts.length === 0) {
    return (
      <View className="flex-1 items-center justify-center px-5 py-10">
        <Text className="text-red-600 text-center font-medium">
          {error}
        </Text>

        <Text
          onPress={fetchProfile}
          className="text-blue-600 font-semibold mt-3"
        >
          Tap to try again
        </Text>
      </View>
    );
  }

  if (posts.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-10">
        <Text className="text-gray-600 dark:text-gray-300 font-bold text-base text-center">
          No Feed Post to Display
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderPost}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingVertical: 8,
      }}
      refreshControl={
        <RefreshControl
          refreshing={postLoading}
          onRefresh={fetchProfile}
          tintColor="#3b82f6"
          colors={["#3b82f6"]}
        />
      }
      ListFooterComponent={
        postLoading ? (
          <ActivityIndicator
            size="small"
            color="#3b82f6"
            style={{ marginVertical: 15 }}
          />
        ) : null
      }
    />
  );
}
