
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  Linking,
  Share,
  Alert,
} from "react-native";

import {
  Ionicons,
  FontAwesome5,
} from "@expo/vector-icons";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";

import { PostFeedIdModalProfile } from "../mediaprofile/PostFeedIdModalProfile";

import ImageGridCommentReactionShare from "../../pages/post/previewimagevideo/ImageGridCommentReactionShare";

export default function ImageGridProfileId({
  media = [],
  post,
  chats = [],
  loading,
  setNewComment,
  emojiList,
  setEmojiList,
  newComment,
  postComments,
  setPostComments,
  setLoading,
  showEmoji,
  setShowEmoji,
  video,
  setVideo,
  user,
  image,
  setImage,
  commentsByPost,
  setCommentsByPost,
  shareBaseUrl,
}) {
  const { user: currentUser } = useAuth();

  const [openOptionId, setOpenOptionId] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);

  const [openPreview, setOpenPreview] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);

  const [showUsersPopup, setShowUsersPopup] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const [counts, setCounts] = useState(post?.reaction_counts || {});
  const [myReaction, setMyReaction] = useState(
    post?.my_reaction || null
  );

  const [usersPreview, setUsersPreview] = useState([]);
  const [postIdModal, setPostIdModal] = useState(null);

  const [reactionLoading, setReactionLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const commentInputRef = useRef(null);

  const shareUrl =
    post?.share_url ||
    (shareBaseUrl && post?.id
      ? `${shareBaseUrl.replace(/\/$/, "")}/post/${post.id}`
      : "");

  const reactionList = ["❤️", "👍", "😂", "😮", "😢", "🔥"];

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}`,
  };

  const handleShare = async (platform) => {
    try {
      if (!shareUrl) {
        Alert.alert(
          "Share unavailable",
          "A public post URL is not available. Pass shareBaseUrl or provide post.share_url."
        );
        return;
      }

      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          message: shareUrl,
          url: shareUrl,
        });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error("Share error:", error);
      Alert.alert("Error", "Unable to share this post.");
    }
  };

  const shareToChat = async (chatId) => {
    if (!shareUrl) {
      Alert.alert(
        "Share unavailable",
        "A public post URL is not available."
      );
      return;
    }

    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
  };

  const toggleReaction = async (emoji) => {
    if (!currentUser) {
      Alert.alert("Login required", "Please log in to react.");
      return;
    }

    if (reactionLoading) return;

    setReactionLoading(true);

    try {
      if (myReaction === emoji) {
        setMyReaction(null);

        setCounts((previous) => {
          const updated = { ...previous };
          updated[emoji] = Number(updated[emoji] || 0) - 1;

          if (updated[emoji] <= 0) {
            delete updated[emoji];
          }

          return updated;
        });

        setUsersPreview((previous) =>
          previous.filter((item) => item.id !== currentUser.id)
        );

        await api.delete(`/api/post/${post.id}/reaction`);
        return;
      }

      setCounts((previous) => {
        const updated = { ...previous };

        if (myReaction) {
          updated[myReaction] =
            Number(updated[myReaction] || 1) - 1;

          if (updated[myReaction] <= 0) {
            delete updated[myReaction];
          }
        }

        updated[emoji] = Number(updated[emoji] || 0) + 1;

        return updated;
      });

      setMyReaction(emoji);

      const response = await api.post(
        `/api/post/${post.id}/reaction`,
        { emoji }
      );

      if (response?.data?.counts) {
        setCounts(response.data.counts);
      }

      if (response?.data?.users) {
        setUsersPreview(response.data.users.slice(0, 6));
      }

      if (response?.data?.my_reaction) {
        setMyReaction(response.data.my_reaction);
      }
    } catch (error) {
      console.error("Reaction error:", error);
      Alert.alert("Error", "Unable to update reaction.");
    } finally {
      setReactionLoading(false);
      setShowReactions(false);
    }
  };

  const onLikeClick = () => {
    toggleReaction(myReaction || "👍");
  };

  useEffect(() => {
    let mounted = true;

    const fetchReactions = async () => {
      try {
        const response = await api.get(
          `/api/post/${post.id}/reactions`
        );

        if (!mounted) return;

        setCounts(response.data.counts || {});
        setUsersPreview(response.data.users || []);
        setMyReaction(response.data.my_reaction || null);
      } catch (error) {
        console.error("Fetch reactions error:", error);
      }
    };

    if (post?.id) {
      fetchReactions();
    }

    return () => {
      mounted = false;
    };
  }, [post?.id]);

  const total = Object.values(counts || {}).reduce(
    (sum, value) => sum + Number(value || 0),
    0
  );

  const uniqueUsers = Array.from(
    new Map(usersPreview.map((item) => [item.id, item])).values()
  );

  const me = uniqueUsers.find(
    (item) => item.id === currentUser?.id
  );

  const others = uniqueUsers.filter(
    (item) => item.id !== currentUser?.id
  );

  const firstUser = others[0];

  const allUsers = uniqueUsers;

  const colors = [
    "bg-red-400",
    "bg-blue-400",
    "bg-green-400",
    "bg-purple-400",
    "bg-pink-400",
    "bg-yellow-400",
    "bg-orange-400",
    "bg-indigo-400",
    "bg-teal-400",
    "bg-cyan-400",
    "bg-emerald-400",
    "bg-lime-400",
    "bg-amber-400",
    "bg-rose-400",
    "bg-fuchsia-400",
    "bg-violet-400",
    "bg-sky-400",
    "bg-slate-400",
    "bg-gray-400",
    "bg-zinc-400",
    "bg-stone-400",
    "bg-neutral-400",
    "bg-red-500",
    "bg-blue-500",
  ];

  const getColor = (value) => {
    if (!value) return "bg-gray-400";

    const stringValue = String(value);
    let hash = 0;

    for (let i = 0; i < stringValue.length; i++) {
      hash =
        stringValue.charCodeAt(i) +
        ((hash << 5) - hash);
    }

    return colors[Math.abs(hash) % colors.length];
  };

  const focusCommentInput = () => {
    setTimeout(() => {
      commentInputRef.current?.focus?.();
    }, 100);
  };

  const closePreview = () => {
    setOpenPreview(false);
    setOpenOptionId(false);
  };

  const closeChatShare = () => {
    if (sending) return;

    setMessageOpenShare(false);
    setSelectedChats([]);
  };

  const sendToSelectedChats = async () => {
    if (sending || selectedChats.length === 0) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);

      Alert.alert("Success", "Post shared successfully.");
    } catch (error) {
      console.error("Share to chat error:", error);
      Alert.alert("Error", "Unable to share to the selected chats.");
    } finally {
      setSending(false);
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

  if (!media || media.length === 0) {
    return null;
  }

  return (
    <View className="w-full mb-4 px-3">
      {/* IMAGE GRID */}
      <View className="flex-row flex-wrap gap-2">
        {media.slice(0, 4).map((item, index) => (
          <Pressable
            key={item.id || index}
            onPress={() => {
              setPreviewIndex(index);
              setOpenPreview(true);
            }}
            className="w-[48%] overflow-hidden rounded-xl bg-gray-200"
          >
            <Image
              source={{ uri: item.url }}
              className="w-full aspect-square"
              resizeMode="cover"
            />

            {index === 3 && media.length > 4 && (
              <View className="absolute inset-0 bg-black/60 items-center justify-center">
                <Text className="text-white text-2xl font-bold">
                  +{media.length - 4}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {/* IMAGE PREVIEW */}
      <Modal
        visible={openPreview}
        transparent
        animationType="fade"
        onRequestClose={closePreview}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black justify-center items-center">
          {media[previewIndex]?.url ? (
            <Image
              source={{ uri: media[previewIndex].url }}
              className="w-full h-[75%]"
              resizeMode="contain"
            />
          ) : null}

          {/* PREVIEW HEADER */}
          <View className="absolute top-12 right-4 flex-row items-center gap-3">
            <Pressable
              onPress={closePreview}
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons name="close" size={25} color="#111827" />
            </Pressable>

            <Pressable
              onPress={() => setOpenOptionId((previous) => !previous)}
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={23}
                color="#111827"
              />
            </Pressable>
          </View>

          {/* PREVIEW OPTIONS */}
          {openOptionId && (
            <View className="absolute top-24 right-4 bg-white rounded-xl w-36 p-2">
              <Pressable
                onPress={() => {
                  setOpenOptionId(false);
                  setShares(true);
                }}
                className="flex-row items-center p-3"
              >
                <Ionicons
                  name="share-social-outline"
                  size={19}
                  color="#111827"
                />
                <Text className="ml-3 text-gray-900 font-semibold">
                  Share
                </Text>
              </Pressable>
            </View>
          )}

          {/* PREVIOUS IMAGE */}
          <Pressable
            disabled={previewIndex <= 0}
            onPress={() =>
              setPreviewIndex((previous) =>
                Math.max(previous - 1, 0)
              )
            }
            className="absolute left-3 top-1/2 w-10 h-10 rounded-full bg-black/50 items-center justify-center"
          >
            <Ionicons
              name="chevron-back"
              size={28}
              color="white"
            />
          </Pressable>

          {/* NEXT IMAGE */}
          <Pressable
            disabled={previewIndex >= media.length - 1}
            onPress={() =>
              setPreviewIndex((previous) =>
                Math.min(previous + 1, media.length - 1)
              )
            }
            className="absolute right-3 top-1/2 w-10 h-10 rounded-full bg-black/50 items-center justify-center"
          >
            <Ionicons
              name="chevron-forward"
              size={28}
              color="white"
            />
          </Pressable>

          {/* IMAGE COUNTER */}
          <View className="absolute bottom-8 self-center bg-black/60 px-4 py-2 rounded-full">
            <Text className="text-white text-sm">
              {previewIndex + 1} / {media.length}
            </Text>
          </View>

          {/* REACTION / COMMENT / SHARE CONTROLS */}
          <View className="absolute bottom-20 right-3">
            <ImageGridCommentReactionShare
              post={post}
              setOpen={closePreview}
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
              chats={chats}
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
        </View>
      </Modal>

      {/* SHARE OPTIONS MODAL */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center px-5">
          <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Share
              </Text>

              <Pressable
                onPress={() => setShares(false)}
                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#6B7280" />
              </Pressable>
            </View>

            <Text className="text-gray-500 text-sm mb-5">
              Choose how you want to share this post.
            </Text>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-5"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563EB"
                />
              </View>

              <View className="flex-1 ml-3">
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Chat List
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Share with your chats
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={20}
                color="#9CA3AF"
              />
            </Pressable>

            <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <View className="flex-row justify-between">
                <Pressable
                  onPress={() => handleShare("facebook")}
                  className="items-center flex-1"
                >
                  <FontAwesome5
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
                  className="items-center flex-1"
                >
                  <FontAwesome5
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
                  className="items-center flex-1"
                >
                  <FontAwesome5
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
                  className="items-center flex-1"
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
        onRequestClose={closeChatShare}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 max-h-[85%]">
            {/* HEADER */}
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
                onPress={closeChatShare}
                disabled={sending}
                className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 items-center justify-center"
              >
                <Ionicons name="close" size={21} color="#6B7280" />
              </Pressable>
            </View>

            {/* SELECTED COUNT */}
            <View className="flex-row justify-between items-center mb-3">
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
              className="flex-grow"
              showsVerticalScrollIndicator={false}
            >
              {(chats || []).map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    disabled={sending}
                    onPress={() => {
                      setSelectedChats((previous) =>
                        previous.includes(chat.id)
                          ? previous.filter((id) => id !== chat.id)
                          : [...previous, chat.id]
                      );
                    }}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/30"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full bg-gray-200"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`font-semibold text-sm ${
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
                          size={18}
                          color="white"
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {(!chats || chats.length === 0) && (
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={36}
                    color="#9CA3AF"
                  />
                  <Text className="text-gray-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* SEND BUTTON */}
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
                <>
                  <ActivityIndicator color="white" size="small" />
                  <Text className="text-white font-semibold ml-2">
                    Sending...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons
                    name="send"
                    size={18}
                    color="white"
                  />
                  <Text className="text-white font-semibold ml-2">
                    Send
                    {selectedChats.length > 0
                      ? ` (${selectedChats.length})`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>

            {/* CANCEL */}
            <Pressable
              onPress={closeChatShare}
              disabled={sending}
              className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
            >
              <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* POST DETAIL MODAL */}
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
