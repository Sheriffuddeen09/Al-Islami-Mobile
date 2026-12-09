
import {
  useRef,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  Linking,
  ActivityIndicator,
  PanResponder,
} from "react-native";

import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

import api from "../../Api/axios";

import ReactionPopup from "./ReactionPopup";
import MessageComponent from "./MessageComponent";
import DocumentMessage from "./DocumentMessage";
import MediaMessage from "./MediaMessage";
import MediaPreview from "./MediaPreview";
import AudioPlayer from "./AudioUi";
import UserStatusDots from "../online/OnlineStatuesDots";
import FromCommunityForward from "../chatcomponent/FromCommunityForward";

import {
  Check,
  CheckCheck,
  Clock,
  Reply,
  MoreVertical,
  Forward,
} from "lucide-react-native";

import {
  decryptMessage,
  encryptMessage,
} from "../../utils/encryption";

export default function MessageItem({
  msg,
  authUser,
  isMine,
  setMessages,
  chatId,
  activeChat,
  openChat,
  setChats,
  setToast,
  menuPosition,
  setMenuPosition,
  setSelectedMsg,
  uiState,
  setUiState,
  setActiveChat,
  activeMenuId,
  setActiveMenuId,
  showMore,
  setShowMore,
  chats,
  searchQuery,
  setSearchQuery,
  searchMode,
  setSearchMode,
  forwardMode,
  setReplyingTo,
  messages,
  selectedMessages,
  setForwardMode,
  setSelectedMessages,
  forwardMessage,
  setForwardMessage,
  showReactionPopup,
  setShowReactionPopup,
  messageRefs,
  bottomRef,
  isLargeScreen,
  handleSendMeeting,
  loadingChats,
  onBack,
  openCommunityMessage,
  mobileView,
  uiMode,
  setShowList,
  setMobileView,
  messagesCacheRef,
  setMessagesMap,

  // Pass this from the parent FlatList viewability callback.
  isVisible = false,
}) {
  const router = useRouter();

  const myId = authUser?.id;
  const isGroup = activeChat?.type === "group";

  const [preview, setPreview] = useState({
    items: [],
    index: 0,
  });

  const [selectionMode, setSelectionMode] = useState(false);
  const [hasMarkedRead, setHasMarkedRead] = useState(false);

  const [expandedMessages, setExpandedMessages] = useState({});
  const [pendingCommunity, setPendingCommunity] = useState(null);

  const [translateX, setTranslateX] = useState(0);
  const [showActions, setShowActions] = useState(false);
  const [loading, setLoading] = useState(false);

  const longPressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const touchStartX = useRef(0);
  const touchMoved = useRef(false);
  const swipeDistanceRef = useRef(0);

  const isMessageActionDisabled = [
    "pending",
    "failed",
    "sending",
  ].includes(msg.status);

  const isSelected = selectedMessages.includes(msg.id);

  const membershipStatus = activeChat?.membership_status;

  const canSeeMessages =
    membershipStatus === "approved" ||
    activeChat?.type !== "group";

  const canInteractWithMessage = !isMessageActionDisabled;

  // --------------------------------------------------
  // MESSAGE TEXT
  // --------------------------------------------------

  const getMessageText = useCallback((message) => {
    if (message?.approvals?.length > 0) {
      return (
        message.approvals[message.approvals.length - 1]
          ?.admin_response || ""
      );
    }

    return message?.message || "";
  }, []);

  const messageText = getMessageText(msg);

  const visibleLength = expandedMessages[msg.id] || 700;

  const hasMoreText = messageText.length > visibleLength;

  const displayText = hasMoreText
    ? `${messageText.slice(0, visibleLength)}...`
    : messageText;

  const expandText = () => {
    setExpandedMessages((prev) => ({
      ...prev,
      [msg.id]: (prev[msg.id] || 700) + 700,
    }));
  };

  const collapseText = () => {
    setExpandedMessages((prev) => ({
      ...prev,
      [msg.id]: 700,
    }));
  };

  // --------------------------------------------------
  // SELECT MESSAGES
  // --------------------------------------------------

  useEffect(() => {
    if (selectedMessages.length === 0) {
      setSelectionMode(false);
    }
  }, [selectedMessages]);

  useEffect(() => {
    if (selectedMessages.length === 0) {
      setSelectedMsg(null);
    }
  }, [selectedMessages, setSelectedMsg]);

  const toggleSelect = (message) => {
    setSelectedMessages((prev) => {
      const exists = prev.includes(message.id);

      const updated = exists
        ? prev.filter((id) => id !== message.id)
        : [...prev, message.id];

      setSelectedMsg(updated.length ? message : null);

      return updated;
    });
  };

  const handleSearch = (text) => {
    setSearchMode(true);
    setSearchQuery(text);
  };

  useEffect(() => {
    if (selectedMessages.length === 0 && forwardMode) {
      setForwardMode(false);
    }
  }, [selectedMessages, forwardMode, setForwardMode]);

  // --------------------------------------------------
  // MARK MESSAGE AS READ
  // --------------------------------------------------

  useEffect(() => {
    if (
      !isVisible ||
      isMine ||
      hasMarkedRead ||
      !msg.id
    ) {
      return;
    }

    let cancelled = false;

    const markRead = async () => {
      try {
        await api.post(`/api/messages/${msg.id}/read`);

        if (cancelled) return;

        setHasMarkedRead(true);

        setMessages((prev) =>
          prev.map((message) =>
            Number(message.id) === Number(msg.id)
              ? { ...message, status: "read" }
              : message
          )
        );
      } catch (err) {
        console.error("Mark message read error:", err);
      }
    };

    markRead();

    return () => {
      cancelled = true;
    };
  }, [
    isVisible,
    isMine,
    hasMarkedRead,
    msg.id,
    setMessages,
  ]);

  // --------------------------------------------------
  // COMMUNITY MESSAGE NAVIGATION
  // --------------------------------------------------

  const goToCommunityMessage = async (
    communityId,
    messageId
  ) => {
    if (openCommunityMessage) {
      await openCommunityMessage(communityId, messageId);
    }
  };

  useEffect(() => {
    if (
      mobileView === "chatlist" &&
      pendingCommunity
    ) {
      goToCommunityMessage(
        pendingCommunity.communityId,
        pendingCommunity.messageId
      );

      setPendingCommunity(null);
    }
  }, [mobileView, pendingCommunity]);

  // --------------------------------------------------
  // MESSAGE STATUS
  // --------------------------------------------------

  const updateStatus = (id, status) => {
    setMessages((prev) =>
      prev.map((message) =>
        Number(message.id) === Number(id)
          ? { ...message, status }
          : message
      )
    );
  };

  const replaceMessage = (id, newMessage) => {
    setMessages((prev) =>
      prev.map((message) =>
        Number(message.id) === Number(id)
          ? {
              ...message,
              ...newMessage,
              status: "sent",
            }
          : message
      )
    );
  };

  // --------------------------------------------------
  // RETRY TEXT MESSAGE
  // --------------------------------------------------

  const resendText = async () => {
    updateStatus(msg.id, "sending");

    try {
      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      if (!chatKey) {
        throw new Error("Missing chat key");
      }

      const { encrypted, iv } = await encryptMessage(
        msg.message,
        chatKey
      );

      const { data } = await api.post("/api/messages", {
        chat_id: chatId,
        message: encrypted,
        iv,
        type: "text",
        sender: authUser,
        sender_id: authUser.id,
        replied_to:
          msg.replied_to?.id ||
          msg.replied_message?.id ||
          null,
      });

      replaceMessage(msg.id, {
        ...data,
        status: "sent",
      });
    } catch (err) {
      console.log(err?.response?.data || err);
      updateStatus(msg.id, "failed");
    }
  };

  // --------------------------------------------------
  // RETRY VOICE MESSAGE
  // --------------------------------------------------

  const resendVoice = async () => {
    updateStatus(msg.id, "sending");

    try {
      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      const reply =
        msg.replied_to ||
        msg.replied_message ||
        null;

      const voice = msg.localUri || msg.localBlob;

      if (!voice) {
        throw new Error("Voice recording not found");
      }

      if (reply?.message && !chatKey) {
        throw new Error("Encryption key missing");
      }

      const form = new FormData();

      form.append("chat_id", String(chatId));

      // Expo local file URI.
      if (typeof voice === "string") {
        form.append("voice", {
          uri: voice,
          name: "voice.webm",
          type: "audio/webm",
        });
      } else {
        // Native file assets should preferably use localUri.
        throw new Error(
          "Voice message must contain a local file URI"
        );
      }

      if (reply?.id && !isNaN(reply.id)) {
        form.append("replied_to", String(reply.id));
      }

      const res = await api.post(
        "/api/messages/voice",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const serverMessage = res.data.message;

      setMessages((prev) =>
        prev.map((message) =>
          message.id === msg.id
            ? {
                ...message,
                ...serverMessage,
                replied_to: reply
                  ? {
                      ...reply,
                      sender:
                        reply.sender ||
                        reply.sender_data,
                    }
                  : serverMessage.replied_message || null,
                files:
                  serverMessage.files || [
                    {
                      file_url:
                        serverMessage.file_url ||
                        serverMessage.file,
                      type: serverMessage.type,
                    },
                  ],
                localUri: null,
                localBlob: null,
                sender: serverMessage.sender || authUser,
                status: "sent",
              }
            : message
        )
      );

    } catch (err) {
      console.log(err?.response?.data || err);
      updateStatus(msg.id, "failed");
    }
  };

  // --------------------------------------------------
  // RETRY FILE / IMAGE / VIDEO / AUDIO
  // --------------------------------------------------

  const resendFile = async () => {
    updateStatus(msg.id, "sending");

    try {
      const reply =
        msg.replied_to ||
        msg.replied_message ||
        null;

      const originalFiles = msg.originalFiles || [];

      if (!originalFiles.length) {
        throw new Error("Original files missing");
      }

      const form = new FormData();

      form.append("chat_id", String(chatId));

      const getType = (file) => {
        const mime = file.mimeType || file.type || "";

        if (mime.startsWith("image/")) return "image";
        if (mime.startsWith("video/")) return "video";
        if (mime.startsWith("audio/")) return "audio";

        return "file";
      };

      originalFiles.forEach((file, index) => {
        const cropped =
          msg.originalCroppedImages?.[index];

        const trim = msg.originalTrimMap?.[index] || {
          start: 0,
          end: 0,
        };

        const type = getType(file);
        const uploadFile = cropped || file;

        const uri =
          uploadFile.uri ||
          uploadFile.localUri;

        if (!uri) {
          throw new Error(
            `Missing local URI for attachment ${index + 1}`
          );
        }

        form.append("files[]", {
          uri,
          name:
            uploadFile.name ||
            uploadFile.fileName ||
            `attachment-${index + 1}`,
          type:
            uploadFile.mimeType ||
            uploadFile.type ||
            "application/octet-stream",
        });

        form.append("types[]", type);

        form.append(
          "trim_start[]",
          String(type === "video" ? trim.start : 0)
        );

        form.append(
          "trim_end[]",
          String(type === "video" ? trim.end : 0)
        );
      });

      // Caption encryption
      if (msg.message?.trim()) {
        const chatKey = await AsyncStorage.getItem(
          `chat_key_${chatId}`
        );

        if (!chatKey) {
          throw new Error("Encryption key missing");
        }

        const encrypted = await encryptMessage(
          msg.message,
          chatKey
        );

        form.append("message", encrypted.encrypted);
        form.append("iv", encrypted.iv);
      } else {
        form.append("message", "");
        form.append("iv", "");
      }

      if (reply?.id && !isNaN(reply.id)) {
        form.append("replied_to", String(reply.id));
      }

      const res = await api.post(
        "/api/messages",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const serverMessages = res.data.messages || [];

      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      const normalized = await Promise.all(
        serverMessages.map(async (serverMsg) => {
          let decrypted = serverMsg.message;

          if (
            serverMsg.message &&
            serverMsg.iv &&
            chatKey
          ) {
            try {
              decrypted = await decryptMessage(
                serverMsg.message,
                serverMsg.iv,
                chatKey
              );
            } catch (err) {
              console.log("Decrypt failed:", err);
            }
          }

          return {
            ...serverMsg,
            message: decrypted,
            files:
              serverMsg.files?.length
                ? serverMsg.files
                : serverMsg.file_url
                ? [
                    {
                      file_url: serverMsg.file_url,
                      file_name: serverMsg.file_name,
                      type: serverMsg.type,
                      duration: serverMsg.duration,
                    },
                  ]
                : [],
            replied_to: reply
              ? {
                  id: reply.id,
                  message: reply.message,
                  type: reply.type,
                  sender: reply.sender,
                }
              : serverMsg.replied_to || null,
            status: "sent",
          };
        })
      );

      setMessages((prev) => {
        const filtered = prev.filter(
          (message) => message.id !== msg.id
        );

        return [...filtered, ...normalized];
      });

    } catch (err) {
      console.log(err?.response?.data || err);
      updateStatus(msg.id, "failed");
    }
  };

  const retryMessage = async () => {
    if (msg.type === "text") {
      return resendText();
    }

    if (msg.type === "voice") {
      return resendVoice();
    }

    if (
      ["image", "video", "file", "audio", "document"].includes(
        msg.type
      )
    ) {
      return resendFile();
    }
  };

  // --------------------------------------------------
  // MEETING
  // --------------------------------------------------

  const joinMeeting = async (roomId) => {
    try {
      setLoading(true);

      const res = await api.get(
        `/api/meeting/${encodeURIComponent(roomId)}`
      );

      const meeting = res.data.meeting;

      if (
        !meeting ||
        new Date(meeting.expires_at) < new Date()
      ) {
        Toast.show({
          type: "error",
          text1: "Meeting link expired",
        });

        return;
      }

      router.push(`/meeting/${roomId}`);
    } catch (err) {
      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Meeting not found",
      });
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // PIN MESSAGE
  // --------------------------------------------------

  const handlePin = async (message) => {
    try {
      if (message.is_pinned) {
        await api.delete("/api/messages/pin", {
          data: { message_id: message.id },
        });
      } else {
        await api.put("/api/messages/pin", {
          message_id: message.id,
        });
      }

      setMessages((prev) =>
        prev.map((item) =>
          item.id === message.id
            ? {
                ...item,
                is_pinned: !item.is_pinned,
              }
            : item
        )
      );
    } catch (err) {
      console.error("Pin error:", err);
    }
  };

  // --------------------------------------------------
  // REACTIONS
  // --------------------------------------------------

  const react = async (messageId, emoji) => {
    if (typeof emoji !== "string") return;

    try {
      const { data } = await api.post(
        "/api/messages/react",
        {
          message_id: messageId,
          emoji,
        }
      );

      setMessages((prev) =>
        prev.map((message) =>
          message.id === data.id
            ? {
                ...message,
                message: message.message,
                iv: message.iv,
                reactions: data.reactions,
              }
            : message
        )
      );

      setShowReactionPopup(null);
    } catch (err) {
      console.error("Reaction error:", err);

      Toast.show({
        type: "error",
        text1: "Unable to add reaction",
      });
    }
  };

  useEffect(() => {
    if (
      showReactionPopup &&
      selectedMessages.length !== 1
    ) {
      setShowReactionPopup(null);
    }
  }, [selectedMessages, showReactionPopup]);

  useEffect(() => {
    if (
      showReactionPopup &&
      !selectedMessages.includes(showReactionPopup)
    ) {
      setShowReactionPopup(null);
    }
  }, [selectedMessages, showReactionPopup]);

  // --------------------------------------------------
  // GROUP AVATAR COLORS
  // --------------------------------------------------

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
  ];

  const getColor = (name = "") => {
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const senderName =
    msg.sender?.first_name || "User";

  // --------------------------------------------------
  // TIME / PREVIEW
  // --------------------------------------------------

  const formatTime = (date) => {
    if (!date) return "";

    const d = new Date(date);

    if (isNaN(d.getTime())) return "";

    return d.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getPreviewText = (message) => {
    if (!message) return "";

    if (message.preview) return message.preview;

    if (message.type === "image") return "🖼️ Photo";
    if (message.type === "video") return "🎬 Video";
    if (message.type === "audio") return "🎵 Audio";

    if (message.file_name) {
      return `📎 ${message.file_name}`;
    }

    return message.message || "";
  };

  const truncateWords = (text, limit = 20) => {
    if (!text) return "";

    const words = text.trim().split(/\s+/);

    if (words.length <= limit) return text;

    return `${words.slice(0, limit).join(" ")}...`;
  };

  // --------------------------------------------------
  // SCROLL TO REPLIED MESSAGE
  // --------------------------------------------------

  const scrollToMessage = (messageId) => {
    const index = messages.findIndex(
      (message) =>
        Number(message.id) === Number(messageId)
    );

    if (index < 0) return;

    // Parent should expose this callback for FlatList scrolling.
    if (messageRefs?.scrollToMessage) {
      messageRefs.scrollToMessage(messageId);
    }
  };

  // --------------------------------------------------
  // SWIPE TO REPLY + LONG PRESS
  // --------------------------------------------------

  const resetTouch = () => {
    clearTimeout(longPressTimer.current);

    longPressTriggered.current = false;
    touchMoved.current = false;
    swipeDistanceRef.current = 0;

    setTranslateX(0);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () =>
          !isMessageActionDisabled,

        onMoveShouldSetPanResponder: (_, gesture) =>
          !isMessageActionDisabled &&
          (Math.abs(gesture.dx) > 8 ||
            Math.abs(gesture.dy) > 12),

        onPanResponderGrant: (event) => {
          if (isMessageActionDisabled) return;

          touchStartX.current =
            event.nativeEvent.pageX;

          touchMoved.current = false;
          longPressTriggered.current = false;
          swipeDistanceRef.current = 0;

          clearTimeout(longPressTimer.current);

          longPressTimer.current = setTimeout(() => {
            if (isMessageActionDisabled) return;

            longPressTriggered.current = true;

            setSelectedMsg(msg);
            setSelectedMessages([msg.id]);
            setShowReactionPopup(msg.id);
            setActiveMenuId(null);
          }, 800);
        },

        onPanResponderMove: (_, gesture) => {
          if (isMessageActionDisabled) {
            resetTouch();
            return;
          }

          if (
            Math.abs(gesture.dx) > 10 ||
            Math.abs(gesture.dy) > 10
          ) {
            touchMoved.current = true;
            clearTimeout(longPressTimer.current);
          }

          // Swipe right to reply.
          if (gesture.dx > 0) {
            const distance = Math.min(gesture.dx, 80);

            swipeDistanceRef.current = distance;
            setTranslateX(distance);
          }
        },

        onPanResponderRelease: (_, gesture) => {
          clearTimeout(longPressTimer.current);

          if (isMessageActionDisabled) {
            resetTouch();
            return;
          }

          if (longPressTriggered.current) {
            setTranslateX(0);
            return;
          }

          if (gesture.dx > 35) {
            setReplyingTo(msg);
          }

          resetTouch();
        },

        onPanResponderTerminate: resetTouch,

        onPanResponderTerminationRequest: () => true,
      }),
    [
      msg,
      isMessageActionDisabled,
      setReplyingTo,
      setSelectedMsg,
      setSelectedMessages,
      setShowReactionPopup,
      setActiveMenuId,
    ]
  );

  // --------------------------------------------------
  // MESSAGE TAP
  // --------------------------------------------------

  const handleMessagePress = () => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }

    if (selectionMode || selectedMessages.length > 0) {
      toggleSelect(msg);
      return;
    }

    if (forwardMode) {
      toggleSelect(msg);
      return;
    }

    if (canInteractWithMessage) {
      setShowActions((prev) => !prev);
    }
  };

  // --------------------------------------------------
  // MESSAGE STATUS
  // --------------------------------------------------

  const renderStatus = () => {
    if (!canSeeMessages || !isMine) return null;

    if (msg.status === "sending") {
      return <Clock size={15} color="#9ca3af" />;
    }

    if (msg.status === "failed") {
      return (
        <Pressable onPress={retryMessage}>
          <Text className="text-red-400 text-[10px] font-semibold">
            Retry
          </Text>
        </Pressable>
      );
    }

    if (msg.status === "read") {
      if (isGroup) {
        return (
          <CheckCheck
            size={17}
            color="#3b82f6"
          />
        );
      }

      const name = msg.read_by_name || "User";

      return (
        <View
          className="w-4 h-4 rounded-full items-center justify-center"
          style={{ backgroundColor: getColor(name) }}
        >
          <Text className="text-white text-[8px] font-bold">
            {getInitial(name)}
          </Text>
        </View>
      );
    }

    if (msg.status === "sent") {
      return (
        <Check size={16} color="#d1d5db" />
      );
    }

    return null;
  };

  // --------------------------------------------------
  // REACTION COUNTS
  // --------------------------------------------------

  const reactionCounts = useMemo(() => {
    const counts = {};

    (msg.reactions || []).forEach((reaction) => {
      counts[reaction.emoji] =
        (counts[reaction.emoji] || 0) + 1;
    });

    return Object.entries(counts);
  }, [msg.reactions]);

  // --------------------------------------------------
  // LINKS IN TEXT
  // --------------------------------------------------

  const renderLinkedText = (text) => {
    const parts = text.split(
      /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
    );

    return parts.map((part, index) => {
      const isLink = /^https?:\/\/|^www\./i.test(part);

      if (!isLink) {
        return (
          <Text key={index}>
            {part}
          </Text>
        );
      }

      const url = part.startsWith("www.")
        ? `https://${part}`
        : part;

      return (
        <Text
          key={index}
          className="text-blue-300 underline"
          onPress={() => Linking.openURL(url)}
        >
          {part}
        </Text>
      );
    });
  };

  // --------------------------------------------------
  // ONLINE STATUS
  // --------------------------------------------------

  const otherUser =
    activeChat?.other_user ||
    activeChat?.other ||
    null;

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <>
      {/* Media full-screen preview */}
      {preview?.items?.length > 0 && (
        <MediaPreview
          preview={preview}
          setPreview={setPreview}
          activeChat={activeChat}
          msg={msg}
          react={react}
          setShowReactions={setShowReactionPopup}
          message={msg}
          showReactions={showReactionPopup}
          setSelectedMessages={setSelectedMessages}
          setSelectedMsg={setSelectedMsg}
          isMine={isMine}
          setUiState={setUiState}
          selectedMessages={selectedMessages}
          setShowReactionPopup={setShowReactionPopup}
          setActiveMenuId={setActiveMenuId}
          messages={messages}
          setForwardMessage={setForwardMessage}
          togglePin={handlePin}
          setMessages={setMessages}
        />
      )}

      <Pressable
        onPress={handleMessagePress}
        className={`flex-row items-start ${
          isMine ? "justify-end" : "justify-start"
        } ${
          isSelected
            ? "bg-green-200/30 px-2 rounded-lg"
            : ""
        }`}
      >
        {/* Group sender avatar */}
        {isGroup && !isMine && (
          <View className="mr-2 mt-2">
            <View
              className="w-8 h-8 rounded-full items-center justify-center"
              style={{
                backgroundColor: getColor(senderName),
              }}
            >
              <Text className="text-white text-sm font-bold">
                {getInitial(senderName)}
              </Text>
            </View>
          </View>
        )}

        <View
          {...panResponder.panHandlers}
          ref={(ref) => {
            if (messageRefs?.current) {
              messageRefs.current[msg.id] = ref;
            }
          }}
          className={`relative max-w-[85%] rounded-xl px-3 py-2 my-1 ${
            isMine
              ? "bg-green-800"
              : "bg-blue-900"
          }`}
          style={{
            transform: [{ translateX }],
          }}
        >
          {/* Reply swipe indicator */}
          {translateX > 20 && (
            <View className="absolute left-2 top-2">
              <Reply size={17} color="#ffffff" />
            </View>
          )}

          {/* Reaction summary */}
          {reactionCounts.length > 0 && (
            <View className="flex-row self-start bg-white rounded-full px-2 py-1 mb-2">
              {reactionCounts.map(([emoji, count]) => (
                <Text
                  key={emoji}
                  className="text-xs text-gray-900 mr-2"
                >
                  {emoji}
                  {count > 1 ? ` ${count}` : ""}
                </Text>
              ))}
            </View>
          )}

          {/* Message actions */}
          {!isMessageActionDisabled && (
            <View className="flex-row items-center justify-end mb-2">
              <Pressable
                onPress={() => setReplyingTo(msg)}
                className="p-2"
              >
                <Reply size={17} color="#ffffff" />
              </Pressable>

              <Pressable
                onPress={() => {
                  setSelectedMsg(msg);
                  setSelectedMessages([msg.id]);
                  setShowReactionPopup(msg.id);
                  setActiveMenuId(null);
                }}
                className="p-2"
              >
                <Text className="text-white text-base">
                  ☺
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setMenuPosition({
                    id: msg.id,
                    isMine,
                  });

                  setActiveMenuId(msg.id);
                }}
                className="p-2"
              >
                <MoreVertical size={18} color="#ffffff" />
              </Pressable>
            </View>
          )}

          {/* Deleted message */}
          {msg.deleted ? (
            <View className="flex-row items-center">
              <Clock size={16} color="#ffffff" />

              <Text className="text-white italic ml-2 text-sm">
                This message was deleted
              </Text>
            </View>
          ) : (
            <>
              {/* Group sender name */}
              {isGroup && (
                <Text className="text-blue-200 text-xs font-semibold mb-1">
                  {isMine
                    ? "You"
                    : [
                        msg.sender?.first_name,
                        msg.sender?.last_name,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                </Text>
              )}

              {/* Forwarded label */}
              {msg.is_forwarded && (
                <View className="flex-row items-center mb-2">
                  <Forward size={13} color="#e5e7eb" />

                  <Text className="text-gray-200 text-xs italic ml-1">
                    Forwarded
                  </Text>
                </View>
              )}

              {/* Reply preview */}
              {msg.replied_to && (
                <Pressable
                  onPress={() =>
                    scrollToMessage(msg.replied_to.id)
                  }
                  className="bg-black/30 p-2 rounded-lg mb-2 border-l-4 border-blue-400"
                >
                  <Text className="text-blue-200 text-xs font-semibold">
                    {msg.replied_to.sender
                      ? `${msg.replied_to.sender.first_name || ""} ${
                          msg.replied_to.sender.last_name || ""
                        }`
                      : "User"}
                  </Text>

                  <Text
                    numberOfLines={2}
                    className="text-white/80 text-xs mt-1"
                  >
                    {getPreviewText(msg.replied_to)}
                  </Text>
                </Pressable>
              )}

              {/* Community forward */}
              {msg.is_forwarded &&
                msg.forward_source_name && (
                  <FromCommunityForward msg={msg} />
                )}

              {/* Reel preview */}
              {msg.type === "reel" &&
                msg.reel_preview && (
                  <View className="mb-2">
                    {msg.reel_preview.type === "image" && (
                      <Image
                        source={{
                          uri: msg.reel_preview.url,
                        }}
                        className="w-full h-20 rounded-lg"
                        resizeMode="cover"
                      />
                    )}

                    {msg.reel_preview.type === "video" && (
                      <View className="h-20 rounded-lg bg-black items-center justify-center">
                        <Text className="text-white text-xs">
                          Video preview
                        </Text>
                      </View>
                    )}

                    {msg.reel_preview.type === "content" && (
                      <Text className="text-white bg-gray-700 rounded-lg p-2 text-sm">
                        {truncateWords(
                          msg.reel_preview.content,
                          20
                        )}
                      </Text>
                    )}
                  </View>
                )}

              {/* Text message */}
              {(msg.type === "text" ||
                msg.type === "reel") &&
                !!msg.message && (
                  <View>
                    <Text className="text-white text-[13px] leading-5">
                      {renderLinkedText(displayText)}
                    </Text>

                    {hasMoreText && (
                      <Pressable onPress={expandText}>
                        <Text className="text-green-300 text-xs font-semibold mt-2">
                          See more
                        </Text>
                      </Pressable>
                    )}

                    {!hasMoreText &&
                      visibleLength > 700 &&
                      messageText.length > 700 && (
                        <Pressable onPress={collapseText}>
                          <Text className="text-green-300 text-xs font-semibold mt-2">
                            See less
                          </Text>
                        </Pressable>
                      )}
                  </View>
                )}

              {/* Image / video */}
              {["image", "video"].includes(msg.type) && (
                <MediaMessage
                  msg={msg}
                  setPreview={setPreview}
                  uiMode={uiMode}
                  toggleSelect={toggleSelect}
                  onLongPress={(message) => {
                    setSelectedMsg(message);
                    setSelectedMessages([message.id]);
                    setShowReactionPopup(message.id);
                    setActiveMenuId(null);
                  }}
                />
              )}
            </>
          )}

          {/* Audio */}
          {msg.files?.some((file) =>
            ["audio", "voice"].includes(file.type)
          ) && (
            <AudioPlayer
              msg={msg}
              isMine={isMine}
              toggleSelect={toggleSelect}
              uiMode={uiMode}
            />
          )}

          {/* Documents */}
          {msg.files?.some(
            (file) => file.type === "file"
          ) && (
            <DocumentMessage
              msg={msg}
              toggleSelect={toggleSelect}
              uiMode={uiMode}
            />
          )}

          {/* View forwarded community message */}
          {msg.is_forwarded &&
            msg.forward_source_community_id &&
            msg.forward_source_message_id && (
              <Pressable
                onPress={() => {
                  setPendingCommunity({
                    communityId:
                      msg.forward_source_community_id,
                    messageId:
                      msg.forward_source_message_id,
                  });

                  onBack?.();
                }}
                className="mt-3 items-center"
              >
                <Text className="text-blue-300 font-bold text-sm">
                  View Channel
                </Text>
              </Pressable>
            )}

          {/* Meeting invitation */}
          {msg.type === "meeting_invite" && (
            <View className="bg-green-700 rounded-xl p-3 mt-2">
              <Text className="text-white text-sm">
                {msg.message}
              </Text>

              <Text
                selectable
                className="text-white text-xs bg-black/20 p-2 rounded-lg mt-2"
              >
                {msg.meeting_link}
              </Text>

              <Text className="text-white/80 text-xs mt-2">
                Expires:{" "}
                {msg.meeting_expires_at
                  ? new Date(
                      msg.meeting_expires_at
                    ).toLocaleString()
                  : "Unknown"}
              </Text>

              <Pressable
                onPress={() =>
                  joinMeeting(msg.meeting_room_id)
                }
                disabled={loading}
                className="bg-white rounded-lg px-3 py-2 mt-3 items-center"
              >
                {loading ? (
                  <ActivityIndicator color="#1e3a8a" />
                ) : (
                  <Text className="text-black font-semibold">
                    Join Meeting Link
                  </Text>
                )}
              </Pressable>
            </View>
          )}

          {/* Time and delivery status */}
          <View className="flex-row items-center justify-end mt-2">
            {msg.edited && (
              <Text className="text-white/70 text-[10px] italic mr-2">
                edited
              </Text>
            )}

            <Text className="text-white/70 text-[10px] mr-2">
              {formatTime(msg.created_at)}
            </Text>

            {!msg.deleted && renderStatus()}
          </View>

          {/* Reaction popup */}
          {showReactionPopup === msg.id && (
            <View className="mt-2">
              <ReactionPopup
                onReact={react}
                setShowReactions={setShowReactionPopup}
                message={msg}
                showReactions={showReactionPopup}
                setSelectedMessages={setSelectedMessages}
                setSelectedMsg={setSelectedMsg}
                isMine={isMine}
                setUiState={setUiState}
              />
            </View>
          )}
        </View>

        {/* Own group avatar */}
        {isGroup && isMine && (
          <View className="ml-2 mt-2">
            <View
              className="w-8 h-8 rounded-full items-center justify-center"
              style={{
                backgroundColor: getColor("You"),
              }}
            >
              <Text className="text-white text-sm font-bold">
                {getInitial(
                  authUser?.first_name || authUser?.name
                )}
              </Text>
            </View>
          </View>
        )}
      </Pressable>

      {/* Message menu and modal actions */}
      <MessageComponent
        messagesCacheRef={messagesCacheRef}
        setMessagesMap={setMessagesMap}
        handleSendMeeting={handleSendMeeting}
        setChats={setChats}
        openChat={openChat}
        msg={msg}
        togglePin={handlePin}
        setMessages={setMessages}
        activeChat={activeChat?.id}
        selectedMessages={selectedMessages}
        setToast={setToast}
        setActiveChat={setActiveChat}
        setSelectedMessages={setSelectedMessages}
        chats={chats}
        searchMode={searchMode}
        searchQuery={searchQuery}
        setSearchMode={setSearchMode}
        setSearchQuery={setSearchQuery}
        setForwardMessage={setForwardMessage}
        forwardMessage={forwardMessage}
        setForwardMode={setForwardMode}
        setReplyingTo={setReplyingTo}
        showMenu={activeMenuId === msg.id}
        setActiveMenuId={setActiveMenuId}
        setMenuPosition={setMenuPosition}
        menuPosition={menuPosition}
        activeMenuId={activeMenuId}
        showMore={showMore}
        setShowMore={setShowMore}
        setUiState={setUiState}
        uiState={uiState}
        setSelectedMsg={setSelectedMsg}
        messages={messages}
        authUser={authUser}
        forwardMode={forwardMode}
        setShowReactions={setShowReactionPopup}
        loadingChats={loadingChats}
        setMobileView={setMobileView}
        isLargeScreen={isLargeScreen}
        setShowList={setShowList}
      />
    </>
  );
}
