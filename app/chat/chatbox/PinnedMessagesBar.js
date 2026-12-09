
import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import {
  Pin,
  X,
  Image as ImageIcon,
  Video,
  Music,
  FileText,
} from "lucide-react-native";
import api from "../../Api/axios";

export function PinnedMessagesBar({
  messages = [],
  onSelect,
  setMessages,
  authUser,
}) {
  const [showModal, setShowModal] = useState(false);
  const [showPinDuration, setShowPinDuration] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [loadingPinId, setLoadingPinId] = useState(null);
  const [, setExpiryTick] = useState(0);

  const pinned = useMemo(() => {
    if (!Array.isArray(messages)) return [];

    const now = Date.now();

    return messages.filter((message) => {
      if (!message?.is_pinned) return false;

      if (message.pin_expires_at) {
        const expiry = new Date(
          message.pin_expires_at
        ).getTime();

        if (
          Number.isFinite(expiry) &&
          expiry <= now
        ) {
          return false;
        }
      }

      return true;
    });
  }, [messages]);

  const lastPinned =
    pinned.length > 0
      ? pinned[pinned.length - 1]
      : null;

  const canUnpinLastPinned =
    !!lastPinned &&
    Number(lastPinned.sender_id) ===
      Number(authUser?.id);

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  const truncateText = (text, max = 20) => {
    if (!text) return "";

    const value = String(text);

    return value.length > max
      ? value.slice(0, max) + "..."
      : value;
  };

  const formatDuration = (seconds) => {
    const sec = Number(seconds);

    if (!Number.isFinite(sec) || sec <= 0) {
      return "0:00";
    }

    const hours = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = Math.floor(sec % 60);

    if (hours > 0) {
      return `${hours}:${String(mins).padStart(
        2,
        "0"
      )}:${String(secs).padStart(2, "0")}`;
    }

    return `${mins}:${String(secs).padStart(
      2,
      "0"
    )}`;
  };

  const getMediaType = (file, fallbackMessage = null) => {
    if (!file && !fallbackMessage) return null;

    const type = String(
      file?.type ||
        fallbackMessage?.type ||
        file?.mime_type ||
        fallbackMessage?.mime_type ||
        ""
    ).toLowerCase();

    if (
      type === "image" ||
      type.startsWith("image/")
    ) {
      return "image";
    }

    if (
      type === "video" ||
      type === "video_message" ||
      type.startsWith("video/")
    ) {
      return "video";
    }

    if (
      type === "audio" ||
      type === "voice" ||
      type === "voice_note" ||
      type.startsWith("audio/")
    ) {
      return "audio";
    }

    if (
      type === "file" ||
      type === "document" ||
      type === "pdf" ||
      type === "application/pdf" ||
      type.startsWith("application/")
    ) {
      return "document";
    }

    const fileName =
      file?.file_name ||
      file?.name ||
      fallbackMessage?.file_name ||
      "";

    const extension = String(fileName)
      .split(".")
      .pop()
      ?.toLowerCase();

    if (
      [
        "jpg",
        "jpeg",
        "png",
        "gif",
        "webp",
        "bmp",
        "svg",
      ].includes(extension)
    ) {
      return "image";
    }

    if (
      [
        "mp4",
        "webm",
        "mov",
        "avi",
        "mkv",
        "m4v",
      ].includes(extension)
    ) {
      return "video";
    }

    if (
      [
        "mp3",
        "wav",
        "ogg",
        "m4a",
        "aac",
        "flac",
      ].includes(extension)
    ) {
      return "audio";
    }

    if (fileName) return "document";

    return null;
  };

  const getMessageFiles = (msg) => {
    if (!msg) return [];

    if (
      Array.isArray(msg.files) &&
      msg.files.length > 0
    ) {
      return msg.files;
    }

    if (
      msg.file ||
      msg.file_url ||
      msg.file_name
    ) {
      return [msg];
    }

    return [];
  };

  const getFileName = (file, msg = null) => {
    return (
      file?.file_name ||
      file?.name ||
      file?.original_name ||
      file?.filename ||
      msg?.file_name ||
      msg?.name ||
      msg?.original_name ||
      ""
    );
  };

  const getStoredDuration = (file, msg = null) => {
    const value =
      file?.duration ??
      file?.media_duration ??
      file?.audio_duration ??
      file?.video_duration ??
      msg?.duration ??
      msg?.media_duration ??
      msg?.audio_duration ??
      msg?.video_duration ??
      null;

    const duration = Number(value);

    return Number.isFinite(duration) && duration > 0
      ? duration
      : 0;
  };

  const getMediaSummary = (msg) => {
    const files = getMessageFiles(msg);

    if (!files.length) return null;

    const summary = {
      total: files.length,
      images: 0,
      videos: 0,
      audios: 0,
      documents: 0,
    };

    files.forEach((file) => {
      const type = getMediaType(file, msg);

      if (type === "image") summary.images++;
      if (type === "video") summary.videos++;
      if (type === "audio") summary.audios++;
      if (type === "document") summary.documents++;
    });

    return summary;
  };

  const getPinExpiryText = (expiresAt) => {
    if (!expiresAt) return "";

    const expiry = new Date(expiresAt);

    if (Number.isNaN(expiry.getTime())) return "";

    const diff = expiry.getTime() - Date.now();

    if (diff <= 0) return "Expired";

    const hours = Math.ceil(diff / (1000 * 60 * 60));

    if (hours < 24) {
      return `${hours}h left`;
    }

    const days = Math.ceil(hours / 24);

    return `${days}d left`;
  };

  // --------------------------------------------------
  // PIN PREVIEW
  // --------------------------------------------------

  const getPinPreview = (msg) => {
    if (!msg) return "";

    const files = getMessageFiles(msg);
    const summary = getMediaSummary(msg);

    if (!files.length) {
      return truncateText(msg.message);
    }

    if (summary.images > 1) {
      return `📷 ${summary.images} Images`;
    }

    if (summary.videos > 1) {
      return `🎥 ${summary.videos} Videos`;
    }

    if (summary.audios > 1) {
      return `🎵 ${summary.audios} Audios`;
    }

    if (summary.documents > 1) {
      return `📎 ${summary.documents} Documents`;
    }

    if (summary.total > 1) {
      const parts = [];

      if (summary.images) {
        parts.push(`📷 ${summary.images} Images`);
      }

      if (summary.videos) {
        parts.push(`🎥 ${summary.videos} Videos`);
      }

      if (summary.audios) {
        parts.push(`🎵 ${summary.audios} Audios`);
      }

      if (summary.documents) {
        parts.push(`📎 ${summary.documents} Documents`);
      }

      return parts.join(" • ");
    }

    const file = files[0];
    const mediaType = getMediaType(file, msg);

    if (mediaType === "image") return "📷 Image";

    if (mediaType === "video") {
      const duration = getStoredDuration(file, msg);

      return duration > 0
        ? `🎥 Video • ${formatDuration(duration)}`
        : "🎥 Video";
    }

    if (mediaType === "audio") {
      const type = String(
        file?.type || msg.type || ""
      ).toLowerCase();

      const isVoice =
        type === "voice" || type === "voice_note";

      const duration = getStoredDuration(file, msg);

      const label = isVoice
        ? "🎙 Voice note"
        : "🎵 Audio";

      return duration > 0
        ? `${label} • ${formatDuration(duration)}`
        : label;
    }

    if (mediaType === "document") {
      return `📎 ${truncateText(
        getFileName(file, msg) || "Document"
      )}`;
    }

    return truncateText(
      getFileName(file, msg) || msg.message
    );
  };

  // --------------------------------------------------
  // PIN / UNPIN
  // --------------------------------------------------

  const handlePin = async (msg, days = 7) => {
    if (!msg?.id || loadingPinId !== null) {
      return false;
    }

    const messageId = msg.id;

    setLoadingPinId(messageId);

    try {
      // UNPIN
      if (msg.is_pinned) {
        await api.delete("/api/messages/pin", {
          data: {
            message_id: messageId,
          },
        });

        setMessages((prev) =>
          prev.map((message) =>
            Number(message.id) === Number(messageId)
              ? {
                  ...message,
                  is_pinned: false,
                  pin_expires_at: null,
                }
              : message
          )
        );

        return true;
      }

      // PIN
      const res = await api.put(
        "/api/messages/pin",
        {
          message_id: messageId,
          days: Number(days),
        }
      );

      const updatedMessage = res?.data?.data;

      setMessages((prev) =>
        prev.map((message) =>
          Number(message.id) === Number(messageId)
            ? {
                ...message,
                ...(updatedMessage || {}),
                is_pinned: true,
                pin_expires_at:
                  updatedMessage?.pin_expires_at || null,
              }
            : message
        )
      );

      return true;
    } catch (error) {
      console.error(
        "Pin/unpin error:",
        error?.response?.data || error
      );

      return false;
    } finally {
      setLoadingPinId(null);
    }
  };

  const confirmPin = async (days) => {
    if (!selectedMessage || loadingPinId !== null) {
      return;
    }

    const success = await handlePin(
      selectedMessage,
      days
    );

    if (success) {
      setShowPinDuration(false);
      setSelectedMessage(null);
    }
  };

  const openPinDuration = (message) => {
    if (!message?.id || loadingPinId !== null) {
      return;
    }

    if (message.is_pinned) {
      handlePin(message);
      return;
    }

    setSelectedMessage(message);
    setShowPinDuration(true);
  };

  const isLoading = (messageId) =>
    loadingPinId !== null &&
    Number(loadingPinId) === Number(messageId);

  // --------------------------------------------------
  // EXPIRY TIMER
  // --------------------------------------------------

  useEffect(() => {
    if (!pinned.length) return;

    const interval = setInterval(() => {
      setExpiryTick((value) => value + 1);
    }, 60000);

    return () => clearInterval(interval);
  }, [pinned.length]);

  // --------------------------------------------------
  // REMOVE EXPIRED PINS FROM LOCAL STATE
  // --------------------------------------------------

  useEffect(() => {
    if (!Array.isArray(messages)) return;

    const now = Date.now();

    const hasExpired = messages.some((message) => {
      if (
        !message?.is_pinned ||
        !message.pin_expires_at
      ) {
        return false;
      }

      const expiry = new Date(
        message.pin_expires_at
      ).getTime();

      return Number.isFinite(expiry) && expiry <= now;
    });

    if (!hasExpired) return;

    setMessages((prev) =>
      prev.map((message) => {
        if (
          !message?.is_pinned ||
          !message.pin_expires_at
        ) {
          return message;
        }

        const expiry = new Date(
          message.pin_expires_at
        ).getTime();

        if (
          Number.isFinite(expiry) &&
          expiry <= Date.now()
        ) {
          return {
            ...message,
            is_pinned: false,
            pin_expires_at: null,
          };
        }

        return message;
      })
    );
  }, [messages, setMessages]);

  if (!pinned.length) return null;

  // --------------------------------------------------
  // MEDIA ICON
  // --------------------------------------------------

  const renderMediaIcon = (type, size = 20) => {
    switch (type) {
      case "image":
        return (
          <ImageIcon size={size} color="#60a5fa" />
        );

      case "video":
        return (
          <Video size={size} color="#c084fc" />
        );

      case "audio":
        return (
          <Music size={size} color="#4ade80" />
        );

      default:
        return (
          <FileText size={size} color="#fb923c" />
        );
    }
  };

  // --------------------------------------------------
  // CLOSE MODALS
  // --------------------------------------------------

  const closeListModal = () => {
    if (loadingPinId !== null) return;
    setShowModal(false);
  };

  const closeDurationModal = () => {
    if (loadingPinId !== null) return;

    setShowPinDuration(false);
    setSelectedMessage(null);
  };

  return (
    <>
      {/* PINNED BAR */}
      <Pressable
        disabled={loadingPinId !== null}
        onPress={() => {
          if (pinned.length === 1) {
            onSelect?.(lastPinned);
          } else {
            setShowModal(true);
          }
        }}
        className="w-full flex-row items-center justify-between bg-yellow-50 border-b-2 border-blue-800 px-3 py-2"
      >
        <View className="flex-row items-center flex-1 min-w-0">
          <Text className="mr-2 text-sm">📌</Text>

          <Text className="text-xs text-gray-900 mr-2">
            {getPinExpiryText(
              lastPinned?.pin_expires_at
            )}
          </Text>

          <Text
            className="text-xs text-gray-900 flex-1"
            numberOfLines={1}
          >
            {getPinPreview(lastPinned)}
          </Text>

          {pinned.length > 1 && (
            <Text className="text-blue-600 text-xs ml-2">
              +{pinned.length - 1}
            </Text>
          )}
        </View>

        {pinned.length === 1 &&
          canUnpinLastPinned && (
            <Pressable
              disabled={isLoading(lastPinned?.id)}
              onPress={() => handlePin(lastPinned)}
              className="ml-2 min-w-16 h-7 px-3 rounded bg-gray-900 items-center justify-center"
            >
              {isLoading(lastPinned?.id) ? (
                <ActivityIndicator
                  size="small"
                  color="#ffffff"
                />
              ) : (
                <Text className="text-white text-xs">
                  Unpin
                </Text>
              )}
            </Pressable>
          )}
      </Pressable>

      {/* MULTIPLE PINNED MESSAGES */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeListModal}
      >
        <View className="flex-1 bg-black/80 justify-center items-center p-4">
          <Pressable
            className="absolute inset-0"
            onPress={closeListModal}
          />

          <View className="w-full max-w-lg max-h-[80%] rounded-2xl bg-black border border-white/10 overflow-hidden">
            {/* HEADER */}
            <View className="flex-row items-center justify-between px-5 py-4 border-b border-white/10">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-full bg-white/10 items-center justify-center">
                  <Pin size={19} color="#facc15" />
                </View>

                <View>
                  <Text className="text-white font-bold text-base">
                    Pinned Messages
                  </Text>

                  <Text className="text-gray-400 text-xs">
                    {pinned.length} pinned{" "}
                    {pinned.length === 1
                      ? "message"
                      : "messages"}
                  </Text>
                </View>
              </View>

              <Pressable
                disabled={loadingPinId !== null}
                onPress={closeListModal}
                className="w-9 h-9 rounded-full bg-white/10 items-center justify-center"
              >
                <X size={18} color="#ffffff" />
              </Pressable>
            </View>

            {/* LIST */}
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ padding: 12 }}
              showsVerticalScrollIndicator={false}
            >
              {pinned.map((msg) => {
                const files = getMessageFiles(msg);
                const summary = getMediaSummary(msg);
                const mediaType = getMediaType(
                  files[0],
                  msg
                );

                const duration = getStoredDuration(
                  files[0],
                  msg
                );

                const messageLoading = isLoading(msg.id);

                return (
                  <View
                    key={msg.id}
                    className="flex-row items-center gap-3 p-3 mb-2 rounded-xl bg-white/5 border border-white/10"
                  >
                    {/* MESSAGE CONTENT */}
                    <Pressable
                      disabled={loadingPinId !== null}
                      onPress={() => {
                        onSelect?.(msg);
                        setShowModal(false);
                      }}
                      className="flex-row items-center gap-3 flex-1"
                    >
                      <View className="w-11 h-11 rounded-xl bg-white/10 items-center justify-center">
                        {renderMediaIcon(mediaType)}
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-white text-sm font-medium"
                          numberOfLines={2}
                        >
                          {getPinPreview(msg)}
                        </Text>

                        {summary && summary.total > 1 && (
                          <View className="flex-row flex-wrap gap-2 mt-1">
                            <Text className="text-gray-400 text-xs">
                              {summary.total} files
                            </Text>

                            {summary.images > 0 && (
                              <Text className="text-gray-400 text-xs">
                                📷 {summary.images}
                              </Text>
                            )}

                            {summary.videos > 0 && (
                              <Text className="text-gray-400 text-xs">
                                🎥 {summary.videos}
                              </Text>
                            )}

                            {summary.audios > 0 && (
                              <Text className="text-gray-400 text-xs">
                                🎵 {summary.audios}
                              </Text>
                            )}

                            {summary.documents > 0 && (
                              <Text className="text-gray-400 text-xs">
                                📎 {summary.documents}
                              </Text>
                            )}
                          </View>
                        )}

                        {(mediaType === "video" ||
                          mediaType === "audio") &&
                          summary?.total <= 1 &&
                          duration > 0 && (
                            <Text className="text-gray-400 text-xs mt-1">
                              {formatDuration(duration)}
                            </Text>
                          )}

                        <Text className="text-gray-500 text-[10px] mt-1">
                          {getPinExpiryText(
                            msg.pin_expires_at
                          )}
                        </Text>
                      </View>
                    </Pressable>

                    {/* UNPIN */}
                    <Pressable
                      disabled={loadingPinId !== null}
                      onPress={async () => {
                        const success = await handlePin(msg);

                        if (success) {
                          setShowModal(false);
                        }
                      }}
                      className="min-w-16 h-8 px-2 rounded bg-gray-800 items-center justify-center"
                    >
                      {messageLoading ? (
                        <ActivityIndicator
                          size="small"
                          color="#ffffff"
                        />
                      ) : (
                        <Text className="text-white text-xs">
                          Unpin
                        </Text>
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* PIN DURATION MODAL */}
      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeDurationModal}
      >
        <View className="flex-1 bg-black/80 justify-center items-center p-4">
          <Pressable
            className="absolute inset-0"
            onPress={closeDurationModal}
            disabled={loadingPinId !== null}
          />

          <View className="w-full max-w-sm rounded-2xl bg-black border border-white/10 overflow-hidden">
            {/* HEADER */}
            <View className="px-5 py-4 border-b border-white/10 flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-full bg-yellow-400/10 items-center justify-center">
                  <Pin size={18} color="#facc15" />
                </View>

                <View className="flex-1">
                  <Text className="text-white font-bold text-lg">
                    Pin message
                  </Text>

                  <Text className="text-gray-400 text-xs">
                    Choose how long this message stays pinned
                  </Text>
                </View>
              </View>

              <Pressable
                disabled={loadingPinId !== null}
                onPress={closeDurationModal}
                className="w-8 h-8 rounded-full bg-white/10 items-center justify-center"
              >
                <X size={17} color="#ffffff" />
              </Pressable>
            </View>

            {/* DURATION OPTIONS */}
            <View className="p-4">
              {[7, 14, 30].map((days) => (
                <Pressable
                  key={days}
                  disabled={loadingPinId !== null}
                  onPress={() => confirmPin(days)}
                  className="w-full p-4 mb-2 rounded-xl bg-white/5 border border-white/10 active:bg-white/10"
                >
                  <Text className="text-white font-semibold">
                    {days} days
                  </Text>

                  <Text className="text-gray-400 text-xs mt-1">
                    Keep this message pinned for{" "}
                    {days === 7
                      ? "one week"
                      : days === 14
                      ? "two weeks"
                      : "one month"}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* CANCEL */}
            <View className="px-4 pb-4">
              <Pressable
                disabled={loadingPinId !== null}
                onPress={closeDurationModal}
                className="w-full py-3 rounded-xl bg-white/5 items-center"
              >
                <Text className="text-gray-400 text-sm">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
