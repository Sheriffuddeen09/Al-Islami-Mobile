
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Linking,
  Share,
} from "react-native";
import { Ionicons, FontAwesome } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as SecureStore from "expo-secure-store";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import { PostReportModal } from "./report/PostReportModal";
import DownloadImageFlex from "./DownloadImageFlex";

export default function PostOptionsId({
  post,
  chats = [],
  onOpenProfile,
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shares, setShares] = useState(false);
  const [openReport, setOpenReport] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [progressMap, setProgressMap] = useState({});

  const { user } = useAuth();

  const isOwner = user?.id === post?.user?.id;

  // The API base URL should be configured in your Axios instance.
  const getServerBaseUrl = () => {
    const base = api.defaults.baseURL || "http://127.0.0.1:8000";
    return base.replace(/\/api\/?$/, "").replace(/\/$/, "");
  };

  const BASE_URL = getServerBaseUrl();

  const shareUrl = `${BASE_URL}/post/${post?.id}/share`;

  const getToken = async () => {
    return await SecureStore.getItemAsync("token");
  };

  const getFileName = (path, fallback) => {
    return path?.split("/").pop() || fallback;
  };

  const getDownloadDirectory = () => {
    return FileSystem.documentDirectory || FileSystem.cacheDirectory;
  };

  const downloadFile = async (url, filename, mediaType = "image") => {
    try {
      const token = await getToken();

      const directory = getDownloadDirectory();

      if (!directory) {
        throw new Error("Download directory is unavailable.");
      }

      const fileUri = `${directory}${filename}`;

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
        throw new Error("Download failed.");
      }

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Allow media access to save this file to your device."
        );
        return false;
      }

      await MediaLibrary.saveToLibraryAsync(result.uri);

      Alert.alert(
        "Download complete",
        `${filename} has been saved to your device.`
      );

      return true;
    } catch (error) {
      console.error("Download failed:", error);
      Alert.alert("Download failed", "Unable to download this file.");
      return false;
    }
  };

  const handleDownloadVideo = async () => {
    if (!post?.id) return;

    await downloadFile(
      `${BASE_URL}/api/download/video/${post.id}`,
      "IPK-video.mp4",
      "video"
    );
  };

  const downloadSingleImage = async (img) => {
    if (!img?.id) return;

    try {
      setProgressMap((prev) => ({
        ...prev,
        [img.id]: 0,
      }));

      const token = await getToken();
      const url = `${BASE_URL}/api/download/image/${img.id}`;
      const filename = getFileName(img.path, `image-${img.id}.jpg`);

      const directory = getDownloadDirectory();

      if (!directory) {
        throw new Error("Download directory is unavailable.");
      }

      const result = await FileSystem.downloadAsync(
        url,
        `${directory}${filename}`,
        {
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );

      if (result.status !== 200) {
        throw new Error("Image download failed.");
      }

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Allow media access to save this image."
        );
        return;
      }

      await MediaLibrary.saveToLibraryAsync(result.uri);

      setProgressMap((prev) => ({
        ...prev,
        [img.id]: 100,
      }));

      Alert.alert("Success", "Image saved to your device.");
    } catch (error) {
      console.error("Image download failed:", error);
      Alert.alert("Error", "Failed to download image.");
    }
  };

  const handleSaveToLibrary = async () => {
    if (loading) return false;

    setLoading(true);

    try {
      await api.post(`/api/post/${post.id}/save-to-library`);

      Alert.alert("Success", "Saved to your library!");
      return true;
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to save to library.");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      let textToCopy = "";

      if (post?.image) {
        textToCopy = post.image.startsWith("http")
          ? post.image
          : `${BASE_URL}/storage/${post.image}`;
      } else if (post?.body) {
        textToCopy = post.body;
      } else {
        textToCopy = `${BASE_URL}/post/${post.id}`;
      }

      await Clipboard.setStringAsync(textToCopy);

      setCopied(true);

      Alert.alert("Copied", "Content copied to clipboard.");

      setTimeout(() => {
        setCopied(false);
      }, 1500);
    } catch (error) {
      console.error("Copy failed:", error);
      Alert.alert("Error", "Could not copy content.");
    }
  };

  const handleViewProfile = () => {
    const profileUserId = post?.is_repost
      ? post?.reposted_by?.id
      : post?.user?.id;

    if (!profileUserId) return;

    setOpen(false);

    if (onOpenProfile) {
      onOpenProfile(profileUserId);
    } else {
      Alert.alert(
        "Profile",
        "Pass an onOpenProfile callback to navigate to this profile."
      );
    }
  };

  const handleShare = async (platform) => {
    const encodedUrl = encodeURIComponent(shareUrl);

    const shareLinks = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      whatsapp: `https://wa.me/?text=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}`,
    };

    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Share.share({
          message: shareUrl,
        });
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error("Share failed:", error);
      Alert.alert("Error", "Unable to share this post.");
    }
  };

  const shareToChat = async (chatId) => {
    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
  };

  const handleReport = () => {
    setOpenReport((prev) => !prev);
  };

  const toggleChat = (chatId) => {
    setSelectedChats((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId]
    );
  };

  const closeChatModal = () => {
    if (sending) return;

    setMessageOpenShare(false);
    setSelectedChats([]);
  };

  const handleSendToChats = async () => {
    if (!selectedChats.length || sending) return;

    try {
      setSending(true);

      for (const chatId of selectedChats) {
        await shareToChat(chatId);
      }

      setSelectedChats([]);
      setMessageOpenShare(false);

      Alert.alert("Success", "Post shared successfully.");
    } catch (error) {
      console.error("Chat sharing failed:", error);
      Alert.alert("Error", "Unable to share with all selected chats.");
    } finally {
      setSending(false);
    }
  };

  const getChatUser = (chat) => {
    return (
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student ||
      {}
    );
  };

  const getChatName = (chat) => {
    const chatUser = getChatUser(chat);

    const firstName = chatUser.first_name || "";
    const lastName = chatUser.last_name || "";

    return (
      `${firstName} ${lastName}`.trim() ||
      chatUser.name ||
      chat.name ||
      "Unknown User"
    );
  };

  const getChatAvatar = (chat) => {
    const chatUser = getChatUser(chat);

    return (
      chatUser.profile_image ||
      chatUser.profile_picture ||
      chatUser.avatar ||
      chat.image ||
      null
    );
  };

  const renderOption = (label, onPress, icon, disabled = false) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="flex-row items-center gap-3 px-4 py-4 rounded-xl active:bg-gray-500/20"
    >
      {icon && (
        <Ionicons
          name={icon}
          size={21}
          color={disabled ? "#999" : "#64748b"}
        />
      )}

      <Text
        className={`text-[15px] font-semibold ${
          disabled ? "text-gray-400" : "text-gray-900 dark:text-white"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );

  const hasVideo = post?.media?.some(
    (media) => media.type === "video"
  );

  const imageMedia =
    post?.media?.filter((media) => media.type === "image") || [];

  return (
    <View>
      {/* Three-dot options button */}
      <Pressable
        onPress={() => setOpen(true)}
        className="px-2 py-1 rounded-full bg-black/20"
      >
        <Ionicons
          name="ellipsis-vertical"
          size={20}
          color="#ffffff"
        />
      </Pressable>

      {/* Main options modal */}
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/70 justify-end"
          onPress={() => setOpen(false)}
        >
          <Pressable
            onPress={() => {}}
            className="bg-white dark:bg-gray-900 rounded-t-3xl px-4 pt-5 pb-8 max-h-[65%]"
          >
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Post options
              </Text>

              <Pressable onPress={() => setOpen(false)}>
                <Ionicons
                  name="close"
                  size={25}
                  color="#888"
                />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {hasVideo &&
                renderOption(
                  "Download Video",
                  () => {
                    setOpen(false);
                    handleDownloadVideo();
                  },
                  "videocam-outline"
                )}

              {imageMedia.length > 0 &&
                renderOption(
                  "Download Image",
                  () => {
                    setOpen(false);
                    setShowImagePicker(true);
                  },
                  "image-outline"
                )}

              {renderOption(
                loading ? "Saving to Library..." : "Save to Library",
                async () => {
                  const success = await handleSaveToLibrary();

                  if (success) {
                    setOpen(false);
                  }
                },
                "bookmark-outline",
                loading
              )}

              {renderOption(
                copied ? "Copied!" : "Copy Text",
                () => {
                  setOpen(false);
                  handleCopyLink();
                },
                "copy-outline"
              )}

              {!isOwner &&
                renderOption(
                  "Report",
                  () => {
                    setOpen(false);
                    setOpenReport(true);
                  },
                  "flag-outline"
                )}

              {renderOption(
                "Share",
                () => {
                  setOpen(false);
                  setShares(true);
                },
                "share-social-outline"
              )}

              {renderOption(
                "View Profile",
                handleViewProfile,
                "person-outline"
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report modal */}
      <Modal
        visible={openReport}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenReport(false)}
      >
        <View className="flex-1 bg-black/70 justify-center p-4">
          <View className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden">
            <PostReportModal
              post={post}
              onClose={() => setOpenReport(false)}
            />
          </View>
        </View>
      </Modal>

      {/* Image picker modal */}
      <Modal
        visible={showImagePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowImagePicker(false)}
      >
        <View className="flex-1 bg-black/70 justify-center p-4">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-4 max-h-[80%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="font-bold text-lg text-gray-900 dark:text-white">
                Select image to download
              </Text>

              <Pressable onPress={() => setShowImagePicker(false)}>
                <Ionicons name="close" size={25} color="#888" />
              </Pressable>
            </View>

            {imageMedia.length > 0 && (
              <ScrollView>
                <DownloadImageFlex
                  downloadSingleImage={downloadSingleImage}
                  progressMap={progressMap}
                  media={imageMedia}
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Share modal */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center p-4">
          <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Share
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Choose how you want to share this
                </Text>
              </View>

              <Pressable
                onPress={() => setShares(false)}
                className="p-2"
              >
                <Ionicons name="close" size={22} color="#888" />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setShares(false);
                setMessageOpenShare(true);
              }}
              className="flex-row items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl mb-4"
            >
              <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
                <Ionicons
                  name="chatbubbles"
                  size={23}
                  color="#2563eb"
                />
              </View>

              <View>
                <Text className="font-semibold text-gray-900 dark:text-white">
                  Chat List
                </Text>

                <Text className="text-xs text-gray-500">
                  Share with your chats
                </Text>
              </View>
            </Pressable>

            <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <View className="flex-row justify-around">
                <Pressable
                  onPress={() => handleShare("facebook")}
                  className="items-center p-2"
                >
                  <FontAwesome name="facebook" size={27} color="#1877F2" />
                  <Text className="text-xs mt-2 text-gray-700 dark:text-gray-300">
                    Facebook
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("whatsapp")}
                  className="items-center p-2"
                >
                  <FontAwesome name="whatsapp" size={27} color="#25D366" />
                  <Text className="text-xs mt-2 text-gray-700 dark:text-gray-300">
                    WhatsApp
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("twitter")}
                  className="items-center p-2"
                >
                  <FontAwesome name="twitter" size={27} color="#1DA1F2" />
                  <Text className="text-xs mt-2 text-gray-700 dark:text-gray-300">
                    Twitter
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleShare("telegram")}
                  className="items-center p-2"
                >
                  <FontAwesome name="telegram" size={27} color="#229ED9" />
                  <Text className="text-xs mt-2 text-gray-700 dark:text-gray-300">
                    Telegram
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Share to chat modal */}
      <Modal
        visible={messageOpenShare}
        transparent
        animationType="slide"
        onRequestClose={closeChatModal}
      >
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-white dark:bg-gray-900 rounded-t-3xl p-5 max-h-[88%]">
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                  Share to chat
                </Text>

                <Text className="text-xs text-gray-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable onPress={closeChatModal} disabled={sending}>
                <Ionicons name="close" size={24} color="#888" />
              </Pressable>
            </View>

            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-xs text-gray-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat${
                      selectedChats.length > 1 ? "s" : ""
                    } selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-xs text-red-500 font-semibold">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              className="flex-1"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const fullName = getChatName(chat);
                const avatar = getChatAvatar(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleChat(chat.id)}
                    className={`flex-row items-center gap-3 p-3 mb-2 rounded-xl border ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{
                          uri: avatar.startsWith("http")
                            ? avatar
                            : `${BASE_URL}/storage/${avatar}`,
                        }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        className={`font-medium text-sm ${
                          isSelected
                            ? "text-blue-600"
                            : "text-gray-900 dark:text-white"
                        }`}
                        numberOfLines={1}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-[11px] text-gray-500 mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                          ? "bg-blue-600"
                          : "border border-gray-400"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={17}
                          color="#ffffff"
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}

              {chats.length === 0 && (
                <View className="items-center py-10">
                  <Ionicons
                    name="chatbubbles-outline"
                    size={36}
                    color="#999"
                  />

                  <Text className="text-sm text-gray-500 mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              onPress={handleSendToChats}
              disabled={sending || selectedChats.length === 0}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center gap-2 ${
                sending || selectedChats.length === 0
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <>
                  <ActivityIndicator color="#ffffff" />
                  <Text className="text-white font-semibold">
                    Sending...
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="send" size={18} color="#ffffff" />
                  <Text className="text-white font-semibold">
                    Send
                    {selectedChats.length > 0
                      ? ` (${selectedChats.length})`
                      : ""}
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={closeChatModal}
              disabled={sending}
              className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-700 items-center"
            >
              <Text className="text-gray-800 dark:text-white font-semibold">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
