
import { useEffect, useCallback } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Keyboard,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";

import {
  Paperclip,
  Smile,
  Send,
  X,
  Check,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
} from "lucide-react-native";

import MediaCommunityPreviewModal from "./MediaCommunityPreviewModal";
import AttachmentMenuCommunity from "./AttachmentMenuCommunity";

import api from "../../Api/axios";

export default function CommunityInput({
  activeCommunity,
  authUser,
  sendFileCommunity,
  files,
  fileInputRefCommunity,
  stopRecordingCommunity,
  sendTextCommunity,
  showEmojiCommunity,
  setShowEmojiCommunity,
  holdTimeoutCommunity,
  duration,
  setDuration,
  showMenuCommunity,
  setShowMenuCommunity,
  setShowConfirmCommunity,
  fileTypeCommunity,
  setFileTypeCommunity,
  setSelectedTypeCommunity,
  dragTypeCommunity,
  setDragTypeCommunity,
  pausedRefCommunity,
  textareaRefCommunity,
  paused,
  setPaused,
  showPreviewCommunity,
  setShowPreviewCommunity,
  selectedCommunity,
  setSelectedCommunity,
  cropAppliedMapCommunity,
  setCropAppliedMapCommunity,
  cropCommunity,
  setCropCommunity,
  trimMapCommunity,
  setTrimMapCommunity,
  durationMapCommunity,
  setDurationMapCommunity,
  trimAppliedMapCommunity,
  setTrimAppliedMapCommunity,
  recordingCommunity,
  setRecordingCommunity,
  setFiles,
  previewUrlsCommunity,
  status,
  setPreviewUrlsCommunity,
  captionCommunity,
  setCaptionCommunity,
  replyingToCommunity,
  blockAllInput,
  textCommunity,
  setTextCommunity,
  unreadCount,
  showScrollButton,
  setShowScrollButton,
  communityMessages,
  setLastReadMessageId,
  myId,
  setCommunities,
  latestMessage,
  messagesCommunityEndRef,
  setReplyingToCommunity,
  timerRefCommunity,
  loadingMessages,
  audioChunksRefCommunity,
  mediaRecorderRefCommunity,
  croppedImagesCommunity,
  setCroppedImagesCommunity,
  showSendOptions,
  setShowSendOptions,
}) {
  const emojis = [
    "😀", "😂", "🥰", "😍", "😊",
    "😭", "😎", "🔥", "❤️", "👍",
    "🙏", "👏", "🎉", "💯", "🤔",
    "😢", "😅", "🥳", "🙌", "🤣",
    "😘", "💔", "❤️‍🔥", "✨", "🤝",
  ];

  // GET MESSAGE PREVIEW
  const getPreviewText = (msg) => {
    if (!msg) return "";

    if (msg.type === "text") {
      return msg.message || "";
    }

    const messageFiles = msg.files || [];

    if (messageFiles.length === 0) {
      return msg.type || "";
    }

    if (messageFiles.length === 1) {
      return `📎 ${messageFiles[0].file_name || "file"}`;
    }

    return `📎 ${messageFiles.length} files`;
  };

  // FOCUS INPUT WHEN REPLYING
  useEffect(() => {
    if (replyingToCommunity) {
      textareaRefCommunity?.current?.focus();
    }
  }, [replyingToCommunity, textareaRefCommunity]);

  // EMOJI
  const onEmojiClick = (emoji) => {
    setTextCommunity((prev) => prev + emoji);
  };

  // NORMALIZE PICKED ASSETS
  const normalizeAssets = (assets) => {
    return assets.map((asset, index) => ({
      ...asset,
      uri: asset.uri,
      name:
        asset.name ||
        asset.fileName ||
        `community-file-${Date.now()}-${index}`,
      type:
        asset.mimeType ||
        asset.type ||
        "application/octet-stream",
    }));
  };

  // SET SELECTED FILES
  const setSelectedFiles = (assets) => {
    const selectedFiles = normalizeAssets(assets);

    if (!selectedFiles.length) return;

    setFiles(selectedFiles);
    setSelectedCommunity(selectedFiles.map(() => true));
    setPreviewUrlsCommunity(
      selectedFiles.map((file) => file.uri)
    );

    const firstType = selectedFiles[0]?.type || "";

    if (
      firstType.startsWith("image/") ||
      firstType.startsWith("video/")
    ) {
      setShowPreviewCommunity(true);
    } else {
      setShowConfirmCommunity(true);
    }
  };

  // PICK IMAGE OR VIDEO
  const pickMedia = async (type) => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes:
          type === "image" ? ["images"] : ["videos"],
        allowsMultipleSelection: true,
        quality: 1,
        videoMaxDuration: type === "video" ? undefined : undefined,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      setSelectedFiles(result.assets);
    } catch (error) {
      console.error("Media picker error:", error);
    }
  };

  // PICK AUDIO OR DOCUMENT
  const pickDocument = async (type) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type:
          type === "audio"
            ? "audio/*"
            : [
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "text/plain",
                "application/vnd.ms-powerpoint",
                "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                "application/vnd.ms-excel",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "application/zip",
                "application/x-rar-compressed",
              ],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      setSelectedFiles(result.assets);
    } catch (error) {
      console.error("Document picker error:", error);
    }
  };

  // ATTACHMENT MENU
  const handlePick = async (type) => {
    setSelectedTypeCommunity(type);

    const acceptTypes = {
      image: "image/*",
      video: "video/*",
      audio: "audio/*",
      document:
        ".pdf,.doc,.docx,.txt,.ppt,.pptx,.xls,.xlsx,.zip,.rar",
    };

    setFileTypeCommunity(acceptTypes[type] || "");

    setShowMenuCommunity(false);

    if (type === "image" || type === "video") {
      await pickMedia(type);
    } else {
      await pickDocument(type);
    }
  };

  // SCROLL TO LATEST MESSAGE AND MARK READ
  const handleScrollToLatest = async () => {
    messagesCommunityEndRef.current?.scrollToEnd?.({
      animated: true,
    });

    Keyboard.dismiss();
    setShowScrollButton(false);

    const latest =
      communityMessages[communityMessages.length - 1];

    if (latest) {
      setLastReadMessageId(latest.id);
    }

    setCommunities((prev) =>
      prev.map((community) =>
        Number(community.id) === Number(activeCommunity?.id)
          ? {
              ...community,
              unread_count: 0,
            }
          : community
      )
    );

    try {
      await api.post(
        `/api/communities/${activeCommunity.id}/mark-read`
      );
    } catch (error) {
      console.error(
        "Failed to mark read:",
        error.response?.data || error
      );
    }
  };

  // SEND RESPONSE MODE
  const handleSendWithMode = (responseMode) => {
    setShowSendOptions(false);

    sendTextCommunity({
      response_mode: responseMode,
    });
  };

  // CLOSE EMOJI PICKER
  const toggleEmoji = () => {
    setShowEmojiCommunity((prev) => !prev);
    setShowMenuCommunity(false);
  };

  return (
    <View className="relative w-full">

      {/* SCROLL TO BOTTOM BUTTON */}
      {showScrollButton && !loadingMessages && (
        <Pressable
          onPress={handleScrollToLatest}
          className={`absolute z-50 bg-blue-800 rounded-full p-2 flex-row items-center justify-center ${
            blockAllInput
              ? "bottom-6 right-2"
              : "bottom-20 right-3"
          }`}
        >
          {unreadCount > 0 &&
            Number(latestMessage?.sender_id) !== Number(myId) && (
              <Text className="text-white text-xs font-semibold mr-1">
                {unreadCount}
              </Text>
            )}

          <ChevronDown size={17} color="white" />
        </Pressable>
      )}

      {!blockAllInput && !loadingMessages && (
        <>
          {/* REPLY PREVIEW */}
          {replyingToCommunity && (
            <View className="bg-black/90 py-3 px-4 rounded-xl mb-2 flex-row justify-between items-center border-l-4 border-blue-600">
              <View className="flex-1">
                <Text className="text-white text-sm mb-1 font-semibold">
                  Replying to{" "}
                  {Number(replyingToCommunity.sender_id) ===
                  Number(authUser?.id)
                    ? "You"
                    : replyingToCommunity?.sender?.first_name ||
                      "User"}
                </Text>

                <Text
                  className="text-white text-xs opacity-80"
                  numberOfLines={2}
                >
                  {getPreviewText(replyingToCommunity)}
                </Text>
              </View>

              <Pressable
                onPress={() => setReplyingToCommunity(null)}
                className="ml-3 p-2"
              >
                <X size={21} color="white" />
              </Pressable>
            </View>
          )}

          {/* MESSAGE INPUT */}
          {!recordingCommunity && (
            <View className="w-full bg-white dark:bg-[#111b21] flex-row items-end px-2 py-2 gap-2">

              {/* ATTACHMENT BUTTON */}
              <Pressable
                onPress={() => {
                  setShowMenuCommunity((prev) => !prev);
                  setShowEmojiCommunity(false);
                  setShowSendOptions(false);
                }}
                className="w-11 h-11 rounded-full bg-gray-300 items-center justify-center mb-1"
              >
                <Paperclip size={22} color="#111827" />
              </Pressable>

              {/* TEXT INPUT */}
              <View className="flex-1 relative">
                <TextInput
                  ref={textareaRefCommunity}
                  value={textCommunity}
                  onChangeText={setTextCommunity}
                  placeholder="Message..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  maxLength={5000}
                  textAlignVertical="center"
                  className="w-full min-h-[44px] max-h-[120px] border border-gray-400 dark:border-gray-600 bg-white dark:bg-[#111b21] text-gray-900 dark:text-white rounded-3xl px-4 py-3 pr-12 text-sm"
                  onFocus={() => {
                    setShowEmojiCommunity(false);
                    setShowMenuCommunity(false);
                  }}
                />

                {/* EMOJI BUTTON */}
                <Pressable
                  onPress={toggleEmoji}
                  className="absolute right-3 top-3"
                >
                  <Smile size={22} color="#9ca3af" />
                </Pressable>
              </View>

              {/* SEND OPTIONS BUTTON */}
              {textCommunity?.trim() ? (
                <Pressable
                  onPress={() => {
                    setShowSendOptions((prev) => !prev);
                    setShowEmojiCommunity(false);
                  }}
                  className="w-11 h-11 rounded-full bg-green-500 items-center justify-center mb-1"
                >
                  <Send size={21} color="white" />
                </Pressable>
              ) : null}
            </View>
          )}

          {/* SEND OPTIONS */}
          {showSendOptions && !!textCommunity?.trim() && (
            <View className="absolute bottom-16 right-2 z-50 gap-2">

              <Pressable
                onPress={() => handleSendWithMode(true)}
                className="flex-row items-center gap-3 bg-[#202c33] px-4 py-3 rounded-full shadow-lg"
              >
                <Text className="text-white font-bold text-sm">
                  Enable Respond
                </Text>

                <Check size={19} color="white" />
              </Pressable>

              <Pressable
                onPress={() => handleSendWithMode(false)}
                className="flex-row items-center gap-3 bg-[#202c33] px-4 py-3 rounded-full shadow-lg"
              >
                <Text className="text-white font-bold text-sm">
                  No Respond
                </Text>

                <X size={19} color="white" />
              </Pressable>
            </View>
          )}

          {/* EMOJI PICKER */}
          {showEmojiCommunity && (
            <View className="absolute bottom-16 left-2 right-2 z-50 bg-[#202c33] rounded-2xl p-3 shadow-xl">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-white font-semibold">
                  Emojis
                </Text>

                <Pressable
                  onPress={() => setShowEmojiCommunity(false)}
                >
                  <X size={19} color="white" />
                </Pressable>
              </View>

              <View className="flex-row flex-wrap">
                {emojis.map((emoji, index) => (
                  <Pressable
                    key={`${emoji}-${index}`}
                    onPress={() => onEmojiClick(emoji)}
                    className="w-[12.5%] items-center py-2"
                  >
                    <Text className="text-2xl">
                      {emoji}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </>
      )}

      {/* ATTACHMENT MENU */}
      <AttachmentMenuCommunity
        show={showMenuCommunity}
        onClose={() => setShowMenuCommunity(false)}
        onPick={handlePick}
      />

      {/* MEDIA PREVIEW */}
      <MediaCommunityPreviewModal
        show={showPreviewCommunity}
        files={files}
        previewUrls={previewUrlsCommunity}
        caption={captionCommunity}
        setCaption={setCaptionCommunity}
        croppedImages={croppedImagesCommunity}
        setCroppedImages={setCroppedImagesCommunity}
        setCropAppliedMap={setCropAppliedMapCommunity}
        crop={cropCommunity}
        setCrop={setCropCommunity}
        cropAppliedMap={cropAppliedMapCommunity}
        selected={selectedCommunity}
        onClose={() => setShowPreviewCommunity(false)}
        onSend={({ selectedFiles, response_mode = false }) => {
          sendFileCommunity(selectedFiles, response_mode);
          setShowPreviewCommunity(false);
        }}
        setDurationMap={setDurationMapCommunity}
        durationMap={durationMapCommunity}
        trimMap={trimMapCommunity}
        setTrimMap={setTrimMapCommunity}
        dragType={dragTypeCommunity}
        setDragType={setDragTypeCommunity}
        trimAppliedMap={trimAppliedMapCommunity}
        setTrimAppliedMap={setTrimAppliedMapCommunity}
        showSendOptions={showSendOptions}
        setShowSendOptions={setShowSendOptions}
      />
    </View>
  );
}
