
import React, {
  useRef,
  useEffect,
  useState,
  useMemo,
  useCallback,
} from "react";

import {
  View,
  Text,
  Pressable,
  FlatList,
  Image,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  ArrowLeft,
  Video,
  Phone,
  MoreVertical,
  X,
  Minus,
  ChevronUp,
  ChevronDown,
  Forward,
  Search,
  MessageCircle,
} from "lucide-react-native";

import api from "../../Api/axios";

import MessageItem from "./MessageItem";
import ChatInput from "./ChatInput";
import { ChatSkeleton } from "./ChatSkeleton";
import { PinnedMessagesBar } from "./PinnedMessagesBar";
import UserStatusDots from "../online/OnlineStatuesDots";
import CallModal from "./CallModal";
import MenuComponent from "./MenuComponent";
import MeetingForwardModal from "./MeetingForwardModal";

import Toast from "react-native-toast-message";
import { useAuth } from "../../layout/AuthProvider";

const COLORS = [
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
  const index = name.charCodeAt(0) % COLORS.length;
  return COLORS[index];
};

const getInitial = (name) => {
  if (!name) return "?";
  return name.charAt(0).toUpperCase();
};

const formatDateHeader = (date) => {
  if (!date) return "";

  const d = new Date(date);

  if (isNaN(d.getTime())) return "";

  const today = new Date();

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (d.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (d.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  const diffDays =
    (today.getTime() - d.getTime()) /
    (1000 * 60 * 60 * 24);

  if (diffDays >= 0 && diffDays < 7) {
    return d.toLocaleDateString("en-US", {
      weekday: "long",
    });
  }

  return d
    .toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    })
    .replace(/ /g, "/");
};

