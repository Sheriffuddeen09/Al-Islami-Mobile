
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Check,
  Clapperboard,
  Image as ImageIcon,
  Play,
  Search,
  Send,
  X,
} from "lucide-react-native";

import { VideoView, useVideoPlayer } from "expo-video";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

// --------------------------------------------------
// VIDEO PREVIEW
// --------------------------------------------------

function ReelVideoPreview({ uri, controls = false }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
    instance.muted = !controls;
  });

  if (!uri) return null;

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      contentFit="contain"
      nativeControls={controls}
      allowsFullscreen={controls}
    />
  );
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export function ForwardModalLargeScreen({
  messages = [],
  users = [],
  groups = [],
  onSend,
  onClose,
  loading,
  loadingChats = false,
  loadingGroups = false,
  handleSendMeeting,
  onReelAdded,
}) {
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [search, setSearch] = useState("");

  // Reel states
  const [showReelReview, setShowReelReview] = useState(false);
  const [reelLoading, setReelLoading] = useState(false);
  const [activeMediaId, setActiveMediaId] = useState(null);
  const [reelDescriptions, setReelDescriptions] = useState({});

  const isLoading = loadingChats || loadingGroups;

  const apiBase = (api.defaults.baseURL || "").replace(/\/$/, "");

  // --------------------------------------------------
  // URL HELPERS
  // --------------------------------------------------

  const getUrl = (file) => {
    if (!file) return null;

    let path = null;

    if (typeof file === "string") {
      path = file;
    } else {
      path =
        file.file_url ||
        file.file ||
        file.url ||
        file.uri ||
        null;
    }

    if (!path || typeof path !== "string") return null;

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("file://") ||
      path.startsWith("content://")
    ) {
      return path;
    }

    if (path.startsWith("blob:")) {
      // Browser blob URLs cannot be used by React Native.
      return null;
    }

    if (path.startsWith("/storage/")) {
      return `${apiBase}${path}`;
    }

    if (path.startsWith("storage/")) {
      return `${apiBase}/${path}`;
    }

    if (path.startsWith("/")) {
      return `${apiBase}${path}`;
    }

    return `${apiBase}/storage/${path}`;
  };

  const getFileName = (file) => {
    if (!file) return "File";

    if (typeof file === "string") {
      return file.split("/").pop() || "File";
    }

    if (file.file_name || file.name) {
      return file.file_name || file.name;
    }

    const path = file.file_url || file.file || "";

    return path.split("/").pop() || "File";
  };

  const getFileType = (file) => {
    const type = (
      file?.type ||
      file?.mimeType ||
      file?.mime_type ||
      ""
    ).toLowerCase();

    if (type === "image" || type.startsWith("image/")) {
      return "image";
    }

    if (type === "video" || type.startsWith("video/")) {
      return "video";
    }

    if (type === "audio" || type.startsWith("audio/")) {
      return "audio";
    }

    return type || "file";
  };

  // --------------------------------------------------
  // TARGETS
  // --------------------------------------------------

  const allTargets = useMemo(() => {
    const map = new Map();

    users.forEach((item) => {
      if (!item) return;

      if (
        item.type === "group" ||
        item.group_id ||
        item.group ||
        item.chat_group
      ) {
        return;
      }

      const user =
        item.other_user ||
        item.other ||
        item.teacher ||
        item.student ||
        item.user ||
        item;

      const userId = user?.id || item.id;

      if (!userId) return;

      const fullName = [
        user?.first_name,
        user?.last_name,
      ]
        .filter(Boolean)
        .join(" ")
        .trim();

      const name =
        fullName ||
        user?.name ||
        item?.name ||
        user?.username ||
        `User ${userId}`;

      const key = `user-${userId}`;

      if (!map.has(key)) {
        map.set(key, {
          id: Number(userId),
          __type: "user",
          type: "user",
          name,
          image:
            user?.profile_image ||
            user?.profile_picture ||
            user?.avatar ||
            item?.profile_image ||
            item?.profile_picture ||
            item?.avatar ||
            null,
          user_id: Number(userId),
        });
      }
    });

    groups.forEach((group) => {
      if (!group?.id) return;

      const key = `group-${group.id}`;

      if (!map.has(key)) {
        map.set(key, {
          id: Number(group.id),
          __type: "group",
          type: "group",
          name:
            group.name ||
            group.group_name ||
            group.chat_name ||
            "Unnamed Group",
          image:
            group.image ||
            group.group_image ||
            group.avatar ||
            null,
        });
      }
    });

    return Array.from(map.values());
  }, [users, groups]);

  const filteredTargets = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return allTargets;

    return allTargets.filter((item) =>
      (item.name || "").toLowerCase().includes(value)
    );
  }, [allTargets, search]);

  // --------------------------------------------------
  // TARGET SELECTION
  // --------------------------------------------------

  const toggleTarget = (item) => {
    const key = `${item.__type}-${item.id}`;

    setSelectedTargets((prev) =>
      prev.includes(key)
        ? prev.filter((target) => target !== key)
        : [...prev, key]
    );
  };

  // --------------------------------------------------
  // AVATAR COLORS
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
    "#a8a29e",
    "#a3a3a3",
    "#ef4444",
    "#3b82f6",
  ];

  const getColor = (name = "") => {
    if (!name) return "#9ca3af";

    return colors[name.charCodeAt(0) % colors.length];
  };

  const getInitial = (name) => {
    return name ? name.charAt(0).toUpperCase() : "?";
  };

  // --------------------------------------------------
  // REEL MEDIA
  // --------------------------------------------------

  const reelMediaMessages = useMemo(() => {
    if (!Array.isArray(messages)) return [];

    return messages.filter(
      (message) =>
        message?.type === "image" ||
        message?.type === "video"
    );
  }, [messages]);

  const getMessageMediaUrl = (message) => {
    if (!message) return null;

    if (message.file || message.file_url) {
      return getUrl({
        file: message.file,
        file_url: message.file_url,
      });
    }

    if (Array.isArray(message.files) && message.files.length > 0) {
      const mediaFile = message.files.find((file) => {
        const type = getFileType(file);
        return type === "image" || type === "video";
      });

      return mediaFile ? getUrl(mediaFile) : null;
    }

    return null;
  };

  // --------------------------------------------------
  // OPEN REEL REVIEW
  // --------------------------------------------------

  const handleOpenReelReview = () => {
    if (!messages.length) {
      Toast.show({
        type: "error",
        text1: "No message selected",
      });
      return;
    }

    const mediaMessages = messages.filter(
      (message) =>
        message?.type === "image" ||
        message?.type === "video"
    );

    const initialDescriptions = {};

    mediaMessages.forEach((message) => {
      initialDescriptions[message.id] = message?.message || "";
    });

    setReelDescriptions(initialDescriptions);

    setActiveMediaId(
      mediaMessages.length > 0 ? mediaMessages[0].id : null
    );

    setShowReelReview(true);
  };

  // --------------------------------------------------
  // CLOSE REEL REVIEW
  // --------------------------------------------------

  const handleCloseReelReview = () => {
    if (reelLoading) return;

    setShowReelReview(false);
    setActiveMediaId(null);
    setReelDescriptions({});
  };

  // --------------------------------------------------
  // DESCRIPTION
  // --------------------------------------------------

  const handleDescriptionChange = (messageId, value) => {
    if (value.length > 700) return;

    setReelDescriptions((prev) => ({
      ...prev,
      [messageId]: value,
    }));
  };

  // --------------------------------------------------
  // ADD TO REEL
  // --------------------------------------------------

  const handleAddToReel = async () => {
    if (!messages.length) {
      Toast.show({
        type: "error",
        text1: "No message selected",
      });
      return;
    }

    if (reelLoading) return;

    try {
      setReelLoading(true);

      const messageIds = messages
        .map((message) => message?.id)
        .filter(Boolean);

      if (!messageIds.length) {
        Toast.show({
          type: "error",
          text1: "Unable to find the selected message",
        });
        return;
      }

      const mediaDescriptions = {};

      reelMediaMessages.forEach((message) => {
        mediaDescriptions[message.id] =
          reelDescriptions[message.id] || "";
      });

      const response = await api.post(
        "/api/reels/from-messages",
        {
          message_ids: messageIds,
          media_descriptions: mediaDescriptions,
        }
      );

      const newReel =
        response.data?.reel ||
        response.data?.post ||
        response.data?.data;

      if (!newReel) {
        throw new Error(
          "Reel was created but no reel data was returned."
        );
      }

      onReelAdded?.(newReel);

      Toast.show({
        type: "success",
        text1: "Added to your Reel status",
      });

      setShowReelReview(false);
      setActiveMediaId(null);
      setReelDescriptions({});

      onClose?.();
    } catch (error) {
      console.error(
        "ADD TO REEL ERROR:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Failed to add message to your Reel status",
      });
    } finally {
      setReelLoading(false);
    }
  };

  // --------------------------------------------------
  // NORMAL FORWARD
  // --------------------------------------------------

  const handleSend = async () => {
    if (!Array.isArray(selectedTargets)) return;

    if (!selectedTargets.length) {
      Toast.show({
        type: "error",
        text1: "Please select at least one user or group.",
      });
      return;
    }

    try {
      await onSend?.([...selectedTargets]);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Failed to forward messages",
      });
    }
  };

  // Kept for callers that use the meeting-forwarding callback.
  const handleMeetingSend = async () => {
    if (!selectedTargets.length) {
      Toast.show({
        type: "error",
        text1: "Please select at least one user or group.",
      });
      return;
    }

    const selectedTargetObjects = allTargets.filter((item) =>
      selectedTargets.includes(`${item.__type}-${item.id}`)
    );

    if (!selectedTargetObjects.length) {
      Toast.show({
        type: "error",
        text1: "Unable to find the selected chat or group.",
      });
      return;
    }

    if (typeof handleSendMeeting === "function") {
      await handleSendMeeting(selectedTargetObjects);
    }
  };

  // --------------------------------------------------
  // MESSAGE PREVIEW
  // --------------------------------------------------

  const renderFilePreview = (file, index) => {
    const type = getFileType(file);
    const url = getUrl(file);
    const name = getFileName(file);

    return (
      <View
        key={`${index}-${name}`}
        className="w-16 h-16 rounded-lg overflow-hidden bg-gray-200 items-center justify-center"
      >
        {type === "image" && url ? (
          <Image
            source={{ uri: url }}
            className="w-full h-full"
            resizeMode="cover"
          />
        ) : type === "video" ? (
          <View className="w-full h-full bg-black items-center justify-center">
            <Play size={24} color="white" fill="white" />
          </View>
        ) : type === "audio" ? (
          <Text className="text-xs font-bold text-gray-700 p-1 text-center">
            🎵 {name}
          </Text>
        ) : type === "voice" ? (
          <Text className="text-xs font-bold text-gray-700 text-center">
            🎤 Voice Message
          </Text>
        ) : (
          <Text className="text-xs font-bold text-gray-700 p-1 text-center">
            📎 {name}
          </Text>
        )}
      </View>
    );
  };

  const renderPreview = (msg) => {
    if (!msg) return null;

    if (msg.type === "text") {
      return (
        <Text numberOfLines={2} className="text-sm text-gray-700">
          {msg.message}
        </Text>
      );
    }

    if (Array.isArray(msg.files) && msg.files.length > 0) {
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {msg.files
              .slice(0, 3)
              .map((file, index) => renderFilePreview(file, index))}
          </View>
        </ScrollView>
      );
    }

    if (
      msg.file &&
      (msg.type === "image" || msg.type === "video")
    ) {
      const url = getMessageMediaUrl(msg);

      if (msg.type === "image" && url) {
        return (
          <Image
            source={{ uri: url }}
            className="w-16 h-16 rounded-lg"
            resizeMode="cover"
          />
        );
      }

      return (
        <View className="w-16 h-16 rounded-lg bg-black items-center justify-center">
          <Play size={24} color="white" fill="white" />
        </View>
      );
    }

    return null;
  };

  // --------------------------------------------------
  // ACTIVE REEL MEDIA
  // --------------------------------------------------

  const activeMedia = reelMediaMessages.find(
    (message) => Number(message.id) === Number(activeMediaId)
  );

  const activeDescription = activeMedia
    ? reelDescriptions[activeMedia.id] || ""
    : "";

  const closeModal = () => {
    if (reelLoading) return;
    onClose?.();
  };

  // --------------------------------------------------
  // EMPTY STATE
  // --------------------------------------------------

  if (!messages.length) {
    return (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-6">
          <View className="w-full max-w-sm bg-white rounded-2xl p-6 items-center">
            <Text className="text-gray-600 text-base">
              No message selected
            </Text>

            <Pressable
              onPress={closeModal}
              className="mt-4 bg-red-50 px-6 py-3 rounded-xl"
            >
              <Text className="text-red-500 font-semibold">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={
        showReelReview ? handleCloseReelReview : closeModal
      }
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-3 py-6">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="w-full max-w-lg"
        >
          <View className="bg-white rounded-2xl overflow-hidden max-h-[92%]">

            {/* ==========================================
                REEL REVIEW
            ========================================== */}

            {showReelReview ? (
              <View className="flex-1">

                {/* HEADER */}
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
                    disabled={reelLoading}
                    className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                  >
                    <X size={19} color="#374151" />
                  </Pressable>
                </View>

                <ScrollView
                  className="flex-1"
                  contentContainerStyle={{ padding: 16 }}
                  keyboardShouldPersistTaps="handled"
                >

                  {/* MEDIA THUMBNAILS */}
                  {reelMediaMessages.length > 0 && (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      className="mb-4"
                    >
                      <View className="flex-row gap-2">
                        {reelMediaMessages.map((message, index) => {
                          const isActive =
                            Number(activeMediaId) === Number(message.id);

                          const url = getMessageMediaUrl(message);

                          return (
                            <Pressable
                              key={message.id}
                              onPress={() => setActiveMediaId(message.id)}
                              className={`w-16 h-16 rounded-xl overflow-hidden border-2 ${
                                isActive
                                  ? "border-pink-500"
                                  : "border-gray-200"
                              }`}
                            >
                              {message.type === "image" && url ? (
                                <Image
                                  source={{ uri: url }}
                                  className="w-full h-full"
                                  resizeMode="cover"
                                />
                              ) : (
                                <View className="w-full h-full bg-black items-center justify-center">
                                  <Play
                                    size={20}
                                    color="white"
                                    fill="white"
                                  />
                                </View>
                              )}

                              <View className="absolute bottom-1 right-1 min-w-5 h-5 px-1 rounded-full bg-black/70 items-center justify-center">
                                <Text className="text-white text-[9px] font-bold">
                                  {index + 1}
                                </Text>
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    </ScrollView>
                  )}

                  {/* MAIN MEDIA */}
                  {activeMedia && (
                    <View className="w-full rounded-2xl overflow-hidden bg-black items-center justify-center">
                      <View
                        style={{
                          width: "100%",
                          aspectRatio: 9 / 14,
                          maxHeight: 430,
                        }}
                      >
                        {activeMedia.type === "image" ? (
                          getMessageMediaUrl(activeMedia) ? (
                            <Image
                              source={{
                                uri: getMessageMediaUrl(activeMedia),
                              }}
                              className="w-full h-full"
                              resizeMode="contain"
                            />
                          ) : (
                            <View className="flex-1 items-center justify-center">
                              <Text className="text-white">
                                Image unavailable
                              </Text>
                            </View>
                          )
                        ) : getMessageMediaUrl(activeMedia) ? (
                          <ReelVideoPreview
                            uri={getMessageMediaUrl(activeMedia)}
                            controls
                          />
                        ) : (
                          <View className="flex-1 items-center justify-center">
                            <Text className="text-white">
                              Video unavailable
                            </Text>
                          </View>
                        )}
                      </View>

                      <View className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/60 flex-row items-center gap-1">
                        {activeMedia.type === "image" ? (
                          <ImageIcon size={12} color="white" />
                        ) : (
                          <Play size={12} color="white" fill="white" />
                        )}

                        <Text className="text-white text-[10px] uppercase font-bold">
                          {activeMedia.type}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* ACTIVE MEDIA INFO */}
                  {activeMedia && (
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
                  )}

                  {/* TEXT-ONLY PREVIEW */}
                  {reelMediaMessages.length === 0 && (
                    <View className="rounded-2xl bg-gray-50 border border-gray-200 p-4">
                      <View className="w-12 h-12 rounded-full bg-purple-500 items-center justify-center self-center mb-3">
                        <Text className="text-white font-bold text-lg">
                          T
                        </Text>
                      </View>

                      <Text className="text-center text-sm text-gray-700">
                        {messages
                          .map((message) => message.message)
                          .filter(Boolean)
                          .join("\n\n")}
                      </Text>
                    </View>
                  )}
                </ScrollView>

                {/* DESCRIPTION COMPOSER */}
                <View className="border-t border-gray-200 px-3 py-3 bg-white">
                  {activeMedia && (
                    <View className="flex-row items-end gap-2">
                      <View className="flex-1 border border-gray-300 rounded-2xl bg-gray-50 px-3 py-2">
                        <TextInput
                          value={activeDescription}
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
                          multiline
                          maxLength={700}
                          textAlignVertical="top"
                          className="text-sm text-gray-800 min-h-[55px] max-h-28"
                        />

                        <Text className="text-[10px] text-gray-400 text-right">
                          {activeDescription.length}/700
                        </Text>
                      </View>

                      <Pressable
                        onPress={handleAddToReel}
                        disabled={reelLoading}
                        className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center"
                      >
                        {reelLoading ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <Send size={19} color="white" fill="white" />
                        )}
                      </Pressable>
                    </View>
                  )}

                  {!activeMedia && (
                    <View className="flex-row justify-end">
                      <Pressable
                        onPress={handleAddToReel}
                        disabled={reelLoading}
                        className="w-12 h-12 rounded-full bg-pink-500 items-center justify-center"
                      >
                        {reelLoading ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <Send size={19} color="white" fill="white" />
                        )}
                      </Pressable>
                    </View>
                  )}
                </View>
              </View>
            ) : (

              /* ==========================================
                 NORMAL FORWARD MODAL
              ========================================== */

              <View className="p-4">

                {/* HEADER */}
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="font-bold text-lg text-gray-900">
                    Forward ({messages.length})
                  </Text>

                  <Pressable
                    onPress={closeModal}
                    className="w-9 h-9 rounded-full bg-red-50 items-center justify-center"
                  >
                    <X size={20} color="#ef4444" />
                  </Pressable>
                </View>

                {/* ADD TO REEL */}
                <Pressable
                  onPress={handleOpenReelReview}
                  disabled={reelLoading}
                  className="w-full mb-4 rounded-2xl p-4 border border-green-200 bg-green-50"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-12 h-12 rounded-2xl bg-green-600 items-center justify-center">
                      <Clapperboard size={24} color="white" />
                    </View>

                    <View className="flex-1">
                      <Text className="font-bold text-gray-900">
                        Add to your Reel status
                      </Text>

                      <Text className="text-xs text-gray-500 mt-1">
                        Review this message before adding it to your Reel
                      </Text>
                    </View>
                  </View>
                </Pressable>

                {/* MESSAGE PREVIEW */}
                <ScrollView
                  className="max-h-40 mb-3 border border-gray-200 rounded-xl p-2"
                  nestedScrollEnabled
                >
                  <View className="gap-2">
                    {messages.map((msg, index) => (
                      <View
                        key={msg.id || index}
                        className="p-2 bg-gray-100 rounded-lg"
                      >
                        {renderPreview(msg)}
                      </View>
                    ))}
                  </View>
                </ScrollView>

                {/* SEARCH */}
                <View className="flex-row items-center border border-gray-200 rounded-xl px-3 mb-2">
                  <Search size={18} color="#9ca3af" />

                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search user or group..."
                    placeholderTextColor="#9ca3af"
                    className="flex-1 p-3 text-sm text-gray-800"
                  />
                </View>

                {/* TARGETS */}
                <ScrollView
                  className="max-h-52"
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                >
                  {isLoading ? (
                    <View className="gap-2">
                      {Array.from({ length: 6 }).map((_, index) => (
                        <View
                          key={index}
                          className="flex-row items-center p-3 rounded-xl border border-gray-200"
                        >
                          <View className="w-10 h-10 rounded-full bg-gray-200" />

                          <View className="flex-1 ml-3 gap-2">
                            <View className="h-3 w-28 rounded bg-gray-200" />
                            <View className="h-2 w-16 rounded bg-gray-100" />
                          </View>

                          <ActivityIndicator size="small" color="#9ca3af" />
                        </View>
                      ))}
                    </View>
                  ) : (
                    <>
                      {filteredTargets.map((item) => {
                        const key = `${item.__type}-${item.id}`;

                        const isSelected =
                          selectedTargets.includes(key);

                        return (
                          <Pressable
                            key={key}
                            onPress={() => toggleTarget(item)}
                            className={`w-full p-3 rounded-xl flex-row items-center justify-between mb-2 border ${
                              isSelected
                                ? "bg-green-50 border-green-500"
                                : "bg-white border-gray-100"
                            }`}
                          >
                            <View className="flex-row items-center flex-1">
                              {item.image ? (
                                <Image
                                  source={{ uri: getUrl(item.image) }}
                                  className="w-10 h-10 rounded-full"
                                />
                              ) : (
                                <View
                                  style={{
                                    backgroundColor: getColor(item.name),
                                  }}
                                  className="w-10 h-10 rounded-full items-center justify-center"
                                >
                                  <Text className="font-bold text-white">
                                    {getInitial(item.name)}
                                  </Text>
                                </View>
                              )}

                              <View className="ml-3 flex-1">
                                <Text
                                  numberOfLines={1}
                                  className={`font-medium ${
                                    isSelected
                                      ? "text-green-700"
                                      : "text-gray-900"
                                  }`}
                                >
                                  {item.name}
                                </Text>

                                <Text
                                  className={`text-xs capitalize ${
                                    isSelected
                                      ? "text-green-600"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {item.__type}
                                </Text>
                              </View>
                            </View>

                            {isSelected ? (
                              <View className="w-7 h-7 rounded-full bg-green-500 items-center justify-center">
                                <Check size={16} color="white" />
                              </View>
                            ) : (
                              <View className="w-7 h-7 rounded-full border-2 border-gray-300 bg-white" />
                            )}
                          </Pressable>
                        );
                      })}

                      {filteredTargets.length === 0 && (
                        <View className="py-6 items-center">
                          <Text className="text-gray-500 text-sm">
                            No users or groups found
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </ScrollView>

                {/* FORWARD BUTTON */}
                <Pressable
                  onPress={handleSend}
                  disabled={
                    loading ||
                    reelLoading ||
                    selectedTargets.length === 0
                  }
                  className={`px-4 py-3 mt-4 rounded-xl w-full items-center justify-center ${
                    loading ||
                    reelLoading ||
                    selectedTargets.length === 0
                      ? "bg-gray-400"
                      : "bg-blue-600"
                  }`}
                >
                  {loading ? (
                    <View className="flex-row items-center gap-2">
                      <ActivityIndicator color="white" />
                      <Text className="text-white font-semibold">
                        Forwarding
                      </Text>
                    </View>
                  ) : (
                    <Text className="text-white font-semibold">
                      Forward ({selectedTargets.length})
                    </Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
