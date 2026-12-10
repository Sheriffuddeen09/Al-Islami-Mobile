
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";
import PostCommentItem from "./PostCommentItem";
import { useAuth } from "../../layout/AuthProvider";

export default function PostComment({
  post,
  postId,
  postComments,
  setPostComments,
  image,
  commentsByPost,
  setCommentsByPost,
  commentsMetaByPost,
  setCommentsMetaByPost,
  commentLoading,
  setCommentLoading,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [loadingReplies, setLoadingReplies] = useState({});
  const [isDeleting, setIsDeleting] = useState(false);

  const { authUser, user } = useAuth();

  const commentRequestRef = useRef(false);
  const moreCommentsRequestRef = useRef(false);
  const scrollViewRef = useRef(null);

  // --------------------------------------------------
  // Find a comment anywhere in the nested comment tree
  // --------------------------------------------------

  const findCommentNode = useCallback((items, id) => {
    for (const item of items || []) {
      if (item.id === id) return item;

      const found = findCommentNode(item.replies || [], id);

      if (found) return found;
    }

    return null;
  }, []);

  // --------------------------------------------------
  // Update a comment anywhere in the nested tree
  // --------------------------------------------------

  const updateCommentNode = useCallback((items, id, updater) => {
    return (items || []).map((item) => {
      if (item.id === id) {
        return updater(item);
      }

      if (item.replies?.length) {
        return {
          ...item,
          replies: updateCommentNode(
            item.replies,
            id,
            updater
          ),
        };
      }

      return item;
    });
  }, []);

  // --------------------------------------------------
  // Update visible comments and cache together
  // --------------------------------------------------

  const updateCommentsAndCache = useCallback((updater) => {
    setPostComments((prev) => {
      const updated = updater(prev);

      setCommentsByPost((cache) => ({
        ...cache,
        [postId]: updated,
      }));

      return updated;
    });
  }, [postId, setPostComments, setCommentsByPost]);

  // --------------------------------------------------
  // Load replies
  // --------------------------------------------------

  const loadReplies = async (commentId) => {
    const target = findCommentNode(postComments, commentId);

    if (
      !target ||
      target.replies_loaded ||
      target.replies_loading
    ) {
      return;
    }

    updateCommentsAndCache((prev) =>
      updateCommentNode(prev, commentId, (item) => ({
        ...item,
        replies_loading: true,
      }))
    );

    try {
      const res = await api.get(
        `/api/posts/${postId}/comments?parent_id=${commentId}&page=1`
      );

      const data = res.data;

      updateCommentsAndCache((prev) =>
        updateCommentNode(prev, commentId, (item) => ({
          ...item,
          replies: data.replies || [],
          replies_loaded: true,
          replies_loading: false,
          replies_current_page: data.current_page,
          replies_last_page: data.last_page,
          replies_has_more: data.has_more,
          replies_count: data.total,
        }))
      );
    } catch (err) {
      console.error("Failed to load replies:", err);

      updateCommentsAndCache((prev) =>
        updateCommentNode(prev, commentId, (item) => ({
          ...item,
          replies_loading: false,
        }))
      );
    }
  };

  // --------------------------------------------------
  // Load more replies
  // --------------------------------------------------

  const loadMoreReplies = async (commentId) => {
    const target = findCommentNode(postComments, commentId);

    if (
      !target ||
      !target.replies_has_more ||
      loadingReplies?.[commentId]
    ) {
      return;
    }

    setLoadingReplies((prev) => ({
      ...prev,
      [commentId]: true,
    }));

    try {
      const nextPage =
        (target.replies_current_page || 1) + 1;

      const res = await api.get(
        `/api/posts/${postId}/comments?parent_id=${commentId}&page=${nextPage}`
      );

      const data = res.data;

      updateCommentsAndCache((prev) =>
        updateCommentNode(prev, commentId, (item) => {
          const existingIds = new Set(
            (item.replies || []).map((reply) => reply.id)
          );

          const newReplies = (data.replies || []).filter(
            (reply) => !existingIds.has(reply.id)
          );

          return {
            ...item,
            replies: [
              ...(item.replies || []),
              ...newReplies,
            ],
            replies_current_page: data.current_page,
            replies_has_more: data.has_more,
            replies_loaded: true,
          };
        })
      );
    } catch (err) {
      console.error("Failed to load more replies:", err);
    } finally {
      setLoadingReplies((prev) => ({
        ...prev,
        [commentId]: false,
      }));
    }
  };

  // --------------------------------------------------
  // Fetch initial comments
  // --------------------------------------------------

  const fetchComments = async () => {
    if (!postId || commentRequestRef.current) return;

    // Reuse previously loaded comments.
    if (
      Object.prototype.hasOwnProperty.call(
        commentsByPost || {},
        postId
      )
    ) {
      setPostComments(commentsByPost[postId]);
      return;
    }

    commentRequestRef.current = true;
    setCommentLoading(true);

    try {
      const res = await api.get(
        `/api/posts/${postId}/comments?page=1`
      );

      const comments = (res.data.comments || []).map(
        (comment) => ({
          ...comment,
          replies: comment.replies || [],
          replies_loaded: true,
          replies_current_page: 1,
          replies_has_more:
            comment.replies_count >
            (comment.replies?.length || 0),
          replies_loading: false,
        })
      );

      setPostComments(comments);

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: comments,
      }));

      setCommentsMetaByPost((prev) => ({
        ...prev,
        [postId]: {
          currentPage: res.data.current_page,
          lastPage: res.data.last_page,
          hasMore: res.data.has_more,
          total: res.data.total,
        },
      }));
    } catch (err) {
      console.error("Failed to fetch comments:", err);
    } finally {
      commentRequestRef.current = false;
      setCommentLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [postId]);

  // --------------------------------------------------
  // Load more top-level comments
  // --------------------------------------------------

  const loadMoreComments = async () => {
    const meta = commentsMetaByPost?.[postId];

    if (
      !meta?.hasMore ||
      loadingMoreComments ||
      moreCommentsRequestRef.current
    ) {
      return;
    }

    moreCommentsRequestRef.current = true;
    setLoadingMoreComments(true);

    try {
      const nextPage = meta.currentPage + 1;

      const res = await api.get(
        `/api/posts/${postId}/comments?page=${nextPage}`
      );

      const newComments = res.data.comments || [];

      setPostComments((prev) => {
        const existingIds = new Set(
          prev.map((comment) => comment.id)
        );

        return [
          ...prev,
          ...newComments.filter(
            (comment) => !existingIds.has(comment.id)
          ),
        ];
      });

      setCommentsByPost((prev) => {
        const existing = prev[postId] || [];

        const existingIds = new Set(
          existing.map((comment) => comment.id)
        );

        return {
          ...prev,
          [postId]: [
            ...existing,
            ...newComments.filter(
              (comment) => !existingIds.has(comment.id)
            ),
          ],
        };
      });

      setCommentsMetaByPost((prev) => ({
        ...prev,
        [postId]: {
          currentPage: res.data.current_page,
          lastPage: res.data.last_page,
          hasMore: res.data.has_more,
          total: res.data.total,
        },
      }));
    } catch (err) {
      console.error("Failed to load more comments:", err);
    } finally {
      moreCommentsRequestRef.current = false;
      setLoadingMoreComments(false);
    }
  };

  // --------------------------------------------------
  // Native ScrollView pagination
  // --------------------------------------------------

  const handleScroll = ({ nativeEvent }) => {
    const {
      layoutMeasurement,
      contentOffset,
      contentSize,
    } = nativeEvent;

    const distanceFromBottom =
      contentSize.height -
      (layoutMeasurement.height + contentOffset.y);

    // Load the next page when the user is near the bottom.
    if (distanceFromBottom < 120) {
      loadMoreComments();
    }
  };

  // --------------------------------------------------
  // Update comment tree
  // --------------------------------------------------

  const updateCommentTree = (items, updatedComment) => {
    return (items || []).map((comment) => {
      if (comment.id === updatedComment.id) {
        return {
          ...comment,
          ...updatedComment,
        };
      }

      if (comment.replies?.length) {
        return {
          ...comment,
          replies: updateCommentTree(
            comment.replies,
            updatedComment
          ),
        };
      }

      return comment;
    });
  };

  // --------------------------------------------------
  // Delete top-level comment
  // --------------------------------------------------

  const handleDelete = async (commentId) => {
    try {
      await api.delete(
        `/api/posts/${commentId}/comment`
      );

      setPostComments((prev) =>
        prev.filter((comment) => comment.id !== commentId)
      );

      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter(
          (comment) => comment.id !== commentId
        ),
      }));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  // --------------------------------------------------
  // Add reply
  // --------------------------------------------------

  const handleReplyAdded = async (
    parentId,
    text = null,
    image = null,
    emoji = null,
    video = null,
    replyTo = null
  ) => {
    const replyBody = text?.trim() || emoji || "";

    const tempId = `temp-reply-${Date.now()}`;

    const currentUser = authUser ?? user;

    // React Native media objects use uri rather than File.
    const imagePreview =
      image?.uri || null;

    const videoPreview =
      video?.uri || null;

    const optimisticReply = {
      id: tempId,
      body: replyBody,
      parent_id: parentId,
      post_id: postId,
      user_id: currentUser?.id,

      user: {
        id: currentUser?.id,
        first_name: currentUser?.first_name || "",
        last_name: currentUser?.last_name || "",
        image: currentUser?.image || null,
      },

      reactions: [],
      replies: [],
      created_at: new Date().toISOString(),

      is_pending: true,
      is_optimistic: true,

      image_preview: imagePreview,
      video_preview: videoPreview,
    };

    // Insert the optimistic reply immediately.
    updateCommentsAndCache((prev) =>
      prev.map((comment) =>
        comment.id === parentId
          ? {
              ...comment,
              replies: [
                optimisticReply,
                ...(comment.replies || []),
              ],
              latest_reply: optimisticReply,
              replies_count:
                (comment.replies_count || 0) + 1,
            }
          : comment
      )
    );

    try {
      const formData = new FormData();

      formData.append("parent_id", String(parentId));

      if (replyBody) {
        formData.append("body", replyBody);
      }

      if (image?.uri) {
        formData.append("image", {
          uri: image.uri,
          name: image.fileName || `reply-image-${Date.now()}.jpg`,
          type: image.mimeType || "image/jpeg",
        });
      }

      if (video?.uri) {
        formData.append("video", {
          uri: video.uri,
          name: video.fileName || `reply-video-${Date.now()}.mp4`,
          type: video.mimeType || "video/mp4",
        });
      }

      if (replyTo) {
        formData.append(
          "reply_to",
          String(
            typeof replyTo === "object"
              ? replyTo.id
              : replyTo
          )
        );
      }

      const res = await api.post(
        `/api/posts/${postId}/comments`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const savedReply = {
        ...res.data.comment,
        user: res.data.comment.user || currentUser,
        reactions: res.data.comment.reactions || [],
        replies: [],
        is_pending: false,
        is_optimistic: false,
      };

      updateCommentsAndCache((prev) =>
        prev.map((comment) =>
          comment.id === parentId
            ? {
                ...comment,
                replies: (comment.replies || []).map(
                  (reply) =>
                    reply.id === tempId
                      ? savedReply
                      : reply
                ),
                latest_reply:
                  comment.latest_reply?.id === tempId
                    ? savedReply
                    : comment.latest_reply,
              }
            : comment
        )
      );

      return savedReply;
    } catch (error) {
      updateCommentsAndCache((prev) =>
        prev.map((comment) =>
          comment.id === parentId
            ? {
                ...comment,
                replies: (comment.replies || []).filter(
                  (reply) => reply.id !== tempId
                ),
                replies_count: Math.max(
                  0,
                  (comment.replies_count || 1) - 1
                ),
                latest_reply:
                  comment.replies?.find(
                    (reply) => reply.id !== tempId
                  ) || null,
              }
            : comment
        )
      );

      throw error;
    }
  };

  // --------------------------------------------------
  // Delete reply
  // --------------------------------------------------

  const handleDeleteReply = async (replyId) => {
    try {
      setIsDeleting(true);

      await api.delete(
        `/api/posts/${replyId}/comment`
      );

      updateCommentsAndCache((prev) =>
        prev.map((comment) => ({
          ...comment,
          replies: (comment.replies || []).filter(
            (reply) => reply.id !== replyId
          ),
        }))
      );
    } catch (err) {
      console.error("Failed to delete reply:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  // --------------------------------------------------
  // Edit reply
  // --------------------------------------------------

  const handleEditReply = async (replyId, text) => {
    try {
      const res = await api.put(
        `/api/posts/${replyId}/comment`,
        {
          body: text,
        }
      );

      const updatedReply = {
        id: replyId,
        body: res.data.comment.body,
        updated_at: res.data.comment.updated_at,
      };

      updateCommentsAndCache((prev) =>
        prev.map((comment) => ({
          ...comment,
          replies: (comment.replies || []).map(
            (reply) =>
              reply.id === replyId
                ? {
                    ...reply,
                    ...updatedReply,
                  }
                : reply
          ),
        }))
      );

      return true;
    } catch (err) {
      console.error("Failed to edit reply:", err);
      throw err;
    }
  };

  // --------------------------------------------------
  // Loading state
  // --------------------------------------------------

  if (commentLoading) {
    return (
      <View className="h-16 w-full items-center justify-center">
        <ActivityIndicator
          size="small"
          color="#3B82F6"
        />
      </View>
    );
  }

  // --------------------------------------------------
  // Empty comments
  // --------------------------------------------------

  if (!postComments || postComments.length === 0) {
    return (
      <View className="w-full items-center justify-center py-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-gray-100">
          <Ionicons
            name="chatbubble-outline"
            size={21}
            color="#9CA3AF"
          />
        </View>

        <Text className="text-xs font-semibold text-gray-700">
          No comments yet
        </Text>

        <Text className="mt-1 text-[10px] text-gray-500">
          Be the first to comment.
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // Comments list
  // --------------------------------------------------

  return (
    <View className="w-full flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        ref={scrollViewRef}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={300}
        className="max-h-64 px-4 py-2"
      >
        {postComments.map((comment) => (
          <View
            key={comment.id}
            className="mb-4"
          >
            <PostCommentItem
              image={image}
              post={post}
              comment={comment}

              onReplyAdded={handleReplyAdded}
              onDelete={handleDelete}
              updateCommentTree={updateCommentTree}

              postComments={postComments}
              setPostComments={setPostComments}

              handleDeleteReply={handleDeleteReply}
              handleEditReply={handleEditReply}

              isDeleting={isDeleting}
              isEdit={isEditing}
              setIsEdit={setIsEditing}
              setIsDeleting={setIsDeleting}

              onLoadReplies={loadReplies}
              onLoadMoreReplies={loadMoreReplies}
              loadingReplies={loadingReplies}
            />
          </View>
        ))}

        {commentsMetaByPost?.[postId]?.hasMore && (
          <View className="items-center justify-center py-3">
            {loadingMoreComments && (
              <ActivityIndicator
                size="small"
                color="#3B82F6"
              />
            )}
          </View>
        )}

        {!commentsMetaByPost?.[postId]?.hasMore &&
          postComments.length > 0 && (
            <Text className="py-3 text-center text-xs text-gray-400">
              You've reached the end of the comments.
            </Text>
          )}
      </ScrollView>
    </View>
  );
}
