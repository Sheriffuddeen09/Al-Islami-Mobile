
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useNavigation } from "expo-router/react-navigation";
import { useMemo, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    Share,
    Text,
    View,
} from "react-native";

import api from "../../Api/axios";

import ImageFlex from "../../pages/post/ImageFlex";
import PostComment from "../../pages/post/PostComment";
import { PostCommentInput } from "../../pages/post/PostCommentInput";
import PostOptionsId from "../../pages/post/PostOptionId";
import VideoPreviewModalPreview from "../../pages/post/VideoPreviewModalProfile";


export function PostFeedIdModalProfile({
  postId,
  post,
  onClose,
  user,
  total,
  others = [],
  me,
  counts = {},
  setShowReactions,
  currentUser,
  allUsers = [],
  getColor,
  showReactions,
  reactionList = [],
  toggleReaction,
  onLikeClick,
  myReaction,
  focusCommentInput,
  reactionLoading,
  postComments = [],
  setPostComments,
  commentInputRef,
  image,
  setImage,
  loading,
  setLoading,
  newComment,
  setNewComment,
  emojiList,
  showEmoji,
  setShowEmoji,
  chats = [],
  firstUser,
  showUsersPopup,
  setShowUsersPopup,
  setEditContent,
  setSelectedPost,
  setShowEditModal,
  setPosts,
  fetchProfile,
  setEmojiList,
  setPostIdModal,
  postIdModal,
  setShowEmojiPicker,
  showEmojiPicker,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
  onProfilePress,
  shareBaseUrl,
}) {
  const navigation = useNavigation();

  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [shares, setShares] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);

  const [videoPreviewOpen, setVideoPreviewOpen] = useState(false);
  const [videoIndex, setVideoIndex] = useState(0);

  const [shareError, setShareError] = useState("");

  if (!post) return null;

  const videos = useMemo(
    () => post.media?.filter((item) => item.type === "video") || [],
    [post.media]
  );

  const images = useMemo(
    () => post.media?.filter((item) => item.type === "image") || [],
    [post.media]
  );

  // Use your public website URL when sharing externally.
  // If no public URL is supplied, use the app's deep link.
  const shareUrl =
    post.share_url ||
    `${(shareBaseUrl || "https://al-islami.com").replace(/\/$/, "")}/post/${post.id}`;

  const openProfile = (userId) => {
    if (!userId) return;

    onClose?.();

    if (onProfilePress) {
      onProfilePress(userId);
      return;
    }

    navigation.navigate("Profile", { id: userId });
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
    if (!newComment?.trim() && !emoji && !imageFile) {
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      if (emoji) {
        formData.append("body", emoji);
      } else if (newComment?.trim()) {
        formData.append("body", newComment.trim());
      }

      if (imageFile) {
        // React Native file upload format.
        // imageFile should contain uri, name and type.
        formData.append("image", {
          uri: imageFile.uri,
          name: imageFile.name || "comment-image.jpg",
          type: imageFile.type || "image/jpeg",
        });
      }

      const response = await api.post(
        `/api/posts/${postId}/comments`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setPostComments((previous) =>
        parentId
          ? addReplyToComment(
              previous,
              parentId,
              response.data.comment
            )
          : [response.data.comment, ...previous]
      );

      setNewComment("");
      setImage(null);
      setShowEmoji(false);
    } catch (error) {
      console.error(
        error.response?.data || error
      );
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (platform) => {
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
        await Clipboard.setStringAsync(shareUrl);
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error(
        "Share failed:",
        error.response?.data || error
      );
    }
  };

  const shareToChat = async (chatId) => {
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
      setShareError("");
    } catch (error) {
      console.error(
        "Could not share to chats:",
        error.response?.data || error
      );
      setShareError("Some messages could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const toggleChatSelection = (chatId) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const getChatUser = (chat) => {
    return (
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student
    );
  };

  const getChatName = (chat) => {
    const chatUser = getChatUser(chat);

    const firstName = chatUser?.first_name || "";
    const lastName = chatUser?.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      chatUser?.name ||
      chat.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const chatUser = getChatUser(chat);

    return (
      chatUser?.profile_image ||
      chatUser?.profile_picture ||
      chatUser?.avatar ||
      chat.image ||
      null
    );
  };

  const renderSocialButton = (
    label,
    icon,
    color,
    platform
  ) => (
    <Pressable
      onPress={() => handleShare(platform)}
      className="flex-1 items-center py-3 active:opacity-60"
    >
      <MaterialCommunityIcons
        name={icon}
        size={29}
        color={color}
      />
      <Text className="text-xs text-gray-700 mt-1">
        {label}
      </Text>
    </Pressable>
  );

  return (
    <>
      {/* MAIN POST MODAL */}
      <Modal
        visible={!!post}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={onClose}
      >
        <View className="flex-1 bg-black/90 justify-center px-2 py-3">
          <View className="flex-1 bg-white rounded-xl overflow-hidden border border-gray-200">

            {/* HEADER */}
            <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
              <View className="flex-1 items-center">
                <Text className="font-semibold text-base text-gray-900">
                  {post.user?.name || "User"}'s Post
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                className="w-9 h-9 rounded-full items-center justify-center bg-gray-100"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#333"
                />
              </Pressable>
            </View>

            {/* POST CONTENT */}
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 15 }}
            >
              {/* USER INFO */}
              <View className="flex-row items-center justify-between mb-4">
                <Pressable
                  onPress={() => openProfile(post.user?.id)}
                  className="flex-row items-center flex-1"
                >
                  <View className="w-12 h-12 rounded-full bg-gray-900 items-center justify-center">
                    <Text className="text-white text-xl font-bold">
                      {post.user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </Text>
                  </View>

                  <View className="ml-3 flex-1">
                    <Text className="font-semibold text-sm text-gray-900">
                      {post.user?.name || "Unknown User"}
                    </Text>

                    <Text className="text-xs text-gray-500 mt-1">
                      {post.created_at}
                    </Text>
                  </View>
                </Pressable>

                <View className="bg-gray-100 rounded-full overflow-hidden">
                  <PostOptionsId
                    post={post}
                    chats={chats}
                  />
                </View>
              </View>

              {/* POST TEXT */}
              {!!post.content && (
                <Text className="text-sm text-gray-900 mb-4 leading-6">
                  {post.content}
                </Text>
              )}

              {/* POST IMAGES */}
              {images.length > 0 && (
                <View className="mb-3">
                  <ImageFlex
                    media={images}
                    postId={post.id}
                    post={post}
                    chats={chats}
                    setPosts={setPosts}
                    setEditContent={setEditContent}
                    setSelectedPost={setSelectedPost}
                    setShowEditModal={setShowEditModal}
                    fetchProfile={fetchProfile}
                    counts={counts}
                    total={total}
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
                </View>
              )}

              {/* POST VIDEOS */}
              {videos.map((item, index) => (
                <Pressable
                  key={item.id || index}
                  onPress={() => {
                    setVideoIndex(index);
                    setVideoPreviewOpen(true);
                  }}
                  className="mb-3"
                >
                  <View className="w-full h-60 rounded-xl bg-black items-center justify-center overflow-hidden">
                    <Ionicons
                      name="play-circle"
                      size={65}
                      color="#ffffff"
                    />
                    <Text className="text-white text-xs mt-2">
                      Play video
                    </Text>
                  </View>
                </Pressable>
              ))}

              {/* REACTION AND COMMENT COUNTS */}
              <View className="flex-row justify-between items-center border-t border-b border-gray-200 py-3 mt-2">
                <Pressable
                  onPress={() => setShowUsersPopup(true)}
                  className="flex-row items-center flex-1"
                >
                  <View className="flex-row mr-2">
                    {Object.keys(counts || {}).map((emoji) => (
                      <Text
                        key={emoji}
                        className="text-sm -mr-1"
                      >
                        {emoji}
                      </Text>
                    ))}
                  </View>

                  {total > 0 && (
                    <Text className="text-xs text-gray-700 flex-shrink">
                      {me ? "You" : firstUser?.name || ""}
                      {me && firstUser ? ", " : ""}
                      {!me && others.length > 0
                        ? firstUser?.name
                        : ""}
                      {others.length > 1
                        ? ` and ${others.length - 1} others`
                        : ""}
                    </Text>
                  )}
                </Pressable>

                <View className="flex-row items-center gap-3">
                  <View className="flex-row items-center">
                    <Text className="text-xs text-gray-600 mr-1">
                      {post.comments_count || 0}
                    </Text>
                    <Ionicons
                      name="chatbubble-outline"
                      size={16}
                      color="#6B7280"
                    />
                  </View>

                  <View className="flex-row items-center">
                    <Text className="text-xs text-gray-600 mr-1">
                      {post.shares_count || 0}
                    </Text>
                    <Ionicons
                      name="share-social-outline"
                      size={17}
                      color="#6B7280"
                    />
                  </View>
                </View>
              </View>

              {/* ACTION BUTTONS */}
              <View className="flex-row justify-around items-center py-3 border-b border-gray-100">
                <Pressable
                  onPress={onLikeClick}
                  onLongPress={() => setShowReactions(true)}
                  className="flex-row items-center gap-2 py-2"
                >
                  <Ionicons
                    name="thumbs-up-outline"
                    size={21}
                    color={myReaction ? "#2563EB" : "#555"}
                  />
                  <Text
                    className={`font-semibold ${
                      myReaction ? "text-blue-600" : "text-gray-700"
                    }`}
                  >
                    {myReaction || "Like"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={focusCommentInput}
                  className="flex-row items-center gap-2 py-2"
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={21}
                    color="#555"
                  />
                  <Text className="font-semibold text-gray-700">
                    Comment
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setShares(true)}
                  className="flex-row items-center gap-2 py-2"
                >
                  <Ionicons
                    name="share-social-outline"
                    size={21}
                    color="#555"
                  />
                  <Text className="font-semibold text-gray-700">
                    Share
                  </Text>
                </Pressable>
              </View>

              {/* REACTION PICKER */}
              {showReactions && (
                <View className="flex-row justify-center flex-wrap gap-4 py-3">
                  {reactionList.map((emoji) => (
                    <Pressable
                      key={emoji}
                      disabled={reactionLoading}
                      onPress={() => {
                        if (!reactionLoading) {
                          toggleReaction(emoji);
                          setShowReactions(false);
                        }
                      }}
                    >
                      <Text className="text-3xl">
                        {reactionLoading && myReaction === emoji
                          ? "⏳"
                          : emoji}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* COMMENTS */}
              <View className="mt-3">
                <PostComment
                  postId={post.id}
                  image={image}
                  post={post}
                  postComments={postComments}
                  setPostComments={setPostComments}
                  commentsByPost={commentsByPost}
                  setCommentsByPost={setCommentsByPost}
                />
              </View>
            </ScrollView>

            {/* COMMENT INPUT */}
            <View className="border-t border-gray-200">
              <PostCommentInput
                newComment={newComment}
                loading={loading}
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
        </View>
      </Modal>

      {/* VIDEO PREVIEW */}
      <VideoPreviewModalPreview
        open={videoPreviewOpen}
        setOpen={setVideoPreviewOpen}
        media={videos}
        index={videoIndex}
        setIndex={setVideoIndex}
        post={post}
        chats={chats}
        setPosts={setPosts}
        fetchProfile={fetchProfile}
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

      {/* SHARE OPTIONS MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full max-w-sm bg-white rounded-2xl p-5">

            <View className="flex-row items-center justify-between mb-2">
              <Text className="font-bold text-lg text-gray-900">
                Share
              </Text>

              <Pressable
                onPress={() => setShares(false)}
                className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#333" />
              </Pressable>
            </View>

            <Text className="text-xs text-gray-500 mb-5">
              Choose how you want to share this post.
            </Text>

            <Pressable
              onPress={() => {
                setMessageOpenShare(true);
                setShares(false);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200 mb-4"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563EB"
                />
              </View>

              <View className="flex-1 ml-3">
                <Text className="font-semibold text-sm text-gray-900">
                  Chat List
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Share with your chats
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={19}
                color="#888"
              />
            </Pressable>

            <View className="border-t border-gray-200 pt-3">
              <View className="flex-row">
                {renderSocialButton(
                  "Facebook",
                  "facebook",
                  "#1877F2",
                  "facebook"
                )}
                {renderSocialButton(
                  "WhatsApp",
                  "whatsapp",
                  "#25D366",
                  "whatsapp"
                )}
                {renderSocialButton(
                  "Twitter",
                  "twitter",
                  "#1DA1F2",
                  "twitter"
                )}
                {renderSocialButton(
                  "Telegram",
                  "telegram",
                  "#229ED9",
                  "telegram"
                )}
              </View>
            </View>

            <Pressable
              onPress={async () => {
                try {
                  await Share.share({
                    message: shareUrl,
                    url: shareUrl,
                  });
                } catch (error) {
                  console.error(error);
                }
              }}
              className="flex-row items-center justify-center bg-blue-600 rounded-xl py-3 mt-3"
            >
              <Ionicons
                name="share-outline"
                size={19}
                color="white"
              />
              <Text className="text-white font-semibold ml-2">
                More sharing options
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* SHARE TO CHAT MODAL */}
      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!sending) {
            setMessageOpenShare(false);
            setSelectedChats([]);
          }
        }}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="bg-white rounded-2xl p-5 flex-1 max-h-[85%]">

            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="font-bold text-lg text-gray-900">
                  Share to chat
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                disabled={sending}
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
                className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#333" />
              </Pressable>
            </View>

            {/* SELECTED COUNT */}
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable
                  onPress={() => setSelectedChats([])}
                  disabled={sending}
                >
                  <Text className="text-xs text-red-500 font-semibold">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            {/* CHAT LIST */}
            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    disabled={sending}
                    onPress={() => toggleChatSelection(chat.id)}
                    className={`flex-row items-center p-3 rounded-xl border mb-2 ${
                      isSelected
                        ? "bg-blue-50 border-blue-500"
                        : "border-gray-200"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full bg-gray-200"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-500 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`text-sm font-semibold ${
                          isSelected ? "text-blue-600" : "text-gray-900"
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
                <View className="items-center justify-center py-12">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={38}
                    color="#9CA3AF"
                  />
                  <Text className="text-sm text-gray-500 mt-3">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {!!shareError && (
              <Text className="text-red-500 text-xs mt-2">
                {shareError}
              </Text>
            )}

            {/* SEND */}
            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={handleSendToChats}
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
              className="mt-2 rounded-xl py-3 bg-gray-100 items-center"
            >
              <Text className="text-gray-700 font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* USERS WHO REACTED */}
      <Modal
        visible={!!showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <Pressable
          onPress={() => setShowUsersPopup(false)}
          className="flex-1 bg-black/40 justify-center items-center px-5"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="w-full max-w-sm max-h-[75%] bg-white rounded-xl p-4"
          >
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-xl font-bold text-gray-900">
                User Likes
              </Text>

              <Pressable
                onPress={() => setShowUsersPopup(false)}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons
                  name="close"
                  size={20}
                  color="#333"
                />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {allUsers.map((likedUser) => (
                <Pressable
                  key={likedUser.id}
                  onPress={() => {
                    setShowUsersPopup(false);
                    openProfile(likedUser.id);
                  }}
                  className="flex-row items-center gap-3 p-3 rounded-lg"
                >
                  <View
                    className="w-9 h-9 rounded-full items-center justify-center"
                    style={{
                      backgroundColor: "#2563EB",
                    }}
                  >
                    <Text className="text-white font-bold text-base">
                      {likedUser.id === currentUser?.id
                        ? "Y"
                        : likedUser.name?.charAt(0)?.toUpperCase() || "U"}
                    </Text>
                  </View>

                  <Text className="font-medium text-sm text-gray-800 flex-1">
                    {likedUser.id === currentUser?.id
                      ? "You"
                      : likedUser.name}
                  </Text>

                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color="#9CA3AF"
                  />
                </Pressable>
              ))}

              {allUsers.length === 0 && (
                <Text className="text-center text-gray-500 py-8">
                  No reactions yet.
                </Text>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
