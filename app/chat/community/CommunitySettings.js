
import { useState } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  Modal,
  Dimensions,
} from "react-native";

import {
  ArrowLeft,
  X,
} from "lucide-react-native";

import CommunityActions from "./CommunityActions";
import MembersList from "./MembersList";

const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000";

export default function CommunitySettings({
  activeCommunity,
  authUser,
  onBack,
  setActiveCommunity,
  setCommunityMessages,
  community,
  setExploreCommunities,
  setCommunities,
  communities,
  chats,
  activeChat,
  setMessages,
  uiMode,
  communityMessagesCache,
}) {
  const [showAvatarPreview, setShowAvatarPreview] =
    useState(false);

  const [previewData, setPreviewData] = useState(null);

  const [expandedMessages, setExpandedMessages] =
    useState({});

  if (!activeCommunity) return null;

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

  const getImageUrl = (image) => {
    if (!image) return null;

    if (
      image.startsWith("http://") ||
      image.startsWith("https://") ||
      image.startsWith("file://")
    ) {
      return image;
    }

    if (image.startsWith("/storage/")) {
      return `${API_BASE}${image}`;
    }

    if (image.startsWith("storage/")) {
      return `${API_BASE}/${image}`;
    }

    return `${API_BASE}/storage/${image.replace(/^\/+/, "")}`;
  };

  const role = activeCommunity?.my_role;

  const isAdmin =
    role === "admin" ||
    role === "owner";

  const isExpanded =
    !!expandedMessages[activeCommunity.id];

  const messageText =
    activeCommunity.community_description || "";

  const shouldTrim =
    messageText.length > 250;

  const displayText =
    shouldTrim && !isExpanded
      ? messageText.slice(0, 250) + " "
      : messageText;

  const avatarImage = getImageUrl(
    activeCommunity.community_image
  );

  const openAvatarPreview = () => {
    setPreviewData({
      image: activeCommunity.community_image,
      name: activeCommunity.community_name,
    });

    setShowAvatarPreview(true);
  };

  const closeAvatarPreview = () => {
    setShowAvatarPreview(false);
  };

  const actionsProps = {
    isAdmin,
    onBack,
    community,
    communityMessagesCache,
    setCommunities,
    setExploreCommunities,
    activeCommunity,
    setActiveCommunity,
    setCommunityMessages,
    communities,
    chats,
    activeChat,
    authUser,
    setMessages,
  };

  const isCompact = uiMode !== "full";

  return (
    <View className="flex-1 bg-[#111b21]">

      {/* HEADER */}
      <View className="h-16 flex-row items-center gap-3 px-4 border-b border-white/10">

        {isCompact && (
          <Pressable
            onPress={onBack}
            className="w-9 h-9 items-center justify-center"
          >
            <ArrowLeft size={23} color="white" />
          </Pressable>
        )}

        <Text className="text-white font-bold text-base">
          Channel Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <View className="p-4">

          {/* COMMUNITY PROFILE */}
          <View className="items-center">

            {/* AVATAR */}
            <Pressable
              onPress={openAvatarPreview}
              className="active:opacity-80"
            >
              {avatarImage ? (
                <Image
                  source={{ uri: avatarImage }}
                  className="w-24 h-24 rounded-full"
                  resizeMode="cover"
                />
              ) : (
                <View
                  className="w-24 h-24 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: getColor(
                      activeCommunity.community_name
                    ),
                  }}
                >
                  <Text className="text-white font-bold text-4xl">
                    {getInitial(
                      activeCommunity.community_name
                    )}
                  </Text>
                </View>
              )}
            </Pressable>

            {/* COMMUNITY NAME */}
            <Text className="mt-2 text-white text-xl font-bold text-center">
              {activeCommunity.community_name}
            </Text>

            {/* DESCRIPTION */}
            {!!messageText && (
              <View className="mt-1 mb-2">
                <Text className="text-gray-300 text-sm text-center leading-5">
                  {displayText}
                  {shouldTrim && !isExpanded ? "..." : ""}
                </Text>

                {shouldTrim && (
                  <Pressable
                    onPress={() =>
                      setExpandedMessages((prev) => ({
                        ...prev,
                        [activeCommunity.id]: !prev[
                          activeCommunity.id
                        ],
                      }))
                    }
                    className="mt-1 items-center"
                  >
                    <Text className="text-green-400 text-xs font-semibold">
                      {isExpanded ? "See less" : "See more"}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>

          {/* MEMBERS */}
          <MembersList
            activeCommunity={activeCommunity}
            currentUser={authUser}
          />

          {/* DESKTOP ACTIONS EQUIVALENT */}
          <View
            className={`border-t border-white/10 pt-3 ${
              Dimensions.get("window").width >= 1024
                ? "flex"
                : "hidden"
            }`}
          >
            <CommunityActions {...actionsProps} />
          </View>

          {/* MOBILE / TABLET ACTIONS */}
          <View
            className={`border-t border-white/10 pt-3 ${
              Dimensions.get("window").width < 1024
                ? "flex"
                : "hidden"
            }`}
          >
            <CommunityActions {...actionsProps} />
          </View>
        </View>
      </ScrollView>

      {/* AVATAR PREVIEW */}
      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAvatarPreview}
      >
        <Pressable
          onPress={closeAvatarPreview}
          className="flex-1 bg-black/90 items-center justify-center px-5"
        >
          <Pressable
            onPress={() => {}}
            className="items-center justify-center"
          >
            {/* CLOSE BUTTON */}
            <Pressable
              onPress={closeAvatarPreview}
              className="self-end mb-4 w-10 h-10 rounded-full bg-black/50 items-center justify-center"
            >
              <X size={24} color="white" />
            </Pressable>

            {/* PREVIEW IMAGE */}
            {previewData?.image ? (
              <Image
                source={{
                  uri: getImageUrl(previewData.image),
                }}
                style={{
                  width: Math.min(
                    Dimensions.get("window").width - 40,
                    340
                  ),
                  height: Math.min(
                    Dimensions.get("window").height * 0.65,
                    340
                  ),
                }}
                resizeMode="contain"
                className="rounded-xl"
              />
            ) : (
              <View
                className="items-center justify-center rounded-full"
                style={{
                  width: 280,
                  height: 280,
                  backgroundColor: getColor(
                    previewData?.name
                  ),
                }}
              >
                <Text
                  style={{ fontSize: 150 }}
                  className="text-white font-bold"
                >
                  {getInitial(previewData?.name)}
                </Text>
              </View>
            )}

            <Text className="text-white font-semibold text-lg mt-4">
              {previewData?.name}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
