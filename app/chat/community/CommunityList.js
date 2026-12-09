
import { useState, useRef, useEffect } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  StatusBar,
} from "react-native";

import {
  Plus,
  UsersRound,
  ArrowLeft,
  X,
} from "lucide-react-native";

import CreateCommunityModal from "./CreateCommunityModal";

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

export default function CommunityList({
  setShowCommunityModal,
  communities = [],
  activeCommunity,
  openCommunity,
  onClose,
  loading,
  exploreCommunities = [],
  handleFollow,
  handleHide,
  followLoading,
  uiMode,
  loadingExploring,
  chats,
  setMobileViewCommunity,
  setCommunities,
  setActiveCommunity,
  showCommunityModal,
}) {
  const [showExplore, setShowExplore] = useState(false);
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const [failedImages, setFailedImages] = useState({});

  const scrollTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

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

    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getInitial = (name = "") => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const getImage = (image) => {
    if (!image) return null;

    if (
      image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("file://") ||
      image.startsWith("content://")
    ) {
      return image;
    }

    if (image.startsWith("/storage/")) {
      return `${API_BASE}${image}`;
    }

    if (image.startsWith("storage/")) {
      return `${API_BASE}/${image}`;
    }

    return `${API_BASE}/storage/${image}`;
  };

  const handleCommunityScroll = () => {
    setIsScrolling(true);

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 700);
  };

  const getLastMessage = (community) => {
    if (!community?.last_message) {
      return "Start Conversation";
    }

    const message = community.last_message;

    if (message.type === "text" && message.message) {
      return message.message;
    }

    switch (message.type) {
      case "poll":
        return `📊 ${message.message ?? "Poll Vote"}`;

      case "image":
        return "📷 Photo";

      case "video":
        return "🎥 Video";

      case "voice":
        return "🎤 Voice message";

      case "audio":
        return "🎵 Audio";

      case "file":
        return "📄 File";

      default:
        if (message.files?.length === 1) {
          return `📎 ${message.files[0]?.file_name || "File"}`;
        }

        if (message.files?.length > 1) {
          return `📎 ${message.files.length} files`;
        }

        return "Start Conversation";
    }
  };

  const formatTime = (date) => {
    if (!date) return "";

    const messageDate = new Date(date);

    if (Number.isNaN(messageDate.getTime())) {
      return "";
    }

    const now = new Date();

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

  const openAvatar = (community) => {
    setPreviewData({
      image: community.community_image,
      name: community.community_name,
    });

    setShowAvatarPreview(true);
  };

  const renderAvatar = (community, size = 56) => {
    const imageUrl = getImage(community?.community_image);

    const imageFailed = failedImages[community?.id];

    return (
      <Pressable
        onPress={() => openAvatar(community)}
        className="shrink-0"
        style={{
          width: size,
          height: size,
        }}
      >
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            onError={() =>
              setFailedImages((prev) => ({
                ...prev,
                [community.id]: true,
              }))
            }
            resizeMode="cover"
            className="w-full h-full rounded-full"
          />
        ) : (
          <View
            className="w-full h-full rounded-full items-center justify-center"
            style={{
              backgroundColor: getColor(
                community?.community_name
              ),
            }}
          >
            <Text
              className="text-white font-bold"
              style={{
                fontSize: size * 0.42,
              }}
            >
              {getInitial(community?.community_name)}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  const renderSkeleton = () => (
    <View className="p-3">
      {Array.from({ length: 8 }).map((_, index) => (
        <View
          key={index}
          className="flex-row items-center gap-3 p-3"
        >
          <View className="w-14 h-14 rounded-full bg-[#202c33]" />

          <View className="flex-1">
            <View className="h-4 w-32 rounded bg-[#202c33] mb-2" />
            <View className="h-3 w-48 rounded bg-[#202c33]" />
          </View>
        </View>
      ))}
    </View>
  );

  const renderCommunity = (community) => {
    const isActive =
      Number(activeCommunity?.id) === Number(community.id);

    return (
      <Pressable
        key={community.id}
        onPress={() => openCommunity(community)}
        className={`w-full p-4 flex-row items-center gap-3 border-l-4 ${
          isActive
            ? "border-blue-500 bg-blue-500/5"
            : "border-transparent"
        }`}
      >
        {renderAvatar(community, 56)}

        <View className="flex-1 min-w-0">
          <View className="flex-row items-center justify-between gap-2">
            <Text
              numberOfLines={1}
              className="flex-1 font-semibold text-gray-900 dark:text-white"
            >
              {community.community_name}
            </Text>

            <Text className="text-xs text-gray-500 dark:text-gray-400">
              {formatTime(
                community.last_message?.created_at
              )}
            </Text>
          </View>

          <View className="flex-row items-center justify-between mt-2 gap-2">
            <Text
              numberOfLines={1}
              className="flex-1 text-xs text-gray-600 dark:text-gray-300"
            >
              {getLastMessage(community)}
            </Text>

            {Number(community.unread_count) > 0 && (
              <View className="min-w-5 h-5 px-1 rounded-full bg-blue-600 items-center justify-center">
                <Text className="text-white text-xs font-semibold">
                  {community.unread_count}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  const renderExploreCommunity = (community, inModal = false) => {
    const isFollowing =
      followLoading === community.id ||
      Number(followLoading) === Number(community.id);

    return (
      <View
        key={community.id}
        className={`flex-row items-center gap-3 px-4 py-3 ${
          inModal ? "border-b border-gray-200 dark:border-gray-700" : ""
        }`}
      >
        {renderAvatar(community, 56)}

        <View className="flex-1 min-w-0">
          <Text
            numberOfLines={1}
            className="font-semibold text-gray-900 dark:text-white"
          >
            {community.community_name}
          </Text>

          <Text className="text-sm text-gray-500 dark:text-gray-400">
            {community.followers_count || 0} followers
          </Text>
        </View>

        <Pressable
          onPress={() => handleFollow(community)}
          disabled={isFollowing}
          className={`px-4 py-2 rounded-full ${
            inModal ? "bg-green-900" : "bg-green-300"
          } ${isFollowing ? "opacity-50" : ""}`}
        >
          <Text
            className={`font-semibold text-sm ${
              inModal ? "text-green-200" : "text-green-800"
            }`}
          >
            {isFollowing
              ? inModal
                ? "Following..."
                : "Following"
              : "Follow"}
          </Text>
        </Pressable>

        {!inModal && (
          <Pressable
            onPress={() => handleHide(community.id)}
            className="p-2"
          >
            <X size={21} color="#9ca3af" />
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <View
      className={`flex-1 w-full bg-white dark:bg-[#111b21] ${
        uiMode !== "full"
          ? "border border-gray-300 dark:border-gray-700 rounded-xl"
          : ""
      }`}
    >
      {/* HEADER */}
      <View className="h-16 px-4 shadow-md flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={onClose} className="p-1">
            <ArrowLeft
              size={24}
              color="#9ca3af"
            />
          </Pressable>

          <Text className="font-bold text-xl text-gray-900 dark:text-white">
            Channel
          </Text>
        </View>

        <Pressable
          onPress={() => setShowExplore(true)}
          className="px-3 py-1 rounded-xl border border-green-600"
        >
          <Text className="font-bold text-sm text-green-600">
            Explore
          </Text>
        </Pressable>
      </View>

      {/* COMMUNITY LIST */}
      <View className="flex-1 relative">
        <ScrollView
          className="flex-1"
          onScroll={handleCommunityScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
        >
          {loading ? (
            renderSkeleton()
          ) : communities.length === 0 ? (
            <View className="flex-1 items-center justify-center px-6 py-16">
              <View className="w-20 h-20 rounded-full bg-[#00a884]/10 items-center justify-center mb-5">
                <UsersRound
                  size={38}
                  color="#00a884"
                  strokeWidth={1.7}
                />
              </View>

              <Text className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                No channels yet
              </Text>

              <Text className="text-sm text-center leading-6 text-gray-500 dark:text-gray-400">
                Create a channel to bring people together,
                share updates, and build your community.
              </Text>
            </View>
          ) : (
            communities.map(renderCommunity)
          )}

          {/* EXPLORE LIST */}
          {loadingExploring ? (
            renderSkeleton()
          ) : exploreCommunities.length > 0 ? (
            <>
              <View className="px-4 py-4">
                <Text className="text-gray-500 text-sm">
                  Find channels to follow
                </Text>
              </View>

              {exploreCommunities.map((community) =>
                renderExploreCommunity(community)
              )}
            </>
          ) : !loadingExploring && communities.length > 0 ? null : null}

          <View className="h-20" />
        </ScrollView>

        {/* CREATE COMMUNITY BUTTON */}
        <Pressable
          onPress={() => setShowCommunityModal(true)}
          pointerEvents={isScrolling ? "none" : "auto"}
          className={`absolute bottom-3 right-3 w-12 h-12 rounded-full bg-[#00a884] shadow-2xl items-center justify-center ${
            isScrolling ? "opacity-0" : "opacity-100"
          }`}
        >
          <Plus size={25} color="white" />
        </Pressable>
      </View>

      {/* EXPLORE MODAL */}
      <Modal
        visible={showExplore}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowExplore(false)}
      >
        <View className="flex-1 bg-white dark:bg-[#111b21]">
          <View className="p-4 border-b border-gray-200 dark:border-gray-700 flex-row items-center justify-between">
            <Text className="font-bold text-lg text-gray-900 dark:text-white">
              Explore Channels
            </Text>

            <Pressable
              onPress={() => setShowExplore(false)}
              className="p-2"
            >
              <X size={24} color="#9ca3af" />
            </Pressable>
          </View>

          {loadingExploring ? (
            <ScrollView>{renderSkeleton()}</ScrollView>
          ) : (
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
            >
              {exploreCommunities.length === 0 ? (
                <View className="py-10 items-center">
                  <Text className="text-gray-500">
                    No channels available.
                  </Text>
                </View>
              ) : (
                exploreCommunities.map((community) =>
                  renderExploreCommunity(community, true)
                )
              )}
            </ScrollView>
          )}
        </View>
      </Modal>

      {/* AVATAR IMAGE PREVIEW */}
      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <Pressable
          onPress={() => setShowAvatarPreview(false)}
          className="flex-1 bg-black/85 items-center justify-center px-6"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="items-center justify-center"
          >
            {previewData?.image ? (
              <Image
                source={{
                  uri: getImage(previewData.image),
                }}
                resizeMode="contain"
                className="w-80 h-80 rounded-xl"
              />
            ) : (
              <View
                className="w-72 h-72 rounded-full items-center justify-center"
                style={{
                  backgroundColor: getColor(previewData?.name),
                }}
              >
                <Text className="text-white font-bold text-[120px]">
                  {getInitial(previewData?.name)}
                </Text>
              </View>
            )}

            <Text className="text-white font-semibold text-lg mt-4">
              {previewData?.name}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setShowAvatarPreview(false)}
            className="absolute top-12 right-5 p-3"
          >
            <X size={28} color="white" />
          </Pressable>
        </Pressable>
      </Modal>

      {/* CREATE COMMUNITY */}
      {showCommunityModal && (
        <CreateCommunityModal
          chats={chats}
          onClose={() => setShowCommunityModal(false)}
          setActiveCommunity={setActiveCommunity}
          setCommunities={setCommunities}
          setMobileViewCommunity={setMobileViewCommunity}
          openCommunity={openCommunity}
        />
      )}
    </View>
  );
}
