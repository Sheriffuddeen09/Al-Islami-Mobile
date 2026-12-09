
import React, { useMemo, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from "react-native";

import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import {
  X,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Link as LinkIcon,
  Pencil,
  Download,
  Trash2,
  Forward,
  Search,
  Pin,
  PinOff,
} from "lucide-react-native";

import Toast from "react-native-toast-message";

import api from "../../Api/axios";
import DeleteModal from "../chatcomponent/DeleteModal";
import EditModal from "../chatcomponent/EditModal";
import { ForwardModal } from "../chatcomponent/ForwardModal";

const API_BASE =
  api.defaults.baseURL || "http://10.0.2.2:8000";

const getStorageBaseUrl = () =>
  API_BASE.replace(/\/api\/?$/, "").replace(/\/$/, "");

export default function MenuComponent({
  msg,
  authUser,
  setMessages,
  setActiveMenuId,
  setSelectedMessages,
  setSelectedMsg,
  openChat,
  setForwardMessage,
  togglePin,
  onSearch,
  setUiState,
  uiState,
  searchMode,
  searchQuery,
  setSearchMode,
  setChats,
  setSearchQuery,
  chats,
  selectedMessages,
  activeChat,
  forwardMessage,
  messagesEndRef,
  messages,
  setShowReactions,
  loadingChats,
  setActiveChat,
  handleSendMeeting,
  messagesCacheRef,
  setMessagesMap,
}) {
  const [showMore, setShowMore] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);

  const [openDelete, setOpenDelete] = useState(false);
  const [editingMessage, setEditingMessage] = useState(null);

  const [showPinDuration, setShowPinDuration] = useState(false);
  const [pinningMessage, setPinningMessage] = useState(null);

  const [loading, setLoading] = useState(false);

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  const isMine =
    Number(msg?.sender_id) === Number(authUser?.id);

  const closeMenu = () => {
    setUiState({
      openMenu: false,
      mode: null,
      message: null,
      showMore: false,
    });

    setShowMore(false);
  };

  const showToast = (message, type = "success") => {
    Toast.show({
      type,
      text1: message,
      position: "top",
    });
  };

  // --------------------------------------------------
  // GROUPS
  // --------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchGroups = async () => {
      try {
        setLoadingGroups(true);

        const res = await api.get("/api/groups");

        if (mounted) {
          setGroups(
            Array.isArray(res.data) ? res.data : []
          );
        }
      } catch (err) {
        console.log("Fetch groups error:", err);
      } finally {
        if (mounted) {
          setLoadingGroups(false);
        }
      }
    };

    fetchGroups();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (uiState?.openMenu) {
      setShowReactions?.(null);
    }
  }, [uiState?.openMenu]);

  // --------------------------------------------------
  // PIN MESSAGE
  // --------------------------------------------------

  const openPinDuration = (message) => {
    if (message.is_pinned) {
      togglePin(message);
      return;
    }

    setPinningMessage(message);
    setShowPinDuration(true);
  };

  const confirmPin = async (days) => {
    if (!pinningMessage || pinLoading) return;

    try {
      setPinLoading(true);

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
      console.error(
        "Pin error:",
        err.response?.data || err
      );

      showToast("Failed to pin message", "error");
    } finally {
      setPinLoading(false);
    }
  };

  // --------------------------------------------------
  // FORWARD MESSAGES
  // --------------------------------------------------

  const forwardMessages = async (
    messageIds,
    receiverTargets
  ) => {
    try {
      setLoading(true);

      const targetsArray = Array.isArray(receiverTargets)
        ? receiverTargets
        : [];

      const payload = {
        message_ids: messageIds,

        targets: targetsArray.map((t) => {
          if (typeof t === "object" && t !== null) {
            return {
              id: Number(t.id),
              type: t.type || t.__type || "user",
            };
          }

          const [type, id] = String(t).split("-");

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

      setMessagesMap((prev) => {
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

  // --------------------------------------------------
  // DELETE
  // --------------------------------------------------

  const handleDeletePop = (message) => {
    setSelectedMsg(message);
    setActiveMenuId(null);
    setOpenDelete(true);
  };

  const clearSelection = () => {
    setSelectedMessages([]);
    setSelectedMsg(null);
  };

  // --------------------------------------------------
  // DOWNLOAD
  // --------------------------------------------------

  const handleDownload = async (type, message) => {
    try {
      const url = `${getStorageBaseUrl()}/api/messages/download/${type}/${message.id}`;

      const extMap = {
        video: "mp4",
        image: "jpg",
        audio: "mp3",
        document: "pdf",
        file: "pdf",
      };

      const extension = extMap[type] || "bin";

      const fileUri =
        `${FileSystem.cacheDirectory}${message.id}.${extension}`;

      const token = await import(
        "@react-native-async-storage/async-storage"
      ).then((module) =>
        module.default.getItem("token")
      );

      const result = await FileSystem.downloadAsync(
        url,
        fileUri,
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );

      if (result.status !== 200) {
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
          dialogTitle: `Save ${type}`,
        });
      } else {
        showToast("File downloaded");
      }
    } catch (err) {
      console.error("Download error:", err);

      showToast(`Failed to download ${type}`, "error");
    }
  };

  // --------------------------------------------------
  // COPY TEXT
  // --------------------------------------------------

  const handleCopyText = async (message) => {
    try {
      const text = message?.message || "";

      if (!text.trim()) {
        showToast("No text to copy", "error");
        return;
      }

      await Clipboard.setStringAsync(text);

      setCopied(true);
      showToast("Text copied");

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      showToast("Failed to copy", "error");
    }
  };

  // --------------------------------------------------
  // COPY FILE LINK
  // --------------------------------------------------

  const handleCopyLink = async (message) => {
    try {
      let url = null;

      if (message?.file_url) {
        url = message.file_url;
      } else if (message?.file) {
        url = message.file.startsWith("http")
          ? message.file
          : `${getStorageBaseUrl()}/storage/${message.file}`;
      }

      if (!url) {
        showToast("No file link found", "error");
        return;
      }

      await Clipboard.setStringAsync(url);

      showToast("Link copied");
    } catch (err) {
      showToast("Failed to copy link", "error");
    }
  };

  // --------------------------------------------------
  // ACTIONS
  // --------------------------------------------------

  const getActions = (message) => {
    if (!message) return [];

    const mine =
      Number(message.sender_id) === Number(authUser?.id);

    return [
      {
        label: copied ? "Copied ✓" : "Copy Text",
        icon: Copy,
        show: !!message.message,
        onClick: (m) => {
          handleCopyText(m);
          clearSelection();
        },
      },

      {
        label: "Copy Link",
        icon: LinkIcon,
        show: [
          "image",
          "video",
          "audio",
          "file",
        ].includes(message.type),
        onClick: (m) => {
          handleCopyLink(m);
          clearSelection();
        },
      },

      {
        label: "Edit",
        icon: Pencil,
        show:
          mine &&
          message.status !== "read" &&
          message.type === "text",
        onClick: (m) => {
          setEditingMessage(m);
          clearSelection();
        },
      },

      {
        label: "Download Image",
        icon: Download,
        show: message.type === "image" && !mine,
        onClick: (m) => {
          handleDownload("image", m);
          setActiveMenuId(null);
        },
      },

      {
        label: "Download Video",
        icon: Download,
        show: message.type === "video" && !mine,
        onClick: (m) => {
          handleDownload("video", m);
          setActiveMenuId(null);
        },
      },

      {
        label: "Download Audio",
        icon: Download,
        show: message.type === "audio" && !mine,
        onClick: (m) => {
          handleDownload("audio", m);
          setActiveMenuId(null);
        },
      },

      {
        label: "Download Document",
        icon: Download,
        show: message.type === "file" && !mine,
        onClick: (m) => {
          handleDownload("document", m);
          setActiveMenuId(null);
        },
      },

      {
        label: "Delete",
        icon: Trash2,
        show: true,
        onClick: (m) => {
          handleDeletePop(m);
          clearSelection();
        },
      },

      {
        label: "Forward",
        icon: Forward,
        show: true,
        onClick: (m) => {
          let messagesToForward = [];

          if (selectedMessages.length > 0) {
            messagesToForward = messages.filter((item) =>
              selectedMessages.includes(item.id)
            );
          } else {
            messagesToForward = [m];
          }

          setForwardMessage({
            open: true,
            messages: messagesToForward,
          });
        },
      },

      {
        label: "Search",
        icon: Search,
        show: message.type === "text",
        onClick: (m) => {
          onSearch?.(m.message);
          clearSelection();
        },
      },

      {
        label: message.is_pinned ? "Unpin" : "Pin",
        icon: message.is_pinned ? PinOff : Pin,
        show: mine,
        onClick: (m) => {
          openPinDuration(m);
          clearSelection();
        },
      },
    ].filter((action) => action.show);
  };

  const actions = useMemo(
    () => getActions(msg),
    [msg, copied, authUser?.id]
  );

  const mainActions = actions.slice(0, 5);
  const moreActions = actions.slice(5);

  const menuVisible =
    uiState?.openMenu &&
    uiState?.mode === "menu" &&
    Number(uiState?.message?.id) === Number(msg?.id);

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View>
      {/* SEARCH BAR */}

      {searchMode && (
        <View className="flex-row items-center gap-2 px-3 py-2">
          <Pressable
            onPress={() => {
              setSearchMode(false);
              setSearchQuery("");
            }}
            className="p-2"
          >
            <ArrowLeft size={23} color="#64748b" />
          </Pressable>

          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search..."
            placeholderTextColor="#9ca3af"
            className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900"
          />
        </View>
      )}

      {/* MESSAGE ACTION MENU */}

      <Modal
        visible={!!menuVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable
          className="flex-1 bg-black/50"
          onPress={closeMenu}
        >
          <View className="flex-1 items-end px-3 pt-16">
            <Pressable
              onPress={() => {}}
              className="w-60 overflow-hidden rounded-xl border border-white/10 bg-[#171717]"
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                className="max-h-[75%]"
              >
                {mainActions.map((action, index) => {
                  const Icon = action.icon;

                  return (
                    <Pressable
                      key={`${action.label}-${index}`}
                      onPress={() => {
                        action.onClick(msg);
                        closeMenu();
                      }}
                      className="min-h-12 flex-row items-center px-4 py-3"
                    >
                      <Icon
                        size={18}
                        color="#ffffff"
                      />

                      <Text className="ml-3 flex-1 text-sm font-semibold text-white">
                        {action.label}
                      </Text>
                    </Pressable>
                  );
                })}

                {moreActions.length > 0 && (
                  <>
                    <View className="h-px bg-white/20" />

                    <Pressable
                      onPress={() =>
                        setShowMore((prev) => !prev)
                      }
                      className="flex-row items-center justify-between px-4 py-4"
                    >
                      <Text className="font-semibold text-white">
                        More
                      </Text>

                      {showMore ? (
                        <ChevronUp
                          size={18}
                          color="#ffffff"
                        />
                      ) : (
                        <ChevronDown
                          size={18}
                          color="#ffffff"
                        />
                      )}
                    </Pressable>

                    {showMore &&
                      moreActions.map((action, index) => {
                        const Icon = action.icon;

                        return (
                          <Pressable
                            key={`${action.label}-${index}`}
                            onPress={() => {
                              action.onClick(msg);
                              closeMenu();
                            }}
                            className="flex-row items-center px-4 py-3"
                          >
                            <Icon
                              size={18}
                              color="#ffffff"
                            />

                            <Text className="ml-3 flex-1 text-sm font-semibold text-white">
                              {action.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                  </>
                )}
              </ScrollView>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* DELETE MODAL */}

      {openDelete && (
        <DeleteModal
          message={msg}
          onClose={() => setOpenDelete(false)}
          setMessages={setMessages}
          currentUserId={authUser.id}
        />
      )}

      {/* EDIT MODAL */}

      {editingMessage && (
        <EditModal
          currentUserId={authUser.id}
          message={editingMessage}
          onClose={() => setEditingMessage(null)}
          onMessageUpdate={(updated) => {
            setMessages((prev) =>
              prev.map((m) =>
                Number(m.id) === Number(updated.id)
                  ? updated
                  : m
              )
            );
          }}
          chatId={activeChat}
        />
      )}

      {/* FORWARD MODAL */}

      <Modal
        visible={!!forwardMessage?.open}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setForwardMessage({
            open: false,
            messages: [],
          });
          setSelectedMessages([]);
        }}
      >
        <View className="flex-1 justify-center bg-black/60 px-3 py-6">
          <View className="max-h-[90%] flex-1 overflow-hidden rounded-2xl bg-white">
            <ForwardModal
              messages={forwardMessage?.messages || []}
              users={chats}
              onSend={(selectedUserIds) => {
                forwardMessages(
                  (forwardMessage?.messages || []).map(
                    (m) => m.id
                  ),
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
          </View>
        </View>
      </Modal>

      {/* PIN DURATION MODAL */}

      <Modal
        visible={showPinDuration}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (pinLoading) return;

          setShowPinDuration(false);
          setPinningMessage(null);
        }}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/60 px-5"
          onPress={() => {
            if (pinLoading) return;

            setShowPinDuration(false);
            setPinningMessage(null);
          }}
        >
          <Pressable
            onPress={() => {}}
            className="w-full max-w-sm rounded-2xl bg-white p-5"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900">
                Pin message
              </Text>

              <Pressable
                disabled={pinLoading}
                onPress={() => {
                  setShowPinDuration(false);
                  setPinningMessage(null);
                }}
                className="rounded-lg p-2"
              >
                <X size={22} color="#64748b" />
              </Pressable>
            </View>

            <Text className="mb-4 text-sm text-gray-500">
              How long should this message stay pinned?
            </Text>

            {[7, 14, 30].map((days) => (
              <Pressable
                key={days}
                disabled={pinLoading}
                onPress={() => confirmPin(days)}
                className="mb-3 rounded-xl border border-gray-200 px-4 py-3"
              >
                <Text className="font-semibold text-gray-900">
                  {days} days
                </Text>

                <Text className="mt-1 text-xs text-gray-500">
                  Expires after {days} days
                </Text>
              </Pressable>
            ))}

            {pinLoading && (
              <View className="mt-2 flex-row items-center justify-center">
                <ActivityIndicator color="#2563eb" />

                <Text className="ml-2 text-sm text-gray-500">
                  Pinning message...
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
