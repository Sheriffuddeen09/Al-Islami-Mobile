
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Share,
    Text,
    View,
} from "react-native";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import PostComment from "./PostComment";
import { PostCommentInput } from "./PostCommentInput";
import PostOptionsId from "./PostOptionId";

export default function PostTextPageId({
  image,
  postComments,
  setPostComments,
  showUsersPopup,
  setShowUsersPopup,
  loadingComment,
  showEmoji,
  setShowEmoji,
  emojiList,
  newComment,
  setNewComment,
  setImage,
  post,
  setPost,
  postId,
  chats = [],
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
  routeId,
  onGoBack,
  onOpenProfile,
  shareBaseUrl,
}) {
  const { user: currentUser } = useAuth();

  const [counts, setCounts] = useState({});
  const [myReaction, setMyReaction] = useState(null);
  const [usersPreview, setUsersPreview] = useState([]);
  const [postLoading, setPostLoading] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showCommentPop, setShowCommentPop] = useState(false);
  const [notify, setNotify] = useState({ message: "", type: "" });
  const [reactionLoading, setReactionLoading] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [shares, setShares] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);

  const commentInputRef = useRef(null);
  const notificationTimer = useRef(null);

  const BASE_URL = useMemo(() => {
    return (api.defaults.baseURL || "http://127.0.0.1:8000/api")
      .replace(/\/api\/?$/, "");
  }, []);

  const currentPostId = postId || routeId || post?.id;

  const shareUrl = useMemo(() => {
    if (!post?.id) return "";
    if (post.share_url) return post.share_url;

    const base = (shareBaseUrl || BASE_URL).replace(/\/$/, "");
    return `${base}/post/${post.id}`;
  }, [post?.id, post?.share_url, shareBaseUrl, BASE_URL]);

  const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

  const formatPostTime = (date) => {
    if (!date) return "";

    const created = new Date(date);
    const now = new Date();
    const diffSeconds = Math.floor((now - created) / 1000);

    if (Number.isNaN(diffSeconds)) return "";

    if (diffSeconds < 60) {
      return `${Math.max(0, diffSeconds)} sec${diffSeconds === 1 ? "" : "s"}`;
    }

    const diffMinutes = Math.floor(diffSeconds / 60);

    if (diffMinutes < 60) {
      return `${diffMinutes} min${diffMinutes === 1 ? "" : "s"}`;
    }

    const diffHours = Math.floor(diffMinutes / 60);

    if (diffHours < 24) {
      return `${diffHours} hour${diffHours === 1 ? "" : "s"}`;
    }

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays === 1 ? "" : "s"}`;
  };

  const showNotification = useCallback((message, type = "success") => {
    setNotify({ message, type });

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
    }

    notificationTimer.current = setTimeout(() => {
      setNotify({ message: "", type: "" });
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current);
      }
    };
  }, []);

  // Fetch the post.
  useEffect(() => {
    if (!currentPostId) {
      setPostLoading(false);
      return;
    }

    let active = true;

    const fetchPost = async () => {
      setPostLoading(true);

      try {
        const res = await api.get(`/api/posts/${currentPostId}`);

        if (active) {
          setPost(res.data.post);
        }
      } catch (error) {
        console.error("Unable to load post:", error);
      } finally {
        if (active) setPostLoading(false);
      }
    };

    fetchPost();

    return () => {
      active = false;
    };
  }, [currentPostId, setPost]);

  // Load the post's reactions.
  useEffect(() => {
    if (!post?.id) return;

    let active = true;

    const fetchReactions = async () => {
      try {
        const res = await api.get(`/api/post/${post.id}/reactions`);

        if (!active) return;

        setCounts(res.data.counts || {});
        setUsersPreview(res.data.users?.slice(0, 6) || []);
        setMyReaction(res.data.my_reaction || null);
      } catch (error) {
        console.error("Unable to load reactions:", error);
      }
    };

    fetchReactions();

    return () => {
      active = false;
    };
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;

    setCounts(post.reaction_counts || {});
    setMyReaction(post.my_reaction || null);
    setUsersPreview(post.reacted_users?.slice(0, 6) || []);
  }, [post]);

  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      showNotification("Please log in to react.", "error");
      return;
    }

    if (!post?.id || reactionLoading) return;

    setReactionLoading(true);

    const previousReaction = myReaction;
    const previousCounts = { ...counts };

    try {
      if (previousReaction === emoji) {
        setMyReaction(null);

        setCounts((previous) => {
          const next = { ...previous };
          next[emoji] = Number(next[emoji] || 0) - 1;

          if (next[emoji] <= 0) delete next[emoji];

          return next;
        });

        setUsersPreview((previous) =>
          previous.filter((item) => item.id !== currentUser.id)
        );

        await api.delete(`/api/post/${post.id}/reaction`);
        return;
      }

      setCounts((previous) => {
        const next = { ...previous };

        if (previousReaction) {
          next[previousReaction] =
            Number(next[previousReaction] || 1) - 1;

          if (next[previousReaction] <= 0) {
            delete next[previousReaction];
          }
        }

        next[emoji] = Number(next[emoji] || 0) + 1;
        return next;
      });

      setMyReaction(emoji);

      const res = await api.post(`/api/post/${post.id}/reaction`, {
        emoji,
      });

      if (res?.data?.counts) setCounts(res.data.counts);
      if (res?.data?.users) {
        setUsersPreview(res.data.users.slice(0, 6));
      }
      if (res?.data?.my_reaction) {
        setMyReaction(res.data.my_reaction);
      }
    } catch (error) {
      setCounts(previousCounts);
      setMyReaction(previousReaction);
      showNotification("Reaction error. Please try again.", "error");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  const addReplyToComment = (comments, parentId, reply) => {
    return comments.map((comment) => {
      if (comment.id === parentId) {
        return {
          ...comment,
          replies: [...(comment.replies || []), reply],
        };
      }

      if (comment.replies?.length) {
        return {
          ...comment,
          replies: addReplyToComment(
            comment.replies,
            parentId,
            reply
          ),
        };
      }

      return comment;
    });
  };

  const postComment = async (
    emoji = null,
    imageFile = null,
    parentId = null
  ) => {
    if (!newComment?.trim() && !emoji && !imageFile) return;

    if (!currentPostId) return;

    const formData = new FormData();

    if (emoji) {
      formData.append("body", emoji);
    } else if (newComment?.trim()) {
      formData.append("body", newComment.trim());
    }

    // React Native image-picker assets use uri/name/type,
    // rather than the browser File object.
    if (imageFile) {
      const fileUri = imageFile.uri || imageFile;

      if (typeof fileUri === "string") {
        const fileName =
          imageFile.fileName ||
          imageFile.name ||
          fileUri.split("/").pop() ||
          `comment-${Date.now()}.jpg`;

        const mimeType =
          imageFile.mimeType ||
          imageFile.type ||
          "image/jpeg";

        formData.append("image", {
          uri: fileUri,
          name: fileName,
          type: mimeType,
        });
      }
    }

    try {
      const res = await api.post(
        `/api/posts/${currentPostId}/comments`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setPostComments((previous) =>
        parentId
          ? addReplyToComment(previous, parentId, res.data.comment)
          : [res.data.comment, ...previous]
      );

      setNewComment("");
      setImage(null);
      setShowEmoji(false);
    } catch (error) {
      console.error(
        "Comment submission failed:",
        error.response?.data || error
      );

      showNotification("Unable to send comment.", "error");
    }
  };

  const focusCommentInput = () => {
    setTimeout(() => {
      commentInputRef.current?.focus?.();
    }, 250);
  };

  const handleCommentPop = () => {
    setShowCommentPop((previous) => {
      const next = !previous;

      if (next) {
        focusCommentInput();
      }

      return next;
    });
  };

  const handleShare = async (platform) => {
    if (!shareUrl || !post?.id) return;

    const encodedUrl = encodeURIComponent(shareUrl);

    const shareLinks = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      whatsapp: `https://wa.me/?text=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}`,
    };

    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({ message: shareUrl });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error("Share failed:", error);
      showNotification("Unable to share this post.", "error");
    }
  };

  const shareToChat = async (chatId) => {
    if (!post?.id || !shareUrl) return;

    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
  };

  const handleSendToChats = async () => {
    if (!selectedChats.length || sending) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);
      showNotification("Post shared successfully.");
    } catch (error) {
      console.error("Chat sharing failed:", error);
      showNotification("Unable to share to all selected chats.", "error");
    } finally {
      setSending(false);
    }
  };

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const othersCount = usersPreview.filter(
    (item) => item.id !== currentUser?.id
  ).length;

  const me = usersPreview.find(
    (item) => item.id === currentUser?.id
  );

  const getInitial = (name) => {
    if (!name) return "?";
    return name.trim().charAt(0).toUpperCase();
  };

  const getAvatarUrl = (avatar) => {
    if (!avatar) return null;
    if (avatar.startsWith("http")) return avatar;
    return `${BASE_URL}/storage/${avatar}`;
  };

  const openProfile = (userId) => {
    if (userId && onOpenProfile) {
      onOpenProfile(userId);
    }
  };

  const text = post?.content || "";
  const hasLongText = text.length > 200;
  const shortText = hasLongText
    ? `${text.substring(0, 200)}...`
    : text;

  const questionPage =
    post?.user?.upgrade?.profile_type === "question_page" &&
    post?.user?.upgrade?.status === "approved" &&
    post?.user?.approved_questions?.length > 0;

  const chatUserDetails = (chat) => {
    const chatUser =
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student;

    const firstName = chatUser?.first_name || "";
    const lastName = chatUser?.last_name || "";

    const fullName =
      `${firstName} ${lastName}`.trim() ||
      chatUser?.name ||
      chat.name ||
      "Unknown User";

    const avatar =
      chatUser?.profile_image ||
      chatUser?.profile_picture ||
      chatUser?.avatar ||
      chat.image ||
      null;

    return { fullName, avatar };
  };

  // Loading screen.
  if (postLoading) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center">
        <ActivityIndicator size="large" color="#ffffff" />
        <Text className="text-white/70 text-sm mt-4">
          Loading Text...
        </Text>
      </View>
    );
  }

  // Missing post.
  if (!post) {
    return (
      <View className="flex-1 bg-neutral-950 items-center justify-center px-6">
        <View className="w-16 h-16 rounded-full bg-white/10 items-center justify-center mb-4">
          <Ionicons name="document-text-outline" size={32} color="white" />
        </View>

        <Text className="text-white text-lg font-semibold">
          No Text available
        </Text>

        <Pressable
          onPress={() => {
            if (onGoBack) onGoBack();
          }}
          className="mt-5 px-6 py-3 rounded-full bg-white"
        >
          <Text className="text-black font-semibold">Go back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-black">
      {/* MAIN POST CONTENT */}
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-1 justify-center px-5 py-16">
            {/* TOP BAR */}
            <View className="absolute top-5 left-5 right-5 z-20 flex-row items-center justify-between">
              <Pressable
                onPress={() => onGoBack?.()}
                className="w-10 h-10 rounded-full bg-white items-center justify-center"
              >
                <Ionicons name="close" size={25} color="#111827" />
              </Pressable>

              <Image
                source={require("../../../assets/favicon.png")}
                className="w-10 h-10 rounded-full"
                resizeMode="contain"
              />
            </View>

            {/* POST CARD */}
            <View className="w-full max-w-xl self-center bg-neutral-900 border border-green-500/70 rounded-xl p-4">
              {/* USER */}
              <View className="flex-row items-center mb-5">
                <Pressable
                  onPress={() => openProfile(post.user?.id)}
                  className="w-10 h-10 rounded-full bg-blue-700 items-center justify-center mr-3"
                >
                  <Text className="text-white font-bold text-lg">
                    {getInitial(post.user?.first_name || post.user?.name)}
                  </Text>
                </Pressable>

                <View className="flex-1">
                  <Pressable
                    onPress={() => openProfile(post.user?.id)}
                  >
                    <Text className="text-white font-bold text-sm">
                      {post.user?.first_name || "Unknown User"}{" "}
                      {post.user?.last_name || ""}
                    </Text>
                  </Pressable>

                  <Text className="text-white/70 text-xs mt-1">
                    {formatPostTime(post.created_at)}
                  </Text>
                </View>

                <PostOptionsId
                  post={post}
                  chats={chats}
                />
              </View>

              {/* POST TEXT */}
              {questionPage ? (
                <View className="my-3">
                  {post.user.approved_questions.map((item) => (
                    <View key={item.id} className="mb-5">
                      <Text className="text-white text-sm font-semibold leading-6">
                        {item.question}
                      </Text>

                      <Text className="text-white text-sm leading-6 mt-2">
                        <Text className="font-bold">Answer: </Text>
                        {item.answer}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text className="text-white text-sm font-semibold leading-6 my-3">
                  {text}
                </Text>
              )}

              {/* REACTION AND ACTION COUNTS */}
              <View className="flex-row items-center justify-between border-t border-white/20 pt-4 mt-3">
                <Pressable
                  onPress={() => setShowUsersPopup?.(true)}
                  className="flex-row items-center flex-1"
                >
                  <View className="flex-row mr-2">
                    {Object.keys(counts).map((emoji) => (
                      <Text key={emoji} className="text-base mr-1">
                        {emoji}
                      </Text>
                    ))}
                  </View>

                  {total > 0 && (
                    <Text className="text-white/80 text-xs">
                      {me ? "You" : ""}
                      {me && othersCount > 0 ? " and " : ""}
                      {othersCount > 0
                        ? `${othersCount} other${othersCount > 1 ? "s" : ""}`
                        : ""}
                    </Text>
                  )}
                </Pressable>

                <View className="flex-row items-center gap-4">
                  <View className="flex-row items-center">
                    <Text className="text-white text-xs mr-1">
                      {post.comments_count || 0}
                    </Text>
                    <Ionicons
                      name="chatbubble-outline"
                      size={17}
                      color="white"
                    />
                  </View>

                  <View className="flex-row items-center">
                    <Text className="text-white text-xs mr-1">
                      {post.shares_count || 0}
                    </Text>
                    <Ionicons
                      name="share-social-outline"
                      size={18}
                      color="white"
                    />
                  </View>
                </View>
              </View>

              {/* ACTION BUTTONS */}
              <View className="flex-row items-center justify-around border-t border-white/20 mt-3 pt-3">
                <View className="items-center">
                  {showReactions && (
                    <View className="flex-row items-center bg-white rounded-full px-2 py-2 mb-2">
                      {reactionList.map((emoji) => (
                        <Pressable
                          key={emoji}
                          disabled={reactionLoading}
                          onPress={() => toggleReaction(emoji)}
                          className="px-1"
                        >
                          <Text className="text-xl">{emoji}</Text>
                        </Pressable>
                      ))}

                      <Pressable
                        onPress={() => {
                          setShowReactions(false);
                          setShowEmoji(true);
                        }}
                        className="w-7 h-7 rounded-full bg-gray-200 items-center justify-center ml-1"
                      >
                        <Text className="text-gray-800 font-bold">+</Text>
                      </Pressable>
                    </View>
                  )}

                  <Pressable
                    onPress={onLikeClick}
                    onLongPress={() => setShowReactions(true)}
                    className="flex-row items-center"
                  >
                    <Ionicons
                      name="thumbs-up"
                      size={20}
                      color={myReaction ? "#60A5FA" : "white"}
                    />
                    <Text
                      className={`ml-2 text-sm font-semibold ${
                        myReaction ? "text-blue-400" : "text-white"
                      }`}
                    >
                      Like
                    </Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleCommentPop}
                  className="flex-row items-center"
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={20}
                    color="white"
                  />
                  <Text className="text-white text-sm font-semibold ml-2">
                    Comment
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setShares(true)}
                  className="flex-row items-center"
                >
                  <Ionicons
                    name="share-social-outline"
                    size={20}
                    color="white"
                  />
                  <Text className="text-white text-sm font-semibold ml-2">
                    Share
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </View>

      {/* COMMENT PANEL */}
      <Modal
        visible={showCommentPop}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCommentPop(false)}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-end bg-black/80"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View className="h-[90%] bg-white dark:bg-neutral-950 rounded-t-2xl overflow-hidden">
            {/* COMMENT HEADER */}
            <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200 dark:border-white/10">
              <View className="flex-row items-center flex-1">
                <Pressable
                  onPress={() => openProfile(post.user?.id)}
                  className="w-11 h-11 rounded-full bg-blue-700 items-center justify-center mr-3"
                >
                  <Text className="text-white font-bold text-lg">
                    {getInitial(post.user?.first_name || post.user?.name)}
                  </Text>
                </Pressable>

                <View className="flex-1">
                  <Text className="text-gray-900 dark:text-white font-semibold">
                    {post.user?.first_name || "Unknown"}{" "}
                    {post.user?.last_name || ""}
                  </Text>

                  <Text className="text-gray-500 text-xs">
                    {formatPostTime(post.created_at)}
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center gap-3">
                <PostOptionsId post={post} chats={chats} />

                <Pressable
                  onPress={() => setShowCommentPop(false)}
                  className="w-9 h-9 rounded-full bg-gray-100 dark:bg-neutral-800 items-center justify-center"
                >
                  <Ionicons name="close" size={22} color="#6B7280" />
                </Pressable>
              </View>
            </View>

            {/* POST TEXT */}
            {text ? (
              <View className="px-4 py-3 max-h-36">
                <ScrollView nestedScrollEnabled>
                  <Text className="text-gray-800 dark:text-gray-200 text-sm leading-6">
                    {showMore ? text : shortText}
                  </Text>

                  {hasLongText && (
                    <Pressable
                      onPress={() => setShowMore((previous) => !previous)}
                    >
                      <Text className="text-blue-500 font-semibold text-sm mt-1">
                        {showMore ? "See less" : "See more"}
                      </Text>
                    </Pressable>
                  )}
                </ScrollView>
              </View>
            ) : null}

            {/* REACTION COUNTS */}
            <View className="flex-row items-center justify-between px-4 py-3 border-y border-gray-200 dark:border-white/10">
              <Pressable
                onPress={() => setShowUsersPopup?.(true)}
                className="flex-row items-center flex-1"
              >
                {Object.keys(counts).map((emoji) => (
                  <Text key={emoji} className="mr-1">
                    {emoji}
                  </Text>
                ))}

                {total > 0 && (
                  <Text className="text-gray-600 dark:text-gray-300 text-xs ml-1">
                    {me ? "You" : ""}
                    {me && othersCount > 0 ? " and " : ""}
                    {othersCount > 0 ? `${othersCount} others` : ""}
                  </Text>
                )}
              </Pressable>

              <View className="flex-row items-center gap-3">
                <Text className="text-gray-600 dark:text-gray-300 text-xs">
                  {post.comments_count || 0} comments
                </Text>
                <Text className="text-gray-600 dark:text-gray-300 text-xs">
                  {post.shares_count || 0} shares
                </Text>
              </View>
            </View>

            {/* COMMENT ACTIONS */}
            <View className="flex-row items-center justify-around py-3 border-b border-gray-200 dark:border-white/10">
              <Pressable
                onPress={() => setShowReactions((previous) => !previous)}
                className="flex-row items-center"
              >
                <Ionicons
                  name="thumbs-up"
                  size={20}
                  color={myReaction ? "#2563EB" : "#6B7280"}
                />
                <Text className="ml-2 text-gray-700 dark:text-gray-200 font-semibold">
                  Like
                </Text>
              </Pressable>

              <Pressable
                onPress={focusCommentInput}
                className="flex-row items-center"
              >
                <Ionicons
                  name="chatbubble-outline"
                  size={20}
                  color="#6B7280"
                />
                <Text className="ml-2 text-gray-700 dark:text-gray-200 font-semibold">
                  Comment
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setShares(true)}
                className="flex-row items-center"
              >
                <Ionicons
                  name="share-social-outline"
                  size={20}
                  color="#6B7280"
                />
                <Text className="ml-2 text-gray-700 dark:text-gray-200 font-semibold">
                  Share
                </Text>
              </Pressable>
            </View>

            {/* REACTION PICKER */}
            {showReactions && (
              <View className="flex-row justify-center items-center py-3 bg-gray-100 dark:bg-neutral-900">
                {reactionList.map((emoji) => (
                  <Pressable
                    key={emoji}
                    disabled={reactionLoading}
                    onPress={() => toggleReaction(emoji)}
                    className="px-2"
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}

                <Pressable
                  onPress={() => {
                    setShowReactions(false);
                    setShowEmoji(true);
                  }}
                  className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center"
                >
                  <Text className="font-bold text-gray-700">+</Text>
                </Pressable>
              </View>
            )}

            {/* COMMENTS */}
            <View className="flex-1">
              {post && (
                <PostComment
                  postId={post.id}
                  image={image}
                  post={post}
                  postComments={postComments}
                  setPostComments={setPostComments}
                  commentsByPost={commentsByPost}
                  setCommentsByPost={setCommentsByPost}
                />
              )}
            </View>

            {/* COMMENT INPUT */}
            <View className="border-t border-gray-200 dark:border-white/10 p-2">
              <PostCommentInput
                newComment={newComment}
                loading={loadingComment}
                setNewComment={setNewComment}
                setImage={setImage}
                video={video}
                setVideo={setVideo}
                image={image}
                showEmoji={showEmoji}
                setShowEmoji={setShowEmoji}
                emojiList={emojiList}
                postComment={postComment}
                commentInputRef={commentInputRef}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* SHARE OPTIONS MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full max-w-sm rounded-2xl bg-white dark:bg-neutral-900 p-5">
            <View className="flex-row items-center justify-between mb-5">
              <View>
                <Text className="text-gray-900 dark:text-white text-lg font-bold">
                  Share
                </Text>
                <Text className="text-gray-500 text-xs mt-1">
                  Choose how you want to share this
                </Text>
              </View>

              <Pressable
                onPress={() => setShares(false)}
                className="w-9 h-9 rounded-full bg-gray-100 dark:bg-neutral-800 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#9CA3AF" />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-white/10 mb-4"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons name="chatbubbles" size={23} color="#2563EB" />
              </View>

              <View className="ml-3 flex-1">
                <Text className="text-gray-900 dark:text-white font-semibold text-sm">
                  Chat List
                </Text>
                <Text className="text-gray-500 text-xs mt-1">
                  Share with your chats
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
            </Pressable>

            <View className="border-t border-gray-200 dark:border-white/10 pt-4">
              <View className="flex-row justify-around">
                <Pressable
                  onPress={() => handleShare("facebook")}
                  className="items-center"
                >
                  <FontAwesome5 name="facebook" size={25} color="#1877F2" />
                  <Text className="text-gray-600 dark:text-gray-300 text-xs mt-2">
                    Facebook
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("whatsapp")}
                  className="items-center"
                >
                  <FontAwesome5 name="whatsapp" size={25} color="#25D366" />
                  <Text className="text-gray-600 dark:text-gray-300 text-xs mt-2">
                    WhatsApp
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("twitter")}
                  className="items-center"
                >
                  <FontAwesome5 name="twitter" size={25} color="#1DA1F2" />
                  <Text className="text-gray-600 dark:text-gray-300 text-xs mt-2">
                    Twitter
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("telegram")}
                  className="items-center"
                >
                  <FontAwesome5 name="telegram" size={25} color="#229ED9" />
                  <Text className="text-gray-600 dark:text-gray-300 text-xs mt-2">
                    Telegram
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* SHARE TO CHAT MODAL */}
      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setMessageOpenShare(false);
          setSelectedChats([]);
        }}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="flex-1 max-h-[85%] rounded-2xl bg-white dark:bg-neutral-900 p-5">
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1">
                <Text className="text-gray-900 dark:text-white font-bold text-lg">
                  Share to chat
                </Text>
                <Text className="text-gray-500 text-xs mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
                className="w-9 h-9 rounded-full bg-gray-100 dark:bg-neutral-800 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#9CA3AF" />
              </Pressable>
            </View>

            {/* SELECTION COUNT */}
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-gray-500 text-xs">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${
                      selectedChats.length > 1 ? "s" : ""
                    } selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-red-500 text-xs font-semibold">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CHAT LIST */}
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const { fullName, avatar } = chatUserDetails(chat);
                const avatarUrl = getAvatarUrl(avatar);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => {
                      setSelectedChats((previous) =>
                        previous.includes(chat.id)
                          ? previous.filter((id) => id !== chat.id)
                          : [...previous, chat.id]
                      );
                    }}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                        : "border-gray-200 dark:border-white/10"
                    }`}
                  >
                    {avatarUrl ? (
                      <Image
                        source={{ uri: avatarUrl }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {getInitial(fullName)}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`font-medium text-sm ${
                          isSelected
                            ? "text-blue-600"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-gray-500 text-xs mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                          ? "bg-blue-600"
                          : "border-2 border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={17} color="white" />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="py-10 items-center">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#9CA3AF"
                  />
                  <Text className="text-gray-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* SEND */}
            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={handleSendToChats}
              className={`mt-4 w-full rounded-xl py-3 flex-row items-center justify-center ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="send" size={17} color="white" />
                  <Text className="text-white font-semibold ml-2">
                    Send ({selectedChats.length})
                  </Text>
                </>
              )}
            </Pressable>

            {/* CANCEL */}
            <Pressable
              disabled={sending}
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              className="mt-2 w-full rounded-xl py-3 bg-gray-200 dark:bg-neutral-800 items-center"
            >
              <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* NATIVE NOTIFICATION */}
      {!!notify.message && (
        <View
          className={`absolute top-12 left-4 right-4 z-50 rounded-xl px-4 py-3 ${
            notify.type === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-white text-sm font-medium flex-1">
              {notify.message}
            </Text>

            <Pressable
              onPress={() => setNotify({ message: "", type: "" })}
              className="ml-3"
            >
              <Ionicons name="close" size={19} color="white" />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
