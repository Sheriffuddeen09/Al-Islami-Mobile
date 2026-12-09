
import { useState, useEffect, useRef, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Modal,
  Alert,
  Platform,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { useAudioRecorder, RecordingPresets } from "expo-audio";

import {
  MessageCircleCode,
  User,
  ArrowLeft,
} from "lucide-react-native";

import Toast from "react-native-toast-message";

import api from "../../Api/axios";
import ChatList from "./ChatList";
import MessageBox from "./MessageBox";
import ActiveUsers from "./ActiveUsers";

import {
  encryptMessage,
  decryptMessage,
} from "../../utils/encryption";

import { useAuth } from "../../layout/AuthProvider";

export default function ChatComponent({
  replyingTo,
  setReplyingTo,
  chats,
  setChats,
  activeChat,
  setActiveChat,
  setChatFilter,
  chatFilter,
  loadingChats,
  loadingMessages,
  unreadTotal,
  authUser,
  isTyping,
  setIsTyping,
  chatId,
  setMobileView,
  bottomRef,
  openChat,
  isLargeScreen,
  mobileView,
  setMessages,
  messages,
  messageRefs,
  unreadCount,
  setUnreadCount,
  lastReadMessageId,
  setLastReadMessageId,
  messagesCacheRef,
  isNavigatingRef,
  setShowSettings,
  showSettings,
  uiMode,
  isMinimized,
  setIsMinimized,
  setUiMode,
  loadingExploring,
  exploreCommunities,
  setExploreCommunities,
  loading,
  communities,
  setCommunities,
  openCommunity,
  setMobileViewCommunity,
  mobileViewCommunity,
  lastOpenedCommunity,
  activeCommunity,
  setActiveCommunity,
  loadingMessagesCommunity,
  setLoadingMessagesCommunity,
  communityMessages,
  setCommunityMessages,
  messageCommunityRefs,
  messagesCommunityEndRef,
  firstUnreadMessageId,
  unreadDividerRef,
  communityContainerRef,
  incomingCall,
  setIncomingCall,
  callMode,
  setCallMode,
  meetingData,
  setMeetingData,
  communityMessagesCache,
  hasUnreadCommunity,
  openUserReels,
  reelUsers,
  handleReelCreated,
  setMessagesMap,
  setShowList,
  fetchChats,
}) {
  const { user } = useAuth();

  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [text, setText] = useState("");

  const [files, setFiles] = useState([]);
  const [caption, setCaption] = useState("");
  const [descriptions, setDescriptions] = useState({});

  const [selected, setSelected] = useState([]);
  const [croppedImages, setCroppedImages] = useState({});
  const [cropAppliedMap, setCropAppliedMap] = useState({});
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  const [zoomMap, setZoomMap] = useState({});
  const [trimMap, setTrimMap] = useState({});
  const [durationMap, setDurationMap] = useState({});
  const [trimAppliedMap, setTrimAppliedMap] = useState({});

  const [toast, setToast] = useState(null);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [showPreview, setShowPreview] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const [showChannel, setShowChannel] = useState(false);

  const [forwardMessage, setForwardMessage] = useState({
    open: false,
    messages: [],
  });

  const [showAvatarPreview, setShowAvatarPreview] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);

  const [showMobileChatList, setShowMobileChatList] = useState(
    !activeChat
  );

  const [showMobileProfile, setShowMobileProfile] = useState(false);

  const timerRef = useRef(null);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const isGroup = activeChat?.type === "group";

  const other =
    activeChat?.other_user ??
    activeChat?.other ??
    (
      activeChat?.teacher_id === user?.id
        ? activeChat?.student
        : activeChat?.teacher
    );

  const activeChatUserId = Number(other?.id);

  const activeChatReelUserIndex = Array.isArray(reelUsers)
    ? reelUsers.findIndex((reelUser) => {
        const reelUserId = Number(
          reelUser?.user?.id ?? reelUser?.user_id
        );

        const reels = Array.isArray(reelUser?.reels)
          ? reelUser.reels
          : [];

        const reelUserIds = reels.map((reel) =>
          Number(reel?.user_id)
        );

        return (
          reelUserId === activeChatUserId ||
          reelUserIds.includes(activeChatUserId)
        );
      })
    : -1;

  const activeChatUserReels =
    activeChatReelUserIndex >= 0 &&
    Array.isArray(
      reelUsers?.[activeChatReelUserIndex]?.reels
    )
      ? reelUsers[activeChatReelUserIndex].reels
      : [];

  const hasActiveChatReel = activeChatUserReels.length > 0;

  const hasUnviewedActiveChatReel = activeChatUserReels.some(
    (reel) => reel?.has_viewed !== true
  );

  const displayName = isGroup
    ? activeChat?.group_name ||
      activeChat?.name ||
      "Unnamed Group"
    : `${other?.first_name ?? ""} ${other?.last_name ?? ""}`.trim();

  const avatarName = isGroup
    ? displayName
    : other?.first_name ?? "";

  const colors = [
    "#F87171",
    "#60A5FA",
    "#4ADE80",
    "#C084FC",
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
    "#A78BFA",
    "#38BDF8",
    "#94A3B8",
    "#9CA3AF",
    "#A1A1AA",
    "#A8A29E",
    "#A3A3A3",
    "#EF4444",
    "#3B82F6",
  ];

  const getColor = (name = "") => {
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const showToast = (message, type = "success") => {
    Toast.show({
      type,
      text1: message,
      visibilityTime: 3000,
    });
  };

  const toggleMinimize = () => {
    setIsMinimized((prev) => !prev);
  };

  const toggleSettings = () => {
    setShowSettings((prev) => !prev);
    setShowMobileProfile((prev) => !prev);
  };

  const handleSeeAll = () => {
    setUiMode("full");
    setShowMobileChatList(true);
  };

  const onCloseAll = () => {
    setUiMode("popup");
  };

  const goBack = () => {
    if (showMobileProfile || mobileView === "settings") {
      setShowMobileProfile(false);
      setShowSettings(false);
      setMobileView("messages");
      return;
    }

    if (activeChat) {
      setActiveChat(null);
      setShowMobileChatList(true);
      setMobileView("chatlist");
      return;
    }

    setShowMobileChatList(true);
  };

  const scrollToBottom = (animated = true) => {
    requestAnimationFrame(() => {
      if (bottomRef?.current?.scrollToEnd) {
        bottomRef.current.scrollToEnd({ animated });
      }
    });
  };

  const sendText = async () => {
    if (!text.trim()) return;

    const reply = replyingTo;
    const originalText = text.trim();
    const tempId = Date.now();

    setReplyingTo(null);

    const tempMessage = {
      id: tempId,
      message: originalText,
      type: "text",
      sender_id: authUser.id,
      sender: authUser,
      status: "sending",
      created_at: new Date().toISOString(),
      replied_to: reply || null,
    };

    setMessages((prev) => [...prev, tempMessage]);
    setText("");

    scrollToBottom(false);

    try {
      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      if (!chatKey) {
        throw new Error("Chat encryption key not found");
      }

      const { encrypted, iv } = await encryptMessage(
        originalText,
        chatKey
      );

      const { data } = await api.post("/api/messages", {
        chat_id: chatId,
        message: encrypted,
        iv,
        type: "text",
        replied_to: reply ? reply.id : null,
      });

      setMessages((prev) => {
        const updated = prev.map((message) =>
          message.id === tempId
            ? {
                ...message,
                ...data,
                message: originalText,
                replied_to:
                  data.replied_message || reply || null,
                status: "sent",
              }
            : message
        );

        messagesCacheRef.current[chatId] = updated;

        return updated;
      });

      await fetchChats();
    } catch (error) {
      console.error("SEND MESSAGE ERROR:", error);

      setMessages((prev) =>
        prev.map((message) =>
          message.id === tempId
            ? { ...message, status: "failed" }
            : message
        )
      );

      showToast(
        error?.message || "Failed to send message",
        "error"
      );
    }
  };

  const startRecording = async () => {
    try {
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      setRecording(true);
      setPaused(false);
    } catch (error) {
      console.error("RECORDING ERROR:", error);
      showToast("Unable to start recording", "error");
    }
  };

  const pauseRecording = async () => {
    try {
      if (paused) {
        audioRecorder.record();
        setPaused(false);
      } else {
        await audioRecorder.pause();
        setPaused(true);
      }
    } catch (error) {
      console.error(error);
      showToast("Unable to pause recording", "error");
    }
  };

  const stopRecording = async () => {
    const reply = replyingTo;

    setReplyingTo(null);

    try {
      if (!recording) return;

      await audioRecorder.stop();

      setRecording(false);
      setPaused(false);

      const uri = audioRecorder.uri;

      if (!uri) {
        throw new Error("Recording file not found");
      }

      const tempId = Date.now();

      const tempMessage = {
        id: tempId,
        type: "voice",
        sender_id: authUser.id,
        sender: authUser,
        status: "sending",
        local: uri,
        replied_to: reply || null,
        files: [
          {
            file_url: uri,
            type: "voice",
          },
        ],
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, tempMessage]);
      scrollToBottom(false);

      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      if (!chatKey) {
        throw new Error("Chat encryption key not found");
      }

      const form = new FormData();

      form.append("chat_id", String(chatId));

      form.append("voice", {
        uri,
        name: "voice.m4a",
        type: "audio/m4a",
      });

      if (reply?.id && !isNaN(reply.id)) {
        form.append("replied_to", String(reply.id));
      }

      const res = await api.post(
        "/api/messages/voice",
        form,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      setMessages((prev) =>
        prev.map((message) =>
          message.id === tempId
            ? {
                ...res.data.message,
                replied_to:
                  reply ||
                  res.data.message.replied_message ||
                  null,
                files: res.data.message.files || [
                  {
                    file_url:
                      res.data.message.file_url ||
                      res.data.message.file,
                    type: "voice",
                  },
                ],
                local: null,
                sender: res.data.message.sender || authUser,
                status: "sent",
              }
            : message
        )
      );

      scrollToBottom(true);
      await fetchChats();
    } catch (error) {
      console.error("VOICE SEND ERROR:", error);

      setMessages((prev) =>
        prev.map((message) =>
          message.status === "sending" &&
          message.type === "voice"
            ? { ...message, status: "failed" }
            : message
        )
      );

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to send voice message",
        "error"
      );
    }
  };

  const getType = (file) => {
    const type = file.mimeType || file.type || "";

    if (type.startsWith("image/")) return "image";
    if (type.startsWith("video/")) return "video";
    if (type.startsWith("audio/")) return "audio";

    return "file";
  };

  const pickImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (result.canceled) return;

      const selectedFiles = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName || `image_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
        mimeType: asset.mimeType || "image/jpeg",
        size: asset.fileSize || 0,
      }));

      setFiles(selectedFiles);
      setPreviewUrls(selectedFiles.map((file) => file.uri));
      setShowPreview(true);
      setActiveIndex(0);
    } catch (error) {
      console.error(error);
      showToast("Unable to select images", "error");
    }
  };

  const pickVideos = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (result.canceled) return;

      const selectedFiles = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName || `video_${Date.now()}.mp4`,
        type: asset.mimeType || "video/mp4",
        mimeType: asset.mimeType || "video/mp4",
        size: asset.fileSize || 0,
        duration: asset.duration || 0,
      }));

      setFiles(selectedFiles);
      setPreviewUrls(selectedFiles.map((file) => file.uri));
      setShowPreview(true);
      setActiveIndex(0);
    } catch (error) {
      console.error(error);
      showToast("Unable to select videos", "error");
    }
  };

  const pickDocuments = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const selectedFiles = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || "application/octet-stream",
        mimeType: asset.mimeType || "application/octet-stream",
        size: asset.size || 0,
      }));

      setFiles(selectedFiles);
      setPreviewUrls(selectedFiles.map((file) => file.uri));
      setShowPreview(true);
      setActiveIndex(0);
    } catch (error) {
      console.error(error);
      showToast("Unable to select documents", "error");
    }
  };

  const pickAudio = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "audio/*",
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const selectedFiles = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType || "audio/mpeg",
        mimeType: asset.mimeType || "audio/mpeg",
        size: asset.size || 0,
      }));

      setFiles(selectedFiles);
      setPreviewUrls(selectedFiles.map((file) => file.uri));
      setShowPreview(true);
      setActiveIndex(0);
    } catch (error) {
      console.error(error);
      showToast("Unable to select audio", "error");
    }
  };

  const sendFile = async ({ descriptions: passedDescriptions } = {}) => {
    if (!files.length) return;

    const reply = replyingTo;

    setReplyingTo(null);

    const tempId = Date.now();

    const filesToSend = [...files];

    const descriptionsToSend = {
      ...descriptions,
      ...(passedDescriptions || {}),
    };

    const firstType = getType(filesToSend[0]);

    const allSameType = filesToSend.every(
      (file) => getType(file) === firstType
    );

    if (!allSameType) {
      showToast(
        "You cannot mix images, videos, audio, and documents",
        "error"
      );
      return;
    }

    const hasDescription = filesToSend.some(
      (_, index) =>
        typeof descriptionsToSend[index] === "string" &&
        descriptionsToSend[index].trim() !== ""
    );

    const onlyImagesAndVideos = filesToSend.every((file) =>
      ["image", "video"].includes(getType(file))
    );

    const shouldGroup =
      filesToSend.length > 1 &&
      onlyImagesAndVideos &&
      !hasDescription;

    const captionToSend = caption.trim();

    const filesWithMeta = filesToSend.map((file, index) => ({
      file_url: file.uri,
      file_name: file.name,
      type: getType(file),
      duration: file.duration || null,
      description: descriptionsToSend[index] || "",
    }));

    let tempMessages = [];

    if (shouldGroup) {
      tempMessages = [
        {
          id: tempId,
          type: firstType,
          sender_id: authUser.id,
          sender: authUser,
          status: "sending",
          files: filesWithMeta,
          originalFiles: filesToSend,
          message: captionToSend,
          replied_to: reply || null,
          created_at: new Date().toISOString(),
          group_id: `temp_${tempId}`,
        },
      ];
    } else {
      tempMessages = filesWithMeta.map((file, index) => ({
        id: `${tempId}_${index}`,
        type: file.type,
        sender_id: authUser.id,
        sender: authUser,
        status: "sending",
        files: [file],
        originalFiles: [filesToSend[index]],
        message: index === 0 ? captionToSend : "",
        replied_to: index === 0 ? reply || null : null,
        created_at: new Date().toISOString(),
        group_id: null,
      }));
    }

    setMessages((prev) => [...prev, ...tempMessages]);
    scrollToBottom(false);

    try {
      const form = new FormData();

      form.append("chat_id", String(chatId));

      filesToSend.forEach((file, index) => {
        const type = getType(file);

        form.append("files[]", {
          uri: file.uri,
          name: file.name || `upload_${index}`,
          type: file.mimeType || file.type || "application/octet-stream",
        });

        form.append(
          "descriptions[]",
          descriptionsToSend[index] || ""
        );

        const trim = trimMap[index] || {
          start: 0,
          end: 0,
        };

        form.append(
          "trim_start[]",
          type === "video" ? String(trim.start) : "0"
        );

        form.append(
          "trim_end[]",
          type === "video" ? String(trim.end) : "0"
        );

        form.append("types[]", type);
      });

      if (captionToSend) {
        const chatKey = await AsyncStorage.getItem(
          `chat_key_${chatId}`
        );

        if (!chatKey) {
          throw new Error("Encryption key missing");
        }

        const encrypted = await encryptMessage(
          captionToSend,
          chatKey
        );

        form.append("message", encrypted.encrypted);
        form.append("iv", encrypted.iv);
      } else {
        form.append("message", "");
        form.append("iv", "");
      }

      if (reply?.id && !isNaN(reply.id)) {
        form.append("replied_to", String(reply.id));
      }

      const res = await api.post("/api/messages", form, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const serverMessages = res.data.messages || [];

      if (!serverMessages.length) {
        throw new Error("No messages returned from server.");
      }

      const chatKey = await AsyncStorage.getItem(
        `chat_key_${chatId}`
      );

      const normalized = await Promise.all(
        serverMessages.map(async (message) => {
          let decryptedMessage = message.message;

          if (message.message && message.iv && chatKey) {
            try {
              decryptedMessage = await decryptMessage(
                message.message,
                message.iv,
                chatKey
              );
            } catch (error) {
              console.log("Immediate decrypt failed", error);
            }
          }

          let normalizedFiles = [];

          if (
            Array.isArray(message.files) &&
            message.files.length
          ) {
            normalizedFiles = message.files.map((file) => ({
              ...file,
              description: file.description || "",
            }));
          } else if (message.file_url) {
            normalizedFiles = [
              {
                id: message.id,
                file_url: message.file_url,
                file_name: message.file_name,
                type: message.type,
                duration: message.duration,
                description: message.description || "",
              },
            ];
          }

          return {
            ...message,
            message: decryptedMessage,
            files: normalizedFiles,
            is_forwarded: Boolean(message.is_forwarded),
            replied_to: reply
              ? {
                  id: reply.id,
                  message: reply.message,
                  type: reply.type,
                  sender: reply.sender,
                }
              : message.replied_to ||
                message.replyTo ||
                null,
            status: "sent",
          };
        })
      );

      setMessages((prev) => {
        const filtered = prev.filter((message) => {
          if (message.id === tempId) return false;

          if (
            typeof message.id === "string" &&
            message.id.startsWith(`${tempId}_`)
          ) {
            return false;
          }

          return true;
        });

        return [...filtered, ...normalized];
      });

      setDescriptions({});
      setActiveIndex(0);

      scrollToBottom(true);

      await fetchChats();
    } catch (error) {
      console.error("SEND FILE ERROR:", error);

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Something went wrong",
        "error"
      );

      setMessages((prev) =>
        prev.map((message) => {
          const isTemp =
            message.id === tempId ||
            (
              typeof message.id === "string" &&
              message.id.startsWith(`${tempId}_`)
            );

          return isTemp
            ? { ...message, status: "failed" }
            : message;
        })
      );
    } finally {
      setShowPreview(false);
      setFiles([]);
      setPreviewUrls([]);
      setCaption("");
      setCroppedImages({});
      setCropAppliedMap({});
      setCrop({ x: 0, y: 0 });
      setZoomMap({});
      setCroppedAreaPixels(null);
      setSelected([]);
      setTrimMap({});
      setDurationMap({});
      setTrimAppliedMap({});
    }
  };

  const handlePick = (type) => {
    if (type === "image") pickImages();
    else if (type === "video") pickVideos();
    else if (type === "document") pickDocuments();
    else if (type === "audio") pickAudio();
  };

  const handleOpenChat = (...args) => {
    openChat(...args);
    setShowMobileChatList(false);
    setShowMobileProfile(false);
    setShowSettings(false);
    setMobileView("messages");
  };

  const renderChatList = () => (
    <View className="flex-1 bg-white">
      <ChatList
        handleReelCreated={handleReelCreated}
        openUserReels={openUserReels}
        reelUsers={reelUsers}
        communityMessagesCache={communityMessagesCache}
        hasUnreadCommunity={hasUnreadCommunity}
        communityContainerRef={communityContainerRef}
        setExploreCommunities={setExploreCommunities}
        exploreCommunities={exploreCommunities}
        loading={loading}
        chatCommunitys={chats}
        loadingExploring={loadingExploring}
        setMobileViewCommunity={setMobileViewCommunity}
        mobileViewCommunity={mobileViewCommunity}
        lastOpenedCommunity={lastOpenedCommunity}
        openCommunity={openCommunity}
        messagesCacheRef={messagesCacheRef}
        chats={chats}
        authUserId={authUser.id}
        openChat={handleOpenChat}
        chatFilter={chatFilter}
        setChatFilter={setChatFilter}
        unreadTotal={unreadTotal}
        activeChat={activeChat}
        setChats={setChats}
        loadingChats={loadingChats}
        messages={messages}
        setUnreadCount={setUnreadCount}
        setActiveChat={setActiveChat}
        setLastReadMessageId={setLastReadMessageId}
        communities={communities}
        setCommunities={setCommunities}
        activeCommunity={activeCommunity}
        setActiveCommunity={setActiveCommunity}
        loadingMessagesCommunity={loadingMessagesCommunity}
        setMessages={setMessages}
        showChannel={showChannel}
        setShowChannel={setShowChannel}
        setLoadingMessagesCommunity={setLoadingMessagesCommunity}
        communityMessages={communityMessages}
        setCommunityMessages={setCommunityMessages}
        messageCommunityRefs={messageCommunityRefs}
        messagesCommunityEndRef={messagesCommunityEndRef}
        firstUnreadMessageId={firstUnreadMessageId}
        onSeeAll={handleSeeAll}
        onMinimize={toggleMinimize}
        onToggleSettings={toggleSettings}
        isMinimized={isMinimized}
        setIsMinimized={setIsMinimized}
        setUiMode={setUiMode}
        setShowSettings={setShowSettings}
        onCloseAll={onCloseAll}
        uiMode={uiMode}
      />
    </View>
  );

  const renderMessageBox = () => (
    <View className="flex-1 bg-white">
      {activeChat ? (
        <MessageBox
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          descriptions={descriptions}
          setDescriptions={setDescriptions}
          setShowList={setShowList}
          isLargeScreen={isLargeScreen}
          messagesCacheRef={messagesCacheRef}
          setMessagesMap={setMessagesMap}
          handleReelCreated={handleReelCreated}
          openUserReels={openUserReels}
          reelUsers={reelUsers}
          forwardMessage={forwardMessage}
          setForwardMessage={setForwardMessage}
          showMeetingModal={showMeetingModal}
          setShowMeetingModal={setShowMeetingModal}
          incomingCall={incomingCall}
          setIncomingCall={setIncomingCall}
          meetingData={meetingData}
          setMeetingData={setMeetingData}
          callMode={callMode}
          setCallMode={setCallMode}
          showSettings={showSettings}
          onToggleSettings={toggleSettings}
          showChannel={showChannel}
          openCommunity={openCommunity}
          unreadDividerRef={unreadDividerRef}
          setChats={setChats}
          openChat={handleOpenChat}
          messageRefs={messageRefs}
          setLastReadMessageId={setLastReadMessageId}
          activeChat={activeChat}
          messages={messages}
          setMessages={setMessages}
          authUser={authUser}
          loadingMessages={loadingMessages}
          isTyping={isTyping}
          setIsTyping={setIsTyping}
          onBack={goBack}
          chatId={chatId}
          bottomRef={bottomRef}
          setToast={setToast}
          setActiveChat={setActiveChat}
          chats={chats}
          replyingTo={replyingTo}
          setReplyingTo={setReplyingTo}
          paused={paused}
          trimMap={trimMap}
          trimAppliedMap={trimAppliedMap}
          stopRecording={stopRecording}
          startRecording={startRecording}
          pauseRecording={pauseRecording}
          sendText={sendText}
          sendFile={sendFile}
          zoomMap={zoomMap}
          setTrimAppliedMap={setTrimAppliedMap}
          setTrimMap={setTrimMap}
          recording={recording}
          setDurationMap={setDurationMap}
          setShowPreview={setShowPreview}
          durationMap={durationMap}
          setZoomMap={setZoomMap}
          selected={selected}
          cropAppliedMap={cropAppliedMap}
          croppedAreaPixels={croppedAreaPixels}
          setCrop={setCrop}
          crop={crop}
          setCropAppliedMap={setCropAppliedMap}
          setCroppedImages={setCroppedImages}
          croppedImages={croppedImages}
          setCroppedAreaPixels={setCroppedAreaPixels}
          setCaption={setCaption}
          caption={caption}
          previewUrls={previewUrls}
          files={files}
          showPreview={showPreview}
          text={text}
          setText={setText}
          fileInputRef={null}
          toast={toast}
          setPreviewUrls={setPreviewUrls}
          setSelected={setSelected}
          setFiles={setFiles}
          timerRef={timerRef}
          setRecording={setRecording}
          audioChunksRef={null}
          mediaRecorderRef={null}
          setPaused={setPaused}
          unreadCount={unreadCount}
          setUnreadCount={setUnreadCount}
          loadingChats={loadingChats}
          lastReadMessageId={lastReadMessageId}
          communities={communities}
          setActiveCommunity={setActiveCommunity}
          setShowChannel={setShowChannel}
          setCommunityMessages={setCommunityMessages}
          isNavigatingRef={isNavigatingRef}
          setMobileView={setMobileView}
          mobileView={mobileView}
          setUiMode={setUiMode}
          isMinimized={isMinimized}
          setIsMinimized={setIsMinimized}
          uiMode={uiMode}
          onPickAttachment={handlePick}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-28 h-28 rounded-full border-4 border-green-200 items-center justify-center mb-6">
            <View className="w-20 h-20 rounded-full border-2 border-gray-400 items-center justify-center">
              <MessageCircleCode size={38} color="#16A34A" />
            </View>
          </View>

          <Text className="text-lg font-semibold text-green-500">
            No Chat Selected
          </Text>

          <Text className="text-base font-semibold text-center mt-2 text-gray-600">
            Choose a conversation to start chatting.
          </Text>
        </View>
      )}
    </View>
  );

  const renderProfile = () => (
    <View className="flex-1 bg-white">
      {activeChat ? (
        <ActiveUsers
          activeChatReelUserIndex={activeChatReelUserIndex}
          hasActiveChatReel={hasActiveChatReel}
          hasUnviewedActiveChatReel={hasUnviewedActiveChatReel}
          openUserReels={openUserReels}
          reelUsers={reelUsers}
          forwardMessage={forwardMessage}
          setForwardMessage={setForwardMessage}
          incomingCall={incomingCall}
          setIncomingCall={setIncomingCall}
          setCallMode={setCallMode}
          showMeetingModal={showMeetingModal}
          setShowMeetingModal={setShowMeetingModal}
          avatarName={avatarName}
          isGroup={isGroup}
          displayName={displayName}
          getColor={getColor}
          getInitial={getInitial}
          setShowAvatarPreview={setShowAvatarPreview}
          chats={chats}
          activeChat={activeChat}
          setActiveChat={setActiveChat}
          setChats={setChats}
          openChat={handleOpenChat}
          loadingChats={loadingChats}
          setMessages={setMessages}
          onHeaderClick={() => {
            setShowSettings(false);
            setShowMobileProfile(false);
          }}
          uiMode={uiMode}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-28 h-28 rounded-full border-4 border-green-200 items-center justify-center mb-6">
            <View className="w-20 h-20 rounded-full border-2 border-gray-400 items-center justify-center">
              <User size={38} color="#6B7280" />
            </View>
          </View>

          <Text className="text-lg font-semibold text-green-500">
            No Profile Selected
          </Text>

          <Text className="text-base text-center font-semibold mt-2 text-gray-600">
            Select a chat to view user profile and settings.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-white">
      {uiMode === "full" ? (
        <View className="flex-1 flex-row bg-white">
          {renderChatList()}
          {renderMessageBox()}
          {renderProfile()}
        </View>
      ) : (
        <>
          {activeChat && !showMobileChatList ? (
            <>
              <View className="flex-row items-center justify-between px-3 py-2 border-b border-gray-200 bg-white">
                <TouchableOpacity
                  onPress={goBack}
                  className="w-10 h-10 items-center justify-center"
                >
                  <ArrowLeft size={23} color="#374151" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShowMobileProfile(true)}
                  className="flex-1 flex-row items-center ml-2"
                >
                  {isGroup && activeChat?.image_url ? (
                    <Image
                      source={{ uri: activeChat.image_url }}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <View
                      className="w-10 h-10 rounded-full items-center justify-center"
                      style={{ backgroundColor: getColor(avatarName) }}
                    >
                      <Text className="text-white font-bold text-lg">
                        {getInitial(avatarName)}
                      </Text>
                    </View>
                  )}

                  <View className="ml-3 flex-1">
                    <Text className="font-semibold text-gray-900">
                      {displayName || "Chat"}
                    </Text>
                    <Text className="text-xs text-gray-500">
                      {isGroup ? "Group conversation" : "Conversation"}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShowMobileProfile(true)}
                  className="px-3 py-2"
                >
                  <User size={22} color="#374151" />
                </TouchableOpacity>
              </View>

              {showMobileProfile ? renderProfile() : renderMessageBox()}
            </>
          ) : (
            renderChatList()
          )}
        </>
      )}

      <Modal
        visible={showAvatarPreview}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAvatarPreview(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowAvatarPreview(false)}
          className="flex-1 bg-black/85 items-center justify-center px-6"
        >
          {isGroup && activeChat?.image_url ? (
            <Image
              source={{ uri: activeChat.image_url }}
              resizeMode="cover"
              className="w-80 h-80 rounded-2xl"
            />
          ) : (
            <View
              className="w-72 h-72 rounded-full items-center justify-center"
              style={{ backgroundColor: getColor(avatarName) }}
            >
              <Text className="text-white text-[140px] font-bold">
                {getInitial(avatarName)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}
