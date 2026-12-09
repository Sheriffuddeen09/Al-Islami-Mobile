
import React, {
  useState,
  useRef,
} from "react";

import {
  View,
} from "react-native";

import {
  useAudioRecorder,
  RecordingPresets,
  AudioModule,
  setAudioModeAsync,
} from "expo-audio";

import CommunityInput from "./CommunityInput";
import api from "../../Api/axios";
import Toast from "react-native-toast-message";

const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000"
).replace(/\/$/, "");

export default function InputComponent({
  activeCommunity,
  setMessages,
  textCommunity,
  setTextCommunity,
  authUser,
  replyingToCommunity,
  setReplyingToCommunity,
  communityMessageAction,
  bottomRef,
  unreadCount,
  showScrollButton,
  setShowScrollButton,
  communityMessages,
  loadingMessages,
  setLastReadMessageId,
  myId,
  setCommunities,
  latestMessage,
  messagesCommunityEndRef,
  communityMessagesCache,
}) {
  /*
  |--------------------------------------------------------------------------
  | FILE AND PREVIEW STATES
  |--------------------------------------------------------------------------
  */

  const [files, setFiles] = useState([]);
  const [captionCommunity, setCaptionCommunity] = useState("");
  const [previewUrlsCommunity, setPreviewUrlsCommunity] = useState([]);
  const [croppedImagesCommunity, setCroppedImagesCommunity] = useState({});
  const [showPreviewCommunity, setShowPreviewCommunity] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState([]);
  const [cropAppliedMapCommunity, setCropAppliedMapCommunity] = useState({});
  const [cropCommunity, setCropCommunity] = useState({
    x: 0,
    y: 0,
  });
  const [trimMapCommunity, setTrimMapCommunity] = useState({});
  const [durationMapCommunity, setDurationMapCommunity] = useState({});
  const [trimAppliedMapCommunity, setTrimAppliedMapCommunity] = useState({});

  /*
  |--------------------------------------------------------------------------
  | NATIVE AUDIO RECORDING
  |--------------------------------------------------------------------------
  */

  const [recordingCommunity, setRecordingCommunity] = useState(false);
  const [paused, setPaused] = useState(false);
  const [duration, setDuration] = useState(0);

  const audioRecorder = useAudioRecorder(
    RecordingPresets.HIGH_QUALITY
  );

  const mediaRecorderRefCommunity = useRef(null);
  const audioChunksRefCommunity = useRef([]);
  const timerRefCommunity = useRef(null);
  const pausedRefCommunity = useRef(false);

  const recordingStartedAtRef = useRef(null);

  /*
  |--------------------------------------------------------------------------
  | OTHER STATES
  |--------------------------------------------------------------------------
  */

  const [showEmojiCommunity, setShowEmojiCommunity] = useState(false);
  const holdTimeoutCommunity = useRef(null);

  const [showMenuCommunity, setShowMenuCommunity] = useState(false);
  const [showConfirmCommunity, setShowConfirmCommunity] = useState(false);

  const [fileTypeCommunity, setFileTypeCommunity] = useState(null);
  const [selectedTypeCommunity, setSelectedTypeCommunity] = useState(null);
  const [dragTypeCommunity, setDragTypeCommunity] = useState(null);

  const textareaRefCommunity = useRef(null);
  const fileInputRefCommunity = useRef(null);

  const [showSendOptions, setShowSendOptions] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | COMMUNITY PERMISSIONS
  |--------------------------------------------------------------------------
  */

  const status = activeCommunity?.membership_status;

  const isAdmin =
    Number(activeCommunity?.creator_id) === Number(authUser?.id) ||
    Number(activeCommunity?.owner_id) === Number(authUser?.id);

  const onlyAdminSend = Boolean(
    activeCommunity?.only_admin_can_message
  );

  const isPending = status === "pending";
  const isRejected = status === "rejected";

  const isRemoved = !isAdmin && !status;

  const canSendMessage =
    isAdmin ||
    (status === "approved" && !onlyAdminSend);

  const blockAllInput =
    isPending ||
    isRejected ||
    isRemoved ||
    (Boolean(status) && !canSendMessage);

  /*
  |--------------------------------------------------------------------------
  | SCROLL TO BOTTOM
  |--------------------------------------------------------------------------
  */

  const scrollToBottom = (animated = true) => {
    requestAnimationFrame(() => {
      bottomRef?.current?.scrollToEnd?.({
        animated,
      });
    });
  };

  /*
  |--------------------------------------------------------------------------
  | UPDATE COMMUNITY MESSAGE CACHE
  |--------------------------------------------------------------------------
  */

  const updateCommunityMessages = (updater) => {
    setMessages((prev) => {
      const updated = updater(prev);

      if (activeCommunity?.id && communityMessagesCache?.current) {
        communityMessagesCache.current[activeCommunity.id] =
          updated;
      }

      return updated;
    });
  };

  /*
  |--------------------------------------------------------------------------
  | NORMALIZE SERVER MESSAGE
  |--------------------------------------------------------------------------
  */

  const normalizeCommunityMessage = (message) => {
    if (!message) return null;

    const normalized = {
      ...message,
      status: "sent",
    };

    if (message.file) {
      const fileUrl = message.file.startsWith("http")
        ? message.file
        : `${API_URL}/storage/${message.file.replace(/^\/+/, "")}`;

      normalized.files = [
        {
          file_url: fileUrl,
          type: message.type,
          file_name: message.file_name,
        },
      ];
    } else if (Array.isArray(message.files)) {
      normalized.files = message.files.map((file) => ({
        ...file,
        file_url:
          file.file_url ||
          file.url ||
          (file.file
            ? `${API_URL}/storage/${file.file}`
            : null),
      }));
    }

    return normalized;
  };

  /*
  |--------------------------------------------------------------------------
  | START AUDIO RECORDING
  |--------------------------------------------------------------------------
  */

  const startRecordingCommunity = async () => {
    if (recordingCommunity) return;

    try {
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Microphone permission is required.",
        });
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      setRecordingCommunity(true);
      setPaused(false);
      pausedRefCommunity.current = false;
      setDuration(0);

      recordingStartedAtRef.current = Date.now();

      clearInterval(timerRefCommunity.current);

      timerRefCommunity.current = setInterval(() => {
        if (!pausedRefCommunity.current) {
          setDuration((prev) => prev + 1);
        }
      }, 1000);

      // Expose the native recorder to CommunityInput if needed.
      mediaRecorderRefCommunity.current = audioRecorder;
    } catch (error) {
      console.error("Start recording error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to start voice recording.",
      });

      setRecordingCommunity(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | PAUSE / RESUME AUDIO RECORDING
  |--------------------------------------------------------------------------
  */

  const pauseRecordingCommunity = async () => {
    if (!recordingCommunity) return;

    try {
      if (!paused) {
        await audioRecorder.pause();

        setPaused(true);
        pausedRefCommunity.current = true;
      } else {
        audioRecorder.record();

        setPaused(false);
        pausedRefCommunity.current = false;
      }
    } catch (error) {
      console.error("Pause recording error:", error);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | STOP AND SEND VOICE MESSAGE
  |--------------------------------------------------------------------------
  */

  const stopRecordingCommunity = async () => {
    const reply = replyingToCommunity;

    setReplyingToCommunity(null);

    if (!recordingCommunity) return;

    try {
      clearInterval(timerRefCommunity.current);

      setRecordingCommunity(false);
      setPaused(false);
      pausedRefCommunity.current = false;

      await audioRecorder.stop();

      const uri = audioRecorder.uri;

      if (!uri) {
        throw new Error("No audio recording was created.");
      }

      const tempId = `voice-${Date.now()}`;

      const voiceFile = {
        uri,
        name: `voice-${Date.now()}.m4a`,
        type: "audio/m4a",
      };

      const localMessage = {
        id: tempId,
        temp_id: tempId,
        type: "voice",
        sender_id: authUser?.id,
        sender: authUser,
        status: "sending",
        localUri: uri,
        message: textCommunity || "",
        replied_to: reply || null,
        files: [
          {
            file_url: uri,
            type: "voice",
            file_name: voiceFile.name,
          },
        ],
        created_at: new Date().toISOString(),
      };

      updateCommunityMessages((prev) => [
        ...prev,
        localMessage,
      ]);

      scrollToBottom(false);

      const form = new FormData();

      form.append(
        "community_id",
        String(activeCommunity.id)
      );

      form.append("voice", voiceFile);

      if (textCommunity?.trim()) {
        form.append("message", textCommunity);
      }

      if (reply?.id && !isNaN(Number(reply.id))) {
        form.append("replied_to", String(reply.id));
      }

      const { data } = await api.post(
        "/api/community/voice",
        form,
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const serverMessage = data?.message;

      if (!serverMessage?.id) {
        throw new Error(
          "The server did not return the voice message."
        );
      }

      const normalized = normalizeCommunityMessage(
        serverMessage
      );

      normalized.replied_to =
        reply
          ? {
              ...reply,
              sender: reply.sender || reply.sender_data,
            }
          : normalized.replied_to || null;

      normalized.sender =
        normalized.sender || authUser;

      normalized.status = "sent";
      normalized.localUri = null;

      updateCommunityMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(tempId) ||
          String(message.temp_id) === String(tempId)
            ? normalized
            : message
        )
      );

      setTextCommunity("");

      scrollToBottom(true);
    } catch (error) {
      console.error(
        "Voice upload error:",
        error?.response?.data || error
      );

      updateCommunityMessages((prev) =>
        prev.map((message) =>
          String(message.id).startsWith("voice-") &&
          message.status === "sending"
            ? {
                ...message,
                status: "failed",
              }
            : message
        )
      );

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          error.message ||
          "Failed to send voice message.",
      });
    } finally {
      clearInterval(timerRefCommunity.current);

      setRecordingCommunity(false);
      setPaused(false);
      setDuration(0);

      mediaRecorderRefCommunity.current = null;
      recordingStartedAtRef.current = null;
    }
  };

  /*
  |--------------------------------------------------------------------------
  | SEND TEXT MESSAGE
  |--------------------------------------------------------------------------
  */

  const sendTextCommunity = async ({
    response_mode = false,
  } = {}) => {
    if (!textCommunity.trim()) return;

    if (!activeCommunity?.id) return;

    const reply = replyingToCommunity;

    setReplyingToCommunity(null);

    const tempId = `text-${Date.now()}`;

    const originalText = textCommunity;

    const tempMessage = {
      id: tempId,
      temp_id: tempId,
      message: originalText,
      type: "text",
      sender_id: authUser.id,
      sender: authUser,
      status: "sending",
      created_at: new Date().toISOString(),
      replied_to: reply || null,
      response_mode,
    };

    updateCommunityMessages((prev) => [
      ...prev,
      tempMessage,
    ]);

    setTextCommunity("");
    setShowSendOptions(false);

    scrollToBottom(false);

    try {
      const { data } = await api.post(
        "/api/community/messages/send",
        {
          action: "send",
          community_id: activeCommunity.id,
          message: originalText,
          type: "text",
          replied_to: reply ? reply.id : null,
          response_mode,
        }
      );

      const realMessage = data.message;

      if (!realMessage?.id) {
        throw new Error("Message was not returned by the server.");
      }

      updateCommunityMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(tempId)
            ? {
                ...realMessage,
                status: "sent",
                replied_to:
                  realMessage?.replied_message ||
                  reply ||
                  null,
              }
            : message
        )
      );

      scrollToBottom(true);
    } catch (error) {
      console.error(
        "Send text error:",
        error?.response?.data || error
      );

      updateCommunityMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(tempId)
            ? {
                ...message,
                status: "failed",
              }
            : message
        )
      );

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Failed to send message.",
      });
    }
  };

  /*
  |--------------------------------------------------------------------------
  | SEND IMAGE / VIDEO / FILE
  |--------------------------------------------------------------------------
  */

  const sendFileCommunity = async (
    selectedFiles = [],
    response_mode = false
  ) => {
    if (!selectedFiles.length) return;

    if (selectedFiles.length > 1) {
      Toast.show({
        type: "error",
        text1: "You can only send one image, video or file at a time.",
      });
      return;
    }

    if (!activeCommunity?.id || !authUser?.id) {
      Toast.show({
        type: "error",
        text1: "Community is not available.",
      });
      return;
    }

    const originalFile = selectedFiles[0];

    const reply = replyingToCommunity;

    setReplyingToCommunity(null);

    const tempId =
      `temp-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2, 9)}`;

    const getType = (file) => {
      if (file?.type?.startsWith("image/")) return "image";
      if (file?.type?.startsWith("video/")) return "video";
      if (file?.type?.startsWith("audio/")) return "audio";

      return "file";
    };

    const type = getType(originalFile);

    let finalFile = originalFile;

    if (
      type === "image" &&
      croppedImagesCommunity?.[0]?.uri
    ) {
      finalFile = croppedImagesCommunity[0];
    }

    if (!finalFile?.uri) {
      Toast.show({
        type: "error",
        text1: "The selected file is not available.",
      });
      return;
    }

    const fileName =
      finalFile.name ||
      finalFile.fileName ||
      `community-${Date.now()}`;

    const mimeType =
      finalFile.mimeType ||
      finalFile.type ||
      "application/octet-stream";

    const uploadFile = {
      uri: finalFile.uri,
      name: fileName,
      type: mimeType,
    };

    const tempMessage = {
      id: tempId,
      temp_id: tempId,
      type,
      sender_id: authUser.id,
      sender: authUser,
      status: "sending",
      message: captionCommunity || "",
      response_mode,
      created_at: new Date().toISOString(),
      replied_to: reply || null,
      files: [
        {
          file_url: finalFile.uri,
          file_name: fileName,
          type,
        },
      ],
    };

    updateCommunityMessages((prev) => {
      if (
        prev.some(
          (message) =>
            String(message.temp_id) === String(tempId)
        )
      ) {
        return prev;
      }

      return [...prev, tempMessage];
    });

    scrollToBottom(false);

    try {
      const data = await communityMessageAction({
        action: "send",
        file: uploadFile,
        type,
        message: captionCommunity,
        replied_to: reply?.id || null,
        response_mode,
        temp_id: tempId,
      });

      const realMessage = data?.message;

      if (!realMessage?.id) {
        throw new Error(
          "The server did not return the sent message."
        );
      }

      const normalized =
        normalizeCommunityMessage(realMessage);

      normalized.temp_id =
        realMessage.temp_id || tempId;

      normalized.status = "sent";

      updateCommunityMessages((prev) => {
        const withoutDuplicates = prev.filter((message) => {
          const isTemp =
            String(message.id) === String(tempId) ||
            String(message.temp_id) === String(tempId);

          const isReal =
            String(message.id) === String(realMessage.id);

          return !isTemp && !isReal;
        });

        return [...withoutDuplicates, normalized];
      });

      scrollToBottom(true);
    } catch (error) {
      console.error(
        "Send community file error:",
        error?.response?.data || error
      );

      updateCommunityMessages((prev) =>
        prev.map((message) =>
          String(message.id) === String(tempId)
            ? {
                ...message,
                status: "failed",
              }
            : message
        )
      );

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to send",
      });
    } finally {
      /*
       * Reset the composer after the upload attempt.
       * The failed optimistic message remains available for retry.
       */

      setShowPreviewCommunity(false);
      setFiles([]);
      setPreviewUrlsCommunity([]);
      setCaptionCommunity("");
      setCroppedImagesCommunity({});
      setCropAppliedMapCommunity({});
      setCropCommunity({ x: 0, y: 0 });
      setSelectedCommunity([]);
      setTrimMapCommunity({});
      setDurationMapCommunity({});
      setTrimAppliedMapCommunity({});
    }
  };

  /*
  |--------------------------------------------------------------------------
  | RENDER COMMUNITY INPUT
  |--------------------------------------------------------------------------
  */

  return (
    <View>
      <CommunityInput
        activeCommunity={activeCommunity}
        loadingMessages={loadingMessages}
        setMessages={setMessages}
        authUser={authUser}

        sendFileCommunity={sendFileCommunity}
        startRecordingCommunity={startRecordingCommunity}
        stopRecordingCommunity={stopRecordingCommunity}
        pauseRecordingCommunity={pauseRecordingCommunity}
        sendTextCommunity={sendTextCommunity}

        showEmojiCommunity={showEmojiCommunity}
        setShowEmojiCommunity={setShowEmojiCommunity}
        holdTimeoutCommunity={holdTimeoutCommunity}

        duration={duration}
        setDuration={setDuration}

        showMenuCommunity={showMenuCommunity}
        setShowMenuCommunity={setShowMenuCommunity}

        showConfirmCommunity={showConfirmCommunity}
        setShowConfirmCommunity={setShowConfirmCommunity}

        fileTypeCommunity={fileTypeCommunity}
        setFileTypeCommunity={setFileTypeCommunity}

        selectedTypeCommunity={selectedTypeCommunity}
        setSelectedTypeCommunity={setSelectedTypeCommunity}

        dragTypeCommunity={dragTypeCommunity}
        setDragTypeCommunity={setDragTypeCommunity}

        pausedRefCommunity={pausedRefCommunity}
        textareaRefCommunity={textareaRefCommunity}

        paused={paused}
        setPaused={setPaused}

        showPreviewCommunity={showPreviewCommunity}
        setShowPreviewCommunity={setShowPreviewCommunity}

        selectedCommunity={selectedCommunity}
        setSelectedCommunity={setSelectedCommunity}

        cropAppliedMapCommunity={cropAppliedMapCommunity}
        setCropAppliedMapCommunity={setCropAppliedMapCommunity}

        cropCommunity={cropCommunity}
        setCropCommunity={setCropCommunity}

        trimMapCommunity={trimMapCommunity}
        setTrimMapCommunity={setTrimMapCommunity}

        durationMapCommunity={durationMapCommunity}
        setDurationMapCommunity={setDurationMapCommunity}

        trimAppliedMapCommunity={trimAppliedMapCommunity}
        setTrimAppliedMapCommunity={setTrimAppliedMapCommunity}

        recordingCommunity={recordingCommunity}
        setRecordingCommunity={setRecordingCommunity}

        setFiles={setFiles}
        files={files}

        previewUrlsCommunity={previewUrlsCommunity}
        setPreviewUrlsCommunity={setPreviewUrlsCommunity}

        captionCommunity={captionCommunity}
        setCaptionCommunity={setCaptionCommunity}

        fileInputRefCommunity={fileInputRefCommunity}

        replyingToCommunity={replyingToCommunity}
        blockAllInput={blockAllInput}
        status={status}
        textCommunity={textCommunity}
        setTextCommunity={setTextCommunity}
        onlyAdminSend={onlyAdminSend}
        isAdmin={isAdmin}
        setReplyingToCommunity={setReplyingToCommunity}

        timerRefCommunity={timerRefCommunity}
        audioChunksRefCommunity={audioChunksRefCommunity}
        mediaRecorderRefCommunity={mediaRecorderRefCommunity}

        croppedImagesCommunity={croppedImagesCommunity}
        setCroppedImagesCommunity={setCroppedImagesCommunity}

        showSendOptions={showSendOptions}
        setShowSendOptions={setShowSendOptions}

        unreadCount={unreadCount}
        showScrollButton={showScrollButton}
        setShowScrollButton={setShowScrollButton}

        communityMessages={communityMessages}
        setLastReadMessageId={setLastReadMessageId}
        myId={myId}
        setCommunities={setCommunities}
        latestMessage={latestMessage}
        messagesCommunityEndRef={messagesCommunityEndRef}
      />
    </View>
  );
}
