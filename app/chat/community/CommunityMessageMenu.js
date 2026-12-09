
import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  Modal,
  Alert,
  ActivityIndicator,
} from "react-native";

import {
  X,
  Copy,
  Download,
  Forward,
  Pin,
  PinOff,
  Pencil,
  AlertCircle,
  Trash2,
} from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import Toast from "react-native-toast-message";

import api from "../../Api/axios";

export default function CommunityMessageMenu({
  open,
  isMobile,
  anchorPosition,
  selectedMessage,
  setSelectedMessage,
  onClose,
  onCopy,
  openForward,
  setShowMessageMenu,
  setActionType,
  setActionMessage,
  setShowActionModal,
  isAdmin,
  setMessages,
  setShowPinDuration,
  setPinningMessage,
  handlePin,
}) {
  const [downloading, setDownloading] = useState(false);

  if (!open || !selectedMessage) {
    return null;
  }

  // CLOSE MENU
  const closeMenu = () => {
    setSelectedMessage(null);
    setShowMessageMenu(false);
    onClose?.();
  };

  // PIN / UNPIN
  const openPinDuration = (message) => {
    if (!message) return;

    if (message.is_pinned) {
      handlePin?.(message);
      closeMenu();
      return;
    }

    setPinningMessage(message);
    setShowPinDuration(true);
    closeMenu();
  };

  // DOWNLOAD COMMUNITY MEDIA
  const handleDownloadMessage = async (message) => {
    if (!message?.id || downloading) return;

    try {
      setDownloading(true);

      const token = await AsyncStorage.getItem("token");

      const baseURL =
        api.defaults?.baseURL ||
        process.env.EXPO_PUBLIC_API_URL ||
        "http://10.0.2.2:8000";

      const url = `${baseURL}/api/community/messages/download/${message.id}`;

      const extension =
        message.type === "video" ? "mp4" : "jpg";

      const fileName =
        `community-${message.id}.${extension}`;

      const directory = FileSystem.documentDirectory;

      if (!directory) {
        throw new Error("Download directory unavailable.");
      }

      const fileUri = `${directory}${fileName}`;

      const result = await FileSystem.downloadAsync(
        url,
        fileUri,
        {
          headers: {
            Accept: "*/*",
            ...(token
              ? {
                  Authorization: `Bearer ${token}`,
                }
              : {}),
          },
        }
      );

      if (result.status < 200 || result.status >= 300) {
        throw new Error("Download failed.");
      }

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType:
            message.type === "video"
              ? "video/mp4"
              : "image/jpeg",
          dialogTitle: "Save or share community media",
        });
      } else {
        Toast.show({
          type: "success",
          text1: "Download completed",
          text2: "The file was saved to the app's documents folder.",
        });
      }

      closeMenu();
    } catch (error) {
      console.error(
        "Community media download error:",
        error.response?.data || error
      );

      Alert.alert(
        "Download failed",
        error.message || "Unable to download this media."
      );
    } finally {
      setDownloading(false);
    }
  };

  // COPY
  const handleCopy = async () => {
    try {
      await onCopy?.();
      closeMenu();
    } catch (error) {
      console.error("Copy error:", error);
    }
  };

  // FORWARD
  const handleForward = () => {
    const message = selectedMessage;

    setShowMessageMenu(false);
    setSelectedMessage(null);
    onClose?.();

    openForward?.(message);
  };

  // OPEN ACTION MODAL
  const openAction = (type) => {
    const message = selectedMessage;

    setActionType(type);
    setActionMessage(message);

    setSelectedMessage(null);
    setShowMessageMenu(false);
    onClose?.();

    setTimeout(() => {
      setShowActionModal(true);
    }, 100);
  };

  return (
    <Modal
      visible={!!open && !!selectedMessage}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeMenu}
    >
      <View className="flex-1 justify-center items-center">

        {/* BACKDROP */}
        <Pressable
          onPress={closeMenu}
          className="absolute inset-0 bg-black/40"
        />

        {/* MENU */}
        <View
          className={`z-50 overflow-hidden bg-white dark:bg-[#111b21] border border-gray-200 dark:border-white/10 shadow-2xl ${
            isMobile
              ? "absolute min-w-[240px] rounded-2xl"
              : "w-[280px] rounded-3xl"
          }`}
          style={
            isMobile
              ? {
                  top: Math.max(
                    20,
                    Math.min(
                      anchorPosition?.y || 0,
                      500
                    )
                  ),
                  left: Math.max(
                    8,
                    Math.min(
                      anchorPosition?.x || 0,
                      160
                    )
                  ),
                }
              : undefined
          }
        >
          {/* HEADER */}
          <View className="px-4 py-3 border-b border-gray-200 dark:border-white/10 flex-row items-center justify-end">
            <Pressable
              onPress={closeMenu}
              className="p-2 rounded-full"
            >
              <X size={21} color="#9ca3af" />
            </Pressable>
          </View>

          {/* BODY */}
          <View className="p-2">

            {/* COPY */}
            <MenuButton
              label="Copy"
              icon={Copy}
              onPress={handleCopy}
            />

            {/* DOWNLOAD */}
            {(selectedMessage.type === "image" ||
              selectedMessage.type === "video") && (
              <MenuButton
                label="Download"
                icon={Download}
                loading={downloading}
                onPress={() =>
                  handleDownloadMessage(selectedMessage)
                }
              />
            )}

            {/* FORWARD */}
            <MenuButton
              label="Forward"
              icon={Forward}
              onPress={handleForward}
            />

            {/* ADMIN ACTIONS */}
            {isAdmin && (
              <>
                {/* PIN / UNPIN */}
                <MenuButton
                  label={
                    selectedMessage.is_pinned
                      ? "Unpin"
                      : "Pin"
                  }
                  icon={
                    selectedMessage.is_pinned
                      ? PinOff
                      : Pin
                  }
                  onPress={() =>
                    openPinDuration(selectedMessage)
                  }
                />

                {/* EDIT */}
                {selectedMessage.replied_to === null && (
                  <MenuButton
                    label="Edit"
                    icon={Pencil}
                    onPress={() => openAction("edit")}
                  />
                )}

                {/* CLEAR */}
                <MenuButton
                  label="Clear"
                  icon={AlertCircle}
                  onPress={() => openAction("clear")}
                />

                {/* DELETE */}
                <MenuButton
                  label="Delete"
                  icon={Trash2}
                  danger
                  onPress={() => openAction("delete")}
                />
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// MENU BUTTON
function MenuButton({
  label,
  icon: Icon,
  onPress,
  danger = false,
  loading = false,
}) {
  const iconColor = danger ? "#ef4444" : "#9ca3af";

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      className="w-full flex-row items-center justify-between px-4 py-3 rounded-2xl active:bg-gray-100 dark:active:bg-white/10"
    >
      <View className="flex-row items-center gap-3">
        {loading ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : (
          <Icon size={20} color={iconColor} />
        )}

        <Text
          className={`font-medium text-sm ${
            danger
              ? "text-red-500"
              : "text-gray-800 dark:text-white"
          }`}
        >
          {loading ? "Downloading..." : label}
        </Text>
      </View>
    </Pressable>
  );
}
