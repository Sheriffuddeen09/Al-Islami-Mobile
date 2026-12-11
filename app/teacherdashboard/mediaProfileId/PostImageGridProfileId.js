
import React, { useRef, useState } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
} from "react-native";

import {
  Ionicons,
  FontAwesome5,
} from "@expo/vector-icons";

import api from "../../Api/axios";

import ProfileImageCommentReactionShare from "../../pages/post/previewimagevideo/ProfileImageCommentReactionShare";

export default function PostImageGridProfileId({
  media = [],
  commentsByPost,
  setCommentsByPost,
  post,
  chats = [],
  setEditContent,
  setSelectedPost,
  setShowEditModal,
  setPosts,
  fetchProfile,
  currentUser,
  total_reaction,
  me,
  reactionList,
  reactionLoading,
  myReaction,
  toggleReaction,
  onLikeClick,
  setEmojiList,
  focusCommentInput,
  emojiList,
  showEmoji,
  setShowEmoji,
  loading,
  newComment,
  setNewComment,
  commentInputRef,
  postComments,
  setPostComments,
  getColor,
  setShowReactions,
  showReactions,
  showUsersPopup,
  setShowUsersPopup,
  showEmojiPicker,
  setShowEmojiPicker,
  allUsers,
  firstUser,
  counts,
  others,
  setLoading,
  setPostIdModal,
  setShares,
  shares,
  handleShare,
  sending,
  messageOpenShare,
  selectedChats,
  setSelectedChats,
  shareToChat,
  postIdModal,
  setSending,
  setMessageOpenShare,
  shareBaseUrl,
}) {
  const [open, setOpen] = useState(false);
  const [showDeleteModalId, setShowDeleteModalId] = useState(false);
  const [openOptionId, setOpenOptionId] = useState(null);

  const [index, setIndex] = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [selectedMediaId, setSelectedMediaId] = useState(null);
  const [selectedPostId, setSelectedPostId] = useState(null);

  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const shareUrl =
    post?.share_url ||
    (shareBaseUrl && post?.id
      ? `${shareBaseUrl.replace(/\/$/, "")}/post/${post.id}`
      : "");

  if (!media || media.length === 0) {
    return null;
  }

  const total = media.length;
  const current = media[index];

  // ---------------------------------------------------------
  // DELETE IMAGE
  // ---------------------------------------------------------

  const handleDelete = async (mediaId, postId) => {
    if (!mediaId || !postId || loadingProfile) return;

    try {
      setLoadingProfile(true);

      const response = await api.delete(
        `/api/image/media/${mediaId}`
      );

      if (fetchProfile) {
        await fetchProfile();
      }

      if (response.data.post_deleted) {
        setPosts((previous) =>
          previous.filter((item) => item.id !== postId)
        );
      } else {
        setPosts((previous) =>
          previous.map((item) => {
            if (item.id !== postId) return item;

            return {
              ...item,
              media: (item.media || []).filter(
                (mediaItem) => mediaItem.id !== mediaId
              ),
            };
          })
        );
      }

      setOpen(false);
      setShowDeleteModalId(false);
      setOpenOptionId(null);
      setIndex(0);
      setSelectedMediaId(null);
      setSelectedPostId(null);
    } catch (error) {
      console.error("Delete image error:", error);

      Alert.alert(
        "Delete failed",
        error?.response?.data?.message ||
          "Unable to delete this image."
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  // ---------------------------------------------------------
  // PREVIEW
  // ---------------------------------------------------------

  const openPreview = (imageIndex) => {
    setIndex(imageIndex);
    setOpen(true);
    setOpenOptionId(null);
  };

  const closePreview = () => {
    setOpen(false);
    setOpenOptionId(null);
  };

  const goPrevious = () => {
    setIndex((previous) => Math.max(previous - 1, 0));
  };

  const goNext = () => {
    setIndex((previous) =>
      Math.min(previous + 1, media.length - 1)
    );
  };

  // ---------------------------------------------------------
  // SWIPE HANDLING
  // ---------------------------------------------------------

  const handleTouchStart = (event) => {
    const touch = event.nativeEvent;

    touchStartX.current = touch.pageX;
    touchStartY.current = touch.pageY;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const touch = event.nativeEvent;

    const deltaX = touch.pageX - touchStartX.current;
    const deltaY = touch.pageY - touchStartY.current;

    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(deltaX) < Math.abs(deltaY)) return;
    if (Math.abs(deltaX) < 50) return;

    if (deltaX < 0) {
      goNext();
    } else {
      goPrevious();
    }
  };

  // ---------------------------------------------------------
  // EDIT POST
  // ---------------------------------------------------------

  const editPost = () => {
    setSelectedPost(post);
    setEditContent(post?.content || "");
    setShowEditModal(true);
    setOpenOptionId(null);
    closePreview();
  };

  // ---------------------------------------------------------
  // SHARE
  // ---------------------------------------------------------

  const sharePost = async (platform) => {
    if (!shareUrl && !handleShare) {
      Alert.alert(
        "Share unavailable",
        "A public post URL is not available."
      );
      return;
    }

    try {
      if (handleShare) {
        await handleShare(platform);
        return;
      }

      if (!shareUrl) {
        Alert.alert(
          "Share unavailable",
          "Please provide post.share_url or shareBaseUrl."
        );
        return;
      }

      const encodedUrl = encodeURIComponent(shareUrl);

      const links = {
        facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
        whatsapp: `https://wa.me/?text=${encodedUrl}`,
        twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
        telegram: `https://t.me/share/url?url=${encodedUrl}`,
      };

      if (links[platform]) {
        await Linking.openURL(links[platform]);
      } else {
        await Share.share({
          message: shareUrl,
          url: shareUrl,
        });
      }
    } catch (error) {
      console.error("Share error:", error);
      Alert.alert("Error", "Unable to share this post.");
    }
  };

  const sendSelectedChats = async () => {
    if (sending || !selectedChats?.length) return;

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

      Alert.alert(
        "Error",
        "Unable to share with all selected chats."
      );
    } finally {
      setSending(false);
    }
  };

  const closeChatShare = () => {
    if (sending) return;

    setMessageOpenShare(false);
    setSelectedChats([]);
  };

  const getChatUser = (chat) =>
    chat.other_user ||
    chat.other ||
    chat.teacher ||
    chat.student ||
    {};

  const getChatName = (chat) => {
    const chatUser = getChatUser(chat);

    const name =
      `${chatUser.first_name || ""} ${chatUser.last_name || ""}`.trim();

    return (
      name ||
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

  // ---------------------------------------------------------
  // IMAGE TILE
  // ---------------------------------------------------------

  const renderImage = (item, imageIndex, extraClass = "") => (
    <Pressable
      key={item.id ?? imageIndex}
      onPress={() => openPreview(imageIndex)}
      className={`overflow-hidden bg-gray-200 dark:bg-gray-800 ${extraClass}`}
    >
      <Image
        source={{ uri: item.url }}
        className="w-full h-full"
        resizeMode="cover"
      />
    </Pressable>
  );

  // ---------------------------------------------------------
  // IMAGE GRID LAYOUT
  // ---------------------------------------------------------

  const renderGrid = () => {
    if (total === 1) {
      return (
        <View className="w-full">
          {renderImage(
            media[0],
            0,
            "w-full h-[350px] rounded-xl"
          )}
        </View>
      );
    }

    if (total === 2) {
      return (
        <View className="flex-row gap-1 w-full">
          {media.map((item, imageIndex) =>
            renderImage(
              item,
              imageIndex,
              "flex-1 h-48 rounded-lg"
            )
          )}
        </View>
      );
    }

    if (total === 3) {
      return (
        <View className="flex-row gap-1 w-full">
          <View className="flex-1">
            {renderImage(
              media[0],
              0,
              "w-full h-[300px] rounded-lg"
            )}
          </View>

          <View className="flex-1 gap-1">
            {renderImage(
              media[1],
              1,
              "w-full h-[149px] rounded-lg"
            )}

            {renderImage(
              media[2],
              2,
              "w-full h-[149px] rounded-lg"
            )}
          </View>
        </View>
      );
    }

    return (
      <View className="flex-row flex-wrap gap-1">
        {media.slice(0, 4).map((item, imageIndex) => (
          <Pressable
            key={item.id ?? imageIndex}
            onPress={() => openPreview(imageIndex)}
            className="w-[49%] h-40 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-800"
          >
            <Image
              source={{ uri: item.url }}
              className="w-full h-full"
              resizeMode="cover"
            />

            {imageIndex === 3 && total > 4 && (
              <View className="absolute inset-0 bg-black/60 items-center justify-center">
                <Text className="text-white text-3xl font-bold">
                  +{total - 4}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    );
  };

  return (
    <View className="w-full">
      {/* IMAGE GRID */}
      {renderGrid()}

      {/* --------------------------------------------------- */}
      {/* IMAGE PREVIEW MODAL */}
      {/* --------------------------------------------------- */}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 bg-black/95">
          {/* TOP BUTTONS */}
          <View className="absolute top-12 right-4 z-50 flex-row items-center gap-3">
            <Pressable
              onPress={closePreview}
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons
                name="close"
                size={25}
                color="#111827"
              />
            </Pressable>

            <Pressable
              onPress={() =>
                setOpenOptionId((previous) =>
                  previous === current?.id
                    ? null
                    : current?.id
                )
              }
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons
                name="ellipsis-vertical"
                size={23}
                color="#111827"
              />
            </Pressable>
          </View>

          {/* OPTIONS MENU */}
          {openOptionId === current?.id && (
            <View className="absolute top-24 right-4 z-50 w-40 rounded-xl bg-white p-2 shadow-xl">
              {!!post?.content?.trim() && (
                <Pressable
                  onPress={editPost}
                  className="flex-row items-center p-3"
                >
                  <Ionicons
                    name="create-outline"
                    size={19}
                    color="#374151"
                  />
                  <Text className="ml-3 text-gray-800 font-semibold">
                    Edit
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => {
                  setSelectedMediaId(current?.id);
                  setSelectedPostId(post?.id);
                  setShowDeleteModalId(true);
                  setOpenOptionId(null);
                }}
                className="flex-row items-center p-3"
              >
                <Ionicons
                  name="trash-outline"
                  size={19}
                  color="#DC2626"
                />
                <Text className="ml-3 text-red-600 font-semibold">
                  Delete
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setOpenOptionId(null);
                  setShares(true);
                }}
                className="flex-row items-center p-3"
              >
                <Ionicons
                  name="share-social-outline"
                  size={19}
                  color="#374151"
                />
                <Text className="ml-3 text-gray-800 font-semibold">
                  Share
                </Text>
              </Pressable>
            </View>
          )}

          {/* IMAGE AND SWIPE AREA */}
          <View
            className="flex-1 justify-center items-center px-3"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {current?.url && (
              <Image
                source={{ uri: current.url }}
                className="w-full h-[78%]"
                resizeMode="contain"
              />
            )}

            {/* PREVIOUS */}
            {index > 0 && (
              <Pressable
                onPress={goPrevious}
                className="absolute left-3 top-1/2 w-10 h-10 rounded-full bg-black/60 border border-white items-center justify-center"
              >
                <Ionicons
                  name="chevron-back"
                  size={27}
                  color="white"
                />
              </Pressable>
            )}

            {/* NEXT */}
            {index < media.length - 1 && (
              <Pressable
                onPress={goNext}
                className="absolute right-3 top-1/2 w-10 h-10 rounded-full bg-black/60 border border-white items-center justify-center"
              >
                <Ionicons
                  name="chevron-forward"
                  size={27}
                  color="white"
                />
              </Pressable>
            )}

            {/* REACTION / COMMENT CONTROLS */}
            <View className="absolute right-0 top-1/2 -translate-y-1/2">
              <ProfileImageCommentReactionShare
                post={post}
                counts={counts}
                total={total_reaction}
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
                handleShare={sharePost}
                sending={sending}
                messageOpenShare={messageOpenShare}
                selectedChats={selectedChats}
                setSelectedChats={setSelectedChats}
                setSending={setSending}
                shareToChat={shareToChat}
                postIdModal={postIdModal}
                setOpen={closePreview}
              />
            </View>

            {/* IMAGE COUNTER */}
            {media.length > 1 && (
              <View className="absolute bottom-8 self-center bg-black/70 px-4 py-2 rounded-full">
                <Text className="text-white text-xs font-semibold">
                  {index + 1} / {media.length}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* --------------------------------------------------- */}
      {/* SHARE OPTIONS MODAL */}
      {/* --------------------------------------------------- */}

      <Modal
        visible={!!shares}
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
                <Ionicons
                  name="close"
                  size={21}
                  color="#6B7280"
                />
              </Pressable>
            </View>

            <Text className="text-sm text-gray-500 mb-5">
              Choose how you want to share this.
            </Text>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center p-3 border border-gray-200 dark:border-gray-700 rounded-xl mb-5"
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
                  onPress={() => sharePost("facebook")}
                  className="flex-1 items-center"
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
                  onPress={() => sharePost("whatsapp")}
                  className="flex-1 items-center"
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
                  onPress={() => sharePost("twitter")}
                  className="flex-1 items-center"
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
                  onPress={() => sharePost("telegram")}
                  className="flex-1 items-center"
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

      {/* --------------------------------------------------- */}
      {/* SHARE TO CHAT MODAL */}
      {/* --------------------------------------------------- */}

      <Modal
        visible={!!messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={closeChatShare}
      >
        <View className="flex-1 bg-black/70 justify-center px-4 py-8">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-5 max-h-[85%]">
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
                <Ionicons
                  name="close"
                  size={21}
                  color="#6B7280"
                />
              </Pressable>
            </View>

            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-xs text-gray-500">
                {!selectedChats?.length
                  ? "No chat selected"
                  : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
              </Text>

              {!!selectedChats?.length && (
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

            <ScrollView
              className="flex-grow"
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
                          size={18}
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
                    size={36}
                    color="#9CA3AF"
                  />
                  <Text className="text-gray-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              disabled={sending || !selectedChats?.length}
              onPress={sendSelectedChats}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                sending || !selectedChats?.length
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
                    Send ({selectedChats.length})
                  </Text>
                </>
              )}
            </Pressable>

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

      {/* --------------------------------------------------- */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* --------------------------------------------------- */}

      <Modal
        visible={showDeleteModalId}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!loadingProfile) {
            setShowDeleteModalId(false);
          }
        }}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="w-full max-w-sm bg-white rounded-2xl p-5">
            <View className="items-center mb-3">
              <View className="w-14 h-14 rounded-full bg-red-100 items-center justify-center">
                <Ionicons
                  name="trash-outline"
                  size={28}
                  color="#DC2626"
                />
              </View>
            </View>

            <Text className="font-bold text-lg text-gray-900 text-center mb-2">
              Delete Image
            </Text>

            <Text className="text-gray-600 text-sm text-center">
              Are you sure you want to delete this image?
            </Text>

            <View className="flex-row justify-end gap-2 mt-6">
              <Pressable
                disabled={loadingProfile}
                onPress={() => setShowDeleteModalId(false)}
                className="bg-gray-800 px-4 py-3 rounded-lg"
              >
                <Text className="text-white text-sm font-semibold">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={loadingProfile}
                onPress={() =>
                  handleDelete(
                    selectedMediaId,
                    selectedPostId
                  )
                }
                className="bg-red-600 px-4 py-3 rounded-lg min-w-24 items-center"
              >
                {loadingProfile ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white text-sm font-semibold">
                    Delete
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