export default function MessageBox({
  openChat,
  activeChat,
  messages = [],
  setMessages,
  authUser,
  loadingMessages,
  isTyping,
  setIsTyping,
  onBack,
  chatId,
  bottomRef,
  setToast,
  setActiveChat,
  chats,
  setCommunityMessages,
  setReplyingTo,
  replyingTo,
  setChats,

  paused,
  trimMap,
  trimAppliedMap,
  unreadDividerRef,
  stopRecording,
  sendText,
  sendFile,
  zoomMap,
  setTrimAppliedMap,
  setTrimMap,
  recording,
  setDurationMap,
  setShowPreview,
  durationMap,
  setZoomMap,
  selected,
  cropAppliedMap,
  croppedAreaPixels,
  setCrop,
  crop,
  setCropAppliedMap,
  setCroppedImages,
  croppedImages,
  setCroppedAreaPixels,
  setCaption,
  caption,
  previewUrls,
  files,
  showPreview,
  text,
  setText,
  fileInputRef,
  setPreviewUrls,
  setSelected,
  setFiles,
  timerRef,
  setRecording,
  audioChunksRef,
  mediaRecorderRef,
  setPaused,
  messageRefs,
  unreadCount,
  setUnreadCount,
  loadingChats,
  lastReadMessageId,
  setLastReadMessageId,
  communities,
  setActiveCommunity,
  openCommunity,
  setShowChannel,
  onToggleSettings,
  setMobileView,
  mobileView,
  setIsMinimized,
  isMinimized,
  uiMode,
  showSettings,
  incomingCall,
  setIncomingCall,
  callMode,
  setCallMode,
  meetingData,
  setMeetingData,
  forwardMessage,
  setForwardMessage,
  openUserReels,
  reelUsers,
  setMessagesMap,
  messagesCacheRef,
  setShowList,
  isLargeScreen,
  descriptions,
  setDescriptions,
  activeIndex,
  setActiveIndex,
}) {
  const { user } = useAuth();

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const listRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const lastMessageCount = useRef(messages.length);
  const isUserNearBottom = useRef(true);
  const unreadRequestRef = useRef(false);
  const highlightTimerRef = useRef(null);

  // Keep the existing messageRefs object usable by child components.
  const internalMessageRefs = useRef({});

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [isCaller, setIsCaller] = useState(false);

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const [isScrolling, setIsScrolling] = useState(false);
  const [showNewBtn, setShowNewBtn] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState(false);

  const [forwardMode, setForwardMode] = useState(false);
  const [selectedMessages, setSelectedMessages] = useState([]);

  const [showScrollButton, setShowScrollButton] = useState(false);

  const [selectedMsg, setSelectedMsg] = useState(null);
  const [showReactionPopup, setShowReactionPopup] = useState(null);

  const [highlightedMessageId, setHighlightedMessageId] =
    useState(null);

  const [uiState, setUiState] = useState({
    mode: null,
    message: null,
    openMenu: false,
  });

  const [activeMenuId, setActiveMenuId] = useState(null);

  // --------------------------------------------------
  // SELECTED MESSAGE IDS
  // Supports either IDs or message objects in selectedMessages.
  // --------------------------------------------------

  const selectedMessageIds = useMemo(() => {
    return selectedMessages.map((item) =>
      typeof item === "object" ? item.id : item
    );
  }, [selectedMessages]);

  const hasSelection = selectedMessages.length > 0;

  // --------------------------------------------------
  // GROUP PERMISSIONS
  // --------------------------------------------------

  const status = activeChat?.membership_status;
  const role = activeChat?.my_role;

  const isGroup = activeChat?.type === "group";
  const isAdmin = role === "admin";

  const onlyAdminSend =
    activeChat?.only_admin_send === 1 ||
    activeChat?.only_admin_send === true;

  const isPending = status === "pending";
  const isRejected = status === "rejected";
  const isRemoved = status === "removed";

  const canSendMessage = isGroup
    ? isAdmin || (status === "approved" && !onlyAdminSend)
    : true;

  const blockAllInput = isGroup
    ? isPending ||
      isRejected ||
      isRemoved ||
      status === "left" ||
      !canSendMessage
    : false;

  const isRestrictedGroupUser =
    isGroup &&
    ["pending", "rejected", "removed", "left"].includes(status);

  // --------------------------------------------------
  // FETCH GROUPS
  // --------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchGroups = async () => {
      try {
        setLoadingGroups(true);

        const res = await api.get("/api/groups");

        if (mounted) {
          setGroups(
            Array.isArray(res.data) ? res.data : []
          );
        }
      } catch (err) {
        console.log("Fetch groups error:", err);
      } finally {
        if (mounted) {
          setLoadingGroups(false);
        }
      }
    };

    fetchGroups();

    return () => {
      mounted = false;
    };
  }, []);

  // --------------------------------------------------
  // CLEANUP
  // --------------------------------------------------

  useEffect(() => {
    return () => {
      clearTimeout(scrollTimerRef.current);
      clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // --------------------------------------------------
  // MESSAGE SEARCH
  // --------------------------------------------------

  const listToRender = useMemo(() => {
    if (!searchQuery.trim()) return messages;

    const query = searchQuery.toLowerCase();

    return messages.filter((message) =>
      message.message?.toLowerCase().includes(query)
    );
  }, [messages, searchQuery]);

  const handleSearch = (value) => {
    setSearchMode(true);
    setSearchQuery(value);
  };

  // --------------------------------------------------
  // COMMUNITY
  // --------------------------------------------------

  const openChannel = async (community) => {
    await openCommunity(community);
    setShowChannel(true);
  };

  const openCommunityMessage = async (
    communityId,
    messageId
  ) => {
    try {
      const community = communities?.find(
        (item) =>
          Number(item.id) === Number(communityId)
      );

      if (!community) return;

      setShowChannel(true);

      await openChannel(community);

      // The community screen owns its own FlatList.
      // Pass the target ID so it can scroll to that message.
      setCommunityMessages?.((prev) => ({
        ...prev,
        scrollToMessageId: messageId,
      }));
    } catch (err) {
      console.error("Open community message error:", err);
    }
  };

  // --------------------------------------------------
  // MEETING FORWARDING
  // --------------------------------------------------

  const handleSendMeeting = async (
    meeting,
    selectedTargets
  ) => {
    try {
      const targets = selectedTargets.map((item) => {
        const [type, id] = item.split("-");

        return {
          type,
          id: Number(id),
        };
      });

      await api.post("/api/meeting/send", {
        meeting,
        targets,
      });

      Toast.show({
        type: "success",
        text1: "Meeting invitation sent",
      });
    } catch (err) {
      console.error(
        "Meeting forwarding error:",
        err.response?.data || err
      );

      Toast.show({
        type: "error",
        text1: "Failed to send meeting invitation",
      });

      throw err;
    }
  };

  // --------------------------------------------------
  // SCROLL HANDLING
  // --------------------------------------------------

  const handleMessagesScroll = useCallback((event) => {
    const {
      contentOffset,
      contentSize,
      layoutMeasurement,
    } = event.nativeEvent;

    const distanceFromBottom =
      contentSize.height -
      contentOffset.y -
      layoutMeasurement.height;

    const nearBottom = distanceFromBottom < 100;

    isUserNearBottom.current = nearBottom;

    setShowScrollButton(!nearBottom);

    if (nearBottom) {
      setShowNewBtn(false);
      setNewCount(0);
    }

    setIsScrolling(true);

    clearTimeout(scrollTimerRef.current);

    scrollTimerRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 700);
  }, []);

  const scrollToBottom = useCallback((animated = true) => {
    listRef.current?.scrollToEnd({ animated });

    setShowNewBtn(false);
    setNewCount(0);
    setShowScrollButton(false);

    isUserNearBottom.current = true;
  }, []);

  const scrollToMessage = useCallback(
    (message) => {
      if (!message?.id) return;

      const index = listToRender.findIndex(
        (item) =>
          Number(item.id) === Number(message.id)
      );

      if (index < 0) return;

      setHighlightedMessageId(message.id);

      try {
        listRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.5,
        });
      } catch (err) {
        listRef.current?.scrollToOffset({
          offset: Math.max(0, index * 100),
          animated: true,
        });
      }

      clearTimeout(highlightTimerRef.current);

      highlightTimerRef.current = setTimeout(() => {
        setHighlightedMessageId(null);
      }, 1800);
    },
    [listToRender]
  );

  const handleScrollToMessage = (message) => {
    scrollToMessage(message);
  };

  // --------------------------------------------------
  // SMART SCROLL
  // --------------------------------------------------

  useEffect(() => {
    const currentCount = messages.length;
    const previousCount = lastMessageCount.current;

    if (currentCount > previousCount) {
      const newMessages = messages.slice(previousCount);

      const hasIncoming = newMessages.some(
        (message) =>
          Number(message.sender_id) !== Number(authUser?.id)
      );

      if (isUserNearBottom.current) {
        requestAnimationFrame(() => {
          listRef.current?.scrollToEnd({
            animated: true,
          });
        });
      } else if (hasIncoming) {
        setShowNewBtn(true);
        setNewCount((prev) => prev + newMessages.length);
      }
    }

    lastMessageCount.current = currentCount;
  }, [messages, authUser?.id]);

  // --------------------------------------------------
  // UNREAD MESSAGE TRACKING
  // --------------------------------------------------

  const markChatAsRead = useCallback(async () => {
    if (
      !activeChat?.id ||
      !messages.length ||
      unreadRequestRef.current
    ) {
      return;
    }

    const lastMessage = messages[messages.length - 1];

    if (
      !lastMessage ||
      Number(lastMessage.sender_id) === Number(authUser?.id)
    ) {
      return;
    }

    unreadRequestRef.current = true;

    try {
      await api.post(
        `/api/chats/${activeChat.id}/read`,
        {
          last_read_message_id: lastMessage.id,
        }
      );

      setUnreadCount(0);
      setLastReadMessageId(lastMessage.id);

      setChats((prev) =>
        prev.map((chat) =>
          Number(chat.id) === Number(activeChat.id)
            ? {
                ...chat,
                unread_count: 0,
                last_read_message_id: lastMessage.id,
              }
            : chat
        )
      );
    } catch (err) {
      console.log("Mark chat read error:", err);
    } finally {
      unreadRequestRef.current = false;
    }
  }, [
    activeChat?.id,
    messages,
    authUser?.id,
    setUnreadCount,
    setLastReadMessageId,
    setChats,
  ]);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 70,
  }).current;

  const onViewableItemsChanged = useRef(
    ({ viewableItems }) => {
      if (!viewableItems?.length) return;

      const firstUnreadIndex = listToRender.findIndex(
        (message) =>
          Number(lastReadMessageId || 0) > 0 &&
          Number(message.id) > Number(lastReadMessageId)
      );

      if (firstUnreadIndex < 0) return;

      const unreadMessageVisible = viewableItems.some(
        (item) =>
          item.index === firstUnreadIndex &&
          item.isViewable
      );

      if (unreadMessageVisible) {
        markChatAsRead();
      }
    }
  ).current;

  // --------------------------------------------------
  // RESET READ TRACKING WHEN CHAT CHANGES
  // --------------------------------------------------

  useEffect(() => {
    unreadRequestRef.current = false;
  }, [activeChat?.id]);

  // --------------------------------------------------
  // SELECTION
  // --------------------------------------------------

  const toggleSelect = (message) => {
    setSelectedMessages((prev) => {
      const exists = prev.some((item) =>
        Number(typeof item === "object" ? item.id : item) ===
        Number(message.id)
      );

      if (exists) {
        return prev.filter(
          (item) =>
            Number(
              typeof item === "object" ? item.id : item
            ) !== Number(message.id)
        );
      }

      return [...prev, message];
    });

    setSelectedMsg(message);
  };

  // --------------------------------------------------
  // PIN / UNPIN
  // --------------------------------------------------

  const handlePin = async (message) => {
    try {
      if (message.is_pinned) {
        await api.delete("/api/messages/pin", {
          data: {
            message_id: message.id,
          },
        });
      } else {
        await api.put("/api/messages/pin", {
          message_id: message.id,
        });
      }

      setMessages((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(message.id)
            ? {
                ...item,
                is_pinned: !item.is_pinned,
              }
            : item
        )
      );
    } catch (err) {
      console.error(
        "Pin error:",
        err.response?.data || err
      );
    }
  };

  // --------------------------------------------------
  // DATE / UNREAD
  // --------------------------------------------------

  const firstUnreadMessage = messages.find(
    (message) =>
      Number(lastReadMessageId || 0) > 0 &&
      Number(message.id) > Number(lastReadMessageId)
  );

  const firstUnreadMessageId =
    firstUnreadMessage?.id ?? null;

  // --------------------------------------------------
  // CURRENT CHAT USER / REELS
  // --------------------------------------------------

  const other =
    activeChat?.other_user ??
    activeChat?.other ??
    (Number(activeChat?.teacher_id) === Number(user?.id)
      ? activeChat?.student
      : activeChat?.teacher);

  const activeChatUserId = Number(other?.id);

  const activeChatReelUserIndex = Array.isArray(reelUsers)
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
          reelUserId === activeChatUserId ||
          reelUserIds.includes(activeChatUserId)
        );
      })
    : -1;

  const activeChatUserReels =
    activeChatReelUserIndex >= 0 &&
    Array.isArray(
      reelUsers?.[activeChatReelUserIndex]?.reels
    )
      ? reelUsers[activeChatReelUserIndex].reels
      : [];

  const hasActiveChatReel =
    activeChatUserReels.length > 0;

  const hasUnviewedActiveChatReel =
    activeChatUserReels.some(
      (reel) => reel?.has_viewed !== true
    );

  const displayName = isGroup
    ? activeChat?.group_name ||
      activeChat?.name ||
      "Unnamed Group"
    : `${other?.first_name ?? ""} ${
        other?.last_name ?? ""
      }`.trim();

  const avatarName = isGroup
    ? displayName
    : other?.first_name ?? "";

  const avatarColor = getColor(avatarName);

  // --------------------------------------------------
  // CALLS
  // --------------------------------------------------

  const startCall = (type) => {
    setIsCaller(true);
    setCallMode(type);
    setIncomingCall(null);
  };

  // --------------------------------------------------
  // FORWARD SELECTED MESSAGES
  // --------------------------------------------------

  const openForwardSelected = () => {
    const messagesToForward = messages.filter((message) =>
      selectedMessageIds.some(
        (id) => Number(id) === Number(message.id)
      )
    );

    if (!messagesToForward.length) return;

    setForwardMessage({
      open: true,
      messages: messagesToForward,
    });
  };

  // --------------------------------------------------
  // MESSAGE RENDERER
  // --------------------------------------------------

  const renderMessage = useCallback(
    ({ item: msg, index }) => {
      const previousMessage = listToRender[index - 1];

      const currentDate = msg.created_at
        ? new Date(msg.created_at)
        : null;

      const previousDate = previousMessage?.created_at
        ? new Date(previousMessage.created_at)
        : null;

      const showDate =
        index === 0 ||
        (currentDate &&
          previousDate &&
          !isNaN(currentDate.getTime()) &&
          !isNaN(previousDate.getTime()) &&
          currentDate.toDateString() !==
            previousDate.toDateString());

      const isSystem = msg.type === "system";

      const isFirstUnread =
        Number(msg.id) === Number(firstUnreadMessageId);

      const isMatch =
        searchQuery.trim().length > 0 &&
        msg.message
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase());

      const formatSystemMessage = (message) => {
        if (!message.message) return "";

        let value = message.message;

        const currentUserName =
          `${authUser?.first_name ?? ""}`.trim();

        if (currentUserName) {
          const escapedName = currentUserName.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
          );

          const regex = new RegExp(escapedName, "gi");

          value = value.replace(regex, "You");
        }

        return value.replace(/You has/i, "You have");
      };

      // Save the index for native scroll-to-message.
      internalMessageRefs.current[msg.id] = index;

      if (messageRefs?.current) {
        messageRefs.current[msg.id] = index;
      }

      return (
        <View
          className={`px-2 py-2 rounded-lg ${
            highlightedMessageId === msg.id
              ? "bg-yellow-200/30"
              : ""
          }`}
        >
          {showDate && (
            <View className="items-center mb-5 mt-2">
              <Text className="text-xs text-gray-500">
                {formatDateHeader(msg.created_at)}
              </Text>
            </View>
          )}

          {isFirstUnread &&
            unreadCount > 0 &&
            Number(msg.sender_id) !== Number(authUser?.id) && (
              <View className="my-4 flex-row items-center justify-center">
                <View className="rounded-full bg-gray-200 px-4 py-2">
                  <Text className="text-xs font-semibold text-gray-700">
                    {unreadCount} Unread Message
                    {unreadCount > 1 ? "s" : ""}
                  </Text>
                </View>
              </View>
            )}

          {isSystem ? (
            <View className="items-center py-2">
              <Text className="text-xs text-gray-500 text-center">
                {formatSystemMessage(msg)}
              </Text>
            </View>
          ) : (
            <MessageItem
              setShowList={setShowList}
              isLargeScreen={isLargeScreen}
              messagesCacheRef={messagesCacheRef}
              setMessagesMap={setMessagesMap}
              handleSendMeeting={handleSendMeeting}
              setMeetingData={setMeetingData}
              blockAllInput={blockAllInput}
              uiMode={uiMode}
              showScrollButton={showScrollButton}
              isFirstUnread={isFirstUnread}
              myId={authUser?.id}
              communities={communities}
              setActiveCommunity={setActiveCommunity}
              openCommunity={openCommunity}
              onBack={onBack}
              openCommunityMessage={openCommunityMessage}
              setLastReadMessageId={setLastReadMessageId}
              setChats={setChats}
              setShowChannel={setShowChannel}
              openChat={openChat}
              messages={messages}
              activeChat={activeChat}
              msg={msg}
              authUser={authUser}
              isMine={
                Number(msg.sender_id) === Number(authUser?.id)
              }
              messageRefs={messageRefs}
              setMessages={setMessages}
              chatId={chatId}
              isTyping={isTyping}
              setToast={setToast}
              setActiveChat={setActiveChat}
              chats={chats}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              setSearchMode={setSearchMode}
              searchMode={searchMode}
              forwardMode={forwardMode}
              setForwardMode={setForwardMode}
              selectedMessages={selectedMessages}
              setSelectedMessages={setSelectedMessages}
              forwardMessage={forwardMessage}
              setForwardMessage={setForwardMessage}
              bottomRef={bottomRef}
              showMore={false}
              setShowMore={() => {}}
              setReplyingTo={setReplyingTo}
              replyingTo={replyingTo}
              sendFile={sendFile}
              sendText={sendText}
              stopRecording={stopRecording}
              setUiState={setUiState}
              isTouchDevice={true}
              menuPosition={null}
              setMenuPosition={() => {}}
              setSelectedMsg={setSelectedMsg}
              uiState={uiState}
              activeMenuId={activeMenuId}
              setActiveMenuId={setActiveMenuId}
              setShowReactionPopup={setShowReactionPopup}
              showReactionPopup={showReactionPopup}
              unreadCount={unreadCount}
              setUnreadCount={setUnreadCount}
              loadingChats={loadingChats}
              setCommunityMessages={setCommunityMessages}
              setMobileView={setMobileView}
              mobileView={mobileView}
              isMinimize={isMinimized}
            />
          )}
        </View>
      );
    },
    [
      listToRender,
      firstUnreadMessageId,
      unreadCount,
      authUser,
      highlightedMessageId,
      searchQuery,
      activeChat,
      uiMode,
      blockAllInput,
      showScrollButton,
      isTyping,
      selectedMessages,
      uiState,
      activeMenuId,
      showReactionPopup,
      forwardMessage,
      replyingTo,
      messages,
    ]
  );

  // --------------------------------------------------
  // RESTRICTED GROUP SCREEN
  // --------------------------------------------------

  const renderRestrictedGroup = () => {
    let title = "You cannot access this group";
    let description =
      "Messages are protected. You cannot access this chat.";

    if (status === "pending") {
      title = "Waiting for admin approval";
      description =
        "You will be able to see messages after approval.";
    } else if (status === "rejected") {
      title = "Your request was rejected";
      description =
        "You cannot access this group anymore.";
    } else if (status === "removed") {
      title = "You are no longer a member";
      description =
        "You have been removed from this group.";
    } else if (status === "left") {
      title = "You are no longer a member";
      description =
        "You have left this group.";
    }

    return (
      <View className="flex-1 items-center justify-center px-6">
        <View className="mb-5 rounded-xl bg-gray-800 px-4 py-3">
          <Text className="text-center text-xs text-white">
            {description}
          </Text>
        </View>

        <Text className="text-center text-base font-bold text-gray-600">
          {title}
        </Text>
      </View>
    );
  };

  // --------------------------------------------------
  // EMPTY CHAT / LOADING
  // --------------------------------------------------

  const renderEmptyMessages = () => {
    if (loadingMessages) {
      return <ChatSkeleton type="messages" />;
    }

    return (
      <View className="items-center px-5 py-5">
        <View className="rounded-xl bg-gray-200 px-4 py-3">
          <Text className="text-center text-xs font-semibold text-green-700">
            Messages and calls are end-to-end encrypted.
            Only people in this chat can read, listen to or
            share them. Learn More.
          </Text>
        </View>
      </View>
    );
  };

  // --------------------------------------------------
  // HEADER
  // --------------------------------------------------

  const renderHeader = () => (
    <View className="flex-row items-center justify-between border-b border-gray-200 bg-white px-3 py-3">
      <View className="flex-1 flex-row items-center">
        <Pressable
          onPress={() => {
            setActiveChat(null);
            setIsMinimized(false);
            onBack?.();
          }}
          className="mr-2 p-1"
        >
          <ArrowLeft size={23} color="#374151" />
        </Pressable>

        <Pressable
          onPress={() => {
            if (
              !isGroup &&
              activeChatReelUserIndex !== -1 &&
              hasActiveChatReel
            ) {
              openUserReels(activeChatReelUserIndex);
            }
          }}
          className={`h-10 w-10 items-center justify-center overflow-hidden rounded-full border-2 ${
            hasActiveChatReel
              ? hasUnviewedActiveChatReel
                ? "border-green-500"
                : "border-gray-800"
              : "border-transparent"
          }`}
          style={{ backgroundColor: avatarColor }}
        >
          {isGroup && activeChat?.image_url ? (
            <Image
              source={{ uri: activeChat.image_url }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Text className="text-lg font-bold text-white">
              {getInitial(avatarName)}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={onToggleSettings}
          className="ml-2 flex-1"
        >
          <Text
            numberOfLines={1}
            className="text-base font-bold text-gray-900"
          >
            {displayName || "Chat"}
          </Text>

          {isGroup ? (
            <Text className="text-xs text-gray-500">
              {activeChat?.members_count ||
                activeChat?.members?.length ||
                activeChat?.users_count ||
                activeChat?.users?.length ||
                0}{" "}
              members
            </Text>
          ) : (
            <UserStatusDots user={activeChat?.other_user || other} />
          )}
        </Pressable>
      </View>

      <View className="flex-row items-center gap-4">
        {!isGroup && (
          <>
            <Pressable onPress={() => startCall("video")}>
              <Video size={23} color="#374151" />
            </Pressable>

            <Pressable onPress={() => startCall("audio")}>
              <Phone size={22} color="#374151" />
            </Pressable>
          </>
        )}

        {selectedMessages.length > 0 && (
          <Pressable onPress={openForwardSelected}>
            <Forward size={22} color="#374151" />
          </Pressable>
        )}

        {uiMode !== "full" && !showSettings && (
          <Pressable onPress={onToggleSettings}>
            <MoreVertical size={23} color="#374151" />
          </Pressable>
        )}

        {uiMode !== "full" && (
          <Pressable
            onPress={() => {
              setActiveChat(null);
              setIsMinimized(false);
            }}
          >
            <X size={22} color="#374151" />
          </Pressable>
        )}
      </View>
    </View>
  );

  // --------------------------------------------------
  // SEARCH HEADER
  // --------------------------------------------------

  const renderSearchBar = () => {
    if (!searchMode) return null;

    return (
      <View className="flex-row items-center border-b border-gray-200 bg-white px-3 py-2">
        <Pressable
          onPress={() => {
            setSearchMode(false);
            setSearchQuery("");
          }}
          className="mr-2 p-2"
        >
          <ArrowLeft size={21} color="#374151" />
        </Pressable>

        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search messages..."
          placeholderTextColor="#9ca3af"
          className="flex-1 rounded-xl bg-gray-100 px-4 py-3 text-gray-900"
        />

        {searchQuery.length > 0 && (
          <Pressable
            onPress={() => setSearchQuery("")}
            className="ml-2 p-2"
          >
            <X size={19} color="#6b7280" />
          </Pressable>
        )}
      </View>
    );
  };

  // --------------------------------------------------
  // PINNED BAR
  // --------------------------------------------------

  const renderPinnedMessages = () => {
    if (!messages.length) return null;

    return (
      <PinnedMessagesBar
        messages={messages}
        onSelect={handleScrollToMessage}
        setMessages={setMessages}
        authUser={authUser}
      />
    );
  };

  // --------------------------------------------------
  // CHAT INPUT
  // --------------------------------------------------

  const renderChatInput = () => {
    if (isRestrictedGroupUser) return null;

    return (
      <View className="border-t border-gray-200 bg-white px-2 pb-2">
        <ChatInput
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          descriptions={descriptions}
          setDescriptions={setDescriptions}
          loadingMessages={loadingMessages}
          setChats={setChats}
          messages={messages}
          unreadCount={unreadCount}
          setUnreadCount={setUnreadCount}
          blockAllInput={blockAllInput}
          status={status}
          onlyAdminSend={onlyAdminSend}
          isAdmin={isAdmin}
          authUser={authUser}
          showScrollButton={showScrollButton}
          isMinimized={isMinimized}
          setIsTyping={setIsTyping}
          setLastReadMessageId={setLastReadMessageId}
          bottomRef={bottomRef}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          activeChat={activeChat}
          paused={paused}
          trimMap={trimMap}
          trimAppliedMap={trimAppliedMap}
          stopRecording={stopRecording}
          sendText={sendText}
          sendFile={sendFile}
          zoomMap={zoomMap}
          setTrimAppliedMap={setTrimAppliedMap}
          setTrimMap={setTrimMap}
          recording={recording}
          setDurationMap={setDurationMap}
          setShowPreview={setShowPreview}
          durationMap={durationMap}
          setZoomMap={setZoomMap}
          selected={selected}
          cropAppliedMap={cropAppliedMap}
          croppedAreaPixels={croppedAreaPixels}
          setCrop={setCrop}
          crop={crop}
          setCropAppliedMap={setCropAppliedMap}
          setCroppedImages={setCroppedImages}
          croppedImages={croppedImages}
          setCroppedAreaPixels={setCroppedAreaPixels}
          setCaption={setCaption}
          caption={caption}
          previewUrls={previewUrls}
          files={files}
          showPreview={showPreview}
          text={text}
          setText={setText}
          fileInputRef={fileInputRef}
          setPreviewUrls={setPreviewUrls}
          setSelected={setSelected}
          setFiles={setFiles}
          timerRef={timerRef}
          setRecording={setRecording}
          audioChunksRef={audioChunksRef}
          mediaRecorderRef={mediaRecorderRef}
          setPaused={setPaused}
        />
      </View>
    );
  };

  // --------------------------------------------------
  // MAIN
  // --------------------------------------------------

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
    >
      <View className="flex-1 bg-white">
        {renderHeader()}

        {renderSearchBar()}

        {isRestrictedGroupUser ? (
          renderRestrictedGroup()
        ) : (
          <>
            {renderPinnedMessages()}

            {loadingMessages && messages.length > 0 && (
              <ChatSkeleton type="messages" />
            )}

            <FlatList
              ref={listRef}
              data={listToRender}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderMessage}
              extraData={{
                unreadCount,
                selectedMessages,
                highlightedMessageId,
                searchQuery,
                uiState,
              }}
              contentContainerStyle={{
                paddingHorizontal: 4,
                paddingBottom: 12,
                flexGrow: 1,
              }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={
                Platform.OS === "ios" ? "interactive" : "on-drag"
              }
              onScroll={handleMessagesScroll}
              scrollEventThrottle={16}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              ListEmptyComponent={
                searchQuery.trim().length > 0 ? (
                  <View className="flex-1 items-center justify-center py-10">
                    <Text className="text-sm text-gray-500">
                      No messages found
                    </Text>

                    <Pressable
                      onPress={() => {
                        setSearchQuery("");
                        setSearchMode(false);
                      }}
                      className="mt-3"
                    >
                      <Text className="font-semibold text-blue-500">
                        Cancel Search
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  renderEmptyMessages()
                )
              }
              onScrollToIndexFailed={(info) => {
                setTimeout(() => {
                  listRef.current?.scrollToOffset({
                    offset: info.averageItemLength * info.index,
                    animated: true,
                  });
                }, 300);
              }}
              maintainVisibleContentPosition={{
                minIndexForVisible: 0,
              }}
              onContentSizeChange={() => {
                if (isUserNearBottom.current) {
                  listRef.current?.scrollToEnd({
                    animated: false,
                  });
                }
              }}
            />

            {/* NEW MESSAGES BUTTON */}

            {showNewBtn && (
              <Pressable
                onPress={() => scrollToBottom(true)}
                className="absolute bottom-4 right-4 z-20 flex-row items-center rounded-full bg-green-600 px-4 py-3 shadow-lg"
              >
                <ChevronDown size={17} color="#ffffff" />

                <Text className="ml-1 text-xs font-bold text-white">
                  {newCount > 0
                    ? `${newCount} new message${newCount > 1 ? "s" : ""}`
                    : "New messages"}
                </Text>
              </Pressable>
            )}

            {/* SCROLL TO BOTTOM */}

            {!showNewBtn && showScrollButton && (
              <Pressable
                onPress={() => scrollToBottom(true)}
                className="absolute bottom-4 right-4 z-20 rounded-full bg-gray-800 p-3 shadow-lg"
              >
                <ChevronDown size={21} color="#ffffff" />
              </Pressable>
            )}
          </>
        )}

        {renderChatInput()}

        {/* CALL MODAL */}

        {callMode && (
          <CallModal
            activeChat={activeChat}
            callMode={callMode}
            setCallMode={setCallMode}
            incomingCall={incomingCall}
            meetingData={meetingData}
            setIncomingCall={setIncomingCall}
            isCaller={isCaller}
          />
        )}

        {/* MESSAGE MENUS */}

        {messages.map((message) => (
          <MenuComponent
            key={message.id}
            messagesCacheRef={messagesCacheRef}
            setMessagesMap={setMessagesMap}
            handleSendMeeting={handleSendMeeting}
            setChats={setChats}
            openChat={openChat}
            msg={message}
            togglePin={handlePin}
            setMessages={setMessages}
            activeChat={activeChat?.id}
            onSearch={handleSearch}
            selectedMessages={selectedMessageIds}
            setActiveChat={setActiveChat}
            setSelectedMessages={setSelectedMessages}
            chats={chats}
            setActiveMenuId={setActiveMenuId}
            setSelectedMsg={setSelectedMsg}
            authUser={authUser}
            setForwardMessage={setForwardMessage}
            forwardMessage={forwardMessage}
            messagesEndRef={bottomRef}
            setShowReactions={setShowReactionPopup}
            loadingChats={loadingChats}
            setUiState={setUiState}
            uiState={uiState}
            searchMode={searchMode}
            searchQuery={searchQuery}
            setSearchMode={setSearchMode}
            setSearchQuery={setSearchQuery}
            messages={messages}
            setToast={setToast}
            setShowList={setShowList}
          />
        ))}

        {/* MEETING FORWARD MODAL */}

        {forwardMessage?.open &&
          forwardMessage?.type === "meeting" && (
            <MeetingForwardModal
              meeting={forwardMessage.meeting}
              users={chats}
              groups={groups}
              onClose={() =>
                setForwardMessage({
                  open: false,
                  type: null,
                  meeting: null,
                })
              }
              onSend={handleSendMeeting}
            />
          )}
      </View>
    </KeyboardAvoidingView>
  );
}
