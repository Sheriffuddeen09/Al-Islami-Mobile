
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
} from "react-native";

import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import { useAuth } from "../../layout/AuthProvider";
import DownloadImageFlex from "./DownloadImageFlex";
import { PostReportModal } from "./report/PostReportModal";
import { Repost } from "./Repost";

export default function PostOptions({ post, chats = [], setPosts }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState("");
  const [openReport, setOpenReport] = useState(false);
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [messageOpenShare, setMessageOpenShare] = useState(false);
  const [selectedChats, setSelectedChats] = useState([]);
  const [shares, setShares] = useState(false);
  const [sending, setSending] = useState(false);
  const [showHideReasonModal, setShowHideReasonModal] = useState(false);
  const [selectedHideReason, setSelectedHideReason] = useState("");
  const [hidingPost, setHidingPost] = useState(false);
  const [progressMap, setProgressMap] = useState({});
  const [copied, setCopied] = useState(false);

  const { user } = useAuth();

  const isOwner = user?.id === post?.user?.id;

  const BASE_URL = (
    api.defaults.baseURL || "http://127.0.0.1:8000/api"
  ).replace(/\/api\/?$/, "");

  const shareUrl = `${BASE_URL}/post/${post?.id}/share`;

  const imageMedia =
    post?.media?.filter((media) => media.type === "image") || [];

  const hasVideo = post?.media?.some(
    (media) => media.type === "video"
  );

  const hasImages = imageMedia.length > 0;

  const getAuthHeaders = () => {
    const authorization =
      api.defaults.headers.common?.Authorization ||
      api.defaults.headers.common?.authorization;

    return authorization ? { Authorization: authorization } : {};
  };

  const showMessage = (message, title = "Al-Islami") => {
    Alert.alert(title, message);
  };

  // --------------------------------------------------
  // Download video
  // --------------------------------------------------

  const handleDownloadVideo = async () => {
    try {
      setLoading("video");

      const url = `${BASE_URL}/api/download/video/${post.id}`;

      const fileUri = `${FileSystem.cacheDirectory}IPK_video_${post.id}.mp4`;

      const result = await FileSystem.downloadAsync(
        url,
        fileUri,
        {
          headers: getAuthHeaders(),
        }
      );

      if (result.status !== 200) {
        throw new Error("Video download failed");
      }

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType: "video/mp4",
          dialogTitle: "Save or share video",
        });
      } else {
        showMessage("Video downloaded to temporary storage.");
      }
    } catch (error) {
      console.error("Video download failed:", error);
      showMessage("Failed to download video.");
    } finally {
      setLoading("");
    }
  };

  // --------------------------------------------------
  // Download one image
  // --------------------------------------------------

  const downloadSingleImage = async (img) => {
    try {
      setProgressMap((prev) => ({
        ...prev,
        [img.id]: 0,
      }));

      const filename =
        img.path?.split("/").pop() || `image_${img.id}.jpg`;

      const url = `${BASE_URL}/api/download/image/${img.id}`;

      const fileUri = `${FileSystem.cacheDirectory}${filename}`;

      const result = await FileSystem.downloadAsync(
        url,
        fileUri,
        {
          headers: getAuthHeaders(),
        }
      );

      if (result.status !== 200) {
        throw new Error("Image download failed");
      }

      setProgressMap((prev) => ({
        ...prev,
        [img.id]: 100,
      }));

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri);
      } else {
        showMessage("Image downloaded to temporary storage.");
      }
    } catch (error) {
      console.error("Image download failed:", error);
      showMessage("Failed to download image.");
    }
  };

  // --------------------------------------------------
  // Save to library
  // --------------------------------------------------

  const handleSaveToLibrary = async () => {
    if (loading === "save") return false;

    setLoading("save");

    try {
      await api.post(`/api/post/${post.id}/save-to-library`);

      showMessage("Saved to your library!");
      return true;
    } catch (error) {
      console.error("Save to library failed:", error);
      showMessage("Failed to save to library.");
      return false;
    } finally {
      setLoading("");
    }
  };

  // --------------------------------------------------
  // Copy link
  // --------------------------------------------------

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
        textToCopy = shareUrl;
      }

      await Clipboard.setStringAsync(textToCopy);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1500);

      showMessage("Copied to clipboard.");
    } catch (error) {
      console.error("Copy failed:", error);
      showMessage("Copy failed. Please try again.");
    }
  };

  // --------------------------------------------------
  // View profile
  // --------------------------------------------------

  const handleViewProfile = async () => {
    const profileUserId = post?.is_repost
      ? post?.reposted_by?.id
      : post?.user?.id;

    if (!profileUserId) return;

    // The parent screen can handle profile navigation.
    // Replace this event with your navigation callback if available.
    showMessage(
      `Open profile for user ${profileUserId}. Connect this action to your profile navigation.`
    );
  };

  // --------------------------------------------------
  // Social sharing
  // --------------------------------------------------

  const shareLinks = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      shareUrl
    )}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(
      shareUrl
    )}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(
      shareUrl
    )}`,
  };

  const handleShare = async (platform) => {
    try {
      const url = shareLinks[platform];

      if (url) {
        await Linking.openURL(url);
      } else {
        await Clipboard.setStringAsync(shareUrl);
        showMessage("Link copied. Paste it into the app to share.");
      }

      await api.post(`/api/post/${post.id}/share`);
    } catch (error) {
      console.error("Share failed:", error);
      showMessage("Unable to share this post.");
    }
  };

  // --------------------------------------------------
  // Share to chat
  // --------------------------------------------------

  const shareToChat = async (chatId) => {
    await api.post(`/api/chats/${chatId}/messages`, {
      type: "link",
      message: shareUrl,
      post_id: post.id,
    });

    await api.post(`/api/post/${post.id}/share`);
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

      showMessage("Post shared successfully.");
    } catch (error) {
      console.error("Chat sharing failed:", error);
      showMessage("Unable to share to all selected chats.");
    } finally {
      setSending(false);
    }
  };

  // --------------------------------------------------
  // Hide post
  // --------------------------------------------------

  const handleHidePost = async (postId) => {
    if (!selectedHideReason) {
      showMessage("Please select a reason.");
      return false;
    }

    try {
      setHidingPost(true);

      await api.post(`/api/posts/${postId}/hide`, {
        reason: selectedHideReason,
      });

      showMessage(
        post?.is_advertisement
          ? "Ad hidden for you."
          : "Post hidden for you."
      );

      setShowHideReasonModal(false);
      setSelectedHideReason("");

      return true;
    } catch (error) {
      console.error("Failed to hide post:", error);

      showMessage(
        error?.response?.data?.message ||
          "Unable to hide this post."
      );

      return false;
    } finally {
      setHidingPost(false);
    }
  };

  const contentType = post?.is_advertisement ? "ad" : "post";
  const ContentType = post?.is_advertisement ? "Ad" : "Post";

  const hideReasons = [
    `I have seen this ${contentType} before`,
    `This ${contentType} is fake or misleading`,
    `This ${contentType} contains inappropriate content`,
    `I think this ${contentType} is fraud or a scam`,
    `This ${contentType} contains copyrighted or copied content`,
    `Why was this ${contentType} approved?`,
  ];

  const closeHideModal = () => {
    setShowHideReasonModal(false);
    setSelectedHideReason("");
  };

  const toggleSelectedChat = (chatId) => {
    setSelectedChats((previous) =>
      previous.includes(chatId)
        ? previous.filter((id) => id !== chatId)
        : [...previous, chatId]
    );
  };

  const getChatDetails = (chat) => {
    const chatUser =
      chat.other_user ||
      chat.other ||
      chat.teacher ||
      chat.student;

    const firstName = chatUser?.first_name || "";
    const lastName = chatUser?.last_name || "";

    const fullName =
      `${firstName} ${lastName}`.trim() ||
      chatUser?.name ||
      chat.name ||
      "Unknown User";

    const avatar =
      chatUser?.profile_image ||
      chatUser?.profile_picture ||
      chatUser?.avatar ||
      chat.image ||
      null;

    return { fullName, avatar };
  };

  const OptionButton = ({
    title,
    onPress,
    disabled = false,
    icon,
    danger = false,
  }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`flex-row items-center py-4 px-3 rounded-xl ${
        disabled ? "opacity-50" : "active:bg-neutral-200 dark:active:bg-neutral-800"
      }`}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={20}
          color={danger ? "#ef4444" : "#888"}
          style={{ marginRight: 12 }}
        />
      )}

      <Text
        className={`font-semibold text-[15px] ${
          danger
            ? "text-red-500"
            : "text-neutral-900 dark:text-white"
        }`}
      >
        {title}
      </Text>
    </Pressable>
  );

  return (
    <View>
      {/* Options trigger */}
      <Pressable
        onPress={() => setOpen(true)}
        className="p-2 rounded-full"
        hitSlop={8}
      >
        <Ionicons
          name="ellipsis-vertical"
          size={24}
          color="#888"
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
            className="bg-white dark:bg-neutral-900 rounded-t-2xl p-4 max-h-[65%]"
          >
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-lg font-bold text-neutral-900 dark:text-white">
                Post options
              </Text>

              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={25} color="#888" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {hasVideo && (
                <OptionButton
                  title={
                    loading === "video"
                      ? "Downloading video..."
                      : "Download Video"
                  }
                  icon="videocam-outline"
                  disabled={loading === "video"}
                  onPress={() => {
                    setOpen(false);
                    handleDownloadVideo();
                  }}
                />
              )}

              {hasImages && (
                <OptionButton
                  title="Download Image"
                  icon="image-outline"
                  onPress={() => {
                    setOpen(false);
                    setShowImagePicker(true);
                  }}
                />
              )}

              <OptionButton
                title={
                  loading === "save"
                    ? "Saving to Library..."
                    : "Save to Library"
                }
                icon="bookmark-outline"
                disabled={loading === "save"}
                onPress={async () => {
                  const success = await handleSaveToLibrary();
                  if (success) setOpen(false);
                }}
              />

              <OptionButton
                title={post?.is_advertisement ? "Hide Ad" : "Hide Post"}
                icon="eye-off-outline"
                onPress={() => {
                  setOpen(false);
                  setSelectedHideReason("");
                  setShowHideReasonModal(true);
                }}
              />

              <OptionButton
                title={copied ? "Copied!" : "Copy Link / Text"}
                icon="copy-outline"
                onPress={() => {
                  setOpen(false);
                  handleCopyLink();
                }}
              />

              {!isOwner && (
                <OptionButton
                  title="Report"
                  icon="flag-outline"
                  danger
                  onPress={() => {
                    setOpen(false);
                    setOpenReport(true);
                  }}
                />
              )}

              <OptionButton
                title="Share"
                icon="share-social-outline"
                onPress={() => {
                  setOpen(false);
                  setShares(true);
                }}
              />

              <OptionButton
                title="View Profile"
                icon="person-outline"
                onPress={() => {
                  setOpen(false);
                  handleViewProfile();
                }}
              />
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
          <PostReportModal
            post={post}
            onClose={() => setOpenReport(false)}
          />
        </View>
      </Modal>

      {/* Image download picker */}
      <Modal
        visible={showImagePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowImagePicker(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center p-4">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-4 w-full max-w-md max-h-[80%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-bold text-lg text-neutral-900 dark:text-white">
                Select image to download
              </Text>

              <Pressable onPress={() => setShowImagePicker(false)}>
                <Ionicons name="close" size={24} color="#888" />
              </Pressable>
            </View>

            <ScrollView>
              <DownloadImageFlex
                downloadSingleImage={downloadSingleImage}
                progressMap={progressMap}
                media={imageMedia}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Share options modal */}
      <Modal
        visible={shares}
        transparent
        animationType="fade"
        onRequestClose={() => setShares(false)}
      >
        <View className="flex-1 bg-black/70 justify-center items-center p-4">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 w-full max-w-sm">
            <View className="flex-row items-center justify-between mb-2">
              <View>
                <Text className="text-lg font-bold text-neutral-900 dark:text-white">
                  Share
                </Text>
                <Text className="text-xs text-neutral-500 mt-1">
                  Choose how you want to share this
                </Text>
              </View>

              <Pressable onPress={() => setShares(false)}>
                <Ionicons name="close-circle" size={28} color="#888" />
              </Pressable>
            </View>

            <View className="flex-row justify-center items-center border border-neutral-200 dark:border-neutral-700 rounded-xl my-4 p-3">
              <Pressable
                onPress={() => {
                  setShares(false);
                  setMessageOpenShare(true);
                }}
                className="items-center p-2"
              >
                <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center">
                  <Ionicons
                    name="chatbubbles"
                    size={24}
                    color="#2563eb"
                  />
                </View>

                <Text className="text-sm font-semibold text-neutral-900 dark:text-white mt-2">
                  Chat List
                </Text>
              </Pressable>

              {post?.user?.id !== user?.id &&
                !post?.is_advertisement && (
                  <Repost
                    onClose={() => setShares(false)}
                    post={post}
                    setPosts={setPosts}
                  />
                )}
            </View>

            <View className="border-t border-neutral-200 dark:border-neutral-700 pt-4">
              <View className="flex-row justify-between">
                {[
                  {
                    name: "facebook",
                    label: "Facebook",
                    color: "#1877F2",
                  },
                  {
                    name: "whatsapp",
                    label: "WhatsApp",
                    color: "#25D366",
                  },
                  {
                    name: "twitter",
                    label: "Twitter",
                    color: "#1DA1F2",
                  },
                  {
                    name: "telegram",
                    label: "Telegram",
                    color: "#229ED9",
                  },
                ].map((item) => (
                  <Pressable
                    key={item.name}
                    onPress={() => handleShare(item.name)}
                    className="items-center flex-1 py-2"
                  >
                    <FontAwesome5
                      name={item.name}
                      size={25}
                      color={item.color}
                    />

                    <Text className="text-[11px] text-neutral-700 dark:text-neutral-300 mt-2">
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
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
        onRequestClose={() => {
          setMessageOpenShare(false);
          setSelectedChats([]);
        }}
      >
        <View className="flex-1 bg-black/70 justify-center p-4">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 w-full max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <View>
                <Text className="font-bold text-lg text-neutral-900 dark:text-white">
                  Share to chat
                </Text>

                <Text className="text-xs text-neutral-500 mt-1">
                  Select one or more chats
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setMessageOpenShare(false);
                  setSelectedChats([]);
                }}
              >
                <Ionicons name="close-circle" size={28} color="#888" />
              </Pressable>
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs text-neutral-500">
                {selectedChats.length === 0
                  ? "No chat selected"
                  : `${selectedChats.length} chat(s) selected`}
              </Text>

              {selectedChats.length > 0 && (
                <Pressable onPress={() => setSelectedChats([])}>
                  <Text className="text-xs text-red-500">Clear</Text>
                </Pressable>
              )}
            </View>

            <ScrollView
              className="flex-grow"
              showsVerticalScrollIndicator={false}
            >
              {chats.map((chat) => {
                const isSelected = selectedChats.includes(chat.id);
                const { fullName, avatar } = getChatDetails(chat);

                return (
                  <Pressable
                    key={chat.id}
                    onPress={() => toggleSelectedChat(chat.id)}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      isSelected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : "border-neutral-200 dark:border-neutral-700"
                    }`}
                  >
                    {avatar ? (
                      <Image
                        source={{ uri: avatar }}
                        className="w-11 h-11 rounded-full"
                      />
                    ) : (
                      <View className="w-11 h-11 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white font-bold text-lg">
                          {fullName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1 ml-3">
                      <Text
                        numberOfLines={1}
                        className={`font-medium text-sm ${
                          isSelected
                            ? "text-blue-600"
                            : "text-neutral-900 dark:text-white"
                        }`}
                      >
                        {fullName}
                      </Text>

                      <Text className="text-[11px] text-neutral-500 mt-1">
                        {chat.type === "group" ? "Group" : "Chat"}
                      </Text>
                    </View>

                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${
                        isSelected
                          ? "bg-blue-600"
                          : "border border-neutral-400"
                      }`}
                    >
                      {isSelected && (
                        <Ionicons
                          name="checkmark"
                          size={18}
                          color="white"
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
                    size={38}
                    color="#999"
                  />
                  <Text className="text-neutral-500 text-sm mt-2">
                    No chats available
                  </Text>
                </View>
              )}
            </ScrollView>

            <Pressable
              disabled={sending || selectedChats.length === 0}
              onPress={handleSendToChats}
              className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                sending || selectedChats.length === 0
                  ? "bg-neutral-400"
                  : "bg-blue-600"
              }`}
            >
              {sending ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Ionicons name="send" size={17} color="white" />
                  <Text className="text-white font-semibold ml-2">
                    Send ({selectedChats.length})
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                setMessageOpenShare(false);
                setSelectedChats([]);
              }}
              disabled={sending}
              className="mt-2 py-3 rounded-xl bg-neutral-200 dark:bg-neutral-800 items-center"
            >
              <Text className="font-semibold text-neutral-800 dark:text-white">
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Hide post reason modal */}
      <Modal
        visible={showHideReasonModal}
        transparent
        animationType="fade"
        onRequestClose={closeHideModal}
      >
        <View className="flex-1 bg-black/70 justify-center p-4">
          <View className="bg-white dark:bg-neutral-900 rounded-2xl p-5 max-h-[90%]">
            <View className="flex-row items-start justify-between mb-5">
              <View className="flex-1 mr-3">
                <Text className="text-lg font-bold text-neutral-900 dark:text-white">
                  Why are you hiding this {contentType}?
                </Text>

                <Text className="text-xs text-neutral-500 mt-1">
                  Tell us why you do not want to see this {contentType} again.
                </Text>
              </View>

              <Pressable onPress={closeHideModal}>
                <Ionicons name="close" size={25} color="#888" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {hideReasons.map((reason) => {
                const selected = selectedHideReason === reason;

                return (
                  <Pressable
                    key={reason}
                    onPress={() => setSelectedHideReason(reason)}
                    className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                      selected
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
                        : "border-neutral-300 dark:border-neutral-700"
                    }`}
                  >
                    <View
                      className={`w-5 h-5 rounded-full border items-center justify-center mr-3 ${
                        selected
                          ? "border-blue-600"
                          : "border-neutral-400"
                      }`}
                    >
                      {selected && (
                        <View className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                      )}
                    </View>

                    <Text className="flex-1 text-sm text-neutral-800 dark:text-neutral-200">
                      {reason}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View className="flex-row gap-3 mt-4">
              <Pressable
                onPress={closeHideModal}
                disabled={hidingPost}
                className="flex-1 py-3 rounded-xl border border-neutral-400 items-center"
              >
                <Text className="font-semibold text-neutral-800 dark:text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                disabled={!selectedHideReason || hidingPost}
                onPress={async () => {
                  const success = await handleHidePost(post.id);

                  if (success) {
                    setOpen(false);
                  }
                }}
                className={`flex-1 py-3 rounded-xl items-center ${
                  !selectedHideReason || hidingPost
                    ? "bg-blue-300"
                    : "bg-blue-600"
                }`}
              >
                {hidingPost ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-semibold">
                    Hide {ContentType}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
