
import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";

import { useAuth } from "../../layout/AuthProvider";
import DeleteModal from "../chatcomponent/DeleteModal";
import EditModal from "../chatcomponent/EditModal";
import { ReportModal } from "../chatcomponent/ReportModal";
import { ForwardModalLargeScreen } from "../chatcomponent/ForwardModalLargeScreen";

import api from "../../Api/axios";
import Toast from "react-native-toast-message";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import {
  X,
  Copy,
  Download,
  Pencil,
  Trash2,
  Forward,
  Pin,
  PinOff,
  Flag,
  MoreHorizontal,
  ChevronLeft,
  Search,
  Loader2,
} from "lucide-react-native";

export default function MessageComponent({
  showMenu,
  showMore,
  setShowMore,
  togglePin,
  msg,
  setMessages,
  activeChat,
  selectedMessages,
  openChat,
  setSelectedMessages,
  chats,
  setChats,
  setActiveChat,
  searchMode,
  searchQuery,
  setSearchMode,
  forwardMessage,
  messages,
  loadingChats,
  handleSendMeeting,
  setSearchQuery,
  setForwardMessage,
  menuPosition,
  activeMenuId,
  setActiveMenuId,
  setMenuPosition,
  messagesCacheRef,
  setMessagesMap,
  setShowList,
  setMobileView,
  isLargeScreen,
}) {
  const { user } = useAuth();

  const isMine = Number(msg.sender_id) === Number(user?.id);
  const status = (msg.status || "").toLowerCase().trim();

  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);

  const [showPinDuration, setShowPinDuration] = useState(false);
  const [pinningMessage, setPinningMessage] = useState(null);

  const [openDelete, setOpenDelete] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);
  const [reportMessage, setReportMessage] = useState(false);

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const [localToast, setLocalToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    Toast.show({
      type: type === "error" ? "error" : "success",
      text1: message,
      visibilityTime: 3000,
    });
  }, []);

  useEffect(() => {
    let mounted = true;

    const fetchGroups = async () => {
      try {
        setLoadingGroups(true);

        const res = await api.get("/api/groups");

        if (mounted) {
          setGroups(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.log("Fetch groups error:", err);
      } finally {
        if (mounted) setLoadingGroups(false);
      }
    };

    fetchGroups();

    return () => {
      mounted = false;
    };
  }, []);

  const openPinDuration = (message) => {
    if (message.is_pinned) {
      togglePin(message);
      setActiveMenuId(null);
      return;
    }

    setPinningMessage(message);
    setShowPinDuration(true);
    setActiveMenuId(null);
  };

  const confirmPin = async (days) => {
    if (!pinningMessage || pinLoading) return;

    setPinLoading(true);

    try {
      await api.put("/api/messages/pin", {
        message_id: pinningMessage.id,
        days,
      });

      setMessages((prev) =>
        prev.map((m) =>
          Number(m.id) === Number(pinningMessage.id)
            ? {
                ...m,
                is_pinned: true,
                pin_expires_at: new Date(
                  Date.now() + days * 24 * 60 * 60 * 1000
                ).toISOString(),
              }
            : m
        )
      );

      setShowPinDuration(false);
      setPinningMessage(null);

      showToast("Message pinned");
    } catch (err) {
      console.error("Pin error:", err);
      showToast(
        err.response?.data?.message || "Unable to pin message",
        "error"
      );
    } finally {
      setPinLoading(false);
    }
  };

  // ---------------- COPY ----------------

  const handleCopy = async () => {
    try {
      await Clipboard.setStringAsync(msg.message || "");

      setCopied(true);
      showToast("Message copied");

      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      showToast("Failed to copy message", "error");
    }
  };

  const getMediaUrl = (message) => {
    if (message?.files?.length > 0) {
      return (
        message.files[0]?.file_url ||
        message.files[0]?.url ||
        null
      );
    }

    if (message?.file) {
      if (message.file.startsWith("http")) {
        return message.file;
      }

      const baseURL = (api.defaults.baseURL || "").replace(/\/api\/?$/, "");

      return `${baseURL}/storage/${message.file}`;
    }

    return null;
  };

  const handleCopyMediaLink = async () => {
    try {
      const url = getMediaUrl(msg);

      if (!url) {
        showToast("No media link found", "error");
        return;
      }

      await Clipboard.setStringAsync(url);
      showToast("Link copied");
    } catch (err) {
      showToast("Failed to copy link", "error");
    } finally {
      setActiveMenuId(null);
    }
  };

  // ---------------- DOWNLOAD ----------------

  const handleDownload = async (type, message = msg) => {
    try {
      const baseURL = (api.defaults.baseURL || "").replace(/\/$/, "");

      const token = await (async () => {
        const AsyncStorage = require("@react-native-async-storage/async-storage").default;
        return AsyncStorage.getItem("token");
      })();

      const url = `${baseURL}/api/messages/download/${type}/${message.id}`;

      const extMap = {
        video: "mp4",
        image: "jpg",
        audio: "mp3",
        document: "pdf",
      };

      const filename = `${message.id}.${extMap[type] || "bin"}`;

      const directory =
        FileSystem.cacheDirectory || FileSystem.documentDirectory;

      if (!directory) {
        throw new Error("Download directory is unavailable");
      }

      const destination = `${directory}${filename}`;

      const result = await FileSystem.downloadAsync(url, destination, {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      });

      if (result.status < 200 || result.status >= 300) {
        throw new Error("Download failed");
      }

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType:
            type === "image"
              ? "image/jpeg"
              : type === "video"
              ? "video/mp4"
              : type === "audio"
              ? "audio/mpeg"
              : "application/pdf",
          dialogTitle: `Save or share ${type}`,
        });
      } else {
        showToast("File downloaded to app storage");
      }
    } catch (err) {
      console.error("Download error:", err);
      showToast(`Failed to download ${type}`, "error");
    } finally {
      setActiveMenuId(null);
    }
  };

  // ---------------- FORWARD ----------------

  const forwardMessages = async (messageIds, receiverTargets) => {
    try {
      setLoading(true);

      const targetsArray = Array.isArray(receiverTargets)
        ? receiverTargets
        : [];

      const payload = {
        message_ids: messageIds,
        targets: targetsArray.map((target) => {
          if (typeof target === "object" && target !== null) {
            return {
              id: Number(target.id),
              type: target.type || target.__type || "user",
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
        "/api/messages/forward-multiple",
        payload
      );

      const chatId = res.data?.chat_id;

      if (!chatId) {
        throw new Error("No chat_id returned");
      }

      const chatsRes = await api.get("/api/chats");

      const allChats = Array.isArray(chatsRes.data)
        ? chatsRes.data
        : [];

      setChats(allChats);

      const targetChat = allChats.find(
        (chat) => Number(chat.id) === Number(chatId)
      );

      if (!targetChat) {
        throw new Error("Target chat not found");
      }

      if (messagesCacheRef?.current) {
        delete messagesCacheRef.current[chatId];
      }

      setMessagesMap?.((prev) => {
        const updated = { ...prev };
        delete updated[chatId];
        return updated;
      });

      setForwardMessage({
        open: false,
        messages: [],
      });

      setSelectedMessages([]);

      await openChat(targetChat, true, true);

      showToast("Messages forwarded");
    } catch (err) {
      console.error(
        "Forward error:",
        err.response?.data || err
      );

      showToast("Failed to forward messages", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePop = () => {
    setActiveMenuId(null);
    setOpenDelete(true);
  };

  // ---------------- ACTIONS ----------------

  const actions = [
    {
      label: copied ? "Copied" : "Copy Text",
      icon: Copy,
      show:
        msg.type === "text" ||
        (["image", "video", "audio", "file"].includes(msg.type) &&
          !!msg.message),
      onPress: handleCopy,
    },
    {
      label: "Copy Link",
      icon: Copy,
      show: ["image", "video", "audio", "file"].includes(msg.type),
      onPress: handleCopyMediaLink,
    },
    {
      label: "Download Image",
      icon: Download,
      show: msg.type === "image" && !isMine,
      onPress: () => handleDownload("image", msg),
    },
    {
      label: "Download Video",
      icon: Download,
      show: msg.type === "video" && !isMine,
      onPress: () => handleDownload("video", msg),
    },
    {
      label: "Download Audio",
      icon: Download,
      show: msg.type === "audio" && !isMine,
      onPress: () => handleDownload("audio", msg),
    },
    {
      label: "Download Document",
      icon: Download,
      show: msg.type === "file" && !isMine,
      onPress: () => handleDownload("document", msg),
    },
    {
      label: "Edit",
      icon: Pencil,
      show: isMine && status !== "read" && msg.type === "text",
      onPress: () => {
        setEditingMessage(msg);
        setActiveMenuId(null);
      },
    },
    {
      label: "Delete",
      icon: Trash2,
      show: true,
      onPress: handleDeletePop,
    },
    {
      label: "Forward",
      icon: Forward,
      show: true,
      onPress: () => {
        let messagesToForward = [];

        if (selectedMessages.length > 0) {
          messagesToForward = messages.filter((item) =>
            selectedMessages.includes(item.id)
          );
        } else {
          messagesToForward = [msg];
        }

        setForwardMessage({
          open: true,
          messages: messagesToForward.filter(Boolean),
        });

        setActiveMenuId(null);
      },
    },
    {
      label: msg.is_pinned ? "Unpin" : "Pin",
      icon: msg.is_pinned ? PinOff : Pin,
      show: isMine,
      onPress: () => openPinDuration(msg),
    },
    {
      label: "Report",
      icon: Flag,
      show: !isMine,
      onPress: () => {
        setReportMessage(true);
        setActiveMenuId(null);
      },
    },
  ].filter((action) => action.show);

  const mainActions = actions.slice(0, 5);
  const moreActions = actions.slice(5);

  const closeMenu = () => {
    setActiveMenuId(null);
    setMenuPosition(null);
    setShowMore(false);
  };

  const renderAction = (action, index) => {
    const Icon = action.icon;

    return (
      <Pressable
        key={`${action.label}-${index}`}
        onPress={action.onPress}
        className="flex-row items-center px-4 py-4 border-b border-gray-200 dark:border-gray-700"
      >
        <Icon size={19} color="#64748b" />

        <Text className="ml-3 text-[15px] text-gray-900 dark:text-white">
          {action.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <>
      {/* Search bar */}
      {searchMode && (
        <View className="flex-row items-center px-3 py-2 border-b border-gray-200 dark:border-gray-700">
          <Pressable
            onPress={() => {
              setSearchMode(false);
              setSearchQuery("");
            }}
            className="p-2"
          >
            <ChevronLeft size={24} color="#64748b" />
          </Pressable>

          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search messages..."
            placeholderTextColor="#9ca3af"
            className="flex-1 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
          />

          <Search size={20} color="#64748b" />
        </View>
      )}

      {/* Message actions menu */}
      <Modal
        visible={!!showMenu && activeMenuId === msg.id}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable
          onPress={closeMenu}
          className="flex-1 bg-black/50 justify-center items-center px-5"
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-sm rounded-2xl overflow-hidden bg-white dark:bg-gray-900"
          >
            <View className="flex-row justify-between items-center px-4 py-3 border-b border-gray-200 dark:border-gray-700">
              <Text className="font-semibold text-base text-gray-900 dark:text-white">
                Message options
              </Text>

              <Pressable onPress={closeMenu} className="p-1">
                <X size={22} color="#9ca3af" />
              </Pressable>
            </View>

            <ScrollView>
              {mainActions.map(renderAction)}

              {moreActions.length > 0 && (
                <Pressable
                  onPress={() => setShowMore((prev) => !prev)}
                  className="flex-row items-center px-4 py-4"
                >
                  <MoreHorizontal size={20} color="#3b82f6" />
                  <Text className="ml-3 text-blue-500 font-medium">
                    {showMore ? "Show less" : "More actions"}
                  </Text>
                </Pressable>
              )}

              {showMore && moreActions.map(renderAction)}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Delete modal */}
      {openDelete && (
        <DeleteModal
          message={msg}
          onClose={() => setOpenDelete(false)}
          setMessages={setMessages}
          currentUserId={user.id}
        />
      )}

      {/* Edit modal */}
      {editingMessage && (
        <EditModal
          currentUserId={user.id}
          message={editingMessage}
          onClose={() => setEditingMessage(null)}
          onMessageUpdate={(updated) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === updated.id ? updated : m
              )
            );
          }}
          chatId={activeChat}
        />
      )}

      {/* Forward modal */}
      {forwardMessage?.open && (
        <ForwardModalLargeScreen
          messages={forwardMessage.messages}
          users={chats}
          onSend={(selectedUserIds) => {
            forwardMessages(
              forwardMessage.messages.map((m) => m.id),
              selectedUserIds
            );
          }}
          onClose={() => {
            setForwardMessage({
              open: false,
              messages: [],
            });
            setSelectedMessages([]);
          }}
          loading={loading}
          groups={groups}
          loadingChats={loadingChats}
          loadingGroups={loadingGroups}
          handleSendMeeting={handleSendMeeting}
        />
      )}

      {/* Report modal */}
      {reportMessage && (
        <ReportModal
          activeChat={activeChat}
          onClose={() => setReportMessage(false)}
        />
      )}

      {/* Pin duration modal */}
      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!pinLoading) {
            setShowPinDuration(false);
            setPinningMessage(null);
          }
        }}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="w-full max-w-sm rounded-2xl p-5 bg-white dark:bg-gray-900">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Pin message
              </Text>

              <Pressable
                disabled={pinLoading}
                onPress={() => {
                  setShowPinDuration(false);
                  setPinningMessage(null);
                }}
                className="p-1"
              >
                <X size={22} color="#9ca3af" />
              </Pressable>
            </View>

            <Text className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              How long should this message stay pinned?
            </Text>

            {[7, 14, 30].map((days) => (
              <Pressable
                key={days}
                disabled={pinLoading}
                onPress={() => confirmPin(days)}
                className="flex-row items-center justify-between border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-4 mb-3"
              >
                <View>
                  <Text className="font-semibold text-gray-900 dark:text-white">
                    {days} days
                  </Text>

                  <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Expires after {days} days
                  </Text>
                </View>

                {pinLoading ? (
                  <ActivityIndicator color="#16a34a" />
                ) : (
                  <Pin size={19} color="#16a34a" />
                )}
              </Pressable>
            ))}

            {pinLoading && (
              <Text className="text-center text-xs text-gray-500">
                Pinning message...
              </Text>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
