
import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { X, CheckCircle, XCircle } from "lucide-react-native";

export default function ApprovalModal({
  open,
  setOpen,
  messages = [],
  setMessages,
  onApprove,
  onReject,
}) {
  const [loadingAction, setLoadingAction] = useState(null);
  const [approveTexts, setApproveTexts] = useState({});

  // CLOSE WHEN THERE ARE NO PENDING MESSAGES
  useEffect(() => {
    if (messages.length === 0 && open) {
      setOpen(false);
    }
  }, [messages.length, open, setOpen]);

  // UPDATE TEXT
  const handleTextChange = (id, value) => {
    setApproveTexts((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  // APPROVE
  const handleApprove = async (msg) => {
    const text = approveTexts[msg.id] || "";

    if (!text.trim() || loadingAction !== null) return;

    try {
      setLoadingAction(`approve-${msg.id}`);

      const { data } = await onApprove({
        messageId: msg.id,
        text,
      });

      const newMessages = [];

      if (data?.message) {
        newMessages.push(data.message);
      }

      if (data?.admin_message) {
        newMessages.push(data.admin_message);
      }

      setMessages((prev) => [
        ...prev.filter((item) => item.id !== msg.id),
        ...newMessages,
      ]);

      setApproveTexts((prev) => {
        const copy = { ...prev };
        delete copy[msg.id];
        return copy;
      });
    } catch (error) {
      console.log("Approval error:", error);
    } finally {
      setLoadingAction(null);
    }
  };

  // REJECT
  const handleReject = async (msg) => {
    const text = approveTexts[msg.id] || "";

    if (loadingAction !== null) return;

    try {
      setLoadingAction(`reject-${msg.id}`);

      await onReject({
        messageId: msg.id,
        text,
      });

      setMessages((prev) =>
        prev.filter((item) => item.id !== msg.id)
      );

      setApproveTexts((prev) => {
        const copy = { ...prev };
        delete copy[msg.id];
        return copy;
      });
    } catch (error) {
      console.log("Rejection error:", error);
    } finally {
      setLoadingAction(null);
    }
  };

  // TRUNCATE WORDS
  const truncateWords = (text, limit = 20) => {
    if (!text) return "";

    const words = text.split(" ");

    return words.length > limit
      ? words.slice(0, limit).join(" ") + "..."
      : text;
  };

  // MEDIA URL
  const getMediaUrl = (media) => {
    if (!media) return null;

    const url = media.file_url || media.file;

    if (!url) return null;

    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("file://") ||
      url.startsWith("content://")
    ) {
      return url;
    }

    const baseURL = (
      process.env.EXPO_PUBLIC_API_URL ||
      "http://10.0.2.2:8000"
    ).replace(/\/$/, "");

    const path = url.startsWith("/")
      ? url
      : `/storage/${url.replace(/^storage\//, "")}`;

    return `${baseURL}${path}`;
  };

  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setOpen(false)}
    >
      <View className="flex-1 bg-black/70 justify-center items-center px-3 py-5">

        <View className="bg-[#111b21] w-full max-w-xl rounded-3xl overflow-hidden max-h-[90%]">

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-white/10">
            <Text className="text-white text-xl font-semibold">
              Pending Messages
            </Text>

            <Pressable
              onPress={() => setOpen(false)}
              className="p-2"
            >
              <X size={25} color="white" />
            </Pressable>
          </View>

          {/* MESSAGE LIST */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              padding: 16,
              paddingBottom: 25,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {!messages.length ? (
              <View className="items-center justify-center py-12">
                <CheckCircle size={35} color="#22c55e" />

                <Text className="text-gray-400 text-sm mt-3">
                  No pending messages
                </Text>
              </View>
            ) : (
              messages.map((msg) => {
                const approveLoading =
                  loadingAction === `approve-${msg.id}`;

                const rejectLoading =
                  loadingAction === `reject-${msg.id}`;

                const text = approveTexts[msg.id] || "";

                const originalMessage =
                  msg?.original_message;

                const originalFiles =
                  originalMessage?.files || [];

                const originalMedia = originalFiles[0];

                const originalMediaUrl =
                  getMediaUrl(originalMedia);

                const isOriginalImage =
                  originalMessage?.type === "image";

                const isOriginalVideo =
                  originalMessage?.type === "video";

                return (
                  <View
                    key={msg.id}
                    className="bg-[#111b21] rounded-3xl p-4 mb-5 border border-white/10"
                  >

                    {/* LABEL */}
                    <Text className="text-xs text-white mb-3">
                      Pending User Message
                    </Text>

                    {/* ORIGINAL MESSAGE */}
                    {originalMessage && (
                      <View className="bg-[#1a2a33] border-l-4 border-blue-500 rounded-xl px-3 py-3 mb-3">

                        <Text className="text-blue-400 text-xs mb-2 font-semibold">
                          Original Message
                        </Text>

                        {!!originalMessage.message && (
                          <Text className="text-white text-sm mb-2">
                            {truncateWords(
                              originalMessage.message,
                              20
                            )}
                          </Text>
                        )}

                        {/* ORIGINAL IMAGE */}
                        {originalMediaUrl && isOriginalImage && (
                          <Image
                            source={{ uri: originalMediaUrl }}
                            className="w-36 h-36 rounded-xl mt-2 bg-gray-800"
                            resizeMode="cover"
                          />
                        )}

                        {/* ORIGINAL VIDEO */}
                        {originalMediaUrl && isOriginalVideo && (
                          <View className="mt-2 bg-black rounded-xl w-36 h-24 items-center justify-center">
                            <Text className="text-white text-xs">
                              Video attachment
                            </Text>

                            <Text className="text-gray-400 text-xs mt-1">
                              Open in message to play
                            </Text>
                          </View>
                        )}
                      </View>
                    )}

                    {/* PENDING MESSAGE */}
                    <View className="bg-[#202c33] rounded-2xl p-4 mb-4">
                      <Text className="text-white text-sm leading-6">
                        {msg?.message}
                      </Text>
                    </View>

                    {/* ADMIN INPUT */}
                    <View className="bg-[#202c33] rounded-2xl p-3 mb-4">
                      <TextInput
                        value={text}
                        onChangeText={(value) =>
                          handleTextChange(msg.id, value)
                        }
                        placeholder="Type approval/rejection message..."
                        placeholderTextColor="#9ca3af"
                        multiline
                        maxLength={200}
                        textAlignVertical="top"
                        editable={loadingAction === null}
                        className="text-white text-xs min-h-[75px]"
                      />

                      <Text className="text-gray-400 text-right text-[10px] mt-1">
                        {text.length}/200
                      </Text>
                    </View>

                    {/* ACTION BUTTONS */}
                    <View className="flex-row gap-3">

                      {/* APPROVE */}
                      <Pressable
                        disabled={
                          loadingAction !== null ||
                          !text.trim()
                        }
                        onPress={() => handleApprove(msg)}
                        className={`flex-1 py-3 rounded-2xl items-center justify-center flex-row gap-2 ${
                          loadingAction !== null || !text.trim()
                            ? "bg-green-500/40"
                            : "bg-green-500"
                        }`}
                      >
                        {approveLoading ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <>
                            <CheckCircle size={17} color="white" />

                            <Text className="text-white font-medium">
                              Approve
                            </Text>
                          </>
                        )}
                      </Pressable>

                      {/* REJECT */}
                      <Pressable
                        disabled={loadingAction !== null}
                        onPress={() => handleReject(msg)}
                        className={`flex-1 py-3 rounded-2xl items-center justify-center flex-row gap-2 ${
                          loadingAction !== null
                            ? "bg-red-500/40"
                            : "bg-red-500"
                        }`}
                      >
                        {rejectLoading ? (
                          <ActivityIndicator color="white" />
                        ) : (
                          <>
                            <XCircle size={17} color="white" />

                            <Text className="text-white font-medium">
                              Reject
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
