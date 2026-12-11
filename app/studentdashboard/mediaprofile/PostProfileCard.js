
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
} from "react-native";

import { Ionicons, FontAwesome5, MaterialCommunityIcons } from "@expo/vector-icons";

import PostImageGridProfile from "./PostImageGridProfile";
import PostVideoCardProfile from "./PostVideoCardProfile";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import {
  PostFeedIdModalProfile,
} from "../../teacherdashboard/mediaprofile/PostFeedIdModalProfile";

export default function PostProfileCard({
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
  editContent,
  selectedPost,
  setPostLoading,
  fetchProfile,
  commentsByPost = {},
  setCommentsByPost,
  showDeleteModal,
  showEditModal,
  setEditContent,
  setSelectedPost,
  setShowDeleteModal,
  setShowEditModal,
  video,
  setVideo,
  navigation,
  shareBaseUrl,
}) {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [open, setOpen] = useState(false);

  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);

  const [showReactions, setShowReactions] = useState(false);
  const [counts, setCounts] = useState(post.reaction_counts || {});
  const [myReaction, setMyReaction] = useState(
    post.my_reaction || null
  );

  const [usersPreview, setUsersPreview] = useState([]);
  const [postIdModal, setPostIdModal] = useState(null);
  const [reactionLoading, setReactionLoading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [showUsersPopup, setShowUsersPopup] = useState(false);

  const commentInputRef = useRef(null);

  const { user: currentUser } = useAuth();
  const { user } = useAuth();

  const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

  const extraEmojis = [
    "😍", "🥰", "😘", "👏", "🙏", "💯",
    "🎉", "😎", "🤔", "😭", "🤣", "🥳",
    "💖", "🔥", "🤝", "❤️‍🔥", "😇", "😡",
  ];

  const media = Array.isArray(post.media) ? post.media : [];

  const text = post.content || "";

  const hasMedia = media.some(
    (item) => item.type === "image" || item.type === "video"
  );

  const contentLimit = hasMedia ? 22 : 560;
  const shouldShowMore = text.length > contentLimit;

  const shortText = shouldShowMore
    ? `${text.substring(0, contentLimit)}...`
    : text;

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const uniqueUsers = Array.from(
    new Map(
      usersPreview.map((item) => [item.id, item])
    ).values()
  );

  const me = uniqueUsers.find(
    (item) => item.id === currentUser?.id
  );

  const others = uniqueUsers.filter(
    (item) => item.id !== currentUser?.id
  );

  const firstUser = others[0];
  const lastUser = others[others.length - 1];

  const othersCount =
    total -
    (me ? 1 : 0) -
    (others.length > 1 ? 2 : others.length);

  const allUsers = uniqueUsers;

  const colors = [
    "#F87171",
    "#60A5FA",
    "#4ADE80",
    "#C084FC",
    "#F472B6",
    "#FACC15",
    "#FB923C",
    "#818CF8",
    "#2DD4BF",
    "#22D3EE",
    "#34D399",
    "#A3E635",
    "#FBBF24",
    "#FB7185",
    "#E879F9",
    "#A78BFA",
    "#38BDF8",
    "#94A3B8",
    "#9CA3AF",
    "#A1A1AA",
  ];

  const getColor = (id) => {
    const index = Math.abs(Number(id) || 0) % colors.length;
    return colors[index];
  };

  const showNotification = (message, type = "success") => {
    Alert.alert(
      type === "error" ? "Error" : "Al-Islami",
      message
    );
  };

  const focusCommentInput = () => {
    setTimeout(() => {
      commentInputRef.current?.focus?.();
    }, 100);
  };

  const openPostComments = () => {
    setPostIdModal(post);

    setPostComments(
      commentsByPost?.[post.id] || []
    );

    focusCommentInput();
  };

  const handleOption = () => {
    setOpen((previous) => !previous);
  };

  // Fetch post reactions
  useEffect(() => {
    let mounted = true;

    const fetchReactions = async () => {
      try {
        const res = await api.get(
          `/api/post/${post.id}/reactions`
        );

        if (!mounted) return;

        setCounts(res.data.counts || {});
        setUsersPreview(res.data.users || []);
        setMyReaction(res.data.my_reaction || null);
      } catch (error) {
        console.log(
          "Failed to fetch reactions:",
          error.response?.data || error.message
        );
      }
    };

    fetchReactions();

    return () => {
      mounted = false;
    };
  }, [post.id]);

  // Toggle reaction
  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      showNotification("Please log in to react.", "error");
      return;
    }

    if (reactionLoading) return;

    setReactionLoading(true);

    const previousReaction = myReaction;
    const previousCounts = { ...counts };
    const previousUsers = [...usersPreview];

    try {
      if (myReaction === emoji) {
        setMyReaction(null);

        setCounts((previous) => {
          const copy = { ...previous };

          copy[emoji] = Number(copy[emoji] || 0) - 1;

          if (copy[emoji] <= 0) {
            delete copy[emoji];
          }

          return copy;
        });

        setUsersPreview((previous) =>
          previous.filter(
            (item) => item.id !== currentUser.id
          )
        );

        await api.delete(
          `/api/post/${post.id}/reaction`
        );

        return;
      }

      setCounts((previous) => {
        const copy = { ...previous };

        if (myReaction) {
          copy[myReaction] =
            Number(copy[myReaction] || 1) - 1;

          if (copy[myReaction] <= 0) {
            delete copy[myReaction];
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
      setMyReaction(previousReaction);
      setCounts(previousCounts);
      setUsersPreview(previousUsers);

      showNotification("Reaction error", "error");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  // Share URL
  const shareUrl =
    post?.share_url ||
    `${shareBaseUrl || ""}/post/${post?.id}/share`;

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
  };

  const handleShare = async (platform) => {
    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          message: shareUrl,
        });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      showNotification("Unable to share this post.", "error");
    }
  };

  // Share post to chat
  const shareToChat = async (chatId) => {
    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
  };

  // Edit post
  const handleEdit = async () => {
    if (!selectedPost) return;

    try {
      setLoadingProfile(true);

      const res = await api.put(
        `/api/posts-single/${selectedPost.id}`,
        {
          content: editContent,
        }
      );

      setPosts((previous) =>
        previous.map((item) =>
          item.id === selectedPost.id
            ? { ...item, ...res.data.post }
            : item
        )
      );

      setShowEditModal(false);
    } catch (error) {
      showNotification("Failed to update post.", "error");
    } finally {
      setLoadingProfile(false);
    }
  };

  // Delete post
  const handleDelete = async (id) => {
    if (!id) return;

    try {
      setLoadingProfile(true);

      await api.delete(`/api/posts-single/${id}`);

      setPosts((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setShowDeleteModal(false);
    } catch (error) {
      showNotification("Failed to delete post.", "error");
    } finally {
      setLoadingProfile(false);
    }
  };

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
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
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

      showNotification("Post shared successfully.");
    } catch (error) {
      showNotification(
        "Failed to share post to one or more chats.",
        "error"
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
      });
    }
  };

  const openEditModal = () => {
    setSelectedPost(post);
    setEditContent(post.content || "");
    setShowEditModal(true);
    setOpen(false);
  };

  const openDeleteModal = () => {
    setSelectedPost(post);
    setShowDeleteModal(true);
    setOpen(false);
  };

  const openShareModal = () => {
    setOpen(false);
    setShares(true);
  };

  return (
    <View className="mb-4 w-full rounded-xl border border-green-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900">

      {/* POST HEADER */}
      <View className="relative z-10 mb-3 flex-row items-center justify-between">

        <View className="flex-1 flex-row items-center">

          {post.user?.profile_image ||
          post.user?.profile_picture ? (
            <Image
              source={{
                uri:
                  post.user.profile_image ||
                  post.user.profile_picture,
              }}
              className="mr-3 h-11 w-11 rounded-full"
            />
          ) : (
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-black">
              <Text className="text-xl font-bold text-white">
                {post.user?.name?.[0]?.toUpperCase() || "U"}
              </Text>
            </View>
          )}

          <View className="flex-1">
            <Text className="font-bold text-gray-900 dark:text-white">
              {post.user?.name || "Unknown User"}
            </Text>

            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {post.created_at}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleOption}
          className="rounded-full p-2"
        >
          <Ionicons
            name="ellipsis-vertical"
            size={23}
            color="#888888"
          />
        </Pressable>

        {/* POST OPTIONS */}
        {open && (
          <View className="absolute right-0 top-10 z-50 w-40 rounded-xl border border-gray-600 bg-gray-800 p-2 shadow-xl">

            {post.content?.trim() !== "" && (
              <Pressable
                onPress={openEditModal}
                className="flex-row items-center rounded-lg px-3 py-3"
              >
                <Ionicons
                  name="create-outline"
                  size={18}
                  color="white"
                />

                <Text className="ml-3 font-semibold text-white">
                  Edit
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={openDeleteModal}
              className="flex-row items-center rounded-lg px-3 py-3"
            >
              <Ionicons
                name="trash-outline"
                size={18}
                color="#F87171"
              />

              <Text className="ml-3 font-semibold text-white">
                Delete
              </Text>
            </Pressable>

            <Pressable
              onPress={openShareModal}
              className="flex-row items-center rounded-lg px-3 py-3"
            >
              <Ionicons
                name="share-social-outline"
                size={18}
                color="white"
              />

              <Text className="ml-3 font-semibold text-white">
                Share
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* POST CONTENT */}
      {!!post.content && (
        <View className="mb-3 px-2">
          <Text className="text-sm font-medium leading-6 text-gray-900 dark:text-gray-100">
            {shouldShowMore ? shortText : text}

            {shouldShowMore && (
              <Text
                onPress={openPostComments}
                className="font-bold text-blue-500"
              >
                {" "}See more
              </Text>
            )}
          </Text>
        </View>
      )}

      {/* IMAGE MEDIA */}
      {media.some((item) => item.type === "image") && (
        <PostImageGridProfile
          media={media.filter((item) => item.type === "image")}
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
          handleDelete={handleDelete}
          fetchProfile={fetchProfile}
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
      {media
        .filter((item) => item.type === "video")
        .map((item) => (
          <PostVideoCardProfile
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
            handleDelete={handleDelete}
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
            commentsByPost={commentsByPost}
            setCommentsByPost={setCommentsByPost}
            setPostComments={setPostComments}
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
      <View className="mt-4 flex-row items-center justify-between border-t border-gray-300 px-2 py-3 dark:border-gray-700">

        <Pressable
          onPress={() => setShowUsersPopup(true)}
          className="flex-1 flex-row items-center"
        >
          <View className="mr-2 flex-row">
            {Object.keys(counts).map((emoji) => (
              <Text key={emoji} className="text-sm">
                {emoji}
              </Text>
            ))}
          </View>

          {total > 0 && (
            <Text className="flex-shrink text-xs text-gray-700 dark:text-gray-300">
              {me ? "You" : firstUser?.name?.slice(0, 6) || ""}

              {total > 1 ? ", " : ""}

              {others.length > 1
                ? `${others.length - 1} other${others.length - 1 > 1 ? "s" : ""}`
                : me && others.length === 1
                  ? firstUser?.name?.slice(0, 6)
                  : ""}
            </Text>
          )}
        </Pressable>

        <View className="flex-row items-center gap-3">

          <View className="flex-row items-center">
            <Text className="mr-1 text-xs text-gray-600 dark:text-gray-300">
              {post.comments_count || 0}
            </Text>

            <Ionicons
              name="chatbubble-outline"
              size={16}
              color="#888888"
            />
          </View>

          <View className="flex-row items-center">
            <Text className="mr-1 text-xs text-gray-600 dark:text-gray-300">
              {post.shares_count || 0}
            </Text>

            <Ionicons
              name="share-social-outline"
              size={17}
              color="#888888"
            />
          </View>

          <View className="flex-row items-center">
            <Text className="mr-1 text-xs text-gray-600 dark:text-gray-300">
              {post.reposts_count || 0}
            </Text>

            <Ionicons
              name="repeat-outline"
              size={18}
              color="#888888"
            />
          </View>
        </View>
      </View>

      {/* POST ACTIONS */}
      <View className="flex-row items-center justify-around border-t border-gray-200 py-3 dark:border-gray-700">

        {/* LIKE */}
        <View className="relative">
          {showReactions && (
            <View className="absolute bottom-10 left-0 z-30 flex-row rounded-full border border-gray-200 bg-white p-2 shadow-lg dark:border-gray-700 dark:bg-gray-800">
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
                  setShowEmojiPicker((previous) => !previous)
                }
                disabled={reactionLoading}
                className="ml-1 h-8 w-8 items-center justify-center rounded-full bg-gray-200"
              >
                <Text className="text-xl font-bold text-gray-700">
                  +
                </Text>
              </Pressable>
            </View>
          )}

          <Pressable
            onPress={onLikeClick}
            onLongPress={() => setShowReactions(true)}
            className="flex-row items-center px-2 py-1"
          >
            <Ionicons
              name="thumbs-up-outline"
              size={20}
              color={myReaction ? "#2563EB" : "#777777"}
            />

            <Text
              className={`ml-2 text-sm font-semibold ${
                myReaction
                  ? "text-blue-600"
                  : "text-gray-600 dark:text-gray-300"
              }`}
            >
              Like
            </Text>
          </Pressable>
        </View>

        {/* COMMENT */}
        <Pressable
          onPress={openPostComments}
          className="flex-row items-center px-2 py-1"
        >
          <Ionicons
            name="chatbubble-outline"
            size={20}
            color="#777777"
          />

          <Text className="ml-2 text-sm font-semibold text-gray-600 dark:text-gray-300">
            Comment
          </Text>
        </Pressable>

        {/* SHARE */}
        <Pressable
          onPress={() => setShares(true)}
          className="flex-row items-center px-2 py-1"
        >
          <Ionicons
            name="share-social-outline"
            size={20}
            color="#777777"
          />

          <Text className="ml-2 text-sm font-semibold text-gray-600 dark:text-gray-300">
            Share
          </Text>
        </Pressable>
      </View>

      {/* EXTRA EMOJI PICKER */}
      <Modal
        visible={showEmojiPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmojiPicker(false)}
      >
        <Pressable
          onPress={() => setShowEmojiPicker(false)}
          className="flex-1 items-center justify-center bg-black/50 px-5"
        >
          <Pressable
            onPress={() => {}}
            className="w-full rounded-2xl bg-white p-4 dark:bg-gray-800"
          >
            <Text className="mb-3 text-center text-base font-bold text-gray-900 dark:text-white">
              Choose a reaction
            </Text>

            <View className="flex-row flex-wrap justify-center">
              {extraEmojis.map((emoji, index) => (
                <Pressable
                  key={`${emoji}-${index}`}
                  onPress={() => {
                    toggleReaction(emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="m-1 rounded-lg p-2"
                >
                  <Text className="text-3xl">
                    {emoji}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* SHARE OPTIONS MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/70 px-5">

          <View className="w-full max-w-sm rounded-2xl border border-gray-200/20 bg-white p-5 dark:bg-gray-900">

            <View className="mb-5 flex-row items-center justify-between">
              <View>
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Share
                </Text>

                <Text className="mt-1 text-xs text-gray-500">
                  Choose how you want to share this
                </Text>
              </View>

              <Pressable
                onPress={() => setShares(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-gray-800"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="white"
                />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="mb-4 flex-row items-center rounded-xl border border-gray-300 p-3 dark:border-gray-700"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-100">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563EB"
                />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Chat List
                </Text>

                <Text className="mt-1 text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color="#888888"
              />
            </Pressable>

            <View className="border-t border-gray-200 pt-4 dark:border-gray-700">
              <View className="flex-row justify-between">

                <Pressable
                  onPress={() => handleShare("facebook")}
                  className="flex-1 items-center py-2"
                >
                  <FontAwesome5
                    name="facebook"
                    size={25}
                    color="#1877F2"
                  />

                  <Text className="mt-2 text-[10px] text-gray-600 dark:text-gray-300">
                    Facebook
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("whatsapp")}
                  className="flex-1 items-center py-2"
                >
                  <FontAwesome5
                    name="whatsapp"
                    size={25}
                    color="#25D366"
                  />

                  <Text className="mt-2 text-[10px] text-gray-600 dark:text-gray-300">
                    WhatsApp
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("twitter")}
                  className="flex-1 items-center py-2"
                >
                  <FontAwesome5
                    name="twitter"
                    size={25}
                    color="#1DA1F2"
                  />

                  <Text className="mt-2 text-[10px] text-gray-600 dark:text-gray-300">
                    Twitter
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("telegram")}
                  className="flex-1 items-center py-2"
                >
                  <FontAwesome5
                    name="telegram"
                    size={25}
                    color="#229ED9"
                  />

                  <Text className="mt-2 text-[10px] text-gray-600 dark:text-gray-300">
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
        <View className="flex-1 justify-center bg-black/70 px-4 py-8">

          <View className="max-h-[85%] rounded-2xl bg-white p-4 dark:bg-gray-900">

            {/* HEADER */}
            <View className="mb-4 flex-row items-center justify-between">
              <View>
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Share to chat
                </Text>

                <Text className="mt-1 text-xs text-gray-500">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
                className="h-9 w-9 items-center justify-center rounded-full bg-gray-800"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="white"
                />
              </Pressable>
            </View>

            {/* SELECTED COUNT */}
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable
                  onPress={() => setSelectedChats([])}
                >
                  <Text className="text-xs font-semibold text-red-500">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CHAT LIST */}
            <ScrollView
              className="max-h-80"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);

                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleSelectedChat(chat.id)}
                    className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="h-11 w-11 rounded-full"
                      />
                    ) : (
                      <View className="h-11 w-11 items-center justify-center rounded-full bg-blue-600">
                        <Text className="text-lg font-bold text-white">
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

                      <Text className="mt-1 text-xs text-gray-500">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`h-7 w-7 items-center justify-center rounded-full ${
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
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={35}
                    color="#999999"
                  />

                  <Text className="mt-2 text-sm text-gray-500">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* SEND */}
            <Pressable
              disabled={
                sending || selectedChats.length === 0
              }
              onPress={sendToSelectedChats}
              className={`mt-4 flex-row items-center justify-center rounded-xl py-3 ${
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

                  <Text className="ml-2 font-semibold text-white">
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
              className="mt-2 items-center rounded-xl bg-gray-200 py-3 dark:bg-gray-700"
            >
              <Text className="font-semibold text-gray-700 dark:text-white">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* DELETE POST MODAL */}
      <Modal
        visible={!!showDeleteModal && selectedPost?.id === post.id}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full rounded-2xl bg-gray-800 p-5">

            <Text className="text-center text-base font-semibold text-white">
              Are you sure you want to delete this post?
            </Text>

            <View className="mt-5 flex-row justify-end gap-3">
              <Pressable
                onPress={() => setShowDeleteModal(false)}
                className="rounded-lg bg-gray-600 px-4 py-2"
              >
                <Text className="font-semibold text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={loadingProfile}
                onPress={() => handleDelete(selectedPost?.id)}
                className="min-w-20 items-center rounded-lg bg-red-500 px-4 py-2"
              >
                {loadingProfile ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="font-semibold text-white">
                    Delete
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* EDIT POST MODAL */}
      <Modal
        visible={!!showEditModal && selectedPost?.id === post.id}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-5">
          <View className="w-full rounded-2xl bg-gray-800 p-5">

            <Text className="mb-4 text-center text-lg font-bold text-white">
              Edit Post
            </Text>

            <TextInput
              multiline
              value={editContent || ""}
              onChangeText={setEditContent}
              textAlignVertical="top"
              placeholder="Write something..."
              placeholderTextColor="#999999"
              className="min-h-40 rounded-xl border border-gray-500 bg-white p-3 text-sm text-black"
            />

            <View className="mt-4 flex-row justify-end gap-3">
              <Pressable
                onPress={() => setShowEditModal(false)}
                className="rounded-lg bg-gray-600 px-4 py-2"
              >
                <Text className="font-semibold text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={loadingProfile}
                onPress={handleEdit}
                className="min-w-20 items-center rounded-lg bg-blue-600 px-4 py-2"
              >
                {loadingProfile ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="font-semibold text-white">
                    Save
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* USERS WHO REACTED MODAL */}
      <Modal
        visible={showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <Pressable
          onPress={() => setShowUsersPopup(false)}
          className="flex-1 items-center justify-center bg-black/60 px-5"
        >
          <Pressable
            onPress={() => {}}
            className="max-h-[75%] w-full rounded-2xl bg-white p-4 dark:bg-gray-900"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                User Likes
              </Text>

              <Pressable
                onPress={() => setShowUsersPopup(false)}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color="#888888"
                />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {allUsers.map((item) => {
                const isMe = item.id === currentUser?.id;

                return (
                  <Pressable
                    key={item.id}
                    onPress={() => navigateToProfile(item.id)}
                    className="mb-2 flex-row items-center rounded-lg p-2"
                  >
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: getColor(item.id),
                      }}
                    >
                      <Text className="text-base font-bold text-white">
                        {isMe
                          ? "Y"
                          : item.name?.charAt(0)?.toUpperCase()}
                      </Text>
                    </View>

                    <Text className="ml-3 text-sm font-medium text-gray-900 dark:text-white">
                      {isMe ? "You" : item.name}
                    </Text>
                  </Pressable>
                );
              })}

              {allUsers.length === 0 && (
                <Text className="py-5 text-center text-sm text-gray-500">
                  No reactions yet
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
          firstUser={firstUser}
          onClose={() => setPostIdModal(null)}
          getColor={getColor}
          allUsers={allUsers}
          newComment={newComment}
          setNewComment={setNewComment}
          showEmoji={showEmoji}
          setShowEmoji={setShowEmoji}
          emojiList={emojiList}
          setEmojiList={setEmojiList}
          chats={chats}
          setPostIdModal={setPostIdModal}
          postIdModal={postIdModal}
          setShowEmojiPicker={setShowEmojiPicker}
          showEmojiPicker={showEmojiPicker}
        />
      )}
    </View>
  );
}
