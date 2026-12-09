
import {
  useRef,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from "react";

import {
  useWindowDimensions,
  View,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { useAuth } from "../../layout/AuthProvider";
import api from "../../Api/axios";
import ChatComponent from "./ChatComponent";

import { decryptMessage } from "../../utils/encryption";
import echo from "../../services/echo";

export default function ChatPage({
  chats,
  setChats,
  activeChat,
  setActiveChat,
  messagesMap,
  setMessagesMap,
  setMessages,
  setUiMode,
  uiMode,
  showSettings,
  setShowSettings,
  incomingCall,
  setIncomingCall,
  callMode,
  setCallMode,
  meetingData,
  setMeetingData,
  openUserReels,
  reelUsers,
  handleReelCreated,
  fetchChats,
  loadingChats,
}) {
  const { user: authUser } = useAuth();

  const { width } = useWindowDimensions();

  const isLargeScreen = width >= 1024;
  const isMediumScreen = width >= 768;

  const [chatFilter, setChatFilter] = useState("all");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [toast, setToast] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [showList, setShowList] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  const [mobileView, setMobileView] = useState(
    isMediumScreen ? "messages" : "chatlist"
  );

  const [isMinimized, setIsMinimized] = useState(false);

  const chatId = activeChat?.id;

  const messagesEndRef = useRef(null);
  const messageScrollRef = useRef(null);
  const messageRefs = useRef({});

  const [lastReadMessageId, setLastReadMessageId] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const messages = Array.isArray(messagesMap?.[activeChat?.id])
    ? messagesMap[activeChat.id]
    : [];

  const hasLoaded = useRef(false);
  const communitiesCache = useRef([]);

  const [exploreCommunities, setExploreCommunities] = useState([]);
  const [loadingExploring, setLoadingExploring] = useState(false);

  const [loading, setLoading] = useState(true);
  const [communities, setCommunities] = useState([]);

  const [mobileViewCommunity, setMobileViewCommunity] = useState(
    isMediumScreen ? "communityMessages" : "sidebarCommunitys"
  );

  const [activeCommunity, setActiveCommunity] = useState(null);

  const [loadingMessagesCommunity, setLoadingMessagesCommunity] =
    useState(false);

  const [communityMessages, setCommunityMessages] = useState([]);

  const communitiesCacheRef = useRef({});
  const lastOpenedCommunity = useRef(null);

  const unreadDividerRef = useRef(null);
  const communityContainerRef = useRef(null);
  const messageCommunityRefs = useRef({});
  const messagesCommunityEndRef = useRef(null);
  const communityMessagesCache = useRef({});

  const [firstUnreadMessageId, setFirstUnreadMessageId] = useState(null);

  const openedCommunitiesRef = useRef({});
  const messagesCacheRef = useRef({});
  const loadingChatRef = useRef(null);
  const openedChatsRef = useRef({});
  const isNavigatingRef = useRef(false);

  const hasUnreadCommunity = communities.some(
    (community) => community.unread_count > 0
  );

  // --------------------------------------------------
  // NATIVE SCROLL HELPERS
  // --------------------------------------------------

  const scrollToEnd = useCallback((ref, animated = false) => {
    requestAnimationFrame(() => {
      ref.current?.scrollToEnd?.({ animated });
    });
  }, []);

  const scrollToNativeItem = useCallback(
    (itemRef, containerRef, fallbackRef, animated = false) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const item = itemRef?.current;
          const container = containerRef?.current;

          if (!item || !container || !item.measureLayout) {
            scrollToEnd(fallbackRef || containerRef, animated);
            return;
          }

          item.measureLayout(
            container,
            (_x, y) => {
              container.scrollTo({
                y: Math.max(0, y - 100),
                animated,
              });
            },
            () => {
              scrollToEnd(fallbackRef || containerRef, animated);
            }
          );
        });
      });
    },
    [scrollToEnd]
  );

  const scrollToMessage = useCallback(
    (messageList, lastReadId) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!messageList?.length) return;

          if (!lastReadId) {
            scrollToEnd(messageScrollRef, false);
            return;
          }

          const firstUnread = messageList.find(
            (message) =>
              Number(message.id) > Number(lastReadId)
          );

          if (firstUnread) {
            const itemRef = messageRefs.current[firstUnread.id];

            if (itemRef?.current || itemRef?.measureLayout) {
              scrollToNativeItem(
                { current: itemRef.current || itemRef },
                messageScrollRef,
                messagesEndRef,
                false
              );
              return;
            }
          }

          scrollToEnd(messageScrollRef, false);
        });
      });
    },
    [scrollToEnd, scrollToNativeItem]
  );

  // --------------------------------------------------
  // COMMUNITY SCROLLING
  // --------------------------------------------------

  useEffect(() => {
    if (!communityMessages.length) return;

    requestAnimationFrame(() => {
      if (firstUnreadMessageId) {
        const unreadRef =
          messageCommunityRefs.current[firstUnreadMessageId];

        if (unreadRef) {
          scrollToNativeItem(
            { current: unreadRef.current || unreadRef },
            communityContainerRef,
            messagesCommunityEndRef,
            false
          );
          return;
        }
      }

      scrollToEnd(communityContainerRef, false);
    });
  }, [
    communityMessages,
    firstUnreadMessageId,
    scrollToNativeItem,
    scrollToEnd,
  ]);

  // --------------------------------------------------
  // OPEN COMMUNITY
  // --------------------------------------------------

  const openCommunity = async (
    community,
    skipMobile = false,
    forceRefresh = false
  ) => {
    const sameCommunity =
      activeCommunity?.id === community.id;

    const cached =
      communityMessagesCache.current[community.id];

    if (!cached || forceRefresh) {
      setFirstUnreadMessageId(null);
    }

    setActiveChat(null);
    setActiveCommunity(community);

    lastOpenedCommunity.current = community;

    if (isMediumScreen) {
      setMobileViewCommunity("communityMessages");
    } else if (!skipMobile) {
      setMobileViewCommunity("communityMessages");
    }

    if (
      cached &&
      !forceRefresh &&
      cached.messages?.length > 0
    ) {
      setCommunityMessages(cached.messages);

      setFirstUnreadMessageId(
        sameCommunity
          ? null
          : cached.firstUnreadMessageId
      );

      openedCommunitiesRef.current[community.id] = true;

      setCommunities((prev) =>
        prev.map((item) =>
          item.id === community.id
            ? { ...item, unread_count: 0 }
            : item
        )
      );

      if (sameCommunity) {
        scrollToEnd(communityContainerRef, false);
      }

      api
        .post(`/api/communities/${community.id}/mark-read`)
        .catch(() => {});

      return;
    }

    setLoadingMessagesCommunity(true);

    try {
      const res = await api.get(
        `/api/community/${community.id}/messages`
      );

      const msgs = res.data.messages || [];
      const firstUnreadId = res.data.first_unread_message_id;

      communityMessagesCache.current[community.id] = {
        messages: msgs,
        firstUnreadMessageId: firstUnreadId,
      };

      setCommunityMessages(msgs);

      setFirstUnreadMessageId(
        sameCommunity ? null : firstUnreadId
      );

      openedCommunitiesRef.current[community.id] = true;

      setCommunities((prev) => {
        const updated = prev.map((item) =>
          item.id === community.id
            ? { ...item, unread_count: 0 }
            : item
        );

        communitiesCache.current = updated;

        return updated;
      });

      if (msgs.length > 0) {
        api
          .post(`/api/communities/${community.id}/mark-read`)
          .catch(() => {});
      }
    } catch (err) {
      console.log("OPEN COMMUNITY ERROR:", err);
    } finally {
      setLoadingMessagesCommunity(false);
    }
  };

  // --------------------------------------------------
  // FETCH COMMUNITIES
  // --------------------------------------------------

  const fetchExploreCommunities = async () => {
    setLoadingExploring(true);

    try {
      const res = await api.get("/api/communities/explore");

      setExploreCommunities(res.data.communities || []);
    } catch (err) {
      console.log("EXPLORE COMMUNITIES ERROR:", err);
    } finally {
      setLoadingExploring(false);
    }
  };

  const fetchCommunities = async () => {
    if (
      hasLoaded.current &&
      Array.isArray(communitiesCache.current) &&
      communitiesCache.current.length
    ) {
      const sorted = [...communitiesCache.current].sort(
        (a, b) =>
          new Date(
            b.last_activity_at || b.created_at || 0
          ) -
          new Date(
            a.last_activity_at || a.created_at || 0
          )
      );

      setCommunities(sorted);
      setLoading(false);

      try {
        const lastId = await AsyncStorage.getItem(
          "last_opened_community"
        );

        if (uiMode === "full" && lastId && isMediumScreen) {
          const found = sorted.find(
            (item) => Number(item.id) === Number(lastId)
          );

          if (found) {
            openCommunity(found, true);
          }
        }
      } catch (err) {
        console.log("RESTORE COMMUNITY ERROR:", err);
      }

      return;
    }

    try {
      setLoading(true);

      const res = await api.get("/api/communities");

      const data = res.data.communities || [];

      const sorted = [...data].sort(
        (a, b) =>
          new Date(b.last_activity_at || b.created_at || 0) -
          new Date(a.last_activity_at || a.created_at || 0)
      );

      communitiesCache.current = sorted;
      hasLoaded.current = true;

      setCommunities(sorted);
    } catch (err) {
      console.log("FETCH COMMUNITIES ERROR:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
    fetchExploreCommunities();
  }, []);

  // --------------------------------------------------
  // TOAST
  // --------------------------------------------------

  const showToast = (message, type = "success") => {
    setToast({ message, type });

    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // --------------------------------------------------
  // FETCH CHATS
  // --------------------------------------------------

  useEffect(() => {
    if (!authUser) return;

    fetchChats?.();
  }, [authUser]);

  // --------------------------------------------------
  // RESTORE LAST OPENED CHAT
  // --------------------------------------------------

  useEffect(() => {
    if (uiMode !== "full" || chats.length === 0) return;

    let cancelled = false;

    const restoreChat = async () => {
      try {
        const lastChatId = await AsyncStorage.getItem(
          "last_opened_chat"
        );

        if (cancelled || !lastChatId) return;

        const foundChat = chats.find(
          (chat) => Number(chat.id) === Number(lastChatId)
        );

        if (foundChat && !activeChat) {
          openChat(foundChat, false);
        }
      } catch (err) {
        console.log("RESTORE CHAT ERROR:", err);
      }
    };

    restoreChat();

    return () => {
      cancelled = true;
    };
  }, [chats, uiMode]);

  // --------------------------------------------------
  // DECRYPT MESSAGES
  // --------------------------------------------------

  const decryptMessages = async (incoming, currentChatId) => {
    const chatKey = await AsyncStorage.getItem(
      `chat_key_${currentChatId}`
    );

    return Promise.all(
      incoming.map(async (msg) => {
        const decrypted = { ...msg };

        if (msg.message && msg.iv && chatKey) {
          try {
            decrypted.message = await decryptMessage(
              msg.message,
              msg.iv,
              chatKey
            );
          } catch (err) {
            console.log("MESSAGE DECRYPT ERROR:", err);
          }
        }

        if (
          msg.replied_to?.message &&
          msg.replied_to?.iv &&
          chatKey
        ) {
          try {
            decrypted.replied_to = {
              ...msg.replied_to,
              message: await decryptMessage(
                msg.replied_to.message,
                msg.replied_to.iv,
                chatKey
              ),
            };
          } catch (err) {
            console.log("REPLY DECRYPT ERROR:", err);
          }
        }

        return decrypted;
      })
    );
  };

  // --------------------------------------------------
  // OPEN CHAT
  // --------------------------------------------------

  const openChat = async (
    chat,
    userTriggered = false,
    forceRefresh = false
  ) => {
    if (!chat?.id) return;

    if (
      loadingChatRef.current &&
      loadingChatRef.current !== chat.id
    ) {
      loadingChatRef.current = null;
    }

    if (loadingChatRef.current === chat.id) {
      return;
    }

    if (isLargeScreen || userTriggered) {
      setMobileView("messages");
    }

    const cached = messagesCacheRef.current[chat.id];

    if (cached && !forceRefresh) {
      setLoadingMessages(false);
      setActiveChat(chat);

      openedChatsRef.current[chat.id] = true;

      if (!isLargeScreen) {
        setShowList(false);
      }

      setMessages(cached);

      await AsyncStorage.setItem(
        "last_opened_chat",
        String(chat.id)
      );

      setChats((prev) =>
        prev.map((item) =>
          item.id === chat.id
            ? { ...item, unread_count: 0 }
            : item
        )
      );

      setLastReadMessageId(
        chat.last_read_message_id || null
      );

      setUnreadCount(chat.unread_count || 0);

      scrollToMessage(cached, chat.last_read_message_id);

      api
        .post(`/api/chats/${chat.id}/read`)
        .catch(() => {});

      return;
    }

    loadingChatRef.current = chat.id;

    setLoadingMessages(true);
    setMessages([]);
    setActiveChat(chat);

    if (!isLargeScreen) {
      setShowList(false);
    }

    await AsyncStorage.setItem(
      "last_opened_chat",
      String(chat.id)
    );

    setChats((prev) =>
      prev.map((item) =>
        item.id === chat.id
          ? { ...item, unread_count: 0 }
          : item
      )
    );

    try {
      const res = await api.get(
        `/api/chats/${chat.id}/messages`
      );

      if (res.data.chat_key) {
        await AsyncStorage.setItem(
          `chat_key_${chat.id}`,
          res.data.chat_key
        );
      }

      const msgs = (res.data.messages || []).sort(
        (a, b) => a.id - b.id
      );

      const decrypted = await decryptMessages(
        msgs,
        chat.id
      );

      messagesCacheRef.current[chat.id] = decrypted;

      setMessagesMap((prev) => ({
        ...prev,
        [chat.id]: decrypted,
      }));

      setMessages(decrypted);

      setLastReadMessageId(
        res.data.last_read_message_id
      );

      setUnreadCount(res.data.unread_count || 0);

      openedChatsRef.current[chat.id] = true;

      scrollToMessage(
        decrypted,
        res.data.last_read_message_id
      );

      setTimeout(() => {
        api
          .post(`/api/chats/${chat.id}/read`)
          .catch(() => {});
      }, 500);
    } catch (err) {
      console.log("OPEN CHAT ERROR:", err);
      showToast("Failed to load messages", "error");
    } finally {
      loadingChatRef.current = null;
      setLoadingMessages(false);
    }
  };

  // --------------------------------------------------
  // REAL-TIME CHAT MESSAGES
  // --------------------------------------------------

  useEffect(() => {
    if (!activeChat?.id || !echo) return;

    const currentChatId = activeChat.id;
    const channel = echo.private(`chat.${currentChatId}`);

    channel.listen(".new-message", async (event) => {
      try {
        const incoming = event.message;

        if (!incoming?.id) return;

        const chatKey = await AsyncStorage.getItem(
          `chat_key_${currentChatId}`
        );

        const newMessage = { ...incoming };

        if (
          newMessage.message &&
          newMessage.iv &&
          chatKey
        ) {
          try {
            newMessage.message = await decryptMessage(
              newMessage.message,
              newMessage.iv,
              chatKey
            );
          } catch (err) {
            console.log("REALTIME DECRYPT ERROR:", err);
          }
        }

        if (
          newMessage.replied_to?.message &&
          newMessage.replied_to?.iv &&
          chatKey
        ) {
          try {
            newMessage.replied_to = {
              ...newMessage.replied_to,
              message: await decryptMessage(
                newMessage.replied_to.message,
                newMessage.replied_to.iv,
                chatKey
              ),
            };
          } catch (err) {
            console.log("REALTIME REPLY DECRYPT ERROR:", err);
          }
        }

        setMessages((prev) => {
          if (prev.some((msg) => msg.id === newMessage.id)) {
            return prev;
          }

          const updated = [...prev, newMessage];

          messagesCacheRef.current[currentChatId] = updated;

          setMessagesMap((map) => ({
            ...map,
            [currentChatId]: updated,
          }));

          return updated;
        });

        setChats((prev) =>
          prev.map((item) =>
            item.id === currentChatId
              ? {
                  ...item,
                  latest_message: newMessage,
                  latest_message_preview:
                    newMessage.type === "voice"
                      ? "🎤 Voice message"
                      : newMessage.message || "Message",
                }
              : item
          )
        );
      } catch (error) {
        console.error("REALTIME MESSAGE ERROR:", error);
      }
    });

    return () => {
      echo.leave(`chat.${currentChatId}`);
    };
  }, [activeChat?.id]);

  // --------------------------------------------------
  // AUTO-SCROLL WHEN MESSAGES CHANGE
  // --------------------------------------------------

  useEffect(() => {
    if (!messages.length) return;

    if (unreadCount > 0 && lastReadMessageId) {
      const firstUnread = messages.find(
        (message) =>
          Number(message.id) > Number(lastReadMessageId)
      );

      if (firstUnread) {
        const itemRef = messageRefs.current[firstUnread.id];

        if (itemRef) {
          scrollToNativeItem(
            { current: itemRef.current || itemRef },
            messageScrollRef,
            messagesEndRef,
            true
          );
          return;
        }
      }
    }

    scrollToEnd(messageScrollRef, true);
  }, [
    messages,
    unreadCount,
    lastReadMessageId,
    scrollToEnd,
    scrollToNativeItem,
  ]);

  // --------------------------------------------------
  // UNREAD TOTAL
  // --------------------------------------------------

  const unreadTotal = useMemo(
    () =>
      chats.reduce(
        (sum, chat) => sum + (chat.unread_count || 0),
        0
      ),
    [chats]
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View className="flex-1">
      <ChatComponent
        fetchChats={fetchChats}
        handleReelCreated={handleReelCreated}
        messageRefs={messageRefs}
        messageScrollRef={messageScrollRef}
        mobileView={mobileView}
        setMobileView={setMobileView}
        replyingTo={replyingTo}
        setReplyingTo={setReplyingTo}
        chats={chats}
        setChats={setChats}
        activeChat={activeChat}
        setActiveChat={setActiveChat}
        setChatFilter={setChatFilter}
        chatFilter={chatFilter}
        loadingChats={loadingChats}
        loadingMessages={loadingMessages}
        unreadTotal={unreadTotal}
        authUser={authUser}
        isTyping={isTyping}
        setIsTyping={setIsTyping}
        chatId={chatId}
        setShowProfile={setShowProfile}
        showProfile={showProfile}
        setShowList={setShowList}
        showList={showList}
        bottomRef={messagesEndRef}
        setToast={setToast}
        openChat={openChat}
        messages={messages}
        setMessages={(updater) =>
          setMessages(activeChat?.id, updater)
        }
        unreadCount={unreadCount}
        setUnreadCount={setUnreadCount}
        lastReadMessageId={lastReadMessageId}
        setLastReadMessageId={setLastReadMessageId}
        messagesCacheRef={messagesCacheRef}
        isNavigatingRef={isNavigatingRef}
        isMinimized={isMinimized}
        setShowSettings={setShowSettings}
        showSettings={showSettings}
        uiMode={uiMode}
        setIsMinimized={setIsMinimized}
        onSeeAll={() => setUiMode("full")}
        setUiMode={setUiMode}
        loadingExploring={loadingExploring}
        exploreCommunities={exploreCommunities}
        loading={loading}
        setCommunities={setCommunities}
        communities={communities}
        setMobileViewCommunity={setMobileViewCommunity}
        mobileViewCommunity={mobileViewCommunity}
        lastOpenedCommunity={lastOpenedCommunity}
        activeCommunity={activeCommunity}
        setActiveCommunity={setActiveCommunity}
        loadingMessagesCommunity={loadingMessagesCommunity}
        setLoadingMessagesCommunity={setLoadingMessagesCommunity}
        communityMessages={communityMessages}
        setCommunityMessages={setCommunityMessages}
        messageCommunityRefs={messageCommunityRefs}
        messagesCommunityEndRef={messagesCommunityEndRef}
        firstUnreadMessageId={firstUnreadMessageId}
        unreadDividerRef={unreadDividerRef}
        setExploreCommunities={setExploreCommunities}
        openCommunity={openCommunity}
        communityContainerRef={communityContainerRef}
        incomingCall={incomingCall}
        setIncomingCall={setIncomingCall}
        meetingData={meetingData}
        setMeetingData={setMeetingData}
        callMode={callMode}
        setCallMode={setCallMode}
        communityMessagesCache={communityMessagesCache}
        hasUnreadCommunity={hasUnreadCommunity}
        openUserReels={openUserReels}
        reelUsers={reelUsers}
        setMessagesMap={setMessagesMap}
        isLargeScreen={isLargeScreen}
      />
    </View>
  );
}
