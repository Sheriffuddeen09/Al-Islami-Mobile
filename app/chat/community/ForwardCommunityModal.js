
import React, { useMemo, useState } from "react";

import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  Check,
  ChevronRight,
  Forward,
  Image as ImageIcon,
  Play,
  Radio,
  Send,
  X,
  Users,
  MessageCircle,
} from "lucide-react-native";

import { useVideoPlayer, VideoView } from "expo-video";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000"
).replace(/\/$/, "");

const getFileUrl = (message) => {
  if (!message?.file) return null;

  if (
    message.file.startsWith("http://") ||
    message.file.startsWith("https://") ||
    message.file.startsWith("file://")
  ) {
    return message.file;
  }

  return `${API_URL}/storage/${message.file.replace(/^\/+/, "")}`;
};

/*
|--------------------------------------------------------------------------
| VIDEO PREVIEW
|--------------------------------------------------------------------------
*/

function ReelVideoPreview({ uri, controls = false }) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = true;
    player.muted = true;
  });

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      contentFit="contain"
      nativeControls={controls}
    />
  );
}

/*
|--------------------------------------------------------------------------
| VIDEO THUMBNAIL
|--------------------------------------------------------------------------
*/

function VideoThumbnail({ uri }) {
  const player = useVideoPlayer(uri, (player) => {
    player.loop = true;
    player.muted = true;
  });

  return (
    <View className="w-full h-full bg-black">
      <VideoView
        player={player}
        style={{ width: "100%", height: "100%" }}
        contentFit="cover"
        nativeControls={false}
      />

      <View className="absolute inset-0 items-center justify-center bg-black/20">
        <Play size={18} color="white" fill="white" />
      </View>
    </View>
  );
}

/*
|--------------------------------------------------------------------------
| MAIN COMPONENT
|--------------------------------------------------------------------------
*/

