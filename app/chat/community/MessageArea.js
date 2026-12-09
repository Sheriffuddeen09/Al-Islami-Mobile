
import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { findNodeHandle } from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { X, Pin } from "lucide-react-native";

import api from "../../Api/axios";
import MessageList from "./MessageList";
import CommunityMessageMenu from "./CommunityMessageMenu";
import MessageActionModal from "./MessageActionModal";
import { ForwardCommunityModal } from "./ForwardCommunityModal";

export default function MessagesArea({
  setActiveChat,
  communityMessages,
  authUser,
  retryCommunityMessage,
  setReplyingTo,
  activeCommunity,
  setCommunityMessages,
  setMenuPosition,
  menuPosition,
  replyingToCommunity,
  textCommunity,
  setTextCommunity,
  setReplyingToCommunity,
  selectedMessage,
  setSelectedMessage,
  showMessageMenu,
  setShowMessageMenu,
  isMobile,
  setReactionMsg,
  reactionMsg,
  communityMessageAction,
  pendingMessages,
  isAdmin,
  setPendingMessages,
  messagesCacheRef,
  setApprovalModal,
  approvalModal,
  messageCommunityRefs,
  chatLoading,
  chats,
  openChat,
  onCloseChannel,
  setChats,
  firstUnreadMessageId,
  authUserId,
  setLastReadMessageId,
  setCommunities,
  handleReelCreated,
}) {
  const scrollViewRef = useRef(null);
  const highlightTimerRef = useRef(null);
  const scrollTimerRef = useRef(null);

  const [forwardMsg, setForwardMsg] = useState(null);
  const [forwardSuccess, setForwardSuccess] = useState(null);

  const [showPinDuration, setShowPinDuration] = useState(false);
  const [pinningMessage, setPinningMessage] = useState(null);
  const [loadingPinId, setLoadingPinId] = useState(null);

  const [showForwardModal, setShowForwardModal] = useState(false);
  const [forwardMessages, setForwardMessages] = useState([]);

  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  const [hoverMsgId, setHoverMsgId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const [highlightedMessageId, setHighlightedMessageId] =
    useState(null);

  // --------------------------------------------------
  // MESSAGE REFS
  // --------------------------------------------------

  const setMessageRef = (messageId, element) => {
    if (!messageCommunityRefs?.current) return;

    if (element) {
      messageCommunityRefs.current[messageId] = element;
    } else {
      delete messageCommunityRefs.current[messageId];
    }
  };

  // --------------------------------------------------
  // PIN MESSAGE
  // --------------------------------------------------

  const handlePin = async (msg, days) => {
    if (!msg?.id || loadingPinId !== null) {
      return false;
    }

    setLoadingPinId(msg.id);

    try {
      await api.put("/api/messages/pin", {
        message_id: msg.id,
        days,
      });

      setCommunityMessages((prev) =>
        prev.map((message) =>
          Number(message.id) === Number(msg.id)
            ? {
                ...message,
                is_pinned: true,
                pin_expires_at: null,
              }
            : message
        )
      );

      setShowPinDuration(false);
      setPinningMessage(null);

      Toast.show({
        type: "success",
        text1: "Message pinned",
      });

      return true;
    } catch (error) {
      console.error("Pin error:", error);

      Toast.show({
        type: "error",
        text1: "Failed to pin message",
      });

      return false;
    } finally {
      setLoadingPinId(null);
    }
  };

  // --------------------------------------------------
  // SCROLL TO FORWARDED MESSAGE
  // --------------------------------------------------

  const scrollToForwardedMessage = (messageId) => {
    let attempts = 0;

    if (scrollTimerRef.current) {
      clearInterval(scrollTimerRef.current);
    }

    scrollTimerRef.current = setInterval(() => {
      const messageRef =
        messageCommunityRefs?.current?.[messageId];

      const scrollNode = findNodeHandle(
        scrollViewRef.current
      );

      if (messageRef && scrollNode) {
        messageRef.measureLayout(
          scrollNode,
          (x, y) => {
            clearInterval(scrollTimerRef.current);
            scrollTimerRef.current = null;

            scrollViewRef.current?.scrollTo({
              y: Math.max(0, y - 150),
              animated: true,
            });

            setHighlightedMessageId(messageId);

            if (highlightTimerRef.current) {
              clearTimeout(highlightTimerRef.current);
            }

            highlightTimerRef.current = setTimeout(() => {
              setHighlightedMessageId(null);
            }, 3000);
          },
          () => {
            attempts++;

            if (attempts > 20) {
              clearInterval(scrollTimerRef.current);
              scrollTimerRef.current = null;
            }
          }
        );

        return;
      }

      attempts++;

      if (attempts > 20) {
        clearInterval(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    }, 300);
  };

  // --------------------------------------------------
  // OPEN FORWARDED CHAT
  // --------------------------------------------------

  const openForwardedChat = async (chatId, messageId) => {
    try {
      onCloseChannel?.();

      const chatsRes = await api.get("/api/chats");

      const allChats =
        chatsRes.data.chats || chatsRes.data;

      setChats(allChats);

      const chat = allChats.find(
        (c) => Number(c.id) === Number(chatId)
      );

      if (!chat) return;

      // Force refresh the chat messages.
      if (messagesCacheRef?.current) {
        delete messagesCacheRef.current[chat.id];
      }

      setActiveChat(chat);

      await openChat(chat);

      setTimeout(() => {
        scrollToForwardedMessage(messageId);
      }, 800);

      setForwardSuccess(null);
    } catch (err) {
      console.error("Open forwarded chat error:", err);

      Toast.show({
        type: "error",
        text1: "Unable to open chat",
      });
    }
  };

  useEffect(() => {
    if (!forwardSuccess) return;

    const timer = setTimeout(() => {
      setForwardSuccess(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [forwardSuccess]);

  // --------------------------------------------------
  // FORWARD MODAL
  // --------------------------------------------------

  const closeForward = () => {
    setShowForwardModal(false);
    setSelectedMessage([]);
  };

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        setLoadingGroups(true);

        const res = await api.get("/api/groups");

        setGroups(res.data);
      } catch (err) {
        console.log("Fetch groups error:", err);
      } finally {
        setLoadingGroups(false);
      }
    };

    fetchGroups();
  }, []);

  const openForward = (msg) => {
    setForwardMessages([msg]);
    setShowForwardModal(true);
  };

  const handleForward = (msg) => {
    setForwardMsg(msg);
    setShowForwardModal(true);
  };

  // --------------------------------------------------
  // MESSAGE TEXT / COPY
  // --------------------------------------------------

  const getMessageText = (msg) => {
    if (
      msg?.approvals?.length > 0 &&
      msg.approvals[0]?.admin_response
    ) {
      return msg.approvals[0].admin_response;
    }

    return msg?.message || "";
  };

  const copyMessageText = async (msg) => {
    try {
      const textToCopy = getMessageText(msg);

      if (!textToCopy) {
        Toast.show({
          type: "error",
          text1: "Nothing to copy",
        });
        return;
      }

      await Clipboard.setStringAsync(textToCopy);

      Toast.show({
        type: "success",
        text1: "Message copied",
      });
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Failed to copy",
      });
    }
  };

  // --------------------------------------------------
  // EDIT / DELETE / CLEAR
  // --------------------------------------------------

  const handleConfirmAction = async (msg, editedText) => {
    try {
      if (actionType === "delete") {
        await communityMessageAction({
          action: "delete",
          message_id: msg.id,
        });

        setCommunityMessages((prev) =>
          prev.map((m) =>
            Number(m.id) === Number(msg.id)
              ? {
                  ...m,
                  deleted_at: new Date().toISOString(),
                }
              : m
          )
        );
      }

      if (actionType === "clear") {
        await communityMessageAction({
          action: "clear",
          message_id: msg.id,
        });

        setCommunityMessages((prev) =>
          prev.map((m) =>
            Number(m.id) === Number(msg.id)
              ? {
                  ...m,
                  message: "",
                  file: null,
                  files: [],
                }
              : m
          )
        );
      }

      if (actionType === "edit") {
        await communityMessageAction({
          action: "edit",
          message_id: msg.id,
          message: editedText,
        });

        setCommunityMessages((prev) =>
          prev.map((m) =>
            Number(m.id) === Number(msg.id)
              ? {
                  ...m,
                  message: editedText,
                  edited: true,
                }
              : m
          )
        );
      }

      setShowActionModal(false);
      setActionMessage(null);
      setActionType(null);
    } catch (err) {
      console.log("Message action error:", err);

      Toast.show({
        type: "error",
        text1: "Message action failed",
      });

      throw err;
    }
  };

  // --------------------------------------------------
  // SEND TEXT / APPROVAL RESPONSE
  // --------------------------------------------------

  const sendTextCommunity = async ({
    response_mode = false,
    message = null,
    message_id = null,
  } = {}) => {
    const finalMessage = message || textCommunity;

    if (!finalMessage?.trim()) return;

    const reply = message_id
      ? { id: message_id }
      : replyingToCommunity;

    const tempId = Date.now();

    const tempMessage = {
      id: tempId,
      message: finalMessage,
      type: "text",
      sender_id: authUser.id,
      sender: authUser,
      approval_status: response_mode ? "pending" : "approved",
      status: "sending",
      created_at: new Date().toISOString(),
      replied_to: reply || null,
      response_mode,
    };

    setCommunityMessages((prev) => [
      ...prev,
      tempMessage,
    ]);

    setTextCommunity("");
    setReplyingToCommunity(null);

    try {
      const { data } = await api.post(
        "/api/community/pending/send",
        {
          community_id: activeCommunity.id,
          message: finalMessage,
          reply_to: reply?.id || null,
        }
      );

      const realMessage =
        data.message || data.messages?.[0];

      setCommunityMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? {
                ...realMessage,
                status: "sent",
              }
            : m
        )
      );
    } catch (err) {
      setCommunityMessages((prev) =>
        prev.map((m) =>
          m.id === tempId
            ? { ...m, status: "failed" }
            : m
        )
      );

      throw err;
    }
  };

  // --------------------------------------------------
  // APPROVE MESSAGE
  // --------------------------------------------------

  const approveMessage = async ({
    messageId,
    text,
  }) => {
    const { data } = await api.post(
      `/api/community/messages/${messageId}/approve`,
      { text }
    );

    setPendingMessages((prev) =>
      prev.filter((m) => m.id !== messageId)
    );

    setCommunityMessages((prev) => [
      ...prev,
      data.message,
    ]);

    if (messageCommunityRefs?.current) {
      messageCommunityRefs.current[
        activeCommunity.id
      ] = [
        ...(messageCommunityRefs.current[
          activeCommunity.id
        ] || []),
        data.message,
      ];
    }

    return data;
  };

  // --------------------------------------------------
  // REJECT MESSAGE
  // --------------------------------------------------

  const rejectMessage = async ({
    messageId,
    text,
  }) => {
    await api.post(
      `/api/community/messages/${messageId}/reject`,
      { text }
    );

    setPendingMessages((prev) =>
      prev.filter((m) => m.id !== messageId)
    );
  };

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const handleSearch = (text) => {
    setSearchQuery(text);
  };

  const searchFilteredMessages =
    searchQuery.trim().length > 0
      ? communityMessages.filter((m) =>
          m.message
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase())
        )
      : communityMessages;

  const listToRender =
    searchQuery.trim().length > 0
      ? searchFilteredMessages
      : communityMessages;

  // --------------------------------------------------
  // REACTIONS
  // --------------------------------------------------

  const react = async (messageId, emoji) => {
    try {
      const { data } = await api.post(
        "/api/community/messages/react",
        {
          message_id: messageId,
          emoji,
        }
      );

      setCommunityMessages((prev) =>
        prev.map((m) =>
          Number(m.id) === Number(data.id)
            ? data
            : m
        )
      );

      setReactionMsg(null);
    } catch (err) {
      console.log("Reaction error:", err);
    }
  };

  // --------------------------------------------------
  // DATE HEADER
  // --------------------------------------------------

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

  // --------------------------------------------------
  // MESSAGE FILTERING
  // --------------------------------------------------

  const visibleMessages = listToRender.filter((msg) => {
    if (isAdmin) return true;

    if (
      Number(msg.sender_id) === Number(authUser?.id)
    ) {
      return true;
    }

    if (
      msg.approval_status === "approved" ||
      msg.approval_status == null
    ) {
      return true;
    }

    return false;
  });

  const unreadCount = communityMessages.filter(
    (msg) =>
      msg.id >= firstUnreadMessageId &&
      Number(msg.sender_id) !== Number(authUserId)
  ).length;

  useEffect(() => {
    console.log("MESSAGE CONTAINER MOUNT");

    return () => {
      if (scrollTimerRef.current) {
        clearInterval(scrollTimerRef.current);
      }

      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View className="flex-1">
      {/* MESSAGE SCROLL AREA */}
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 12,
        }}
      >
        {visibleMessages.map((msg, index, messages) => {
          const isMatch =
            searchQuery.trim().length > 0 &&
            msg.message
              ?.toLowerCase()
              .includes(searchQuery.toLowerCase());

          const prevMsg = messages[index - 1];

          const currentDate = msg.created_at
            ? new Date(msg.created_at)
            : null;

          const prevDate = prevMsg?.created_at
            ? new Date(prevMsg.created_at)
            : null;

          const showDate =
            index === 0 ||
            (currentDate &&
              !isNaN(currentDate.getTime()) &&
              (!prevDate ||
                isNaN(prevDate.getTime()) ||
                currentDate.toDateString() !==
                  prevDate.toDateString()));

          const isUnread =
            firstUnreadMessageId &&
            communityMessages.length > 0 &&
            Number(msg.id) ===
              Number(firstUnreadMessageId) &&
            Number(msg.sender_id) !==
              Number(authUserId);

          const isHighlighted =
            Number(highlightedMessageId) ===
            Number(msg.id);

          return (
            <View
              key={msg.id}
              ref={(el) => setMessageRef(msg.id, el)}
              className={`rounded px-3 py-1 ${
                isHighlighted
                  ? "bg-yellow-200 dark:bg-yellow-900"
                  : ""
              } ${
                searchQuery.trim().length > 0 &&
                !isMatch
                  ? "opacity-20"
                  : "opacity-100"
              }`}
              collapsable={false}
            >
              {/* DATE SEPARATOR */}
              {showDate && (
                <View className="my-4 items-center justify-center">
                  <Text className="rounded-full px-3 py-1 text-xs font-medium text-gray-500 dark:text-gray-300">
                    {formatDateHeader(msg.created_at)}
                  </Text>
                </View>
              )}

              {/* UNREAD SEPARATOR */}
              {isUnread && (
                <View className="my-4 items-center justify-center">
                  <Text className="rounded-full bg-blue-600 px-3 py-1 text-xs text-white">
                    {unreadCount} Unread Update
                  </Text>
                </View>
              )}

              {/* MESSAGE */}
              <MessageList
                setLastReadMessageId={setLastReadMessageId}
                setCommunities={setCommunities}
                chatLoading={chatLoading}
                chats={chats}
                msg={msg}
                activeCommunity={activeCommunity}
                setApprovalModal={setApprovalModal}
                approvalModal={approvalModal}
                authUser={authUser}
                showForwardModal={showForwardModal}
                forwardMsg={forwardMsg}
                setReactionMsg={setReactionMsg}
                reactionMsg={reactionMsg}
                hoverMsgId={hoverMsgId}
                isMobile={isMobile}
                retryCommunityMessage={retryCommunityMessage}
                react={react}
                setReplyingTo={setReplyingTo}
                handleForward={handleForward}
                setHoverMsgId={setHoverMsgId}
                setShowForwardModal={setShowForwardModal}
                sendTextCommunity={sendTextCommunity}
                isAdmin={isAdmin}
                approveMessage={approveMessage}
                rejectMessage={rejectMessage}
                textCommunity={textCommunity}
                setTextCommunity={setTextCommunity}
                openForward={openForward}
                pendingMessages={pendingMessages}
                setPendingMessages={setPendingMessages}
                messageCommunityRefs={messageCommunityRefs}
                setReplyingToCommunity={setReplyingToCommunity}
                selectedMessage={selectedMessage}
                setSelectedMessage={setSelectedMessage}
                showMessageMenu={showMessageMenu}
                setShowMessageMenu={setShowMessageMenu}
                setMenuPosition={setMenuPosition}
                menuPosition={menuPosition}
                setMessages={setCommunityMessages}
                communityMessageAction={communityMessageAction}
                showActionModal={showActionModal}
                setShowActionModal={setShowActionModal}
                actionType={actionType}
                setActionType={setActionType}
                forwardMessages={forwardMessages}
                actionMessage={actionMessage}
                setActionMessage={setActionMessage}
              />
            </View>
          );
        })}
      </ScrollView>

      {/* COMMUNITY MESSAGE MENU */}
      <CommunityMessageMenu
        setMessages={setCommunityMessages}
        isAdmin={isAdmin}
        showPinDuration={showPinDuration}
        setShowPinDuration={setShowPinDuration}
        setPinningMessage={setPinningMessage}
        pinningMessage={pinningMessage}
        open={showMessageMenu}
        isMobile={isMobile}
        selectedMessage={selectedMessage}
        authUser={authUser}
        anchorPosition={menuPosition}
        setSelectedMessage={setSelectedMessage}
        onClose={() => setShowMessageMenu(false)}
        onCopy={() => {
          copyMessageText(selectedMessage);
          setShowMessageMenu(false);
        }}
        onReply={() => {
          setReplyingToCommunity(selectedMessage);
          setShowMessageMenu(false);
        }}
        onShare={() => {
          handleForward(selectedMessage);
          setShowMessageMenu(false);
        }}
        setShowMessageMenu={setShowMessageMenu}
        communityMessageAction={communityMessageAction}
        setActionType={setActionType}
        setActionMessage={setActionMessage}
        setShowActionModal={setShowActionModal}
        openForward={openForward}
      />

      {/* EDIT / DELETE / CLEAR MODAL */}
      <MessageActionModal
        open={showActionModal}
        type={actionType}
        message={actionMessage}
        onClose={() => setShowActionModal(false)}
        onConfirm={handleConfirmAction}
      />

      {/* FORWARD COMMUNITY MODAL */}
      {showForwardModal && (
        <ForwardCommunityModal
          users={chats}
          groups={groups}
          loadingChats={chatLoading}
          loadingGroups={loadingGroups}
          activeCommunity={activeCommunity}
          messages={forwardMessages}
          onClose={closeForward}
          setSelectedMessage={setSelectedMessage}
          setShowForwardModal={setShowForwardModal}
          forwardMessages={forwardMessages}
          setForwardSuccess={setForwardSuccess}
          onReelAdded={handleReelCreated}
        />
      )}

      {/* PIN DURATION MODAL */}
      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (loadingPinId !== null) return;
          setShowPinDuration(false);
          setPinningMessage(null);
        }}
      >
        <Pressable
          onPress={() => {
            if (loadingPinId !== null) return;
            setShowPinDuration(false);
            setPinningMessage(null);
          }}
          className="flex-1 items-center justify-center bg-black/60 px-4"
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-gray-900"
          >
            {/* HEADER */}
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Pin size={19} color="#9ca3af" />

                <Text className="text-lg font-semibold text-gray-900 dark:text-white">
                  Pin message
                </Text>
              </View>

              <Pressable
                disabled={loadingPinId !== null}
                onPress={() => {
                  setShowPinDuration(false);
                  setPinningMessage(null);
                }}
                className="rounded-full p-2"
              >
                <X size={19} color="#9ca3af" />
              </Pressable>
            </View>

            <Text className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              How long should this message stay pinned?
            </Text>

            {/* DURATION OPTIONS */}
            <View className="gap-2">
              {[7, 14, 30].map((days) => (
                <Pressable
                  key={days}
                  disabled={loadingPinId !== null}
                  onPress={() => {
                    if (loadingPinId !== null) return;
                    handlePin(pinningMessage, days);
                  }}
                  className="rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-700"
                >
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="font-medium text-gray-900 dark:text-white">
                        {days} days
                      </Text>

                      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Message will expire after {days} days
                      </Text>
                    </View>

                    {loadingPinId !== null &&
                      Number(loadingPinId) ===
                        Number(pinningMessage?.id) &&
                      days ===
                        pinningMessage?.selectedDays && (
                        <ActivityIndicator color="#16a34a" />
                      )}
                  </View>
                </Pressable>
              ))}
            </View>

            {loadingPinId !== null && (
              <View className="mt-4 flex-row items-center justify-center gap-2">
                <ActivityIndicator size="small" color="#16a34a" />
                <Text className="text-xs text-gray-500 dark:text-gray-400">
                  Pinning message...
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* FORWARD SUCCESS */}
      {forwardSuccess && (
        <View className="absolute bottom-6 right-4 left-4 rounded-2xl bg-gray-900 p-4 shadow-xl">
          <Text className="font-medium text-white">
            Message forwarded
          </Text>

          {forwardSuccess.targetCount === 1 && (
            <Pressable
              onPress={() =>
                openForwardedChat(
                  forwardSuccess.chatId,
                  forwardSuccess.messageId
                )
              }
              className="mt-2 self-start"
            >
              <Text className="text-sm font-bold text-blue-400">
                View Chat
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
