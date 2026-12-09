
import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Pressable,
  Alert,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";

import {
  Smile,
  Paperclip,
  Mic,
  X,
  Send,
  ChevronDown,
  Pause,
  Play,
  Trash2,
} from "lucide-react-native";

import api from "../../Api/axios";

import VoiceWave from "./VoiceWave";
import ConfirmSendModal from "./ConfirmSendModal";
import AttachmentMenu from "./AttachmentMenu";
import MediaPreviewModal from "./MediaPreviewModal";

export default function ChatInput({
  authUser,
  activeChat,
  replyingTo,
  setReplyingTo,
  paused,
  trimMap,
  trimAppliedMap,
  stopRecording,
  startRecording,
  pauseRecording,
  sendText,
  sendFile,
  zoomMap,
  setTrimAppliedMap,
  setTrimMap,
  recording,
  setDurationMap,
  setShowPreview,
  durationMap,
  setZoomMap,
  selected,
  cropAppliedMap,
  croppedAreaPixels,
  setCrop,
  crop,
  setCropAppliedMap,
  setCroppedImages,
  croppedImages,
  setCroppedAreaPixels,
  setCaption,
  caption,
  previewUrls,
  files,
  showPreview,
  text,
  setText,
  fileInputRef,
  setPreviewUrls,
  setSelected,
  setFiles,
  timerRef,
  setRecording,
  audioChunksRef,
  mediaRecorderRef,
  setPaused,
  blockAllInput,
  status,
  onlyAdminSend,
  isAdmin,
  setChats,
  messages,
  unreadCount,
  setUnreadCount,
  showScrollButton,
  isMinimized,
  setLastReadMessageId,
  bottomRef,
  loadingMessages,
  descriptions,
  setDescriptions,
  activeIndex,
  setActiveIndex,
}) {
  const [showEmoji, setShowEmoji] = useState(false);
  const [duration, setDuration] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  const [dragType, setDragType] = useState(null);

  const [showEmojiModal, setShowEmojiModal] = useState(false);

  const holdTimeout = useRef(null);
  const pausedRef = useRef(false);
  const textareaRef = useRef(null);
  const recordingStartedRef = useRef(false);

  const emojis = [
    "😀", "😂", "🥰", "😍", "😊",
    "😉", "😭", "😎", "🥳", "😇",
    "❤️", "💕", "🔥", "👍", "🙏",
    "👏", "🎉", "🤔", "😢", "😘",
    "🤣", "😅", "🙌", "💯", "✨",
    "🤲", "🌹", "💚", "💙", "🤍",
  ];

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (replyingTo) {
      textareaRef.current?.focus();
    }
  }, [replyingTo]);

  useEffect(() => {
    return () => {
      clearTimeout(holdTimeout.current);
      clearInterval(timerRef?.current);
    };
  }, []);

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");

    return `${m}:${s}`;
  };

  const startTimer = () => {
    clearInterval(timerRef?.current);

    timerRef.current = setInterval(() => {
      if (!pausedRef.current) {
        setDuration((previous) => previous + 1);
      }
    }, 1000);
  };

  const resetRecordingTimer = () => {
    clearInterval(timerRef?.current);
    timerRef.current = null;
    setDuration(0);
  };

  const handleRecordingStart = async () => {
    if (recordingStartedRef.current || recording) return;

    recordingStartedRef.current = true;

    try {
      setDuration(0);
      pausedRef.current = false;
      setPaused(false);

      await startRecording?.();

      startTimer();
    } catch (error) {
      console.error("START RECORDING ERROR:", error);

      recordingStartedRef.current = false;

      Alert.alert(
        "Recording failed",
        "Unable to start voice recording. Please check microphone permission."
      );
    }
  };

  const handleHoldStart = () => {
    if (blockAllInput || recording) return;

    clearTimeout(holdTimeout.current);

    holdTimeout.current = setTimeout(() => {
      handleRecordingStart();
    }, 200);
  };

  const handleHoldEnd = () => {
    clearTimeout(holdTimeout.current);

    if (recordingStartedRef.current || recording) {
      recordingStartedRef.current = false;

      clearInterval(timerRef?.current);

      stopRecording?.();
    }
  };

  const handlePauseResume = async () => {
    try {
      pausedRef.current = !pausedRef.current;

      if (pausedRef.current) {
        clearInterval(timerRef?.current);
        timerRef.current = null;
      } else {
        startTimer();
      }

      // The parent recording handler toggles pause/resume.
      await pauseRecording?.();

    } catch (error) {
      console.error("PAUSE RECORDING ERROR:", error);

      pausedRef.current = !pausedRef.current;

      Alert.alert(
        "Recording error",
        "Unable to pause or resume recording."
      );
    }
  };

  const cancelRecording = () => {
    Alert.alert(
      "Discard recording",
      "Are you sure you want to discard this voice recording?",
      [
        {
          text: "Keep recording",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: async () => {
            try {
              clearInterval(timerRef?.current);

              if (mediaRecorderRef?.current) {
                mediaRecorderRef.current.stop?.();
              }

              mediaRecorderRef.current = null;

              if (audioChunksRef) {
                audioChunksRef.current = [];
              }

              recordingStartedRef.current = false;
              pausedRef.current = false;

              setRecording(false);
              setPaused(false);
              setDuration(0);

            } catch (error) {
              console.error("CANCEL RECORDING ERROR:", error);
            }
          },
        },
      ]
    );
  };

  const onEmojiClick = (emoji) => {
    setText((previous) => previous + emoji);
    setShowEmojiModal(false);
  };

  const getFileIcon = (file) => {
    const type = file.mimeType || file.type || "";

    if (type.includes("pdf")) return "📕";
    if (type.includes("word")) return "📘";
    if (type.includes("zip")) return "🗜️";

    return "📄";
  };

  const getPreviewText = (msg) => {
    if (!msg) return "";

    if (msg.type === "text") {
      return msg.message;
    }

    if (
      ["image", "video", "audio", "file"].includes(msg.type)
    ) {
      const messageFiles = msg.files || [];

      if (messageFiles.length === 0) {
        return msg.type;
      }

      if (messageFiles.length === 1) {
        return `📎 ${messageFiles[0].file_name || "Attachment"}`;
      }

      return `📎 ${messageFiles[0].file_name || "Attachment"} & ${
        messageFiles[1].file_name || "Attachment"
      }`;
    }

    if (msg.type === "voice") {
      return "🎤 Voice message";
    }

    return msg.type;
  };

  const handleFileSelection = (selectedFiles, type) => {
    if (!selectedFiles?.length) return;

    const formattedFiles = selectedFiles.map((file) => ({
      uri: file.uri,
      name: file.name || `upload_${Date.now()}`,
      type: file.mimeType || file.type || "application/octet-stream",
      mimeType: file.mimeType || file.type || "application/octet-stream",
      size: file.size || 0,
      duration: file.duration || 0,
    }));

    setSelectedType(type);
    setFiles(formattedFiles);
    setSelected(formattedFiles.map(() => true));
    setPreviewUrls(formattedFiles.map((file) => file.uri));

    if (type === "image" || type === "video") {
      setShowPreview(true);
    } else {
      setShowConfirm(true);
    }

    setShowMenu(false);
  };

  const handlePick = async (type) => {
    try {
      if (type === "image" || type === "video") {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          Alert.alert(
            "Permission required",
            "Please allow access to your media library."
          );
          return;
        }

        const result =
          await ImagePicker.launchImageLibraryAsync({
            mediaTypes:
              type === "image" ? ["images"] : ["videos"],
            allowsMultipleSelection: true,
            quality: 1,
          });

        if (result.canceled) return;

        handleFileSelection(result.assets, type);

        return;
      }

      if (type === "audio" || type === "document") {
        const result =
          await DocumentPicker.getDocumentAsync({
            type:
              type === "audio"
                ? "audio/*"
                : [
                    "application/pdf",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "text/plain",
                    "application/zip",
                    "application/x-rar-compressed",
                    "application/vnd.ms-powerpoint",
                    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                    "application/vnd.ms-excel",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                  ],
            multiple: true,
            copyToCacheDirectory: true,
          });

        if (result.canceled) return;

        handleFileSelection(result.assets, type);
      }
    } catch (error) {
      console.error("FILE PICKER ERROR:", error);

      Alert.alert(
        "File selection failed",
        "Unable to select this file. Please try again."
      );
    }
  };

  const scrollToLatest = async () => {
    bottomRef?.current?.scrollToEnd?.({
      animated: true,
    });

    const latestMessage = messages?.[messages.length - 1];

    if (latestMessage) {
      setLastReadMessageId(latestMessage.id);
    }

    setUnreadCount(0);

    setChats((previous) =>
      previous.map((chat) =>
        chat.id === activeChat?.id
          ? {
              ...chat,
              unread_count: 0,
            }
          : chat
      )
    );

    try {
      await api.post(`/api/chats/${activeChat.id}/read`);
    } catch (error) {
      console.error("MARK READ ERROR:", error);
    }
  };

  const handleSendText = () => {
    if (!text.trim()) return;

    setShowEmojiModal(false);
    setShowEmoji(false);

    sendText?.();
  };

  const handleConfirmSend = () => {
    sendFile?.({
      descriptions,
    });

    setShowConfirm(false);
  };

  const closeMediaPreview = () => {
    setShowPreview(false);
    setCaption("");
    setShowEmoji(false);
    setFiles([]);
    setPreviewUrls([]);
    setSelected([]);
    setCroppedImages({});
    setTrimMap({});
    setCropAppliedMap({});
    setTrimAppliedMap({});
    setDescriptions({});
  };

  return (
    <View className="relative bg-white">
      {/* Scroll to latest message */}

      {showScrollButton &&
        !isMinimized &&
        !loadingMessages && (
          <TouchableOpacity
            onPress={scrollToLatest}
            activeOpacity={0.8}
            className={`absolute right-3 z-50 bg-blue-800 rounded-full px-3 py-2 flex-row items-center justify-center ${
              blockAllInput ? "bottom-6" : "bottom-24"
            }`}
          >
            {unreadCount > 0 && (
              <Text className="text-white text-xs font-bold mr-2">
                {unreadCount}
              </Text>
            )}

            <ChevronDown size={17} color="#FFFFFF" />
          </TouchableOpacity>
        )}

      {/* Group restriction */}

      {!isAdmin &&
        onlyAdminSend &&
        status === "approved" && (
          <View className="py-3 px-4">
            <Text className="text-center text-gray-500 text-sm">
              Only admins can send messages in this group
            </Text>
          </View>
        )}

      {!blockAllInput && !loadingMessages && (
        <>
          {/* Reply preview */}

          {replyingTo && (
            <View className="mx-2 mb-2 bg-gray-900 rounded-xl px-3 py-3 flex-row items-center border-l-4 border-blue-500">
              <View className="flex-1">
                <Text className="text-white font-semibold text-sm mb-1">
                  Replying to{" "}
                  {replyingTo.sender_id === authUser.id
                    ? "You"
                    : replyingTo?.sender?.first_name || "User"}
                </Text>

                <Text
                  numberOfLines={2}
                  className="text-gray-300 text-xs"
                >
                  {getPreviewText(replyingTo)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setReplyingTo(null)}
                className="p-2"
              >
                <X size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}

          {/* Normal input */}

          {!recording && (
            <View className="flex-row items-end px-2 py-2 gap-2 bg-white">
              {/* Voice recording button */}

              <Pressable
                onPressIn={handleHoldStart}
                onPressOut={handleHoldEnd}
                disabled={blockAllInput}
                className="w-11 h-11 rounded-full bg-gray-200 items-center justify-center"
              >
                <Mic size={22} color="#111827" />
              </Pressable>

              {/* Attachment button */}

              <TouchableOpacity
                onPress={() => setShowMenu((previous) => !previous)}
                className="w-11 h-11 rounded-full bg-gray-200 items-center justify-center"
              >
                <Paperclip size={21} color="#111827" />
              </TouchableOpacity>

              {/* Message input */}

              <View className="flex-1 min-h-11 max-h-32 flex-row items-center border border-gray-300 rounded-3xl px-3">
                <TextInput
                  ref={textareaRef}
                  value={text}
                  onChangeText={setText}
                  multiline
                  placeholder="Type a message..."
                  placeholderTextColor="#9CA3AF"
                  textAlignVertical="center"
                  className="flex-1 text-gray-900 text-base py-2"
                  style={{ maxHeight: 112 }}
                  returnKeyType="default"
                />

                <TouchableOpacity
                  onPress={() => setShowEmojiModal(true)}
                  className="p-2"
                >
                  <Smile size={22} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Send button */}

              {text.trim().length > 0 && (
                <TouchableOpacity
                  onPress={handleSendText}
                  className="w-11 h-11 rounded-full bg-green-500 items-center justify-center"
                >
                  <Send size={21} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Recording controls */}

          {recording && (
            <View className="mx-3 my-2 px-4 py-3 rounded-full border border-gray-200 bg-white flex-row items-center justify-between shadow-sm">
              <TouchableOpacity
                onPress={cancelRecording}
                className="p-2"
              >
                <Trash2 size={20} color="#DC2626" />
              </TouchableOpacity>

              <Text className="text-gray-900 font-mono font-bold">
                {formatTime(duration)}
              </Text>

              <View className="flex-1 mx-3">
                <VoiceWave active={!paused} />
              </View>

              <TouchableOpacity
                onPress={handlePauseResume}
                className="p-2"
              >
                {paused ? (
                  <Play size={23} color="#111827" />
                ) : (
                  <Pause size={23} color="#111827" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  recordingStartedRef.current = false;
                  clearInterval(timerRef?.current);
                  stopRecording?.();
                }}
                className="w-10 h-10 rounded-full bg-green-500 items-center justify-center ml-2"
              >
                <Send size={19} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

      {/* Attachment menu */}

      <AttachmentMenu
        show={showMenu}
        onClose={() => setShowMenu(false)}
        onPick={handlePick}
      />

      {/* Emoji picker */}

      <Modal
        visible={showEmojiModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmojiModal(false)}
      >
        <Pressable
          onPress={() => setShowEmojiModal(false)}
          className="flex-1 bg-black/30 justify-end"
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            className="bg-white rounded-t-3xl px-4 pt-4 pb-8"
          >
            <View className="flex-row justify-between items-center mb-4">
              <Text className="font-bold text-gray-900 text-base">
                Choose an emoji
              </Text>

              <TouchableOpacity
                onPress={() => setShowEmojiModal(false)}
              >
                <X size={22} color="#374151" />
              </TouchableOpacity>
            </View>

            <View className="flex-row flex-wrap">
              {emojis.map((emoji, index) => (
                <TouchableOpacity
                  key={`${emoji}-${index}`}
                  onPress={() => onEmojiClick(emoji)}
                  className="w-[12.5%] h-12 items-center justify-center"
                >
                  <Text className="text-2xl">{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Confirm document/audio send */}

      <ConfirmSendModal
        show={showConfirm}
        files={files}
        username={
          activeChat?.other_user?.first_name || "User"
        }
        onCancel={() => {
          setShowConfirm(false);
          setFiles([]);
          setPreviewUrls([]);
          setSelected([]);
        }}
        onConfirm={handleConfirmSend}
      />

      {/* Image/video preview */}

      <MediaPreviewModal
        show={showPreview}
        files={files}
        previewUrls={previewUrls}
        caption={caption}
        setCaption={setCaption}
        setCroppedAreaPixels={setCroppedAreaPixels}
        croppedAreaPixels={croppedAreaPixels}
        croppedImages={croppedImages}
        setCroppedImages={setCroppedImages}
        setCropAppliedMap={setCropAppliedMap}
        crop={crop}
        setCrop={setCrop}
        cropAppliedMap={cropAppliedMap}
        selected={selected}
        zoomMap={zoomMap}
        setZoomMap={setZoomMap}
        onClose={closeMediaPreview}
        onSend={({ selectedFiles, descriptions: selectedDescriptions }) => {
          // Keep selected file state in sync before sending.
          if (selectedFiles?.length) {
            setFiles(selectedFiles);
          }

          sendFile?.({
            selectedFiles,
            descriptions: selectedDescriptions,
          });

          setShowPreview(false);
        }}
        activeIndex={activeIndex}
        setActiveIndex={setActiveIndex}
        descriptions={descriptions}
        setDescriptions={setDescriptions}
        setDurationMap={setDurationMap}
        durationMap={durationMap}
        trimMap={trimMap}
        setTrimMap={setTrimMap}
        dragType={dragType}
        setDragType={setDragType}
        trimAppliedMap={trimAppliedMap}
        setTrimAppliedMap={setTrimAppliedMap}
      />
    </View>
  );
}
