
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
} from "react-native";

import {
  Columns3,
  X,
  ChevronLeft,
  Scan,
  Minus,
  Check,
  Users,
} from "lucide-react-native";

import { useAuth } from "../../layout/AuthProvider";

import { ChatSkeleton } from "./ChatSkeleton";
import ChatItem from "./ChatItem";

import CommunityButton from "../community/CommunityButton";
import CommunityPage from "../community/CommunityPage";

export default function ChatList({
  chats = [],
  openChat,
  loadingChats,
  chatFilter,
  setChatFilter,

  communityContainerRef,
  activeChat,
  setActiveChat,
  setChats,
  setMessages,
  messagesCacheRef,

  showChannel,
  setShowChannel,

  communities,
  setCommunities,
  activeCommunity,
  setActiveCommunity,
  loadingMessagesCommunity,
  communityMessages,
  setCommunityMessages,
  lastOpenedCommunity,
  messageCommunityRefs,
  messagesCommunityEndRef,

  exploreCommunities,
  openCommunity,
  firstUnreadMessageId,
  authUserId,
  setLastReadMessageId,
  setExploreCommunities,

  mobileViewCommunity,
  setMobileViewCommunity,
  chatCommunitys,
  onSeeAll,
  setUiMode,
  uiMode,
  onCloseAll,
  loadingExploring,

  communityMessagesCache,
  hasUnreadCommunity,
  openUserReels,
  reelUsers,
  handleReelCreated,
}) {
  const { user: authUser } = useAuth();

  const chatListRef = useRef(null);
  const scrollTimeoutRef = useRef(null);

  const [showCommunityModal, setShowCommunityModal] =
    useState(false);

  const [hasViewedUnread, setHasViewedUnread] =
    useState(false);

  const [isScrolling, setIsScrolling] = useState(false);

  useEffect(() => {
    setHasViewedUnread(false);
  }, [activeChat?.id]);

  const handleCommunityScroll = () => {
    setIsScrolling(true);

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 700);
  };

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // UNREAD CHAT TOTAL
  const safeUnreadTotal = useMemo(() => {
    return chats.filter((chat) => {
      const isGroup = chat.type === "group";
      const status = chat.membership_status;

      const isAllowed =
        !isGroup ||
        status === "approved" ||
        chat.my_role === "admin";

      return (
        isAllowed &&
        (chat.unread_count || 0) > 0
      );
    }).length;
  }, [chats]);

  // FILTER CHATS
  const filteredChats = useMemo(() => {
    return chats.filter((chat) => {
      const isGroup = chat.type === "group";
      const membershipStatus = chat.membership_status;

      const isAllowedGroupUser =
        !isGroup ||
        membershipStatus === "approved" ||
        chat.my_role === "admin";

      if (chatFilter === "all") {
        return true;
      }

      if (chatFilter === "unread") {
        return (
          (chat.unread_count || 0) > 0 &&
          isAllowedGroupUser
        );
      }

      if (chatFilter === "group") {
        return isGroup;
      }

      return true;
    });
  }, [chatFilter, chats]);

  const handleClose = () => {
    setActiveChat(null);
    setUiMode("closed");
  };

  const handleSeeAll = () => {
    onSeeAll?.();
  };

  const renderFilter = (value, label) => {
    const selected = chatFilter === value;

    return (
      <Pressable
        onPress={() => setChatFilter(value)}
        className={`flex-row items-center px-4 py-2 rounded-full ${
          selected
            ? "bg-green-500"
            : "bg-gray-100 dark:bg-gray-800"
        }`}
      >
        <Text
          className={`text-sm font-medium ${
            selected
              ? "text-white"
              : "text-gray-800 dark:text-gray-200"
          }`}
        >
          {label}
        </Text>

        {value === "unread" && safeUnreadTotal > 0 && (
          <View className="ml-2 bg-green-600 rounded-full min-w-5 h-5 px-1 items-center justify-center">
            <Text className="text-white text-xs font-bold">
              {safeUnreadTotal}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const renderEmptyState = () => {
    const title =
      chatFilter === "unread"
        ? "No unread chats"
        : chatFilter === "group"
          ? "No groups"
          : "No chats";

    const description =
      chatFilter === "unread"
        ? "You're all caught up."
        : chatFilter === "group"
          ? "You have not joined any groups yet."
          : "Start chatting with your friends.";

    return (
      <View className="flex-1 items-center justify-center px-6">
        <View className="w-28 h-28 rounded-full border-4 border-green-200 items-center justify-center mb-6">
          <View className="w-20 h-20 rounded-full border-2 border-gray-400 items-center justify-center">
            {chatFilter === "unread" ? (
              <Check size={40} color="currentColor" />
            ) : (
              <Users size={40} color="#9ca3af" />
            )}
          </View>
        </View>

        <Text className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
          {title}
        </Text>

        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-10">
          {description}
        </Text>

        <Pressable onPress={() => setChatFilter("all")}>
          <Text className="text-green-500 font-semibold text-sm">
            View all chats
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950 relative">
      {/* HEADER */}
      <View className="px-3 py-3 border-b border-gray-200 dark:border-gray-800">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Columns3 size={23} color="#16a34a" />

            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              Chat
            </Text>
          </View>

          <View className="flex-row items-center gap-3">
            {/* CLOSE */}
            {uiMode !== "full" && (
              <Pressable
                onPress={handleClose}
                className="p-2"
              >
                <ChevronLeft
                  size={23}
                  color="#9ca3af"
                />
              </Pressable>
            )}

            {uiMode === "full" && (
              <Pressable
                onPress={handleClose}
                className="p-2"
              >
                <X size={21} color="#9ca3af" />
              </Pressable>
            )}

            {/* SEE ALL */}
            {uiMode !== "full" && onSeeAll && (
              <Pressable
                onPress={handleSeeAll}
                className="p-2"
              >
                <Scan size={21} color="#9ca3af" />
              </Pressable>
            )}

            {/* MINIMIZE */}
            {uiMode === "full" && onCloseAll && (
              <Pressable
                onPress={onCloseAll}
                className="p-2"
              >
                <Minus size={22} color="#9ca3af" />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* FILTERS */}
      <View className="flex-row flex-wrap items-center gap-2 p-3">
        {renderFilter("all", "All")}
        {renderFilter("unread", "Unread")}
        {renderFilter("group", "Groups")}
      </View>

      {/* CHAT LIST */}
      <View className="flex-1 min-h-0">
        {loadingChats ? (
          <ChatSkeleton type="list" />
        ) : filteredChats.length === 0 ? (
          renderEmptyState()
        ) : (
          <ScrollView
            ref={chatListRef}
            className="flex-1"
            showsVerticalScrollIndicator={false}
            onScroll={handleCommunityScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
          >
            {filteredChats.map((chat) => (
              <ChatItem
                key={chat.id}
                chat={chat}
                authUser={authUser}
                activeChat={activeChat}
                openChat={openChat}
                openUserReels={openUserReels}
                reelUsers={reelUsers}
              />
            ))}
          </ScrollView>
        )}
      </View>

      {/* COMMUNITY BUTTON */}
      {!showChannel && (
        <View className="bg-transparent">
          <CommunityButton
            chatListRef={chatListRef}
            isScrolling={isScrolling}
            onOpenChannel={() => setShowChannel(true)}
            setShowCommunityModal={setShowCommunityModal}
            messagesCommunityEndRef={messagesCommunityEndRef}
            communityMessages={communityMessages}
            setLastReadMessageId={setLastReadMessageId}
            setCommunities={setCommunities}
            activeCommunity={activeCommunity}
            hasUnreadCommunity={hasUnreadCommunity}
          />
        </View>
      )}

      {/* COMMUNITY PAGE */}
      {showChannel && (
        <View className="absolute inset-0 z-50 bg-white dark:bg-gray-950">
          <CommunityPage
            setShowCommunityModal={setShowCommunityModal}
            handleReelCreated={handleReelCreated}
            setExploreCommunities={setExploreCommunities}
            exploreCommunities={exploreCommunities}
            loadingExploring={loadingExploring}
            communityContainerRef={communityContainerRef}
            chatCommunitys={chatCommunitys}
            communityMessagesCache={communityMessagesCache}
            activeChat={activeChat}
            onClose={() => setShowChannel(false)}
            onCloseChannel={() => setShowChannel(false)}
            authUser={authUser}
            messagesCacheRef={messagesCacheRef}
            chats={chats}
            showCommunityModal={showCommunityModal}
            loadingChats={loadingChats}
            setActiveChat={setActiveChat}
            communities={communities}
            setCommunities={setCommunities}
            activeCommunity={activeCommunity}
            setActiveCommunity={setActiveCommunity}
            openCommunity={openCommunity}
            loadingMessages={loadingMessagesCommunity}
            lastOpenedCommunity={lastOpenedCommunity}
            openChat={openChat}
            communityMessages={communityMessages}
            setCommunityMessages={setCommunityMessages}
            mobileViewCommunity={mobileViewCommunity}
            setMobileViewCommunity={setMobileViewCommunity}
            setChats={setChats}
            setMessages={setMessages}
            messageCommunityRefs={messageCommunityRefs}
            messagesCommunityEndRef={messagesCommunityEndRef}
            firstUnreadMessageId={firstUnreadMessageId}
            authUserId={authUserId}
            setLastReadMessageId={setLastReadMessageId}
            uiMode={uiMode}
          />
        </View>
      )}
    </View>
  );
}
