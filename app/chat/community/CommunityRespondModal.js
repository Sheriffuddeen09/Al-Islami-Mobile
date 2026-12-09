
import { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";

import {
  VideoView,
  useVideoPlayer,
} from "expo-video";

import {
  X,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

const API_BASE =
  api.defaults.baseURL ||
  process.env.EXPO_PUBLIC_API_URL ||
  "http://10.0.2.2:8000";

const getMediaUrl = (path) => {
  if (!path) return "";

  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("file://") ||
    path.startsWith("content://")
  ) {
    return path;
  }

  if (path.startsWith("/storage/")) {
    return `${API_BASE}${path}`;
  }

  if (path.startsWith("storage/")) {
    return `${API_BASE}/${path}`;
  }

  return `${API_BASE}/storage/${path.replace(/^\/+/, "")}`;
};

function ResponseVideo({ uri, thumbnail }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.pause();
  });

  return (
    <View className="w-[150px] h-[150px] mt-2 overflow-hidden rounded-xl bg-black">
      <VideoView
        player={player}
        style={{ width: 150, height: 150 }}
        contentFit="cover"
        nativeControls
        allowsFullscreen
      />
    </View>
  );
}

export default function CommunityRespondModal({
  open,
  setOpen,
  message,
  onSend,
  text,
  setText,
}) {
  const [notify, setNotify] = useState({
    show: false,
    type: "sending",
    text: "",
  });

  const [sending, setSending] = useState(false);

  const files = message?.files || [];
  const media = files[0] || null;

  const mediaPath =
    media?.file_url ||
    media?.file ||
    message?.file_url ||
    message?.file ||
    "";

  const mediaUrl = getMediaUrl(mediaPath);

  const isImage = message?.type === "image";
  const isVideo = message?.type === "video";

  useEffect(() => {
    if (!notify.show || notify.type === "sending") return;

    const timer = setTimeout(() => {
      setNotify((prev) => ({
        ...prev,
        show: false,
      }));
    }, 2500);

    return () => clearTimeout(timer);
  }, [notify.show, notify.type]);

  const handleSend = async () => {
    if (!text?.trim() || sending || !message?.id) return;

    const responseText = text.trim();

    setOpen(false);
    setSending(true);

    setNotify({
      show: true,
      type: "sending",
      text: "Sending response...",
    });

    try {
      await onSend({
        message_id: message.id,
        message: responseText,
        response_mode: true,
      });

      setNotify({
        show: true,
        type: "success",
        text: "Response sent",
      });

      setText("");
    } catch (error) {
      console.log(
        "Community response failed:",
        error?.response?.data || error
      );

      setNotify({
        show: true,
        type: "failed",
        text: "Failed to send response",
      });
    } finally {
      setSending(false);
    }
  };

  const truncateWords = (value, limit = 25) => {
    if (!value) return "";

    const words = value.split(/\s+/);

    return words.length > limit
      ? `${words.slice(0, limit).join(" ")}...`
      : value;
  };

  const closeModal = () => {
    if (sending) return;

    setOpen(false);
    setText("");
  };

  if (!open && !notify.show) return null;

  return (
    <>
      {/* RESPONSE MODAL */}
      <Modal
        visible={!!open}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View className="flex-1 justify-end bg-black/60">
          <Pressable
            className="flex-1"
            onPress={closeModal}
            disabled={sending}
          />

          <View className="w-full bg-[#111b21] rounded-t-[30px] px-4 pt-5 pb-8">

            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-5">
              <Pressable
                onPress={closeModal}
                disabled={sending}
                className="w-9 h-9 items-center justify-center"
              >
                <X size={25} color="white" />
              </Pressable>

              <Text className="text-white text-xl font-semibold">
                Respond
              </Text>

              <View className="w-9" />
            </View>

            <ScrollView
              style={{ maxHeight: 350 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* IMAGE */}
              {isImage && mediaUrl ? (
                <Image
                  source={{ uri: mediaUrl }}
                  className="w-[150px] h-[150px] mt-2 rounded-xl"
                  resizeMode="cover"
                />
              ) : null}

              {/* VIDEO */}
              {isVideo && mediaUrl ? (
                <ResponseVideo
                  uri={mediaUrl}
                  thumbnail={media?.thumbnail}
                />
              ) : null}

              {/* ORIGINAL MESSAGE */}
              <View className="bg-[#202c33] rounded-xl px-4 py-3 mt-3 mb-4">
                <Text className="text-white text-sm leading-5">
                  {truncateWords(message?.message, 25)}
                </Text>
              </View>
            </ScrollView>

            {/* RESPONSE INPUT */}
            <View className="flex-row items-end gap-3">

              <View className="flex-1 bg-[#202c33] rounded-3xl px-4 py-3">
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Type response..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  maxLength={200}
                  editable={!sending}
                  textAlignVertical="top"
                  className="text-white text-base min-h-[55px] max-h-[120px]"
                />

                <Text className="text-gray-400 text-xs text-right">
                  {text?.length || 0}/200
                </Text>
              </View>

              {/* SEND */}
              <Pressable
                onPress={handleSend}
                disabled={!text?.trim() || sending}
                className={`w-14 h-14 rounded-full items-center justify-center ${
                  !text?.trim() || sending
                    ? "bg-[#25D366]/50"
                    : "bg-[#25D366]"
                }`}
              >
                {sending ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Send size={23} color="white" />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* BOTTOM NOTIFICATION */}
      {notify.show && (
        <View
          pointerEvents="none"
          className="absolute bottom-8 self-center z-[10000] px-5 py-3 rounded-2xl bg-[#202c33] flex-row items-center justify-center gap-2 shadow-xl"
          style={{
            elevation: 15,
          }}
        >
          {notify.type === "sending" ? (
            <ActivityIndicator size="small" color="#facc15" />
          ) : notify.type === "success" ? (
            <CheckCircle2 size={18} color="#4ade80" />
          ) : (
            <AlertCircle size={18} color="#f87171" />
          )}

          <Text className="text-white text-sm">
            {notify.text}
          </Text>
        </View>
      )}
    </>
  );
}