export function ForwardCommunityModal({
  users = [],
  groups = [],
  onClose,
  setSelectedMessage,
  loadingUsers = false,
  loadingGroups = false,
  setShowForwardModal,
  forwardMessages = [],
  setForwardSuccess,
  onReelAdded,
}) {
  const [search, setSearch] = useState("");
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [sending, setSending] = useState(false);

  const [showReelReview, setShowReelReview] = useState(false);
  const [addingToReel, setAddingToReel] = useState(false);

  const [activeMediaId, setActiveMediaId] = useState(null);
  const [reelDescriptions, setReelDescriptions] = useState({});

  const isLoading = loadingUsers || loadingGroups;

  /*
  |--------------------------------------------------------------------------
  | TARGETS
  |--------------------------------------------------------------------------
  */

  const allTargets = useMemo(() => {
    const privateTargets = (users || [])
      .filter((chat) => chat?.type !== "group")
      .map((chat) => {
        const user =
          chat?.other_user ||
          chat?.other ||
          chat?.user ||
          (chat?.teacher_id
            ? chat?.teacher
            : chat?.student_id
              ? chat?.student
              : null);

        if (!user?.id) return null;

        const fullName =
          `${user?.first_name || ""} ${user?.last_name || ""}`.trim();

        return {
          id: Number(user.id),
          user_id: Number(user.id),
          chat_id: Number(chat.id),
          type: "user",
          __type: "user",
          name:
            fullName ||
            user?.name ||
            user?.username ||
            user?.email ||
            "Unnamed User",
          image:
            user?.profile_image ||
            user?.profile_photo ||
            user?.avatar ||
            user?.image ||
            null,
        };
      })
      .filter(Boolean);

    const groupTargets = (groups || [])
      .map((group) => {
        const groupData =
          group?.group ||
          group?.chat_group ||
          group;

        if (!groupData?.id) return null;

        return {
          id: Number(groupData.id),
          type: "group",
          __type: "group",
          name:
            groupData?.name ||
            groupData?.group_name ||
            "Unnamed Group",
          image:
            groupData?.image ||
            groupData?.group_image ||
            groupData?.avatar ||
            null,
        };
      })
      .filter(Boolean);

    return [...privateTargets, ...groupTargets];
  }, [users, groups]);

  /*
  |--------------------------------------------------------------------------
  | SEARCH
  |--------------------------------------------------------------------------
  */

  const filteredTargets = useMemo(() => {
    const value = search.toLowerCase().trim();

    return allTargets.filter((item) =>
      (item.name || "").toLowerCase().includes(value)
    );
  }, [allTargets, search]);

  /*
  |--------------------------------------------------------------------------
  | TARGET SELECTION
  |--------------------------------------------------------------------------
  */

  const toggleTarget = (item) => {
    const key = `${item.__type}-${item.id}`;

    setSelectedTargets((prev) =>
      prev.includes(key)
        ? prev.filter((target) => target !== key)
        : [...prev, key]
    );
  };

  /*
  |--------------------------------------------------------------------------
  | COLORS
  |--------------------------------------------------------------------------
  */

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

  /*
  |--------------------------------------------------------------------------
  | MESSAGE PREVIEW
  |--------------------------------------------------------------------------
  */

  const getPreview = (msg) => {
    if (!msg) return "";

    if (msg.approvals?.length > 0) {
      const latestApproval =
        msg.approvals[msg.approvals.length - 1];

      return (
        latestApproval?.admin_response ||
        msg.message ||
        ""
      );
    }

    if (msg.type === "text") {
      return msg.message || "";
    }

    if (
      ["image", "video", "audio", "file"].includes(msg.type)
    ) {
      return msg.message
        ? `📎 ${msg.message}`
        : `📎 ${msg.type}`;
    }

    return `${msg.type} message`;
  };

  /*
  |--------------------------------------------------------------------------
  | REEL MEDIA
  |--------------------------------------------------------------------------
  */

  const reelMediaMessages = useMemo(
    () =>
      (forwardMessages || []).filter(
        (message) =>
          message?.type === "image" ||
          message?.type === "video"
      ),
    [forwardMessages]
  );

  const activeMedia =
    reelMediaMessages.find(
      (message) =>
        Number(message.id) === Number(activeMediaId)
    ) || null;

  /*
  |--------------------------------------------------------------------------
  | OPEN REEL REVIEW
  |--------------------------------------------------------------------------
  */

  const handleOpenReelReview = () => {
    if (!forwardMessages?.length) {
      Toast.show({
        type: "error",
        text1: "There is no message to add to your Reel.",
      });
      return;
    }

    const firstMedia = reelMediaMessages[0];

    setActiveMediaId(firstMedia?.id || null);

    const initialDescriptions = {};

    reelMediaMessages.forEach((message) => {
      initialDescriptions[message.id] =
        message?.message || "";
    });

    setReelDescriptions(initialDescriptions);
    setShowReelReview(true);
  };

  /*
  |--------------------------------------------------------------------------
  | CLOSE REEL REVIEW
  |--------------------------------------------------------------------------
  */

  const handleCloseReelReview = () => {
    if (addingToReel) return;

    setShowReelReview(false);
    setActiveMediaId(null);
    setReelDescriptions({});
  };

  /*
  |--------------------------------------------------------------------------
  | DESCRIPTION CHANGE
  |--------------------------------------------------------------------------
  */

  const handleDescriptionChange = (messageId, value) => {
    setReelDescriptions((prev) => ({
      ...prev,
      [messageId]: value,
    }));
  };

  /*
  |--------------------------------------------------------------------------
  | ADD TO REEL
  |--------------------------------------------------------------------------
  */

  const handleAddToReel = async () => {
    if (!forwardMessages?.length) {
      Toast.show({
        type: "error",
        text1: "There is no message to add to your Reel.",
      });
      return;
    }

    if (addingToReel) return;

    try {
      setAddingToReel(true);

      const mediaDescriptions = {};

      reelMediaMessages.forEach((message) => {
        mediaDescriptions[message.id] =
          reelDescriptions[message.id] || "";
      });

      const response = await api.post(
        "/api/reels/from-community-messages",
        {
          message_ids: forwardMessages.map(
            (message) => message.id
          ),
          media_descriptions: mediaDescriptions,
        }
      );

      const newReel =
        response.data?.post ||
        response.data?.reel ||
        response.data?.data;

      if (!newReel) {
        throw new Error(
          "The Reel was created but no Reel data was returned."
        );
      }

      onReelAdded?.(newReel);

      setShowReelReview(false);
      setActiveMediaId(null);
      setReelDescriptions({});

      setShowForwardModal?.(false);
      setSelectedMessage?.(null);

      Toast.show({
        type: "success",
        text1: "Added to your Reel status.",
      });
    } catch (error) {
      console.error(
        "ADD TO REEL ERROR:",
        error?.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          error.message ||
          "Unable to add this message to your Reel.",
      });
    } finally {
      setAddingToReel(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | FORWARD COMMUNITY MESSAGES
  |--------------------------------------------------------------------------
  */

  const forwardCommunityMessages = async (
    receiverTargets
  ) => {
    try {
      setSending(true);

      const payload = {
        message_ids: forwardMessages.map((m) => m.id),

        targets: receiverTargets.map((target) => {
          if (typeof target === "object") {
            return {
              id: Number(target.id),
              type:
                target.type ||
                target.__type ||
                "group",
            };
          }

          const [type, id] = String(target).split("-");

          return {
            id: Number(id),
            type,
          };
        }),
      };

      const res = await api.post(
        "/api/community/messages/forward",
        payload
      );

      setForwardSuccess?.({
        chatId: res.data.chat_id,
        messageId: res.data.message_id,
        targetCount: res.data.forwarded_count,
      });

      setShowForwardModal?.(false);
      setSelectedMessage?.([]);

      Toast.show({
        type: "success",
        text1: "Messages forwarded successfully",
      });
    } catch (err) {
      console.error(
        err?.response?.data || err
      );

      Toast.show({
        type: "error",
        text1:
          err?.response?.data?.message ||
          "Failed to forward messages",
      });
    } finally {
      setSending(false);
    }
  };

  const handleSend = async () => {
    if (!selectedTargets.length || sending) return;

    await forwardCommunityMessages(selectedTargets);
  };

  /*
  |--------------------------------------------------------------------------
  | CLOSE FORWARD MODAL
  |--------------------------------------------------------------------------
  */

  const handleClose = () => {
    if (sending || addingToReel) return;

    if (showReelReview) {
      handleCloseReelReview();
      return;
    }

    onClose?.();
    setSelectedMessage?.(null);
  };

  /*
  |--------------------------------------------------------------------------
  | SKELETON
  |--------------------------------------------------------------------------
  */

  const SkeletonItem = () => (
    <View className="flex-row items-center p-3 rounded-xl border border-gray-200 mb-2">
      <View className="w-11 h-11 rounded-full bg-gray-200" />

      <View className="ml-3 flex-1">
        <View className="h-3 w-28 bg-gray-200 rounded mb-2" />
        <View className="h-2 w-16 bg-gray-100 rounded" />
      </View>
    </View>
  );

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <>
      <Modal
        visible={true}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-3 py-4">
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            className="w-full max-w-md"
          >
            <View className="bg-white rounded-2xl overflow-hidden max-h-[96%]">

              {/* HEADER */}
              <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
                <View>
                  <Text className="text-lg font-bold text-gray-900">
                    Forward
                  </Text>

                  <Text className="text-xs text-gray-500 mt-0.5">
                    Share with chats or groups
                  </Text>
                </View>

                <Pressable
                  onPress={handleClose}
                  disabled={sending || addingToReel}
                  className="w-9 h-9 rounded-full items-center justify-center"
                >
                  <X size={20} color="#374151" />
                </Pressable>
              </View>

              {/* ADD TO REEL */}
              <View className="px-4 pt-3">
                <Pressable
                  disabled={
                    addingToReel ||
                    !forwardMessages?.length
                  }
                  onPress={handleOpenReelReview}
                  className="rounded-2xl border border-pink-300 p-3 flex-row items-center"
                >
                  <View className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center">
                    <Radio size={23} color="white" />
                  </View>

                  <View className="flex-1 ml-3">
                    <View className="flex-row items-center flex-wrap">
                      <Text className="font-bold text-sm text-gray-900">
                        Add to your Reel status
                      </Text>

                      <Text className="ml-2 text-[9px] font-bold text-pink-600 bg-pink-100 px-2 py-1 rounded-full">
                        STATUS
                      </Text>
                    </View>

                    <Text className="text-xs text-gray-500 mt-1">
                      Review before sharing
                    </Text>
                  </View>

                  <ChevronRight size={20} color="#9ca3af" />
                </Pressable>
              </View>

              {/* MESSAGE PREVIEW */}
              <View className="mx-4 mt-3 p-3 rounded-xl bg-gray-100 max-h-44">
                <ScrollView nestedScrollEnabled>
                  {(forwardMessages || []).map((m) => {
                    const previewText = getPreview(m);
                    const fileUrl = getFileUrl(m);

                    return (
                      <View
                        key={m.id}
                        className="flex-row items-center bg-white rounded-xl p-2 border border-gray-200 mb-2"
                      >
                        {m.type === "image" && fileUrl ? (
                          <Image
                            source={{ uri: fileUrl }}
                            className="w-12 h-12 rounded-lg"
                            resizeMode="cover"
                          />
                        ) : m.type === "video" && fileUrl ? (
                          <View className="w-12 h-12 rounded-lg overflow-hidden">
                            <VideoThumbnail uri={fileUrl} />
                          </View>
                        ) : (
                          <View className="w-12 h-12 rounded-lg bg-gray-200 items-center justify-center">
                            {m.type === "text" ? (
                              <Text className="font-bold text-gray-600">
                                T
                              </Text>
                            ) : (
                              <Text>📎</Text>
                            )}
                          </View>
                        )}

                        <View className="flex-1 min-w-0 ml-3">
                          <Text className="text-[10px] font-semibold text-gray-500 uppercase">
                            {m.type}
                          </Text>

                          <Text
                            numberOfLines={2}
                            className="text-sm text-gray-800"
                          >
                            {previewText}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>

              {/* SEARCH */}
              <View className="px-4 pt-3">
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search users or groups..."
                  placeholderTextColor="#9ca3af"
                  autoCapitalize="none"
                  className="w-full border border-gray-300 p-3 rounded-xl text-gray-900"
                />
              </View>

              {/* TARGETS */}
              <View className="px-4 py-3 flex-1 min-h-0">
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled
                >
                  {isLoading &&
                    Array.from({ length: 6 }).map((_, i) => (
                      <SkeletonItem key={i} />
                    ))}

                  {!isLoading &&
                    filteredTargets.map((item) => {
                      const key = `${item.__type}-${item.id}`;

                      const isSelected =
                        selectedTargets.includes(key);

                      return (
                        <Pressable
                          key={key}
                          onPress={() => toggleTarget(item)}
                          className={`flex-row items-center justify-between p-3 rounded-xl border mb-2 ${
                            isSelected
                              ? "border-green-500 bg-green-50"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <View className="flex-row items-center flex-1">
                            {item.image ? (
                              <Image
                                source={{
                                  uri: item.image.startsWith("http")
                                    ? item.image
                                    : `${API_URL}/storage/${item.image}`,
                                }}
                                className="w-11 h-11 rounded-full"
                              />
                            ) : (
                              <View
                                className="w-11 h-11 rounded-full items-center justify-center"
                                style={{
                                  backgroundColor: getColor(item.name),
                                }}
                              >
                                <Text className="font-bold text-white">
                                  {getInitial(item.name)}
                                </Text>
                              </View>
                            )}

                            <View className="ml-3 flex-1">
                              <Text
                                numberOfLines={1}
                                className="font-semibold text-gray-900"
                              >
                                {item.name}
                              </Text>

                              <View className="flex-row items-center mt-1">
                                {item.__type === "user" ? (
                                  <MessageCircle
                                    size={12}
                                    color="#6b7280"
                                  />
                                ) : (
                                  <Users
                                    size={12}
                                    color="#6b7280"
                                  />
                                )}

                                <Text className="text-xs text-gray-500 ml-1">
                                  {item.__type === "user"
                                    ? "Chat"
                                    : "Group"}
                                </Text>
                              </View>
                            </View>
                          </View>

                          {isSelected && (
                            <View className="w-7 h-7 rounded-full bg-green-500 items-center justify-center ml-2">
                              <Check
                                size={17}
                                color="white"
                                strokeWidth={3}
                              />
                            </View>
                          )}
                        </Pressable>
                      );
                    })}

                  {!isLoading &&
                    filteredTargets.length === 0 && (
                      <View className="py-8 items-center">
                        <Text className="text-gray-500 text-sm">
                          No users or groups found
                        </Text>
                      </View>
                    )}
                </ScrollView>
              </View>

              {/* FORWARD BUTTON */}
              <View className="px-4 py-3 border-t border-gray-200">
                <Pressable
                  onPress={handleSend}
                  disabled={
                    !selectedTargets.length || sending
                  }
                  className={`w-full flex-row items-center justify-center gap-2 py-3 rounded-xl ${
                    !selectedTargets.length || sending
                      ? "bg-gray-300"
                      : "bg-blue-600"
                  }`}
                >
                  {sending ? (
                    <>
                      <ActivityIndicator color="white" size="small" />
                      <Text className="text-white font-semibold">
                        Forwarding
                      </Text>
                    </>
                  ) : (
                    <>
                      <Forward size={18} color="white" />
                      <Text className="text-white font-semibold">
                        Forward
                        {selectedTargets.length
                          ? ` (${selectedTargets.length})`
                          : ""}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* ============================================================
          REEL REVIEW MODAL
      ============================================================ */}

      <Modal
        visible={showReelReview}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseReelReview}
      >
        <View className="flex-1 bg-white">

          {/* REVIEW HEADER */}
          <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
            <View>
              <Text className="font-bold text-base text-gray-900">
                Review your Reel
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                Add descriptions before sharing
              </Text>
            </View>

            <Pressable
              onPress={handleCloseReelReview}
              disabled={addingToReel}
              className="w-9 h-9 items-center justify-center rounded-full"
            >
              <X size={20} color="#374151" />
            </Pressable>
          </View>

          {/* REVIEW CONTENT */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* MEDIA SELECTOR */}
            {reelMediaMessages.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                className="mb-4"
              >
                {reelMediaMessages.map((message, index) => {
                  const isActive =
                    Number(activeMediaId) ===
                    Number(message.id);

                  const url = getFileUrl(message);

                  return (
                    <Pressable
                      key={message.id}
                      onPress={() =>
                        setActiveMediaId(message.id)
                      }
                      className={`w-16 h-16 rounded-xl overflow-hidden mr-2 border-2 ${
                        isActive
                          ? "border-pink-500"
                          : "border-gray-200"
                      }`}
                    >
                      {message.type === "image" ? (
                        <Image
                          source={{ uri: url }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <VideoThumbnail uri={url} />
                      )}

                      <View className="absolute bottom-1 right-1 min-w-5 h-5 px-1 rounded-full bg-black/70 items-center justify-center">
                        <Text className="text-white text-[9px] font-bold">
                          {index + 1}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {/* ACTIVE MEDIA */}
            {activeMedia && (
              <>
                <View className="w-full h-[390px] rounded-2xl overflow-hidden bg-black items-center justify-center">
                  {activeMedia.type === "image" ? (
                    <Image
                      source={{
                        uri: getFileUrl(activeMedia),
                      }}
                      className="w-full h-full"
                      resizeMode="contain"
                    />
                  ) : (
                    <ReelVideoPreview
                      uri={getFileUrl(activeMedia)}
                      controls
                    />
                  )}

                  <View className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-black/60 flex-row items-center gap-1">
                    {activeMedia.type === "image" ? (
                      <ImageIcon size={13} color="white" />
                    ) : (
                      <Play
                        size={13}
                        color="white"
                        fill="white"
                      />
                    )}

                    <Text className="text-white text-[10px] font-bold uppercase">
                      {activeMedia.type}
                    </Text>
                  </View>
                </View>

                <View className="mt-3 flex-row items-center justify-between">
                  <Text className="text-xs text-gray-500">
                    Editing description
                  </Text>

                  <Text className="text-xs text-gray-500">
                    {reelMediaMessages.findIndex(
                      (item) => item.id === activeMedia.id
                    ) + 1}{" "}
                    / {reelMediaMessages.length}
                  </Text>
                </View>
              </>
            )}

            {/* TEXT-ONLY MESSAGES */}
            {reelMediaMessages.length === 0 && (
              <View className="rounded-2xl bg-gray-50 border border-gray-200 p-4">
                <View className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center self-center mb-3">
                  <Text className="text-white font-bold text-lg">
                    T
                  </Text>
                </View>

                <Text className="text-center text-sm text-gray-700">
                  {(forwardMessages || [])
                    .map((message) => message.message)
                    .filter(Boolean)
                    .join("\n\n")}
                </Text>
              </View>
            )}
          </ScrollView>

          {/* DESCRIPTION COMPOSER */}
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View className="border-t border-gray-200 px-3 py-3 bg-white">
              {activeMedia ? (
                <View className="flex-row items-end gap-2">
                  <View className="flex-1 border border-gray-300 rounded-2xl bg-gray-50 px-3 py-2">
                    <TextInput
                      value={
                        reelDescriptions[activeMedia.id] || ""
                      }
                      onChangeText={(value) =>
                        handleDescriptionChange(
                          activeMedia.id,
                          value
                        )
                      }
                      placeholder={
                        activeMedia.type === "image"
                          ? "Add a description for this image..."
                          : "Add a description for this video..."
                      }
                      placeholderTextColor="#9ca3af"
                      multiline
                      maxLength={700}
                      textAlignVertical="top"
                      className="text-sm text-gray-800 min-h-[60px] max-h-[120px]"
                    />

                    <Text className="text-[10px] text-gray-400 text-right">
                      {
                        (
                          reelDescriptions[activeMedia.id] ||
                          ""
                        ).length
                      }
                      /700
                    </Text>
                  </View>

                  <Pressable
                    onPress={handleAddToReel}
                    disabled={addingToReel}
                    className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center"
                  >
                    {addingToReel ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Send
                        size={19}
                        color="white"
                        fill="white"
                      />
                    )}
                  </Pressable>
                </View>
              ) : (
                <View className="flex-row justify-end">
                  <Pressable
                    onPress={handleAddToReel}
                    disabled={addingToReel}
                    className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center"
                  >
                    {addingToReel ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Send
                        size={19}
                        color="white"
                        fill="white"
                      />
                    )}
                  </Pressable>
                </View>
              )}
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}
