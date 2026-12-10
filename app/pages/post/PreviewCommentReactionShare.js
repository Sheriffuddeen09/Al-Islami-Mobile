
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { Ionicons, FontAwesome } from "@expo/vector-icons";

const EXTRA_EMOJIS = [
  "😀", "😂", "🥰", "😍", "🤩", "😊",
  "😎", "😭", "😢", "😡", "🤔", "🙌",
  "👏", "🙏", "❤️", "💖", "🔥", "👍",
  "👎", "🎉", "💯", "🤝", "🥳", "😮",
  "😅", "🤣", "😘", "💪", "✨", "🌹",
];

export default function PreviewCommentReactionShare({
  chats,
  post,
  currentUser,
  total,
  me,
  commentsByPost,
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
  allUsers = [],
  firstUser,
  counts = {},
  others = [],
  setLoading,
  setPostIdModal,
  setShares,
  shares,
  setMessageOpenShare,
  handleShare,
  sending,
  messageOpenShare,
  selectedChats,
  setSelectedChats,
  setSending,
  shareToChat,
  postIdModal,

  onOpenProfile,
}) {
  const [emojiModalOpen, setEmojiModalOpen] = useState(false);

  const openComment = () => {
    setPostIdModal(post);
    setPostComments(commentsByPost?.[post.id] || []);
    focusCommentInput?.();
  };

  const selectReaction = (emoji) => {
    if (reactionLoading) return;
    toggleReaction(emoji);
    setEmojiModalOpen(false);
    setShowEmojiPicker?.(false);
  };

  const openProfile = (user) => {
    setShowUsersPopup(false);
    onOpenProfile?.(user.id);
  };

  return (
    <>
      {/* MAIN ACTION AREA */}
      <View className="flex-row items-start justify-between px-4 mt-4">
        {/* REACTION SUMMARY */}
        <View className="flex-1 min-w-0">
          {total > 0 && (
            <View className="flex-row items-center flex-wrap">
              <View className="flex-row items-center mr-2">
                {Object.keys(counts).map((emoji) => (
                  <Text
                    key={emoji}
                    className="text-xs -mr-1"
                  >
                    {emoji}
                  </Text>
                ))}
              </View>

              <View className="flex-row items-center flex-wrap">
                {me && (
                  <>
                    <Pressable onPress={() => setShowUsersPopup(true)}>
                      <Text className="font-semibold text-xs">
                        You
                      </Text>
                    </Pressable>

                    {total > 1 && (
                      <Text className="text-xs">, </Text>
                    )}
                  </>
                )}

                {firstUser && (
                  <Pressable onPress={() => setShowUsersPopup(true)}>
                    <Text className="font-semibold text-xs">
                      {firstUser.name}
                    </Text>
                  </Pressable>
                )}

                {others.length > 1 && (
                  <>
                    <Text className="text-xs"> and </Text>

                    <Pressable onPress={() => setShowUsersPopup(true)}>
                      <Text className="font-semibold text-xs">
                        {others.length - 1} other
                        {others.length - 1 > 1 ? "s" : ""}
                      </Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          )}
        </View>

        {/* ACTION BUTTONS */}
        <View className="flex-col items-center bg-black/30 py-5 px-3 rounded-xl gap-5">
          {/* LIKE / REACTION */}
          <View className="items-center">
            <Pressable
              onLongPress={() => setShowReactions(true)}
              onPress={onLikeClick}
              className={`items-center justify-center rounded-full ${
                myReaction ? "bg-white px-2 py-1" : ""
              }`}
            >
              <Ionicons
                name="thumbs-up"
                size={25}
                color={myReaction ? "#1e40af" : "#ffffff"}
              />
            </Pressable>

            {myReaction ? (
              <Text className="text-white text-xs mt-1">
                {myReaction}
              </Text>
            ) : null}

            {/* REACTION OPTIONS */}
            {showReactions && (
              <View className="flex-row items-center bg-white rounded-full px-2 py-2 mt-2 gap-2">
                {reactionList.map((emoji) => (
                  <Pressable
                    key={emoji}
                    disabled={reactionLoading}
                    onPress={() => selectReaction(emoji)}
                  >
                    <Text
                      className={`text-2xl ${
                        reactionLoading ? "opacity-40" : ""
                      }`}
                    >
                      {reactionLoading && myReaction === emoji
                        ? "⏳"
                        : emoji}
                    </Text>
                  </Pressable>
                ))}

                <Pressable
                  disabled={reactionLoading}
                  onPress={() => setEmojiModalOpen(true)}
                  className="w-8 h-8 rounded-full bg-gray-200 items-center justify-center"
                >
                  <Text className="text-xl text-gray-700">+</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* COMMENT */}
          <Pressable
            onPress={openComment}
            className="items-center"
          >
            <Ionicons
              name="chatbubble-outline"
              size={25}
              color="white"
            />

            <Text className="text-red-500 text-xs font-bold mt-1">
              {post?.comments_count || 0}
            </Text>
          </Pressable>

          {/* SHARE */}
          <Pressable
            onPress={() => setShares(true)}
            className="items-center"
          >
            <Ionicons
              name="share-social-outline"
              size={25}
              color="white"
            />

            <Text className="text-red-500 text-xs font-bold mt-1">
              {post?.shares_count || 0}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* FULL EMOJI PICKER */}
      <Modal
        visible={emojiModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEmojiModalOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/60 justify-center items-center px-5"
          onPress={() => setEmojiModalOpen(false)}
        >
          <Pressable
            className="bg-white rounded-2xl p-4 w-full max-w-md"
            onPress={(event) => event.stopPropagation()}
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-gray-900">
                Choose a reaction
              </Text>

              <Pressable onPress={() => setEmojiModalOpen(false)}>
                <Ionicons name="close" size={25} color="#333" />
              </Pressable>
            </View>

            <ScrollView className="max-h-72">
              <View className="flex-row flex-wrap justify-center">
                {EXTRA_EMOJIS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => selectReaction(emoji)}
                    className="w-12 h-12 items-center justify-center"
                  >
                    <Text className="text-3xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* USERS WHO REACTED */}
      <Modal
        visible={!!showUsersPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUsersPopup(false)}
      >
        <Pressable
          className="flex-1 bg-black/60 justify-center items-center px-5"
          onPress={() => setShowUsersPopup(false)}
        >
          <Pressable
            className="w-full max-w-md max-h-[80%] rounded-xl p-4 bg-white"
            onPress={(event) => event.stopPropagation()}
          >
            {/* HEADER */}
            <View className="flex-row items-center justify-between py-3">
              <Text className="text-xl font-bold text-gray-900">
                User Likes
              </Text>

              <Pressable
                onPress={() => setShowUsersPopup(false)}
                className="w-9 h-9 rounded-full items-center justify-center"
              >
                <Ionicons name="close" size={24} color="#333" />
              </Pressable>
            </View>

            {/* USER LIST */}
            <ScrollView>
              {allUsers.map((user) => (
                <Pressable
                  key={user.id}
                  onPress={() => openProfile(user)}
                  className="flex-row items-center gap-3 p-2 rounded-lg"
                >
                  <View
                    className={`w-10 h-10 rounded-full items-center justify-center ${
                      getColor?.(user.id) || "bg-gray-400"
                    }`}
                  >
                    <Text className="text-white text-lg font-bold">
                      {user.id === currentUser?.id
                        ? "Y"
                        : user.name?.charAt(0)?.toUpperCase() || "?"}
                    </Text>
                  </View>

                  <Text className="text-sm font-medium text-gray-900 flex-1">
                    {user.id === currentUser?.id
                      ? "You"
                      : user.name}
                  </Text>

                  {user.id === currentUser?.id && (
                    <Text className="text-xs text-gray-500">
                      You
                    </Text>
                  )}
                </Pressable>
              ))}

              {allUsers.length === 0 && (
                <Text className="text-gray-500 text-center py-6">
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
