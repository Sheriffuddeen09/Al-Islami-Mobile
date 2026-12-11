
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
  TextInput,
} from "react-native";

import {
  Ionicons,
  FontAwesome,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import PostImageGridProfileId from "./PostImageGridProfileId";
import PostVideoCardProfileId from "./PostVideoCardProfileId";
import { PostFeedIdModalProfile } from "../mediaprofile/PostFeedIdModalProfile";

export default function PostProfileCardId({
  post,
  chats = [],
  image,
  setImage,
  postComments,
  setPostComments,
  loading,
  setLoading,
  setPosts,
  newComment,
  setNewComment,
  showEmoji,
  setShowEmoji,
  emojiList,
  setEmojiList,
  selectedPost,
  setPostLoading,
  video,
  setVideo,
  showDeleteModal,
  setEditContent,
  setSelectedPost,
  setShowDeleteModal,
  setShowEditModal,
  commentsByPost = {},
  setCommentsByPost,
  navigation,
  shareBaseUrl,
}) {
  const [showMore, setShowMore] = useState(false);
  const [open, setOpen] = useState(false);

  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);

  const [showReactions, setShowReactions] = useState(false);
  const [counts, setCounts] = useState(post?.reaction_counts || {});
  const [myReaction, setMyReaction] = useState(
    post?.my_reaction || null
  );

  const [usersPreview, setUsersPreview] = useState([]);
  const [notify, setNotify] = useState({
    message: "",
    type: "",
  });

  const [postIdModal, setPostIdModal] = useState(null);
  const [reactionLoading, setReactionLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [showUsersPopup, setShowUsersPopup] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const { user: currentUser } = useAuth();
  const { user } = useAuth();

  const commentInputRef = useRef(null);
  const notificationTimeout = useRef(null);

  const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

  useEffect(() => {
    setCounts(post?.reaction_counts || {});
    setMyReaction(post?.my_reaction || null);
  }, [post?.id, post?.reaction_counts, post?.my_reaction]);

  useEffect(() => {
    if (post?.reacted_users) {
      setUsersPreview(post.reacted_users.slice(0, 6));
    }
  }, [post?.reacted_users]);

  useEffect(() => {
    let active = true;

    const fetchReactions = async () => {
      try {
        const res = await api.get(
          `/api/post/${post.id}/reactions`
        );

        if (!active) return;

        setCounts(res.data.counts || {});
        setUsersPreview(res.data.users?.slice(0, 6) || []);
        setMyReaction(res.data.my_reaction || null);
      } catch (error) {
        console.error("Failed to load post reactions:", error);
      }
    };

    if (post?.id) {
      fetchReactions();
    }

    return () => {
      active = false;
    };
  }, [post?.id]);

  useEffect(() => {
    return () => {
      if (notificationTimeout.current) {
        clearTimeout(notificationTimeout.current);
      }
    };
  }, []);

  const showNotification = (message, type = "success") => {
    setNotify({ message, type });

    if (notificationTimeout.current) {
      clearTimeout(notificationTimeout.current);
    }

    notificationTimeout.current = setTimeout(() => {
      setNotify({ message: "", type: "" });
    }, 5000);
  };

  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      showNotification("Please log in to react.", "error");
      return;
    }

    if (reactionLoading) return;

    const previousReaction = myReaction;
    const previousCounts = { ...counts };

    setReactionLoading(true);

    try {
      if (previousReaction === emoji) {
        setMyReaction(null);

        setCounts((prev) => {
          const copy = { ...prev };
          copy[emoji] = Number(copy[emoji] || 0) - 1;

          if (copy[emoji] <= 0) {
            delete copy[emoji];
          }

          return copy;
        });

        setUsersPreview((prev) =>
          prev.filter((u) => u.id !== currentUser.id)
        );

        await api.delete(`/api/post/${post.id}/reaction`);
        return;
      }

      setCounts((prev) => {
        const copy = { ...prev };

        if (previousReaction) {
          copy[previousReaction] =
            Number(copy[previousReaction] || 1) - 1;

          if (copy[previousReaction] <= 0) {
            delete copy[previousReaction];
          }
        }

        copy[emoji] = Number(copy[emoji] || 0) + 1;

        return copy;
      });

      setMyReaction(emoji);

      const res = await api.post(
        `/api/post/${post.id}/reaction`,
        { emoji }
      );

      if (res?.data?.counts) {
        setCounts(res.data.counts);
      }

      if (res?.data?.users) {
        setUsersPreview(res.data.users.slice(0, 6));
      }

      if (res?.data?.my_reaction !== undefined) {
        setMyReaction(res.data.my_reaction);
      }
    } catch (error) {
      setCounts(previousCounts);
      setMyReaction(previousReaction);
      showNotification("Reaction error", "error");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    const emoji = myReaction || "👍";
    toggleReaction(emoji);
  };

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const uniqueUsers = Array.from(
    new Map(
      usersPreview.map((u) => [u.id, u])
    ).values()
  );

  const me = uniqueUsers.find(
    (u) => u.id === currentUser?.id
  );

  const others = uniqueUsers.filter(
    (u) => u.id !== currentUser?.id
  );

  const firstUser = others[0];
  const lastUser = others[others.length - 1];

  const allUsers = uniqueUsers;

  const colors = [
    "bg-red-500",
    "bg-blue-500",
    "bg-green-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-yellow-500",
    "bg-orange-500",
    "bg-indigo-500",
    "bg-teal-500",
    "bg-cyan-500",
    "bg-emerald-500",
    "bg-lime-500",
    "bg-amber-500",
    "bg-rose-500",
    "bg-fuchsia-500",
    "bg-violet-500",
    "bg-sky-500",
    "bg-slate-500",
    "bg-gray-500",
    "bg-zinc-500",
    "bg-stone-500",
    "bg-neutral-500",
  ];

  const getColor = (id) => colors[Math.abs(Number(id) || 0) % colors.length];

  const focusCommentInput = () => {
    setTimeout(() => {
      commentInputRef.current?.focus?.();
    }, 100);
  };

  const openComments = () => {
    setPostIdModal(post);
    setPostComments(
      commentsByPost?.[post.id] || []
    );
    focusCommentInput();
  };

  const baseUrl = (
    shareBaseUrl ||
    api.defaults?.baseURL ||
    ""
  ).replace(/\/api\/?$/, "").replace(/\/$/, "");

  const shareUrl =
    post?.share_url ||
    (baseUrl
      ? `${baseUrl}/post/${post.id}/share`
      : "");

  const handleShare = async (platform) => {
    if (!shareUrl) {
      Alert.alert(
        "Share unavailable",
        "Please configure shareBaseUrl with your backend URL."
      );
      return;
    }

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
      console.error("Share error:", error);
      Alert.alert("Error", "Unable to share this post.");
    }
  };

  const shareToChat = async (chatId) => {
    if (!shareUrl) {
      throw new Error("Share URL is not configured.");
    }

    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
  };

  const media = Array.isArray(post?.media)
    ? post.media
    : [];

  const imageMedia = media.filter(
    (item) => item.type === "image"
  );

  const videoMedia = media.filter(
    (item) => item.type === "video"
  );

  const text = post?.content || "";
  const hasMedia = imageMedia.length > 0 || videoMedia.length > 0;
  const contentLimit = hasMedia ? 132 : 560;
  const shouldShowMore = text.length > contentLimit;

  const shortText = shouldShowMore
    ? `${text.substring(0, contentLimit)}...`
    : text;

  const getChatUser = (chat) => {
    return (
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student ||
      {}
    );
  };

  const getChatName = (chat) => {
    const chatUser = getChatUser(chat);

    const firstName = chatUser.first_name || "";
    const lastName = chatUser.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      chatUser.name ||
      chat.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const chatUser = getChatUser(chat);

    return (
      chatUser.profile_image ||
      chatUser.profile_picture ||
      chatUser.avatar ||
      chat.image ||
      null
    );
  };

  const toggleSelectedChat = (chatId) => {
    setSelectedChats((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId]
    );
  };

  const sendToSelectedChats = async () => {
    if (selectedChats.length === 0 || sending) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);

      Alert.alert("Success", "Post shared to selected chats.");
    } catch (error) {
      console.error("Share to chat error:", error);
      Alert.alert(
        "Share failed",
        "Unable to share the post to all selected chats."
      );
    } finally {
      setSending(false);
    }
  };

  const navigateToProfile = (userId) => {
    setShowUsersPopup(false);

    if (navigation?.navigate) {
      navigation.navigate("Profile", {
        id: userId,
        profileId: userId,
      });
    }
  };

  return (
    <View className="bg-white dark:bg-gray-900 border border-green-200 dark:border-gray-700 rounded-xl shadow-sm mb-4 overflow-hidden">
      {/* POST HEADER */}
      <View className="px-4 pt-4 pb-3 flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View className="w-11 h-11 rounded-full bg-black items-center justify-center">
            <Text className="text-white text-xl font-bold">
              {post?.user?.name?.[0]?.toUpperCase() || "U"}
            </Text>
          </View>

          <View className="ml-3 flex-1">
            <Text className="font-bold text-gray-900 dark:text-white">
              {post?.user?.name || "Unknown User"}
            </Text>

            <Text className="text-xs text-gray-500 mt-1">
              {post?.created_at || ""}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => setOpen((prev) => !prev)}
          className="w-10 h-10 items-center justify-center rounded-full"
        >
          <Ionicons
            name="ellipsis-vertical"
            size={23}
            color="#777"
          />
        </Pressable>
      </View>

      {/* OPTIONS */}
      {open && (
        <View className="mx-4 mb-3 self-end bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
          <Pressable
            onPress={() => {
              setOpen(false);
              setShares(true);
            }}
            className="px-5 py-3 flex-row items-center"
          >
            <Ionicons name="share-social-outline" size={18} color="#2563eb" />
            <Text className="ml-2 text-gray-800 dark:text-white font-semibold">
              Share
            </Text>
          </Pressable>
        </View>
      )}

      {/* POST CONTENT */}
      {!!post?.content && (
        <View className="px-4 pb-3">
          <Text className="text-sm text-gray-800 dark:text-gray-200 leading-6">
            {showMore ? text : shortText}
          </Text>

          {shouldShowMore && (
            <Pressable
              onPress={openComments}
              className="mt-1 self-start"
            >
              <Text className="text-blue-600 font-bold">
                See more
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* IMAGE MEDIA */}
      {imageMedia.length > 0 && (
        <PostImageGridProfileId
          media={imageMedia}
          post={post}
          chats={chats}
          setPosts={setPosts}
          setEditContent={setEditContent}
          setSelectedPost={setSelectedPost}
          setShowEditModal={setShowEditModal}
          setShowDeleteModal={setShowDeleteModal}
          showDeleteModal={showDeleteModal}
          selectedPost={selectedPost}
          loadingProfile={loadingProfile}
          setPostLoading={setPostLoading}
          counts={counts}
          total_reaction={total}
          me={me}
          firstUser={firstUser}
          others={others}
          allUsers={allUsers}
          myReaction={myReaction}
          reactionList={reactionList}
          reactionLoading={reactionLoading}
          toggleReaction={toggleReaction}
          onLikeClick={onLikeClick}
          showReactions={showReactions}
          setShowReactions={setShowReactions}
          showEmojiPicker={showEmojiPicker}
          setShowEmojiPicker={setShowEmojiPicker}
          showUsersPopup={showUsersPopup}
          setShowUsersPopup={setShowUsersPopup}
          currentUser={currentUser}
          getColor={getColor}
          postComments={postComments}
          setPostComments={setPostComments}
          commentsByPost={commentsByPost}
          setCommentsByPost={setCommentsByPost}
          commentInputRef={commentInputRef}
          focusCommentInput={focusCommentInput}
          newComment={newComment}
          setNewComment={setNewComment}
          loading={loading}
          setLoading={setLoading}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          emojiList={emojiList}
          setEmojiList={setEmojiList}
          setPostIdModal={setPostIdModal}
          shares={shares}
          setShares={setShares}
          setMessageOpenShare={setMessageOpenShare}
          handleShare={handleShare}
          sending={sending}
          messageOpenShare={messageOpenShare}
          selectedChats={selectedChats}
          setSelectedChats={setSelectedChats}
          setSending={setSending}
          shareToChat={shareToChat}
          postIdModal={postIdModal}
        />
      )}

      {/* VIDEO MEDIA */}
      {videoMedia.map((item) => (
        <PostVideoCardProfileId
          key={item.id}
          v={item}
          post={post}
          chats={chats}
          setEditContent={setEditContent}
          setSelectedPost={setSelectedPost}
          setShowEditModal={setShowEditModal}
          setShowDeleteModal={setShowDeleteModal}
          showDeleteModal={showDeleteModal}
          selectedPost={selectedPost}
          loadingProfile={loadingProfile}
          counts={counts}
          total_reaction={total}
          me={me}
          firstUser={firstUser}
          others={others}
          allUsers={allUsers}
          myReaction={myReaction}
          reactionList={reactionList}
          reactionLoading={reactionLoading}
          toggleReaction={toggleReaction}
          onLikeClick={onLikeClick}
          showReactions={showReactions}
          setShowReactions={setShowReactions}
          showEmojiPicker={showEmojiPicker}
          setShowEmojiPicker={setShowEmojiPicker}
          showUsersPopup={showUsersPopup}
          setShowUsersPopup={setShowUsersPopup}
          currentUser={currentUser}
          getColor={getColor}
          postComments={postComments}
          setPostComments={setPostComments}
          commentsByPost={commentsByPost}
          setCommentsByPost={setCommentsByPost}
          commentInputRef={commentInputRef}
          focusCommentInput={focusCommentInput}
          newComment={newComment}
          setNewComment={setNewComment}
          loading={loading}
          setLoading={setLoading}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          emojiList={emojiList}
          setEmojiList={setEmojiList}
          setPostIdModal={setPostIdModal}
          shares={shares}
          setShares={setShares}
          setMessageOpenShare={setMessageOpenShare}
          handleShare={handleShare}
          sending={sending}
          messageOpenShare={messageOpenShare}
          selectedChats={selectedChats}
          setSelectedChats={setSelectedChats}
          setSending={setSending}
          shareToChat={shareToChat}
          postIdModal={postIdModal}
        />
      ))}

      {/* REACTION / COMMENT / SHARE COUNTS */}
      <View className="mx-4 mt-4 pt-3 border-t border-gray-200 dark:border-gray-700 flex-row items-center justify-between">
        <Pressable
          onPress={() => setShowUsersPopup(true)}
          className="flex-row items-center flex-1"
        >
          <View className="flex-row mr-2">
            {Object.keys(counts).map((emoji) => (
              <Text key={emoji} className="text-sm -mr-1">
                {emoji}
              </Text>
            ))}
          </View>

          {total > 0 && (
            <Text
              numberOfLines={1}
              className="text-xs text-gray-600 dark:text-gray-300 flex-1"
            >
              {me ? "You" : firstUser?.name || ""}
              {me && firstUser ? ", " : ""}
              {me && !firstUser && total > 1 ? `and ${total - 1} others` : ""}
              {!me && others.length > 1
                ? ` and ${others.length - 1} others`
                : ""}
            </Text>
          )}
        </Pressable>

        <View className="flex-row items-center">
          <View className="flex-row items-center ml-2">
            <Text className="text-xs text-gray-500">
              {post?.comments_count || 0}
            </Text>
            <Ionicons
              name="chatbubble-outline"
              size={15}
              color="#888"
              style={{ marginLeft: 4 }}
            />
          </View>

          <View className="flex-row items-center ml-3">
            <Text className="text-xs text-gray-500">
              {post?.shares_count || 0}
            </Text>
            <Ionicons
              name="share-social-outline"
              size={16}
              color="#888"
              style={{ marginLeft: 4 }}
            />
          </View>

          <View className="flex-row items-center ml-3">
            <Text className="text-xs text-gray-500">
              {post?.reposts_count || 0}
            </Text>
            <Ionicons
              name="repeat-outline"
              size={17}
              color="#888"
              style={{ marginLeft: 4 }}
            />
          </View>
        </View>
      </View>

      {/* POST ACTIONS */}
      <View className="px-3 py-3 flex-row items-center justify-around">
        <View className="flex-1">
          {showReactions && (
            <View className="flex-row items-center mb-2 flex-wrap">
              {reactionList.map((emoji) => (
                <Pressable
                  key={emoji}
                  disabled={reactionLoading}
                  onPress={() => toggleReaction(emoji)}
                  className="px-1"
                >
                  <Text className="text-2xl">
                    {reactionLoading && myReaction === emoji
                      ? "⏳"
                      : emoji}
                  </Text>
                </Pressable>
              ))}

              <Pressable
                onPress={() =>
                  setShowEmojiPicker((prev) => !prev)
                }
                disabled={reactionLoading}
                className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center"
              >
                <Text className="text-lg text-gray-700">+</Text>
              </Pressable>
            </View>
          )}

          {showEmojiPicker && (
            <View className="mb-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-3">
              <Text className="text-xs text-gray-500 mb-2">
                Choose a reaction
              </Text>

              <View className="flex-row flex-wrap">
                {[
                  "😀", "😍", "🥰", "🤣", "😊", "😎",
                  "😭", "😡", "👏", "🙏", "🔥", "❤️",
                  "💯", "🎉", "🤲", "👍", "👎", "🤔",
                ].map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => {
                      toggleReaction(emoji);
                      setShowEmojiPicker(false);
                    }}
                    className="p-1"
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <Pressable
            onPress={onLikeClick}
            onLongPress={() => setShowReactions((prev) => !prev)}
            disabled={reactionLoading}
            className="flex-row items-center justify-center"
          >
            <Ionicons
              name={myReaction ? "thumbs-up" : "thumbs-up-outline"}
              size={20}
              color={myReaction ? "#2563eb" : "#777"}
            />

            <Text
              className={`ml-2 font-semibold ${
                myReaction
                  ? "text-blue-600"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              {myReaction || "Like"}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={openComments}
          className="flex-1 flex-row items-center justify-center"
        >
          <Ionicons
            name="chatbubble-outline"
            size={20}
            color="#777"
          />
          <Text className="ml-2 font-semibold text-gray-600 dark:text-gray-300">
            Comment
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setShares(true)}
          className="flex-1 flex-row items-center justify-center"
        >
          <Ionicons
            name="share-social-outline"
            size={20}
            color="#777"
          />
          <Text className="ml-2 font-semibold text-gray-600 dark:text-gray-300">
            Share
          </Text>
        </Pressable>
      </View>

      {/* SHARE OPTIONS MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Share
              </Text>

              <Pressable
                onPress={() => setShares(false)}
                className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="white" />
              </Pressable>
            </View>

            <Text className="text-xs text-gray-500 mb-5">
              Choose how you want to share this post.
            </Text>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-4"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563eb"
                />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Chat List
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Share with your chats
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color="#888"
              />
            </Pressable>

            <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <View className="flex-row justify-around">
                <Pressable
                  onPress={() => handleShare("facebook")}
                  className="items-center"
                >
                  <FontAwesome
                    name="facebook"
                    size={27}
                    color="#1877F2"
                  />
                  <Text className="text-xs text-gray-600 dark:text-gray-300 mt-2">
                    Facebook
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("whatsapp")}
                  className="items-center"
                >
                  <FontAwesome
                    name="whatsapp"
                    size={27}
                    color="#25D366"
                  />
                  <Text className="text-xs text-gray-600 dark:text-gray-300 mt-2">
                    WhatsApp
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("twitter")}
                  className="items-center"
                >
                  <FontAwesome
                    name="twitter"
                    size={27}
                    color="#1DA1F2"
                  />
                  <Text className="text-xs text-gray-600 dark:text-gray-300 mt-2">
                    Twitter
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("telegram")}
                  className="items-center"
                >
                  <FontAwesome5
                    name="telegram"
                    size={27}
                    color="#229ED9"
                  />
                  <Text className="text-xs text-gray-600 dark:text-gray-300 mt-2">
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
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-4 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Share to chat
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
                className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="white" />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-xs text-red-500 font-semibold">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              className="flex-grow"
              keyboardShouldPersistTaps="handled"
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleSelectedChat(chat.id)}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      isSelected
                        ? "bg-blue-50 dark:bg-blue-900/30 border-blue-500"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="ml-3 flex-1">
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-semibold ${
                          isSelected
                            ? "text-blue-600"
                            : "text-gray-900 dark:text-white"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-xs text-gray-500 mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                          ? "bg-blue-600"
                          : "border-2 border-gray-300"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="white"
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="py-10 items-center">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={36}
                    color="#999"
                  />
                  <Text className="text-sm text-gray-500 mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={sendToSelectedChats}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons
                    name="send"
                    size={17}
                    color="white"
                  />
                  <Text className="ml-2 text-white font-semibold">
                    Send
                    {selectedChats.length > 0
                      ? ` (${selectedChats.length})`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              disabled={sending}
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
            >
              <Text className="text-gray-800 dark:text-white font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* USERS WHO REACTED */}
      <Modal
        visible={showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <Pressable
          onPress={() => setShowUsersPopup(false)}
          className="flex-1 bg-black/60 justify-center items-center px-5"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="w-full max-w-sm max-h-[75%] bg-white dark:bg-gray-900 rounded-xl p-4"
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                User Likes
              </Text>

              <Pressable onPress={() => setShowUsersPopup(false)}>
                <Ionicons
                  name="close"
                  size={24}
                  color="#888"
                />
              </Pressable>
            </View>

            <ScrollView>
              {allUsers.map((reactedUser) => (
                <Pressable
                  key={reactedUser.id}
                  onPress={() => navigateToProfile(reactedUser.id)}
                  className="flex-row items-center p-2 rounded-lg"
                >
                  <View className="w-9 h-9 rounded-full bg-blue-600 items-center justify-center">
                    <Text className="text-white font-bold">
                      {reactedUser.id === currentUser?.id
                        ? "Y"
                        : reactedUser.name?.charAt(0)?.toUpperCase() || "U"}
                    </Text>
                  </View>

                  <Text className="ml-3 font-medium text-gray-800 dark:text-white">
                    {reactedUser.id === currentUser?.id
                      ? "You"
                      : reactedUser.name}
                  </Text>
                </Pressable>
              ))}

              {allUsers.length === 0 && (
                <Text className="text-center text-gray-500 py-6">
                  No reactions yet.
                </Text>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* FULL POST / COMMENTS MODAL */}
      {postIdModal && (
        <PostFeedIdModalProfile
          total={total}
          others={others}
          setShowUsersPopup={setShowUsersPopup}
          me={me}
          image={image}
          setImage={setImage}
          video={video}
          setVideo={setVideo}
          postComments={postComments}
          loading={loading}
          setLoading={setLoading}
          showUsersPopup={showUsersPopup}
          currentUser={currentUser}
          usersPreview={usersPreview}
          user={user}
          counts={counts}
          setShowReactions={setShowReactions}
          getColor={getColor}
          reactionLoading={reactionLoading}
          setPostComments={setPostComments}
          commentsByPost={commentsByPost}
          setCommentsByPost={setCommentsByPost}
          showReactions={showReactions}
          reactionList={reactionList}
          commentInputRef={commentInputRef}
          toggleReaction={toggleReaction}
          onLikeClick={onLikeClick}
          focusCommentInput={focusCommentInput}
          myReaction={myReaction}
          postId={post.id}
          post={postIdModal}
          onClose={() => setPostIdModal(null)}
          firstUser={firstUser}
          allUsers={allUsers}
          newComment={newComment}
          setNewComment={setNewComment}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          setPostIdModal={setPostIdModal}
          emojiList={emojiList}
          setEmojiList={setEmojiList}
          chats={chats}
        />
      )}

      {/* NOTIFICATION */}
      {!!notify.message && (
        <View
          className={`mx-4 mb-3 p-3 rounded-lg ${
            notify.type === "error"
              ? "bg-red-100"
              : "bg-green-100"
          }`}
        >
          <Text
            className={`text-sm font-semibold ${
              notify.type === "error"
                ? "text-red-700"
                : "text-green-700"
            }`}
          >
            {notify.message}
          </Text>
        </View>
      )}
    </View>
  );
}
