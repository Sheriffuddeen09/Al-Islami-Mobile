
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import {
  Pin,
  X,
  Image as ImageIcon,
  Video,
} from "lucide-react-native";
import api from "../../Api/axios";

export function PinnedCommunityBar({
  communityMessages,
  onSelect,
  setMessages,
  isAdmin,
}) {
  const safeMessages = Array.isArray(communityMessages)
    ? communityMessages
    : [];

  const [showModal, setShowModal] = useState(false);
  const [loadingPinId, setLoadingPinId] = useState(null);

  const pinned = safeMessages
    .filter((m) => m?.is_pinned)
    .sort((a, b) => Number(b.id) - Number(a.id));

  const lastPinned = pinned[0];

  const truncateText = (text, max = 20) => {
    if (!text) return "";

    const value = String(text);

    return value.length > max
      ? value.slice(0, max) + "..."
      : value;
  };

  const getMessageType = (msg) => {
    if (!msg) return null;

    const type = String(msg.type || "").toLowerCase();

    if (type === "image") return "image";

    if (type === "video" || type === "video_message") {
      return "video";
    }

    if (type === "text") return "text";

    return null;
  };

  const getApprovedText = (msg) => {
    if (!msg) return "";

    if (
      Array.isArray(msg.approvals) &&
      msg.approvals.length > 0
    ) {
      const latestApproval =
        msg.approvals[msg.approvals.length - 1];

      return latestApproval?.admin_response || msg.message || "";
    }

    return msg.message || "";
  };

  const formatDuration = (seconds) => {
    if (!seconds || !Number.isFinite(Number(seconds))) {
      return "0:00";
    }

    const totalSeconds = Math.floor(Number(seconds));
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;

    return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
  };

  const getPinnedPreview = (msg) => {
    const type = getMessageType(msg);

    if (type === "image") {
      return (
        <View className="flex-row items-center gap-2">
          <ImageIcon size={17} color="#2563eb" />
          <Text className="text-sm text-gray-800">Image</Text>
        </View>
      );
    }

    if (type === "video") {
      return (
        <View className="flex-row items-center gap-2">
          <View className="w-12 h-10 rounded-lg bg-gray-300 items-center justify-center">
            <Video size={19} color="#2563eb" />
          </View>

          <View>
            <Text className="text-sm text-gray-800">Video</Text>
            {msg.duration ? (
              <Text className="text-xs text-gray-500">
                {formatDuration(msg.duration)}
              </Text>
            ) : null}
          </View>
        </View>
      );
    }

    return (
      <Text className="text-sm text-gray-800">
        {truncateText(getApprovedText(msg), 175)}
      </Text>
    );
  };

  const getTopBarPreview = (msg) => {
    if (!msg) return "";

    const type = getMessageType(msg);

    if (type === "image") return "📷 Image";

    if (type === "video") return "🎥 Video";

    return getApprovedText(msg);
  };

  const handlePin = async (msg) => {
    if (!msg || loadingPinId !== null) return false;

    setLoadingPinId(msg.id);

    try {
      await api.delete("/api/community/messages/pin", {
        data: {
          message_id: msg.id,
        },
      });

      setMessages?.((prev) =>
        Array.isArray(prev)
          ? prev.map((m) =>
              Number(m.id) === Number(msg.id)
                ? {
                    ...m,
                    is_pinned: false,
                    pin_expires_at: null,
                  }
                : m
            )
          : prev
      );

      return true;
    } catch (err) {
      console.error("Community unpin error:", err);
      return false;
    } finally {
      setLoadingPinId(null);
    }
  };

  const handleBarClick = () => {
    if (!lastPinned) return;

    if (pinned.length === 1) {
      onSelect?.(lastPinned);
      return;
    }

    setShowModal(true);
  };

  if (!pinned.length) return null;

  return (
    <>
      {/* TOP PIN BAR */}
      <Pressable
        onPress={handleBarClick}
        className="bg-yellow-50 border-b-2 border-blue-800 px-3 py-2"
      >
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1">
            <Pin
              size={15}
              color="#1d4ed8"
              fill="#1d4ed8"
            />

            <Text
              numberOfLines={1}
              className="text-xs font-semibold text-black flex-1"
            >
              {truncateText(getTopBarPreview(lastPinned), 75)}
            </Text>

            {pinned.length > 1 && (
              <Text className="text-blue-600 text-xs font-semibold">
                +{pinned.length - 1}
              </Text>
            )}
          </View>

          {isAdmin && pinned.length === 1 && (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                handlePin(lastPinned);
              }}
              disabled={loadingPinId === lastPinned.id}
              className="bg-gray-700 px-3 py-1.5 rounded"
            >
              {loadingPinId === lastPinned.id ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text className="text-white text-xs font-semibold">
                  Unpin
                </Text>
              )}
            </Pressable>
          )}
        </View>
      </Pressable>

      {/* MULTIPLE PINNED MESSAGES */}
      <Modal
        visible={showModal && pinned.length > 1}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (loadingPinId === null) {
            setShowModal(false);
          }
        }}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-4">
          <Pressable
            className="absolute inset-0"
            disabled={loadingPinId !== null}
            onPress={() => setShowModal(false)}
          />

          <View className="bg-white w-full max-w-lg max-h-[70%] rounded-xl overflow-hidden">
            {/* HEADER */}
            <View className="flex-row items-center justify-between px-4 py-3 border-b border-gray-200">
              <View className="flex-row items-center gap-2">
                <Pin
                  size={19}
                  color="#1d4ed8"
                  fill="#1d4ed8"
                />

                <Text className="font-bold text-base text-black">
                  Pinned Messages
                </Text>

                <Text className="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-600">
                  {pinned.length}
                </Text>
              </View>

              <Pressable
                disabled={loadingPinId !== null}
                onPress={() => setShowModal(false)}
                className="p-1"
              >
                <X size={21} color="#333" />
              </Pressable>
            </View>

            {/* PINNED LIST */}
            <ScrollView
              className="p-3"
              contentContainerStyle={{ paddingBottom: 12 }}
            >
              {pinned.map((msg) => {
                const isLoading = loadingPinId === msg.id;

                return (
                  <View
                    key={msg.id}
                    className="flex-row items-center gap-3 bg-gray-100 p-3 mb-2 rounded-lg"
                  >
                    <Pressable
                      disabled={loadingPinId !== null}
                      onPress={() => {
                        onSelect?.(msg);
                        setShowModal(false);
                      }}
                      className="flex-1"
                    >
                      {getPinnedPreview(msg)}
                    </Pressable>

                    {isAdmin && (
                      <Pressable
                        disabled={loadingPinId !== null}
                        onPress={async () => {
                          const success = await handlePin(msg);

                          if (success) {
                            setShowModal(false);
                          }
                        }}
                        className="min-w-[62px] h-8 items-center justify-center bg-red-500 rounded-md px-2"
                      >
                        {isLoading ? (
                          <ActivityIndicator
                            size="small"
                            color="#fff"
                          />
                        ) : (
                          <Text className="text-white text-xs font-semibold">
                            Unpin
                          </Text>
                        )}
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}
