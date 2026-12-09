
import { useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";

import { Check, CheckCheck, Lock } from "lucide-react-native";

import { useUserOnlineStatus } from "../online/UseUserOnlineStatus";
import { useAuth } from "../../layout/AuthProvider";

const colors = [
  "#f87171",
  "#60a5fa",
  "#4ade80",
  "#c084fc",
  "#f472b6",
  "#facc15",
  "#fb923c",
  "#818cf8",
  "#2dd4bf",
  "#22d3ee",
  "#34d399",
  "#a3e635",
  "#fbbf24",
  "#fb7185",
  "#e879f9",
  "#a78bfa",
  "#38bdf8",
  "#94a3b8",
  "#9ca3af",
  "#a1a1aa",
  "#a8a29e",
  "#a3a3a3",
  "#ef4444",
  "#3b82f6",
];

const getColor = (name = "") => {
  const index = name.charCodeAt(0) % colors.length;
  return colors[index];
};

const getInitial = (name) => {
  if (!name) return "?";
  return name.charAt(0).toUpperCase();
};

const formatTime = (date) => {
  if (!date) return "";

  const now = new Date();
  const messageDate = new Date(date);

  if (Number.isNaN(messageDate.getTime())) return "";

  const isToday =
    now.toDateString() === messageDate.toDateString();

  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  const isYesterday =
    yesterday.toDateString() === messageDate.toDateString();

  if (isToday) {
    return messageDate
      .toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .replace(" ", "");
  }

  if (isYesterday) {
    return "Yesterday";
  }

  const diffDays =
    (now.getTime() - messageDate.getTime()) /
    (1000 * 60 * 60 * 24);

  if (diffDays >= 0 && diffDays < 7) {
    return messageDate.toLocaleDateString([], {
      weekday: "long",
    });
  }

  return messageDate.toLocaleDateString([], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function ChatItem({
  chat,
  authUser,
  activeChat,
  openChat,
  openUserReels,
  reelUsers,
}) {
  const { user } = useAuth();

  const [showAvatarPreview, setShowAvatarPreview] =
    useState(false);

  const other =
    chat?.other_user ??
    chat?.other ??
    (chat.teacher_id === user?.id
      ? chat.student
      : chat.teacher);

  const chatUserId = Number(other?.id);

  const chatReelUserIndex = Array.isArray(reelUsers)
    ? reelUsers.findIndex((reelUser) => {
        const reelUserId = Number(
          reelUser?.user?.id ?? reelUser?.user_id
        );

        const reels = Array.isArray(reelUser?.reels)
          ? reelUser.reels
          : [];

        const reelUserIds = reels.map((reel) =>
          Number(reel?.user_id)
        );

        return (
          reelUserId === chatUserId ||
          reelUserIds.includes(chatUserId)
        );
      })
    : -1;

  const chatUserReels =
    chatReelUserIndex >= 0 &&
    Array.isArray(reelUsers?.[chatReelUserIndex]?.reels)
      ? reelUsers[chatReelUserIndex].reels
      : [];

  const hasChatUserReel = chatUserReels.length > 0;

  const hasUnviewedChatUserReel = chatUserReels.some(
    (reel) => reel?.has_viewed !== true
  );

  const isGroup = chat.type === "group";

  const isRestrictedMember =
    isGroup &&
    ["pending", "rejected", "removed", "left"].includes(
      chat.membership_status
    );

  const lastMessage = isRestrictedMember
    ? null
    : chat.latest_message;

  const blockedByMe = chat.block_info?.blocked_by_me;
  const blockedMe = chat.block_info?.blocked_me;

  const isMine =
    Number(lastMessage?.sender_id) === Number(authUser?.id);

  const { online: isOnline } = useUserOnlineStatus(
    other?.id || null
  );

  const displayName = isGroup
    ? chat?.name || "Unnamed Group"
    : `${other?.first_name ?? ""} ${
        other?.last_name ?? ""
      }`.trim() || "Unknown User";

  const shortDisplayName =
    displayName.length > 20
      ? `${displayName.slice(0, 20)}...`
      : displayName;

  const avatarName = isGroup
    ? displayName
    : chat?.other
      ? chat.other.first_name
      : `${other?.first_name ?? ""} ${
          other?.last_name ?? ""
        }`.trim();

  const senderName =
    isGroup && !isRestrictedMember
      ? isMine
        ? "You"
        : lastMessage?.sender?.first_name
      : null;

  const isRead = chat.latest_message_status === "read";

  const getMessagePreview = (message) => {
    if (isRestrictedMember) {
      switch (chat.membership_status) {
        case "pending":
          return "Waiting for admin approval";
        case "rejected":
          return "Request rejected";
        case "left":
          return "🚪 You left this group";
        case "removed":
          return "🚫 You were removed from this group";
        default:
          return "";
      }
    }

    if (!message) return "Start chatting";

    switch (message.type) {
      case "system":
      case "link":
      case "reel":
      case "text":
      case "meeting_invite":
        return message.message || "";

      case "voice":
        return "🎤 Voice Message";

      case "audio":
        return "🎧 Audio";

      case "video":
        return "🎥 Video";

      case "image":
        return "🖼 Photo";

      case "file":
        return "📎 Document";

      default:
        return message.message || "Start chatting";
    }
  };

  const handleAvatarPress = () => {
    if (chatReelUserIndex !== -1 && hasChatUserReel) {
      openUserReels?.(chatReelUserIndex);
      return;
    }

    setShowAvatarPreview(true);
  };

  const handleChatPress = () => {
    if (blockedMe) return;
    openChat?.(chat);
  };

  const renderAvatar = (large = false) => {
    const imageSize = large ? 288 : 48;

    if (isGroup && chat.image_url) {
      return (
        <Image
          source={{ uri: chat.image_url }}
          style={{
            width: imageSize,
            height: imageSize,
            borderRadius: large ? 16 : 100,
          }}
          resizeMode="cover"
        />
      );
    }

    return (
      <View
        className="items-center justify-center"
        style={{
          width: imageSize,
          height: imageSize,
          borderRadius: 999,
          backgroundColor: getColor(avatarName),
        }}
      >
        <Text
          className="font-bold text-white"
          style={{
            fontSize: large ? 120 : 24,
          }}
        >
          {getInitial(avatarName)}
        </Text>
      </View>
    );
  };

  return (
    <>
      <Pressable
        onPress={handleChatPress}
        disabled={blockedMe}
        className={`flex-row items-center gap-3 px-4 py-4 border-b border-gray-200 dark:border-gray-800 ${
          activeChat?.id === chat.id
            ? "border-l-4 border-l-blue-800"
            : ""
        } ${blockedMe ? "opacity-50" : ""}`}
      >
        {/* AVATAR */}
        <Pressable
          onPress={handleAvatarPress}
          className="relative"
          style={{
            width: 48,
            height: 48,
            borderRadius: 999,
            borderWidth: hasChatUserReel ? 2 : 0,
            borderColor: hasChatUserReel
              ? hasUnviewedChatUserReel
                ? "#22c55e"
                : "#111827"
              : "transparent",
          }}
        >
          <View className="overflow-hidden rounded-full">
            {renderAvatar()}
          </View>

          {/* ONLINE INDICATOR */}
          {isOnline && (
            <View className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-500 border-2 border-white dark:border-gray-900" />
          )}

          {/* BLOCK OVERLAY */}
          {blockedMe && (
            <View className="absolute inset-0 bg-black/50 rounded-full items-center justify-center">
              <Lock size={17} color="#ffffff" />
            </View>
          )}
        </Pressable>

        {/* CHAT DETAILS */}
        <View className="flex-1 min-w-0">
          {/* TOP ROW */}
          <View className="flex-row items-center justify-between">
            <Text
              numberOfLines={1}
              className="flex-1 font-semibold text-base text-gray-900 dark:text-white mr-2"
            >
              {shortDisplayName}
            </Text>

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {formatTime(lastMessage?.created_at)}
            </Text>
          </View>

          {/* MESSAGE PREVIEW AND STATUS */}
          <View className="flex-row items-center justify-between mt-2">
            <View className="flex-1 flex-row items-center mr-2">
              {isRestrictedMember ? (
                <Text
                  numberOfLines={1}
                  className={`text-xs ${
                    chat.membership_status === "pending"
                      ? "text-green-700"
                      : chat.membership_status === "rejected"
                        ? "text-red-600"
                        : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {getMessagePreview(null)}
                </Text>
              ) : blockedMe ? (
                <Text
                  numberOfLines={1}
                  className="text-xs text-gray-500 dark:text-gray-400"
                >
                  You cannot reply to this conversation
                </Text>
              ) : (
                <Text
                  numberOfLines={1}
                  className="text-xs text-gray-600 dark:text-gray-400"
                >
                  {isGroup && senderName ? (
                    <Text className="font-semibold text-gray-800 dark:text-gray-200">
                      {senderName}:{" "}
                    </Text>
                  ) : null}
                  {getMessagePreview(lastMessage)}
                </Text>
              )}
            </View>

            {/* MESSAGE STATUS */}
            <View className="flex-row items-center gap-2">
              {!blockedMe &&
                isMine &&
                !isRestrictedMember &&
                (isGroup ? (
                  isRead ? (
                    <CheckCheck size={16} color="#3b82f6" />
                  ) : isOnline ? (
                    <CheckCheck size={16} color="#9ca3af" />
                  ) : (
                    <Check size={16} color="#9ca3af" />
                  )
                ) : isRead ? (
                  <View
                    className="w-5 h-5 rounded-full items-center justify-center"
                    style={{
                      backgroundColor: getColor(
                        chat.latest_message_read_by_name ||
                          other?.first_name
                      ),
                    }}
                  >
                    <Text className="text-white text-[10px] font-bold">
                      {getInitial(
                        chat.latest_message_read_by_name ||
                          other?.first_name
                      )}
                    </Text>
                  </View>
                ) : isOnline ? (
                  <CheckCheck size={16} color="#9ca3af" />
                ) : (
                  <Check size={16} color="#9ca3af" />
                ))}

              {/* UNREAD COUNT */}
              {!blockedMe &&
                !isRestrictedMember &&
                chat.unread_count > 0 &&
                activeChat?.id !== chat.id && (
                  <View className="bg-green-500 rounded-full min-w-5 h-5 px-1.5 items-center justify-center">
                    <Text className="text-white text-xs font-semibold">
                      {chat.unread_count}
                    </Text>
                  </View>
                )}
            </View>
          </View>

          {/* BLOCK LABELS */}
          {blockedByMe && (
            <View className="self-start mt-2 bg-red-100 dark:bg-red-950 px-2 py-1 rounded">
              <Text className="text-xs text-red-700 dark:text-red-300">
                You blocked this user
              </Text>
            </View>
          )}

          {blockedMe && (
            <View className="self-start mt-2 bg-red-100 dark:bg-red-950 px-2 py-1 rounded">
              <Text className="text-xs text-red-600 dark:text-red-300">
                {other?.first_name} blocked you
              </Text>
            </View>
          )}
        </View>
      </Pressable>

      {/* AVATAR PREVIEW */}
      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <Pressable
          onPress={() => setShowAvatarPreview(false)}
          className="flex-1 bg-black/85 items-center justify-center px-5"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="items-center justify-center"
          >
            {renderAvatar(true)}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
