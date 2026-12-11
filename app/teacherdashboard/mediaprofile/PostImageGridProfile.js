
import React, { useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import api from "../../Api/axios";

import ProfileImageCommentReactionShare from "../../pages/post/previewimagevideo/ProfileImageCommentReactionShare";

export default function PostImageGridProfile({
  media = [],
  post,
  chats = [],
  setEditContent,
  commentsByPost,
  setCommentsByPost,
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
  selectedChats = [],
  setSelectedChats,
  shareToChat,
  postIdModal,
  setSending,
  setMessageOpenShare,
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

  if (!Array.isArray(media) || media.length === 0) {
    return null;
  }

  const total = media.length;
  const visible = media.slice(0, 4);
  const remaining = total - 4;

  const openPreview = (i) => {
    setIndex(i);
    setOpen(true);
    setOpenOptionId(null);
  };

  const closePreview = () => {
    setOpen(false);
    setOpenOptionId(null);
  };

  const goPrevious = () => {
    setIndex((current) => Math.max(current - 1, 0));
  };

  const goNext = () => {
    setIndex((current) => Math.min(current + 1, media.length - 1));
  };

  const handleTouchStart = (event) => {
    touchStartX.current = event.nativeEvent.pageX;
    touchStartY.current = event.nativeEvent.pageY;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const deltaX = event.nativeEvent.pageX - touchStartX.current;
    const deltaY = event.nativeEvent.pageY - touchStartY.current;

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

  const handleDelete = async (mediaId, postId) => {
    if (!mediaId || !postId) return;

    try {
      setLoadingProfile(true);

      const response = await api.delete(`/api/image/media/${mediaId}`);

      if (fetchProfile) {
        await fetchProfile();
      }

      if (setPosts) {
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
                  (itemMedia) => itemMedia.id !== mediaId
                ),
              };
            })
          );
        }
      }

      setOpen(false);
      setShowDeleteModalId(false);
      setOpenOptionId(null);
      setIndex(0);
    } catch (error) {
      console.error("Delete image error:", error);
    } finally {
      setLoadingProfile(false);
    }
  };

  const openDeleteConfirmation = () => {
    const current = media[index];

    setSelectedMediaId(current?.id);
    setSelectedPostId(post?.id);
    setOpenOptionId(null);
    setShowDeleteModalId(true);
  };

  const openEdit = () => {
    setSelectedPost?.(post);
    setEditContent?.(post?.content || "");
    setShowEditModal?.(true);
    setOpenOptionId(null);
    setOpen(false);
  };

  const toggleChatSelection = (chatId) => {
    setSelectedChats?.((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const cancelChatShare = () => {
    setMessageOpenShare?.(false);
    setSelectedChats?.([]);
  };

  const sendToSelectedChats = async () => {
    if (!selectedChats.length || sending) return;

    try {
      setSending?.(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats?.([]);
      setMessageOpenShare?.(false);
    } catch (error) {
      console.error("Share to chat error:", error);
    } finally {
      setSending?.(false);
    }
  };

  const renderImage = (item, heightClass = "h-40") => (
    <Image
      source={{ uri: item?.url }}
      resizeMode="cover"
      className={`w-full ${heightClass} rounded-md bg-gray-200`}
    />
  );

  return (
    <View className="w-full">
      {/* ONE IMAGE */}
      {total === 1 && (
        <Pressable onPress={() => openPreview(0)}>
          <Image
            source={{ uri: media[0]?.url }}
            resizeMode="cover"
            className="w-full h-80 rounded-md bg-gray-200"
          />
        </Pressable>
      )}

      {/* TWO IMAGES */}
      {total === 2 && (
        <View className="flex-row gap-1">
          {media.map((item, i) => (
            <Pressable
              key={item.id ?? i}
              onPress={() => openPreview(i)}
              className="flex-1"
            >
              {renderImage(item, "h-40")}
            </Pressable>
          ))}
        </View>
      )}

      {/* THREE IMAGES */}
      {total === 3 && (
        <View className="flex-row gap-1">
          <Pressable
            onPress={() => openPreview(0)}
            className="flex-1"
          >
            {renderImage(media[0], "h-80")}
          </Pressable>

          <View className="flex-1 gap-1">
            {media.slice(1).map((item, i) => (
              <Pressable
                key={item.id ?? i}
                onPress={() => openPreview(i + 1)}
              >
                {renderImage(item, "h-[158px]")}
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* FOUR OR MORE IMAGES */}
      {total >= 4 && (
        <View className="flex-row flex-wrap gap-1">
          {visible.map((item, i) => (
            <Pressable
              key={item.id ?? i}
              onPress={() => openPreview(i)}
              className="w-[49.5%] relative"
            >
              {renderImage(item, "h-40")}

              {i === 3 && remaining > 0 && (
                <View className="absolute inset-0 bg-black/60 rounded-md items-center justify-center">
                  <Text className="text-white text-3xl font-bold">
                    +{remaining}
                  </Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      )}

      {/* IMAGE PREVIEW */}
      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 bg-black">
          {/* TOP ACTIONS */}
          <View className="absolute top-12 right-4 z-50 flex-row items-center gap-3">
            <Pressable
              onPress={closePreview}
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons name="close" size={25} color="#111827" />
            </Pressable>

            <Pressable
              onPress={() =>
                setOpenOptionId((previous) =>
                  previous === media[index]?.id ? null : media[index]?.id
                )
              }
              className="w-10 h-10 rounded-full bg-white items-center justify-center"
            >
              <Ionicons name="ellipsis-vertical" size={23} color="#111827" />
            </Pressable>
          </View>

          {/* OPTIONS MENU */}
          {openOptionId === media[index]?.id && (
            <View className="absolute top-24 right-4 z-50 w-40 rounded-xl bg-white p-2 shadow-lg">
              {!!post?.content?.trim() && (
                <Pressable
                  onPress={openEdit}
                  className="flex-row items-center gap-3 px-3 py-3"
                >
                  <Ionicons name="create-outline" size={19} color="#374151" />
                  <Text className="text-gray-800 font-medium">Edit post</Text>
                </Pressable>
              )}

              <Pressable
                onPress={openDeleteConfirmation}
                className="flex-row items-center gap-3 px-3 py-3"
              >
                <Ionicons name="trash-outline" size={19} color="#dc2626" />
                <Text className="text-red-600 font-medium">Delete image</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setOpenOptionId(null);
                  setShares?.(true);
                }}
                className="flex-row items-center gap-3 px-3 py-3"
              >
                <Ionicons name="share-social-outline" size={19} color="#374151" />
                <Text className="text-gray-800 font-medium">Share</Text>
              </Pressable>
            </View>
          )}

          {/* IMAGE AND SWIPE AREA */}
          <View
            className="flex-1 items-center justify-center px-3"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {media[index]?.url ? (
              <Image
                source={{ uri: media[index].url }}
                resizeMode="contain"
                className="w-full h-[78%]"
              />
            ) : null}

            {/* PREVIOUS */}
            {index > 0 && (
              <Pressable
                onPress={goPrevious}
                className="absolute left-3 top-1/2 w-11 h-11 rounded-full bg-black/60 border border-white items-center justify-center"
              >
                <Ionicons name="chevron-back" size={28} color="white" />
              </Pressable>
            )}

            {/* NEXT */}
            {index < total - 1 && (
              <Pressable
                onPress={goNext}
                className="absolute right-3 top-1/2 w-11 h-11 rounded-full bg-black/60 border border-white items-center justify-center"
              >
                <Ionicons name="chevron-forward" size={28} color="white" />
              </Pressable>
            )}

            {/* IMAGE COUNTER */}
            {total > 1 && (
              <View className="absolute bottom-8 self-center rounded-full bg-black/70 px-4 py-2">
                <Text className="text-white text-xs font-medium">
                  {index + 1} / {total}
                </Text>
              </View>
            )}
          </View>

          {/* REACTIONS / COMMENTS / SHARING CONTROLS */}
          <View className="absolute right-2 top-1/2 z-30">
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
              handleShare={handleShare}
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

          {/* SHARE OPTIONS */}
          {shares && (
            <View className="absolute inset-0 z-[60] bg-black/75 items-center justify-center px-5">
              <View className="w-full max-w-sm rounded-2xl bg-white p-5">
                <Pressable
                  onPress={() => setShares?.(false)}
                  className="self-end"
                >
                  <Ionicons name="close-circle" size={27} color="#4b5563" />
                </Pressable>

                <Text className="text-gray-900 text-center text-lg font-bold">
                  Share
                </Text>
                <Text className="text-gray-500 text-center text-xs mt-1 mb-5">
                  Choose how you want to share this
                </Text>

                <Pressable
                  onPress={() => {
                    setMessageOpenShare?.(true);
                    setShares?.(false);
                  }}
                  className="flex-row items-center gap-3 rounded-xl border border-gray-200 p-3"
                >
                  <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                    <Ionicons name="chatbubbles" size={23} color="#2563eb" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-gray-900">Chat List</Text>
                    <Text className="text-xs text-gray-500 mt-1">
                      Share with your chats
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={19} color="#9ca3af" />
                </Pressable>

                <View className="border-t border-gray-200 mt-5 pt-4">
                  <View className="flex-row justify-around">
                    <SocialShare
                      name="facebook"
                      label="Facebook"
                      color="#1877F2"
                      onPress={() => handleShare?.("facebook")}
                    />
                    <SocialShare
                      name="whatsapp"
                      label="WhatsApp"
                      color="#25D366"
                      onPress={() => handleShare?.("whatsapp")}
                    />
                    <SocialShare
                      name="twitter"
                      label="Twitter"
                      color="#1DA1F2"
                      onPress={() => handleShare?.("twitter")}
                    />
                    <SocialShare
                      name="telegram"
                      label="Telegram"
                      color="#229ED9"
                      onPress={() => handleShare?.("telegram")}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* SHARE TO CHAT */}
          {messageOpenShare && (
            <View className="absolute inset-0 z-[70] bg-black/80 items-center justify-center px-4 py-8">
              <View className="w-full max-w-md max-h-[85%] rounded-2xl bg-white p-4">
                <View className="flex-row items-center justify-between mb-4">
                  <View>
                    <Text className="text-gray-900 font-bold text-lg">
                      Share to chat
                    </Text>
                    <Text className="text-gray-500 text-xs mt-1">
                      Select one or more chats
                    </Text>
                  </View>

                  <Pressable onPress={cancelChatShare}>
                    <Ionicons name="close-circle" size={27} color="#4b5563" />
                  </Pressable>
                </View>

                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-xs text-gray-500">
                    {selectedChats.length === 0
                      ? "No chat selected"
                      : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                  </Text>

                  {selectedChats.length > 0 && (
                    <Pressable onPress={() => setSelectedChats?.([])}>
                      <Text className="text-xs text-red-600 font-semibold">
                        Clear
                      </Text>
                    </Pressable>
                  )}
                </View>

                <ScrollView
                  className="flex-shrink"
                  keyboardShouldPersistTaps="handled"
                >
                  {chats.map((chat) => {
                    const isSelected = selectedChats.includes(chat.id);

                    const chatUser =
                      chat.other_user ||
                      chat.other ||
                      chat.teacher ||
                      chat.student;

                    const fullName =
                      `${chatUser?.first_name || ""} ${chatUser?.last_name || ""}`.trim() ||
                      chatUser?.name ||
                      chat.name ||
                      "Unknown User";

                    const avatar =
                      chatUser?.profile_image ||
                      chatUser?.profile_picture ||
                      chatUser?.avatar ||
                      chat.image;

                    return (
                      <Pressable
                        key={chat.id}
                        onPress={() => toggleChatSelection(chat.id)}
                        className={`flex-row items-center gap-3 rounded-xl border p-3 mb-2 ${
                          isSelected
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 bg-white"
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

                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            className={`font-medium text-sm ${
                              isSelected ? "text-blue-700" : "text-gray-900"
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
                            isSelected ? "bg-blue-600" : "border-2 border-gray-300"
                          }`}
                        >
                          {isSelected && (
                            <Ionicons name="checkmark" size={18} color="white" />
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
                        color="#9ca3af"
                      />
                      <Text className="text-gray-500 text-sm mt-2">
                        No chats available
                      </Text>
                    </View>
                  )}
                </ScrollView>

                <Pressable
                  disabled={sending || selectedChats.length === 0}
                  onPress={sendToSelectedChats}
                  className={`mt-4 rounded-xl py-3 flex-row items-center justify-center gap-2 ${
                    sending || selectedChats.length === 0
                      ? "bg-gray-400"
                      : "bg-blue-600"
                  }`}
                >
                  {sending ? (
                    <ActivityIndicator color="white" />
                  ) : (
                    <Ionicons name="send" size={17} color="white" />
                  )}
                  <Text className="text-white font-semibold">
                    {sending
                      ? "Sending..."
                      : `Send${selectedChats.length ? ` (${selectedChats.length})` : ""}`}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={cancelChatShare}
                  disabled={sending}
                  className="mt-2 rounded-xl py-3 bg-gray-100 items-center"
                >
                  <Text className="text-gray-700 font-medium">Cancel</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* DELETE CONFIRMATION */}
      <Modal
        visible={showDeleteModalId}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowDeleteModalId(false)}
      >
        <View className="flex-1 bg-black/60 items-center justify-center px-6">
          <View className="w-full max-w-sm rounded-2xl bg-white p-5">
            <Text className="text-gray-900 font-bold text-lg text-center">
              Delete Image
            </Text>
            <Text className="text-gray-600 text-sm text-center mt-2">
              Are you sure you want to delete this image?
            </Text>

            <View className="flex-row justify-end gap-3 mt-6">
              <Pressable
                onPress={() => setShowDeleteModalId(false)}
                disabled={loadingProfile}
                className="px-4 py-2.5 rounded-lg bg-gray-700"
              >
                <Text className="text-white font-medium">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={() => handleDelete(selectedMediaId, selectedPostId)}
                disabled={loadingProfile}
                className="px-4 py-2.5 min-w-24 rounded-lg bg-red-600 items-center"
              >
                {loadingProfile ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-medium">Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function SocialShare({ name, label, color, onPress }) {
  return (
    <Pressable onPress={onPress} className="items-center gap-2 px-1">
      <FontAwesome5 name={name} size={25} color={color} />
      <Text className="text-gray-600 text-[10px]">{label}</Text>
    </Pressable>
  );
}
