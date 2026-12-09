
import { useState, useCallback } from "react";

import {
  View,
  Text,
  Pressable,
  useWindowDimensions,
} from "react-native";

import {
  MessageCircleCode,
  Settings,
  ArrowLeft,
} from "lucide-react-native";

import Toast from "react-native-toast-message";

import api from "../../Api/axios";

import CommunityList from "./CommunityList";
import CommunityMessages from "./CommunityMessages";
import CommunitySettings from "./CommunitySettings";

export default function CommunityPage({
  onClose,
  messagesCacheRef,
  handleReelCreated,
  setShowCommunityModal,

  authUser,
  chats,
  loadingChats,
  setActiveChat,
  messagesCommunityEndRef,
  firstUnreadMessageId,
  authUserId,

  communities,
  setCommunities,
  activeCommunity,
  openCommunity,
  loadingMessages,
  openChat,
  onCloseChannel,

  communityMessages,
  setCommunityMessages,

  mobileViewCommunity,
  setMobileViewCommunity,

  setChats,
  setMessages,
  messageCommunityRefs,

  setLastReadMessageId,
  setActiveCommunity,
  activeChat,

  uiMode,
  loading,
  loadingExploring,
  exploreCommunities,
  setExploreCommunities,

  communityContainerRef,
  communityMessagesCache,
  showCommunityModal,
}) {
  const { width, height } = useWindowDimensions();

  const [followLoading, setFollowLoading] = useState(null);
  const [hideLoading, setHideLoading] = useState(null);

  const isFull = uiMode === "full";
  const isPopup = uiMode === "popup";

  const isLargeScreen = width >= 1024;
  const isTablet = width >= 640;

  // MOBILE SCREEN NAVIGATION
  const goToMessages = useCallback(() => {
    setMobileViewCommunity("communityMessages");
  }, [setMobileViewCommunity]);

  const goToSettings = useCallback(() => {
    setMobileViewCommunity("settingCommunitys");
  }, [setMobileViewCommunity]);

  const goToList = useCallback(() => {
    setMobileViewCommunity("sidebarCommunitys");
  }, [setMobileViewCommunity]);

  // HIDE COMMUNITY
  const handleHide = async (communityId) => {
    if (!communityId || hideLoading !== null) return;

    try {
      setHideLoading(communityId);

      await api.post(
        `/api/communities/${communityId}/hide`
      );

      setExploreCommunities((prev) =>
        prev.filter(
          (community) =>
            Number(community.id) !== Number(communityId)
        )
      );

      Toast.show({
        type: "success",
        text1: "Channel hidden",
        text2: "The channel has been hidden successfully.",
      });
    } catch (err) {
      console.error(
        "Hide community error:",
        err.response?.data || err
      );

      Toast.show({
        type: "error",
        text1: "Unable to hide channel",
        text2:
          err?.response?.data?.message ||
          "Failed to hide channel.",
      });
    } finally {
      setHideLoading(null);
    }
  };

  // FOLLOW COMMUNITY
  const handleFollow = async (community) => {
    if (!community?.id || followLoading !== null) return;

    try {
      setFollowLoading(community.id);

      await api.post(
        `/api/communities/${community.id}/follow`
      );

      const followedCommunity = {
        ...community,
        membership_status: "active",
      };

      // Prevent duplicate community entries.
      setCommunities((prev) => [
        followedCommunity,
        ...prev.filter(
          (item) =>
            Number(item.id) !== Number(community.id)
        ),
      ]);

      setExploreCommunities((prev) =>
        prev.filter(
          (item) =>
            Number(item.id) !== Number(community.id)
        )
      );

      Toast.show({
        type: "success",
        text1: "Community followed",
        text2: `You are now following ${community.community_name}.`,
      });

      setMobileViewCommunity("sidebarCommunitys");
    } catch (err) {
      console.error(
        "Follow community error:",
        err.response?.data || err
      );

      Toast.show({
        type: "error",
        text1: "Follow failed",
        text2:
          err?.response?.data?.message ||
          "Failed to follow community.",
      });
    } finally {
      setFollowLoading(null);
    }
  };

  // SHARED COMMUNITY LIST PROPS
  const communityListProps = {
    uiMode,
    setShowCommunityModal,
    showCommunityModal,

    communities,
    activeCommunity,
    followLoading,
    openCommunity,
    setActiveCommunity,

    loading,
    onClose,

    exploreCommunities,
    handleFollow,
    handleHide,
    loadingExploring,

    chats,
    setCommunities,
    setMobileViewCommunity,
  };

  // SHARED COMMUNITY MESSAGE PROPS
  const communityMessageProps = {
    handleReelCreated,
    communityMessagesCache,
    communityContainerRef,

    setChats,
    messagesCacheRef,
    chatLoading: loadingChats,
    messagesCommunityEndRef,

    authUser,
    firstUnreadMessageId,
    setMessages,
    chats,
    authUserId,

    activeCommunity,
    setActiveChat,

    communityMessages,
    setCommunityMessages,

    onOpenSettings: goToSettings,
    goBackChannel: goToList,

    loadingMessages,
    openChat,
    onCloseChannel,

    messageCommunityRefs,
    setLastReadMessageId,
    setCommunities,

    uiMode,
  };

  // SHARED COMMUNITY SETTINGS PROPS
  const communitySettingsProps = {
    communityMessagesCache,
    uiMode,

    activeCommunity,
    authUser,

    onBack: goToMessages,

    setActiveCommunity,
    setCommunityMessages,

    community: activeCommunity,

    setExploreCommunities,
    setCommunities,

    communities,
    chats,
    activeChat,

    setMessages: setCommunityMessages,
  };

  // EMPTY STATE
  const EmptyState = ({
    settings = false,
  }) => {
    const Icon = settings ? Settings : MessageCircleCode;

    return (
      <View className="flex-1 items-center justify-center px-6 bg-[#0b141a]">
        <View className="w-28 h-28 rounded-full border-4 border-green-200 items-center justify-center mb-6">
          <View className="w-20 h-20 rounded-full border-2 border-gray-400 items-center justify-center">
            <Icon size={38} color="#16a34a" />
          </View>
        </View>

        <Text className="text-lg font-semibold text-green-500 text-center">
          No Channel Selected
        </Text>

        <Text className="text-base font-semibold text-white text-center mt-2">
          {settings
            ? "Select a channel to view settings."
            : "Select a channel to view messages."}
        </Text>
      </View>
    );
  };

  // COMMUNITY LIST
  const renderCommunityList = () => (
    <CommunityList {...communityListProps} />
  );

  // COMMUNITY MESSAGES
  const renderCommunityMessages = () => (
    <CommunityMessages {...communityMessageProps} />
  );

  // COMMUNITY SETTINGS
  const renderCommunitySettings = () => (
    <CommunitySettings {...communitySettingsProps} />
  );

  // =====================================================
  // POPUP / COMPACT MODE
  // =====================================================

  if (!isFull) {
    const showMessages =
      !!activeCommunity &&
      mobileViewCommunity === "communityMessages";

    const showSettings =
      !!activeCommunity &&
      mobileViewCommunity === "settingCommunitys";

    // On smaller screens, display one community screen at a time.
    // On wider screens, show the list beside the selected screen.
    const showSideBySide = isTablet && !isPopup;

    return (
      <View
        className="bg-[#0b141a] overflow-hidden"
        style={
          isPopup
            ? {
                position: "absolute",
                top: isLargeScreen ? 64 : 0,
                right: isLargeScreen ? 40 : 0,
                width: isLargeScreen ? 370 : width,
                height: isLargeScreen
                  ? 420
                  : height,
                zIndex: 100,
                borderRadius: isLargeScreen ? 16 : 0,
                elevation: 15,
              }
            : {
                flex: 1,
                width: "100%",
              }
        }
      >
        <View className="flex-1 flex-row">
          {/* COMMUNITY LIST */}
          {(!showSideBySide || isPopup) &&
            !showMessages &&
            !showSettings && (
              <View className="flex-1">
                {renderCommunityList()}
              </View>
            )}

          {/* TABLET SIDE LIST */}
          {showSideBySide && (
            <View className="w-[320px] border-r border-gray-700">
              {renderCommunityList()}
            </View>
          )}

          {/* MESSAGES */}
          {showMessages && (
            <View className="flex-1">
              {renderCommunityMessages()}
            </View>
          )}

          {/* SETTINGS */}
          {showSettings && (
            <View className="flex-1">
              {renderCommunitySettings()}
            </View>
          )}
        </View>

        {/* MOBILE BACK BUTTON */}
        {(showMessages || showSettings) &&
          !isLargeScreen && (
            <Pressable
              onPress={goToList}
              className="absolute top-3 left-3 z-50 w-9 h-9 rounded-full bg-black/40 items-center justify-center"
            >
              <ArrowLeft size={20} color="white" />
            </Pressable>
          )}
      </View>
    );
  }

  // =====================================================
  // FULL SCREEN MODE
  // =====================================================

  // Small screen full mode: use mobile navigation.
  if (!isTablet) {
    const showMessages =
      !!activeCommunity &&
      mobileViewCommunity === "communityMessages";

    const showSettings =
      !!activeCommunity &&
      mobileViewCommunity === "settingCommunitys";

    return (
      <View className="flex-1 bg-[#0b141a]">
        {showMessages ? (
          <View className="flex-1">
            {renderCommunityMessages()}
          </View>
        ) : showSettings ? (
          <View className="flex-1">
            {renderCommunitySettings()}
          </View>
        ) : (
          <View className="flex-1">
            {renderCommunityList()}
          </View>
        )}
      </View>
    );
  }

  // TABLET / DESKTOP FULL MODE
  return (
    <View className="flex-1 flex-row bg-[#0b141a] overflow-hidden">

      {/* LEFT COMMUNITY LIST */}
      <View
        className="border-r border-gray-700"
        style={{
          width: isLargeScreen ? 320 : 280,
        }}
      >
        {renderCommunityList()}
      </View>

      {/* CENTER MESSAGES */}
      <View className="flex-1 min-w-0">
        {activeCommunity ? (
          renderCommunityMessages()
        ) : (
          <EmptyState />
        )}
      </View>

      {/* RIGHT SETTINGS */}
      {isLargeScreen && (
        <View
          className="border-l border-gray-700"
          style={{
            width: 350,
          }}
        >
          {activeCommunity ? (
            renderCommunitySettings()
          ) : (
            <EmptyState settings />
          )}
        </View>
      )}
    </View>
  );
}
