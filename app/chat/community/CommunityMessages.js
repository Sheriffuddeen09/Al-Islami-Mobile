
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
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";

import api from "../../Api/axios";

import InputComponent from "./InputComponent";
import MessagesArea from "./MessageArea";
import { ChatSkeleton } from "../chatbox/ChatSkeleton";
import { PinnedCommunityBar } from "./PinnedCommunityBar";

import {
  ArrowLeft,
  MoreVertical,
  Users,
} from "lucide-react-native";

export default function CommunityMessages({
  activeCommunity,
  communityMessages = [],
  setCommunityMessages,
  goBackChannel,
  authUser,
  loadingMessages,
  messagesCacheRef,
  messagesCommunityEndRef,
  firstUnreadMessageId,
  authUserId,
  chatLoading,
  chats,
  openChat,
  onCloseChannel,
  setActiveChat,
  setChats,
  setMessages,
  messageCommunityRefs,
  setLastReadMessageId,
  setCommunities,
  onOpenSettings,
  uiMode,
  communityContainerRef,
  communityMessagesCache,
  handleReelCreated,
}) {
  const { width } = useWindowDimensions();

  const isMobile = width < 768;
  const isMobiled = width < 1024;

  const [replyingToCommunity, setReplyingToCommunity] =
    useState(null);

  const [textCommunity, setTextCommunity] = useState("");

  const [selectedMessage, setSelectedMessage] = useState(null);

  const [showMessageMenu, setShowMessageMenu] = useState(false);

  const [reactionMsg, setReactionMsg] = useState(null);

  const [menuPosition, setMenuPosition] = useState({
    x: 0,
    y: 0,
  });

  const [approvalModal, setApprovalModal] = useState(false);

  const [pendingMessages, setPendingMessages] = useState([]);

  const [showScrollButton, setShowScrollButton] = useState(false);

  const [isScrolling, setIsScrolling] = useState(false);

  const scrollTimerRef = useRef(null);

  const scrollRef = useRef(null);

  // Keep the externally supplied ref connected to the native ScrollView.
  useEffect(() => {
    if (communityContainerRef) {
      communityContainerRef.current = scrollRef.current;
    }

    return () => {
      if (communityContainerRef) {
        communityContainerRef.current = null;
      }
    };
  }, [communityContainerRef]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  // Scroll indicator visibility.
  const handleMessagesScroll = useCallback((event) => {
    setIsScrolling(true);

    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }

    scrollTimerRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 700);

    const {
      contentOffset,
      contentSize,
      layoutMeasurement,
    } = event.nativeEvent;

    const threshold = 100;

    const isAtBottom =
      contentSize.height -
        contentOffset.y -
        layoutMeasurement.height <
      threshold;

    setShowScrollButton(!isAtBottom);
  }, []);

  const unreadCount = useMemo(() => {
    return communityMessages.filter((msg) => {
      return (
        firstUnreadMessageId != null &&
        Number(msg.id) >= Number(firstUnreadMessageId) &&
        Number(msg.sender_id) !== Number(authUserId)
      );
    }).length;
  }, [
    communityMessages,
    firstUnreadMessageId,
    authUserId,
  ]);

  const role = activeCommunity?.my_role;

  const myId = authUser?.id;

  const latestMessage = communityMessages.length
    ? communityMessages[communityMessages.length - 1]
    : null;

  const isAdmin =
    role === "admin" || role === "owner";

  // Avatar colors.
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
    if (!name) return colors[0];

    return colors[
      name.charCodeAt(0) % colors.length
    ];
  };

  const getInitial = (name) => {
    if (!name) return "?";

    return name.charAt(0).toUpperCase();
  };

  // Scroll to bottom.
  const scrollToBottom = useCallback((animated = true) => {
    scrollRef.current?.scrollToEnd({
      animated,
    });
  }, []);

  // Update community messages and cache.
  const updateCommunityMessages = useCallback(
    (callback) => {
      setCommunityMessages((prev) => {
        const updated =
          typeof callback === "function"
            ? callback(prev)
            : callback;

        if (activeCommunity?.id && communityMessagesCache?.current) {
          communityMessagesCache.current[activeCommunity.id] =
            updated;
        }

        return updated;
      });
    },
    [
      activeCommunity?.id,
      communityMessagesCache,
      setCommunityMessages,
    ]
  );

  const updateStatus = (id, status) => {
    updateCommunityMessages((prev) =>
      prev.map((message) =>
        message.id === id
          ? { ...message, status }
          : message
      )
    );
  };

  const replaceMessage = (id, newMsg) => {
    updateCommunityMessages((prev) =>
      prev.map((message) =>
        message.id === id
          ? {
              ...message,
              ...newMsg,
              status: "sent",
            }
          : message
      )
    );
  };

  // React Native file helper.
  const appendNativeFile = (form, fieldName, file) => {
    if (!file) return;

    // Already a native file object.
    if (typeof file === "object" && file.uri) {
      form.append(fieldName, {
        uri: file.uri,
        name:
          file.name ||
          `upload-${Date.now()}`,
        type:
          file.mimeType ||
          file.type ||
          "application/octet-stream",
      });

      return;
    }

    // Browser File/Blob objects are not supported in native FormData.
    console.warn(
      "Expected a React Native file object with uri, name and type."
    );
  };

  // SEND COMMUNITY MESSAGE ACTION.
  const communityMessageAction = async ({
    action = "send",
    message_id = null,
    message = "",
    file = null,
    type = "text",
    replied_to = null,
    response_mode = false,
    tempMessage = null,
  }) => {
    try {
      if (tempMessage) {
        updateCommunityMessages((prev) => [
          ...prev,
          tempMessage,
        ]);

        requestAnimationFrame(() => {
          scrollToBottom(false);
        });
      }

      const form = new FormData();

      form.append("action", action);

      form.append(
        "community_id",
        String(activeCommunity.id)
      );

      if (message_id) {
        form.append(
          "message_id",
          String(message_id)
        );
      }

      if (message) {
        form.append("message", message);
      }

      if (type) {
        form.append("type", type);
      }

      if (replied_to) {
        form.append(
          "replied_to",
          String(replied_to)
        );
      }

      form.append(
        "response_mode",
        response_mode ? "1" : "0"
      );

      if (file) {
        appendNativeFile(form, "file", file);
      }

      const res = await api.post(
        "/api/community/messages/send",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      return res.data;
    } catch (err) {
      console.log(
        "Community action error:",
        err.response?.data || err
      );

      throw err;
    }
  };

  // RETRY TEXT MESSAGE.
  const resendCommunityText = async (msg) => {
    updateStatus(msg.id, "sending");

    try {
      const { data } = await api.post(
        "/api/community/messages/send",
        {
          action: "send",
          community_id: activeCommunity.id,
          message: msg.message,
          type: "text",
          replied_to: msg.replied_to?.id || null,
        }
      );

      const message = data.message;

      replaceMessage(msg.id, {
        ...message,
        sender: message.sender || authUser,
      });
    } catch (err) {
      console.log(err);

      updateStatus(msg.id, "failed");
    }
  };

  // RETRY FILE MESSAGE.
  const resendCommunityFile = async (msg) => {
    if (!msg.originalFiles?.length) {
      console.warn("No original files available.");
      return;
    }

    updateStatus(msg.id, "sending");

    const form = new FormData();

    form.append("action", "send");

    form.append(
      "community_id",
      String(activeCommunity.id)
    );

    const getType = (file) => {
      const mime =
        file.mimeType || file.type || "";

      if (mime.startsWith("image/")) return "image";
      if (mime.startsWith("video/")) return "video";
      if (mime.startsWith("audio/")) return "audio";

      return "file";
    };

    msg.originalFiles.forEach((file) => {
      appendNativeFile(form, "file", file);

      form.append("type", getType(file));
    });

    if (msg.message) {
      form.append("message", msg.message);
    }

    if (msg.replied_to?.id) {
      form.append(
        "replied_to",
        String(msg.replied_to.id)
      );
    }

    try {
      const res = await api.post(
        "/api/community/messages/send",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      replaceMessage(msg.id, {
        ...res.data.message,
        status: "sent",
      });
    } catch (err) {
      console.log(err);

      updateStatus(msg.id, "failed");
    }
  };

  // RETRY VOICE MESSAGE.
  const resendCommunityVoice = async (msg) => {
    if (!msg.localUri && !msg.localBlob?.uri) {
      console.warn("No local voice recording available.");
      return;
    }

    updateStatus(msg.id, "sending");

    const form = new FormData();

    form.append(
      "community_id",
      String(activeCommunity.id)
    );

    const voiceUri =
      msg.localUri || msg.localBlob?.uri;

    form.append("voice", {
      uri: voiceUri,
      name: `voice-${Date.now()}.m4a`,
      type: "audio/mp4",
    });

    if (msg.replied_to?.id) {
      form.append(
        "replied_to",
        String(msg.replied_to.id)
      );
    }

    try {
      const res = await api.post(
        "/api/community/messages/voice",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      replaceMessage(msg.id, {
        ...res.data.message,
        sender: res.data.message.sender || authUser,
      });
    } catch (err) {
      console.log(err);

      updateStatus(msg.id, "failed");
    }
  };

  // RETRY MESSAGE.
  const retryCommunityMessage = async (msg) => {
    if (msg.type === "text") {
      return resendCommunityText(msg);
    }

    if (msg.type === "voice") {
      return resendCommunityVoice(msg);
    }

    if (
      [
        "image",
        "video",
        "audio",
        "file",
        "document",
      ].includes(msg.type)
    ) {
      return resendCommunityFile(msg);
    }
  };

  // SCROLL TO A MESSAGE.
  const handleScrollToMessage = (msg) => {
    const targetRef =
      messageCommunityRefs?.current?.[msg.id];

    if (targetRef?.measureLayout) {
      targetRef.measureLayout(
        scrollRef.current,
        (x, y) => {
          scrollRef.current?.scrollTo({
            y: Math.max(0, y - 150),
            animated: true,
          });
        },
        () => {
          console.warn("Unable to locate message.");
        }
      );
    } else {
      console.warn(
        "Message ref is unavailable. Ensure MessagesArea uses native View refs."
      );
    }
  };

  // IMAGE URL.
  const getImage = (image) => {
    if (!image) return null;

    if (
      image.startsWith("http://") ||
      image.startsWith("https://")
    ) {
      return image;
    }

    const baseURL =
      api.defaults?.baseURL ||
      process.env.EXPO_PUBLIC_API_URL ||
      "http://10.0.2.2:8000";

    const path = image.startsWith("/")
      ? image
      : `/storage/${image}`;

    return `${baseURL}${path}`;
  };

  const getFollowerLabel = (count) => {
    return Number(count) === 1
      ? "Follower"
      : "Followers";
  };

  const formatCount = (num) => {
    const value = Number(num) || 0;

    if (value >= 1000000) {
      return (
        (value / 1000000)
          .toFixed(1)
          .replace(".0", "") + "M"
      );
    }

    if (value >= 1000) {
      return (
        (value / 1000)
          .toFixed(1)
          .replace(".0", "") + "k"
      );
    }

    return String(value);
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

    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).replace(/ /g, "/");
  };

  // NO COMMUNITY SELECTED.
  if (!activeCommunity) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0b141a]">
        <Users size={42} color="#6b7280" />

        <Text className="text-gray-400 text-lg mt-3">
          Select Community
        </Text>
      </View>
    );
  }

  return (
    <View
      className={`flex-1 bg-[#0b141a] relative ${
        uiMode !== "full"
          ? "border border-gray-700 rounded-xl"
          : ""
      }`}
    >
      {/* HEADER */}
      <View className="h-16 px-4 py-2 shadow-md flex-row items-center justify-between bg-[#111b21]">

        {/* LEFT */}
        <View className="flex-row items-center gap-3 flex-1">

          {uiMode !== "full" && (
            <Pressable
              onPress={goBackChannel}
              className="p-1"
            >
              <ArrowLeft size={24} color="white" />
            </Pressable>
          )}

          <Pressable
            onPress={() => {
              if (uiMode !== "full") {
                onOpenSettings?.();
              }
            }}
            className="flex-row items-center gap-3 flex-1"
          >
            {activeCommunity.community_image ? (
              <Image
                source={{
                  uri: getImage(
                    activeCommunity.community_image
                  ),
                }}
                className="w-12 h-12 rounded-full"
                resizeMode="cover"
              />
            ) : (
              <View
                style={{
                  backgroundColor: getColor(
                    activeCommunity.community_name
                  ),
                }}
                className="w-12 h-12 rounded-full items-center justify-center"
              >
                <Text className="text-white font-bold text-xl">
                  {getInitial(
                    activeCommunity.community_name
                  )}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="font-bold text-white text-base"
              >
                {activeCommunity.community_name}
              </Text>

              <Text className="text-xs text-gray-400 mt-1">
                {Number(activeCommunity.members_count) === 0
                  ? "No followers"
                  : `${formatCount(
                      activeCommunity.members_count
                    )} ${getFollowerLabel(
                      activeCommunity.members_count
                    )}`}
              </Text>
            </View>
          </Pressable>
        </View>

        {/* RIGHT */}
        {isMobile && selectedMessage && (
          <Pressable
            onPress={() => {
              setMenuPosition({
                x: Math.max(8, width - 220),
                y: 75,
              });

              setShowMessageMenu(true);
              setReactionMsg(null);
            }}
            className="p-2"
          >
            <MoreVertical size={27} color="white" />
          </Pressable>
        )}
      </View>

      {/* MESSAGES */}
      <ScrollView
        ref={scrollRef}
        className="flex-1 bg-[#0b141a]"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 4,
          paddingBottom: 12,
        }}
        keyboardShouldPersistTaps="handled"
        onScroll={handleMessagesScroll}
        scrollEventThrottle={16}
      >
        {loadingMessages ? (
          <ChatSkeleton type="messages" />
        ) : (
          <View>
            <PinnedCommunityBar
              communityMessages={communityMessages}
              onSelect={handleScrollToMessage}
              setMessages={setCommunityMessages}
              isAdmin={isAdmin}
            />

            {/* ENCRYPTION NOTICE */}
            <View className="mb-4 mt-4 mx-auto bg-gray-300 rounded-lg p-3 w-[90%]">
              <Text className="text-center text-green-800 font-semibold text-xs leading-5">
                Messages in this channel are end-to-end encrypted. Only members of this channel can view or interact with posts. Admins can share updates and content. Calls and video calls are not available in channels.
              </Text>
            </View>

            {/* PENDING APPROVAL */}
            {isAdmin && pendingMessages.length > 0 && (
              <Pressable
                onPress={() => setApprovalModal(true)}
                className="flex-row justify-between border-b-2 border-blue-800 py-3 px-2"
              >
                <Text className="text-white text-xs font-semibold">
                  Pending Approval Message
                </Text>

                <Text className="text-white text-xs font-semibold">
                  {pendingMessages.length}
                </Text>
              </Pressable>
            )}

            {/* DELETED COMMUNITY */}
            {activeCommunity?.is_deleted ? (
              <View className="h-[400px] items-center justify-center px-6">
                <Text className="text-gray-400 text-sm text-center">
                  This channel has been deleted by the administrator.
                </Text>
              </View>
            ) : (
              <MessagesArea
                handleReelCreated={handleReelCreated}
                setChats={setChats}
                setMessages={setMessages}
                communityMessages={communityMessages}
                authUser={authUser}
                messagesCacheRef={messagesCacheRef}
                retryCommunityMessage={retryCommunityMessage}
                setReplyingToCommunity={setReplyingToCommunity}
                activeCommunity={activeCommunity}
                firstUnreadMessageId={firstUnreadMessageId}
                setCommunityMessages={setCommunityMessages}
                setActiveChat={setActiveChat}
                replyingToCommunity={replyingToCommunity}
                textCommunity={textCommunity}
                setTextCommunity={setTextCommunity}
                selectedMessage={selectedMessage}
                setSelectedMessage={setSelectedMessage}
                showMessageMenu={showMessageMenu}
                setShowMessageMenu={setShowMessageMenu}
                isMobile={isMobile}
                reactionMsg={reactionMsg}
                setReactionMsg={setReactionMsg}
                setMenuPosition={setMenuPosition}
                menuPosition={menuPosition}
                communityMessageAction={communityMessageAction}
                messageCommunityRefs={messageCommunityRefs}
                pendingMessages={pendingMessages}
                setPendingMessages={setPendingMessages}
                isAdmin={isAdmin}
                setApprovalModal={setApprovalModal}
                approvalModal={approvalModal}
                chatLoading={chatLoading}
                chats={chats}
                openChat={openChat}
                onCloseChannel={onCloseChannel}
                authUserId={authUserId}
                setLastReadMessageId={setLastReadMessageId}
                setCommunities={setCommunities}
                goBackChannel={goBackChannel}
              />
            )}
          </View>
        )}
      </ScrollView>

      {/* SCROLL TO BOTTOM */}
      {showScrollButton && !loadingMessages && (
        <Pressable
          onPress={() => {
            scrollToBottom(true);
            setShowScrollButton(false);

            if (latestMessage) {
              setLastReadMessageId(latestMessage.id);
            }

            setCommunities((prev) =>
              prev.map((community) =>
                community.id === activeCommunity.id
                  ? {
                      ...community,
                      unread_count: 0,
                    }
                  : community
              )
            );

            api.post(
              `/api/communities/${activeCommunity.id}/mark-read`
            ).catch((err) => {
              console.error(
                "Failed to mark community read:",
                err.response?.data || err
              );
            });
          }}
          className="absolute bottom-24 right-4 z-40 w-11 h-11 rounded-full bg-blue-800 items-center justify-center shadow-xl"
        >
          <View className="flex-row items-center">
            {unreadCount > 0 &&
              Number(latestMessage?.sender_id) !==
                Number(myId) && (
                <Text className="text-white text-xs font-bold mr-1">
                  {unreadCount}
                </Text>
              )}

            <Text className="text-white text-xl">
              ↓
            </Text>
          </View>
        </Pressable>
      )}

      {/* INPUT */}
      {!loadingMessages && !activeCommunity?.is_deleted && (
        <InputComponent
          communityMessagesCache={communityMessagesCache}
          activeCommunity={activeCommunity}
          setMessages={setCommunityMessages}
          loadingMessages={loadingMessages}
          authUser={authUser}
          setReplyingToCommunity={setReplyingToCommunity}
          replyingToCommunity={replyingToCommunity}
          textCommunity={textCommunity}
          setTextCommunity={setTextCommunity}
          communityMessageAction={communityMessageAction}
          bottomRef={messagesCommunityEndRef}
          unreadCount={unreadCount}
          showScrollButton={showScrollButton}
          setShowScrollButton={setShowScrollButton}
          communityMessages={communityMessages}
          setLastReadMessageId={setLastReadMessageId}
          myId={myId}
          setCommunities={setCommunities}
          latestMessage={latestMessage}
          messagesCommunityEndRef={messagesCommunityEndRef}
        />
      )}
    </View>
  );
}
