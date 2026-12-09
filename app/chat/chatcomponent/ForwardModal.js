
import { useMemo, useState } from "react";
import {
  View,
  Text,
  Modal,
  Image,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  Check,
  Clapperboard,
  Image as ImageIcon,
  Play,
  Send,
  X,
  Users,
  Search,
  FileText,
  Music,
  Mic,
} from "lucide-react-native";

import { VideoView, useVideoPlayer } from "expo-video";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

/* =========================================================
   VIDEO PREVIEW
========================================================= */

function VideoPreview({ uri, controls = false }) {
  const player = useVideoPlayer(uri, (player) => {
    player.muted = !controls;
    player.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: "100%" }}
      contentFit="cover"
      nativeControls={controls}
    />
  );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export function ForwardModal({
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

  const [showReelReview, setShowReelReview] = useState(false);
  const [reelLoading, setReelLoading] = useState(false);
  const [activeMediaId, setActiveMediaId] = useState(null);
  const [reelDescriptions, setReelDescriptions] = useState({});

  const isLoading = loadingChats || loadingGroups;

  /* =========================================================
     URL HELPERS
  ========================================================= */

  const getUrl = (file) => {
    if (!file) return null;

    const value =
      typeof file === "string"
        ? file
        : file.file_url || file.file || file.uri;

    if (!value) return null;

    if (
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("file://") ||
      value.startsWith("content://")
    ) {
      return value;
    }

    const baseURL = (
      api.defaults.baseURL || "http://10.0.2.2:8000"
    ).replace(/\/$/, "");

    if (value.startsWith("/storage/")) {
      return `${baseURL}${value}`;
    }

    if (value.startsWith("storage/")) {
      return `${baseURL}/${value}`;
    }

    return `${baseURL}/storage/${value.replace(/^\/+/, "")}`;
  };

  const getFileName = (file) => {
    if (!file) return "File";

    if (file.file_name || file.name) {
      return file.file_name || file.name;
    }

    const url = file.file_url || file.file || "";

    return url.split("/").pop() || "File";
  };

  /* =========================================================
     ALL TARGETS
  ========================================================= */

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

  /* =========================================================
     SEARCH
  ========================================================= */

  const filteredTargets = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return allTargets;

    return allTargets.filter((item) =>
      (item.name || "").toLowerCase().includes(value)
    );
  }, [allTargets, search]);

  /* =========================================================
     TARGET SELECTION
  ========================================================= */

  const toggleTarget = (item) => {
    const key = `${item.__type}-${item.id}`;

    setSelectedTargets((prev) =>
      prev.includes(key)
        ? prev.filter((target) => target !== key)
        : [...prev, key]
    );
  };

  const colors = [
    "#F87171",
    "#60A5FA",
    "#4ADE80",
    "#A78BFA",
    "#F472B6",
    "#FACC15",
    "#FB923C",
    "#818CF8",
    "#2DD4BF",
    "#22D3EE",
    "#34D399",
    "#A3E635",
    "#FBBF24",
    "#FB7185",
    "#E879F9",
    "#8B5CF6",
    "#38BDF8",
    "#94A3B8",
    "#9CA3AF",
    "#71717A",
  ];

  const getColor = (name = "") => {
    if (!name) return "#9CA3AF";

    return colors[name.charCodeAt(0) % colors.length];
  };

  const getInitial = (name) =>
    name ? name.charAt(0).toUpperCase() : "?";

  /* =========================================================
     MESSAGE PREVIEW
  ========================================================= */

  const renderPreview = (msg) => {
    if (!msg) return null;

    if (msg.type === "text") {
      return (
        <Text
          numberOfLines={2}
          className="text-sm text-gray-800"
        >
          {msg.message || ""}
        </Text>
      );
    }

    if (msg.type === "image" && msg.file) {
      const url = getUrl({
        file: msg.file,
        file_url: msg.file_url,
      });

      return (
        <Image
          source={{ uri: url }}
          className="w-16 h-16 rounded-lg"
          resizeMode="cover"
        />
      );
    }

    if (msg.type === "video" && msg.file) {
      const url = getUrl({
        file: msg.file,
        file_url: msg.file_url,
      });

      return (
        <View className="w-16 h-16 rounded-lg overflow-hidden bg-black">
          {url && <VideoPreview uri={url} />}

          <View className="absolute inset-0 items-center justify-center bg-black/20">
            <Play size={24} color="#FFFFFF" fill="#FFFFFF" />
          </View>
        </View>
      );
    }

    if (Array.isArray(msg.files) && msg.files.length > 0) {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {msg.files.slice(0, 3).map((file, index) => {
            const url = getUrl(file);
            const name = getFileName(file);
            const type = file.type || file.mimeType || "";

            if (type.startsWith("image")) {
              return (
                <Image
                  key={file.id || index}
                  source={{ uri: url }}
                  className="w-16 h-16 rounded-lg"
                  resizeMode="cover"
                />
              );
            }

            if (type.startsWith("video")) {
              return (
                <View
                  key={file.id || index}
                  className="w-16 h-16 rounded-lg overflow-hidden bg-black items-center justify-center"
                >
                  {url && <VideoPreview uri={url} />}

                  <View className="absolute inset-0 items-center justify-center">
                    <Play size={22} color="#FFFFFF" fill="#FFFFFF" />
                  </View>
                </View>
              );
            }

            if (type === "audio" || type.startsWith("audio/")) {
              return (
                <View
                  key={file.id || index}
                  className="w-24 h-16 rounded-lg bg-gray-200 items-center justify-center px-2"
                >
                  <Music size={19} color="#4B5563" />
                  <Text
                    numberOfLines={1}
                    className="text-[10px] font-bold text-gray-700 mt-1"
                  >
                    {name}
                  </Text>
                </View>
              );
            }

            if (type === "voice") {
              return (
                <View
                  key={file.id || index}
                  className="w-24 h-16 rounded-lg bg-gray-200 items-center justify-center"
                >
                  <Mic size={19} color="#4B5563" />
                  <Text className="text-[10px] font-bold text-gray-700 mt-1">
                    Voice Message
                  </Text>
                </View>
              );
            }

            return (
              <View
                key={file.id || index}
                className="w-24 h-16 rounded-lg bg-gray-200 items-center justify-center px-2"
              >
                <FileText size={19} color="#4B5563" />
                <Text
                  numberOfLines={1}
                  className="text-[10px] font-bold text-gray-700 mt-1"
                >
                  {name}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      );
    }

    return (
      <Text className="text-xs text-gray-500">
        {msg.type === "voice"
          ? "🎤 Voice Message"
          : msg.type === "audio"
            ? "🎵 Audio"
            : msg.type === "file"
              ? `📎 ${getFileName(msg)}`
              : ""}
      </Text>
    );
  };

  /* =========================================================
     REEL MEDIA
  ========================================================= */

  const reelMediaMessages = useMemo(
    () =>
      messages.filter(
        (message) =>
          message?.type === "image" ||
          message?.type === "video"
      ),
    [messages]
  );

  const handleOpenReelReview = () => {
    if (!messages.length) {
      Toast.show({
        type: "error",
        text1: "No message selected",
      });
      return;
    }

    setActiveMediaId(
      reelMediaMessages.length > 0
        ? reelMediaMessages[0].id
        : null
    );

    const initialDescriptions = {};

    reelMediaMessages.forEach((message) => {
      initialDescriptions[message.id] =
        message.message || "";
    });

    setReelDescriptions(initialDescriptions);
    setShowReelReview(true);
  };

  const handleCloseReelReview = () => {
    if (reelLoading) return;

    setShowReelReview(false);
    setActiveMediaId(null);
    setReelDescriptions({});
  };

  const handleDescriptionChange = (messageId, value) => {
    setReelDescriptions((prev) => ({
      ...prev,
      [messageId]: value,
    }));
  };

  const activeMedia =
    reelMediaMessages.find(
      (message) =>
        Number(message.id) === Number(activeMediaId)
    ) || null;

  const getMessageMediaUrl = (message) => {
    if (!message) return null;

    if (message.file) {
      return getUrl({
        file: message.file,
        file_url: message.file_url,
      });
    }

    if (Array.isArray(message.files) && message.files.length) {
      const mediaFile = message.files.find((file) => {
        const type = file.type || file.mimeType || "";

        return (
          type.startsWith("image") ||
          type.startsWith("video")
        );
      });

      if (mediaFile) return getUrl(mediaFile);
    }

    return null;
  };

  /* =========================================================
     ADD TO REEL
  ========================================================= */

  const handleAddToReel = async () => {
    if (!messages.length) {
      Toast.show({
        type: "error",
        text1: "No message selected",
      });
      return;
    }

    if (reelLoading) return;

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

    try {
      setReelLoading(true);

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

      onClose();
    } catch (error) {
      console.error(
        "ADD TO REEL ERROR:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          error.message ||
          "Failed to add message to your Reel status",
      });
    } finally {
      setReelLoading(false);
    }
  };

  /* =========================================================
     NORMAL FORWARD
  ========================================================= */

  const handleSend = async () => {
    if (!selectedTargets.length) {
      Toast.show({
        type: "error",
        text1: "Please select at least one user or group.",
      });
      return;
    }

    await onSend([...selectedTargets]);
  };

  /* =========================================================
     MEETING SEND
  ========================================================= */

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

  /* =========================================================
     EMPTY STATE
  ========================================================= */

  if (!messages.length) {
    return (
      <Modal
        visible
        transparent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-sm items-center">
            <Text className="text-gray-500 text-sm">
              No message selected
            </Text>

            <Pressable onPress={onClose} className="mt-4">
              <Text className="text-red-500 font-semibold">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    );
  }

  /* =========================================================
     MAIN UI
  ========================================================= */

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 bg-black/50 justify-center items-center px-3"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View className="w-full max-w-md bg-white rounded-2xl p-4 shadow-2xl max-h-[90%] relative overflow-hidden">
          {/* HEADER */}
          <View className="flex-row justify-between items-center mb-3">
            <Text className="font-bold text-lg text-gray-900">
              Forward ({messages.length})
            </Text>

            <Pressable
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-red-50 items-center justify-center"
            >
              <X size={20} color="#EF4444" />
            </Pressable>
          </View>

          {/* ADD TO REEL */}
          <Pressable
            onPress={handleOpenReelReview}
            disabled={reelLoading}
            className="w-full mb-4 rounded-2xl p-4 border border-green-200 bg-green-50"
          >
            <View className="flex-row items-center gap-3">
              <View className="w-12 h-12 rounded-2xl bg-blue-600 items-center justify-center">
                <Clapperboard size={25} color="#FFFFFF" />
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
          <View className="max-h-36 mb-3 border border-gray-200 rounded-xl p-2">
            <ScrollView nestedScrollEnabled>
              {messages.map((msg) => (
                <View
                  key={msg.id}
                  className="p-2 bg-gray-100 rounded-lg mb-2"
                >
                  {renderPreview(msg)}
                </View>
              ))}
            </ScrollView>
          </View>

          {/* SEARCH */}
          <View className="flex-row items-center border border-gray-200 rounded-xl px-3 mb-2">
            <Search size={18} color="#9CA3AF" />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search user or group..."
              placeholderTextColor="#9CA3AF"
              className="flex-1 p-3 text-sm text-gray-900"
            />
          </View>

          {/* TARGETS */}
          <View className="max-h-52">
            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {isLoading ? (
                Array.from({ length: 6 }).map((_, index) => (
                  <View
                    key={index}
                    className="flex-row items-center justify-between p-3 border border-gray-100 rounded-xl mb-2"
                  >
                    <View className="flex-row items-center gap-3">
                      <View className="w-10 h-10 rounded-full bg-gray-200" />
                      <View>
                        <View className="h-3 w-28 bg-gray-200 rounded mb-2" />
                        <View className="h-2 w-16 bg-gray-100 rounded" />
                      </View>
                    </View>

                    <ActivityIndicator size="small" color="#9CA3AF" />
                  </View>
                ))
              ) : filteredTargets.length > 0 ? (
                filteredTargets.map((item) => {
                  const key = `${item.__type}-${item.id}`;
                  const isSelected = selectedTargets.includes(key);

                  return (
                    <Pressable
                      key={key}
                      onPress={() => toggleTarget(item)}
                      className={`w-full p-3 rounded-xl flex-row justify-between items-center mb-2 border ${
                        isSelected
                          ? "bg-green-50 border-green-500"
                          : "bg-white border-gray-100"
                      }`}
                    >
                      <View className="flex-row items-center gap-3 flex-1">
                        {item.image ? (
                          <Image
                            source={{ uri: getUrl(item.image) }}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <View
                            className="w-10 h-10 rounded-full items-center justify-center"
                            style={{ backgroundColor: getColor(item.name) }}
                          >
                            <Text className="font-bold text-white">
                              {getInitial(item.name)}
                            </Text>
                          </View>
                        )}

                        <View className="flex-1">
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
                          <Check size={17} color="#FFFFFF" />
                        </View>
                      ) : (
                        <View className="w-7 h-7 rounded-full border-2 border-gray-300" />
                      )}
                    </Pressable>
                  );
                })
              ) : (
                <Text className="text-center text-gray-500 py-6">
                  No users or groups found
                </Text>
              )}
            </ScrollView>
          </View>

          {/* FORWARD BUTTON */}
          <Pressable
            onPress={handleSend}
            disabled={
              loading ||
              reelLoading ||
              selectedTargets.length === 0
            }
            className={`py-3 mt-4 rounded-xl items-center justify-center ${
              loading ||
              reelLoading ||
              selectedTargets.length === 0
                ? "bg-gray-400"
                : "bg-blue-600"
            }`}
          >
            {loading ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator color="#FFFFFF" />
                <Text className="text-white font-semibold">
                  Forwarding...
                </Text>
              </View>
            ) : (
              <Text className="text-white font-semibold">
                Forward ({selectedTargets.length})
              </Text>
            )}
          </Pressable>

          {/* =====================================================
              REEL REVIEW OVERLAY
          ===================================================== */}

          {showReelReview && (
            <View className="absolute inset-0 z-20 bg-white rounded-2xl">
              {/* REVIEW HEADER */}
              <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
                <View>
                  <Text className="font-bold text-base text-gray-900">
                    Review your Reel
                  </Text>

                  <Text className="text-xs text-gray-500 mt-0.5">
                    Add descriptions before sharing
                  </Text>
                </View>

                <Pressable
                  onPress={handleCloseReelReview}
                  disabled={reelLoading}
                  className="w-9 h-9 rounded-full items-center justify-center bg-gray-100"
                >
                  <X size={19} color="#374151" />
                </Pressable>
              </View>

              {/* REVIEW CONTENT */}
              <ScrollView
                className="flex-1"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 16 }}
              >
                {/* MEDIA SELECTOR */}
                {reelMediaMessages.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8, marginBottom: 16 }}
                  >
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
                          {message.type === "image" ? (
                            <Image
                              source={{ uri: url }}
                              className="w-full h-full"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="flex-1 bg-black items-center justify-center">
                              {url && <VideoPreview uri={url} />}

                              <View className="absolute inset-0 items-center justify-center bg-black/20">
                                <Play
                                  size={17}
                                  color="#FFFFFF"
                                  fill="#FFFFFF"
                                />
                              </View>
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
                  </ScrollView>
                )}

                {/* ACTIVE MEDIA */}
                {activeMedia && (
                  <>
                    <View className="w-full h-[380px] rounded-2xl overflow-hidden bg-black items-center justify-center relative">
                      {activeMedia.type === "image" ? (
                        <Image
                          source={{
                            uri: getMessageMediaUrl(activeMedia),
                          }}
                          className="w-full h-full"
                          resizeMode="contain"
                        />
                      ) : (
                        <VideoPreview
                          uri={getMessageMediaUrl(activeMedia)}
                          controls
                        />
                      )}

                      <View className="absolute top-3 left-3 px-2 py-1 rounded-full bg-black/60 flex-row items-center gap-1">
                        {activeMedia.type === "image" ? (
                          <ImageIcon size={12} color="#FFFFFF" />
                        ) : (
                          <Play size={12} color="#FFFFFF" />
                        )}

                        <Text className="text-white text-[10px] uppercase font-bold">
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

                {/* TEXT-ONLY MESSAGE */}
                {reelMediaMessages.length === 0 && (
                  <View className="rounded-2xl bg-gray-50 border border-gray-200 p-4">
                    <View className="w-12 h-12 rounded-full bg-purple-600 items-center justify-center mx-auto mb-3">
                      <Text className="text-white font-bold">T</Text>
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
                    <View className="flex-1 min-w-0 border border-gray-300 rounded-2xl bg-gray-50 px-3 py-2">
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
                        placeholderTextColor="#9CA3AF"
                        maxLength={700}
                        multiline
                        textAlignVertical="top"
                        className="w-full min-h-[55px] text-sm text-gray-800"
                      />

                      <Text className="text-[10px] text-gray-400 text-right">
                        {(reelDescriptions[activeMedia.id] || "").length}
                        /700
                      </Text>
                    </View>

                    <Pressable
                      onPress={handleAddToReel}
                      disabled={reelLoading}
                      className="w-11 h-11 rounded-full bg-pink-600 items-center justify-center"
                    >
                      {reelLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Send
                          size={18}
                          color="#FFFFFF"
                          fill="#FFFFFF"
                        />
                      )}
                    </Pressable>
                  </View>
                )}

                {/* TEXT-ONLY SEND */}
                {!activeMedia && (
                  <View className="flex-row justify-end">
                    <Pressable
                      onPress={handleAddToReel}
                      disabled={reelLoading}
                      className="w-11 h-11 rounded-full bg-pink-600 items-center justify-center"
                    >
                      {reelLoading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Send
                          size={18}
                          color="#FFFFFF"
                          fill="#FFFFFF"
                        />
                      )}
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
