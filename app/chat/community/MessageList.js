
import {
  useEffect,
  useRef,
  useState,
  useMemo,
} from "react";

import {
  View,
  Text,
  Pressable,
  ScrollView,
  Animated,
  PanResponder,
  Linking,
  ActivityIndicator,
} from "react-native";

import { MoreVertical, Smile, Reply, Forward, Clock } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import Toast from "react-native-toast-message";

import CommunityReactionPopup from "./CommunityReactionPopUp";
import CommunityRespondModal from "./CommunityRespondModal";
import ApprovalModal from "./ApprovalModal";
import api from "../../Api/axios";
import CommunityMediaMessage from "./CommunityMediaMessage";
import MediaPreview from "./MediaPreview";
import PollMessage from "./poll/PollMessage";
import OptionVotersModal from "./poll/OptionVotersModal";

// --------------------------------------------------
// LINKIFIED TEXT
// --------------------------------------------------

function LinkifiedText({
  children,
  textClassName,
  linkClassName,
}) {
  const text = String(children || "");

  const urlRegex =
    /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;

  const parts = text.split(urlRegex);

  const isUrl = (value) =>
    /^(https?:\/\/|www\.)/i.test(value);

  const openLink = async (url) => {
    try {
      const finalUrl = url.startsWith("www.")
        ? `https://${url}`
        : url;

      await Linking.openURL(finalUrl);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Unable to open link",
      });
    }
  };

  return (
    <Text className={textClassName}>
      {parts.map((part, index) =>
        isUrl(part) ? (
          <Text
            key={`${index}-${part}`}
            className={linkClassName || "text-blue-400"}
            onPress={() => openLink(part)}
          >
            {part}
          </Text>
        ) : (
          <Text key={index}>{part}</Text>
        )
      )}
    </Text>
  );
}

// --------------------------------------------------
// TIME FORMAT
// --------------------------------------------------

function formatMessageTime(date) {
  if (!date) return "";

  const parsed = new Date(date);

  if (isNaN(parsed.getTime())) return "";

  return parsed.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

// --------------------------------------------------
// MESSAGE COMPONENT
// --------------------------------------------------

export default function MessageList({
  msg,
  setReactionMsg,
  reactionMsg,
  isMobile,
  authUser,
  retryCommunityMessage,
  react,
  approveMessage,
  rejectMessage,
  handleForward,
  hoverMsgId,
  isAdmin,
  setHoverMsgId,
  sendTextCommunity,
  setTextCommunity,
  textCommunity,
  activeCommunity,
  pendingMessages,
  setPendingMessages,
  messageCommunityRefs,
  selectedMessage,
  setSelectedMessage,
  setShowMessageMenu,
  setReplyingToCommunity,
  setMenuPosition,
  communityMessageAction,
  setMessages,
  openForward,
  approvalModal,
  setApprovalModal,
  showActionModal,
  setShowActionModal,
  actionType,
  setActionType,
  actionMessage,
  setActionMessage,
}) {
  const [respondModal, setRespondModal] = useState(false);
  const [respondingMessage, setRespondingMessage] = useState(null);

  const [expandedMessages, setExpandedMessages] = useState({});

  const [previewMessage, setPreviewMessage] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const [selectedOption, setSelectedOption] = useState(null);
  const [showVoters, setShowVoters] = useState(false);

  const [translateX] = useState(new Animated.Value(0));

  const pressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const dragX = useRef(0);
  const startX = useRef(0);
  const isDragging = useRef(false);
  const menuButtonRef = useRef(null);

  const messageText = msg?.message || "";

  const visibleLength =
    expandedMessages[msg.id] || 700;

  const hasMoreText =
    messageText.length > visibleLength;

  const displayText = hasMoreText
    ? `${messageText.slice(0, visibleLength)}...`
    : messageText;

  const hasLink =
    /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi.test(
      messageText
    );

  // --------------------------------------------------
  // LONG PRESS / SWIPE TO REPLY
  // --------------------------------------------------

  const selectMessage = () => {
    longPressTriggered.current = true;

    setSelectedMessage((prev) => {
      const alreadySelected =
        prev?.id === msg.id;

      if (alreadySelected) {
        setReactionMsg(null);
        setShowMessageMenu(false);
        return null;
      }

      setReactionMsg(msg);
      setShowMessageMenu(false);

      return msg;
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,

        onMoveShouldSetPanResponder: (_, gesture) => {
          return (
            Math.abs(gesture.dx) > 12 &&
            Math.abs(gesture.dx) >
              Math.abs(gesture.dy) &&
            gesture.dx > 0
          );
        },

        onPanResponderGrant: (_, gesture) => {
          isDragging.current = true;
          startX.current = gesture.x0;
          dragX.current = 0;

          if (pressTimer.current) {
            clearTimeout(pressTimer.current);
          }
        },

        onPanResponderMove: (_, gesture) => {
          if (gesture.dx <= 0) return;

          const distance = Math.min(
            gesture.dx,
            80
          );

          dragX.current = gesture.dx;

          translateX.setValue(distance);
        },

        onPanResponderRelease: (_, gesture) => {
          isDragging.current = false;

          const distance = gesture.dx;

          dragX.current = 0;

          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            speed: 20,
            bounciness: 5,
          }).start();

          if (
            !longPressTriggered.current &&
            distance > 60
          ) {
            setReplyingToCommunity(msg);
          }
        },

        onPanResponderTerminate: () => {
          isDragging.current = false;
          dragX.current = 0;

          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        },
      }),
    [msg, setReplyingToCommunity, translateX]
  );

  // --------------------------------------------------
  // TOAST
  // --------------------------------------------------

  const showToast = (message, type = "success") => {
    Toast.show({
      type,
      text1: message,
    });
  };

  // --------------------------------------------------
  // SCROLL TO REPLIED MESSAGE
  // --------------------------------------------------

  const scrollToMessage = (id) => {
    const target =
      messageCommunityRefs?.current?.[id];

    const scrollView =
      messageCommunityRefs?.current?.__scrollRef;

    if (!target || !scrollView) {
      return;
    }

    target.measureLayout(
      scrollView.getInnerViewNode
        ? scrollView.getInnerViewNode()
        : scrollView,
      (x, y) => {
        scrollView.scrollTo({
          y: Math.max(0, y - 120),
          animated: true,
        });
      },
      () => {
        console.log("Unable to locate replied message");
      }
    );
  };

  // --------------------------------------------------
  // FETCH PENDING MESSAGES
  // --------------------------------------------------

  useEffect(() => {
    if (!isAdmin || !activeCommunity?.id) {
      return;
    }

    let mounted = true;

    const fetchPending = async () => {
      try {
        const { data } = await api.get(
          `/api/community/${activeCommunity.id}/pending`
        );

        if (mounted) {
          setPendingMessages(data.pending || []);
        }
      } catch (err) {
        console.log("Fetch pending messages error:", err);
      }
    };

    fetchPending();

    return () => {
      mounted = false;
    };
  }, [
    activeCommunity?.id,
    isAdmin,
    setPendingMessages,
  ]);

  // --------------------------------------------------
  // DOWNLOAD MESSAGE MEDIA
  // --------------------------------------------------

  const handleDownloadMessage = async (message) => {
    try {
      if (!message?.id) return;

      const token = await AsyncStorage.getItem("token");

      const baseURL =
        api.defaults.baseURL ||
        process.env.EXPO_PUBLIC_API_URL ||
        "http://10.0.2.2:8000";

      const downloadUrl =
        `${baseURL}/api/community/messages/download/${message.id}`;

      const fileName =
        message.type === "video"
          ? `community-video-${message.id}.mp4`
          : `community-image-${message.id}.jpg`;

      const directory =
        FileSystem.documentDirectory || "";

      const fileUri = `${directory}${fileName}`;

      const result = await FileSystem.downloadAsync(
        downloadUrl,
        fileUri,
        {
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
                Accept: "*/*",
              }
            : {},
        }
      );

      if (result.status < 200 || result.status >= 300) {
        throw new Error("Download failed");
      }

      const canShare =
        await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType:
            message.type === "video"
              ? "video/mp4"
              : "image/jpeg",
          dialogTitle: "Save or share media",
        });
      } else {
        showToast("File downloaded", "success");
      }
    } catch (err) {
      console.log("Download error:", err);

      showToast("Failed to download media", "error");
    }
  };

  // --------------------------------------------------
  // OPEN MESSAGE MENU
  // --------------------------------------------------

  const openMessageMenu = () => {
    setSelectedMessage(msg);
    setReactionMsg(null);

    menuButtonRef.current?.measureInWindow(
      (x, y, width, height) => {
        setMenuPosition({
          x: Math.max(8, x - 180),
          y: y + height + 10,
        });

        setShowMessageMenu(true);
      }
    );
  };

  // --------------------------------------------------
  // MESSAGE REACTIONS
  // --------------------------------------------------

  const groupedReactions = Object.values(
    (msg.reactions || []).reduce((acc, reaction) => {
      if (!acc[reaction.emoji]) {
        acc[reaction.emoji] = {
          emoji: reaction.emoji,
          count: 0,
        };
      }

      acc[reaction.emoji].count += 1;

      return acc;
    }, {})
  );

  // --------------------------------------------------
  // RESPONSE MODE
  // --------------------------------------------------

  const openRespondModal = () => {
    setRespondingMessage(msg);
    setRespondModal(true);
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View className="mb-5">
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          transform: [{ translateX }],
        }}
      >
        <Pressable
          delayLongPress={500}
          onLongPress={selectMessage}
          onPress={() => {
            if (longPressTriggered.current) {
              longPressTriggered.current = false;
            }
          }}
          onPressIn={() => {
            longPressTriggered.current = false;
          }}
          onHoverIn={() => setHoverMsgId?.(msg.id)}
          onHoverOut={() => setHoverMsgId?.(null)}
          className={`relative rounded-2xl ${
            msg.is_system === 1
              ? "w-full items-center"
              : `mx-auto w-full max-w-md ${
                  selectedMessage?.id === msg.id
                    ? "border border-green-500/40 bg-green-600/20"
                    : "bg-[#202c33]"
                }`
          }`}
        >
          {/* DELETED MESSAGE */}
          {msg.deleted_at ? (
            <View className="flex-row items-center gap-2 px-4 py-3">
              <Clock size={18} color="#ffffff" />

              <Text className="text-sm italic text-white">
                This message was deleted
              </Text>
            </View>
          ) : (
            <>
              {/* REPLY MESSAGE */}
              {msg.replied_to && msg.replied_message && (
                <Pressable
                  onPress={() =>
                    scrollToMessage(
                      msg.replied_message.id
                    )
                  }
                  className="mx-2 mt-2 rounded-xl border-l-4 border-green-500 bg-black/20 p-3"
                >
                  <Text
                    numberOfLines={2}
                    className="text-xs text-white/80"
                  >
                    {msg.replied_message?.message || ""}
                  </Text>

                  <Text className="mt-2 text-sm text-white">
                    {msg.message || ""}
                  </Text>
                </Pressable>
              )}

              {/* MEDIA */}
              <CommunityMediaMessage
                isMobile={isMobile}
                onPreview={(message) => {
                  setPreviewMessage(message);
                  setShowPreview(true);
                }}
                onDownload={handleDownloadMessage}
                msg={msg}
                setSelectedMessage={setSelectedMessage}
                setReactionMsg={setReactionMsg}
              />

              {/* APPROVAL RESPONSES */}
              {msg?.approvals?.length > 0 && (
                <View className="mt-3 px-4">
                  {msg.approvals.map((approval) => (
                    <Text
                      key={approval.id}
                      className="mb-2 text-sm text-white"
                    >
                      {approval.admin_response}
                    </Text>
                  ))}
                </View>
              )}

              {/* MESSAGE TEXT */}
              {!msg.replied_to &&
                !msg.replied_message &&
                msg.type !== "poll" && (
                  <View
                    className={`mt-1 px-4 pt-3 ${
                      hasLink ? "w-56" : "w-auto"
                    }`}
                  >
                    <LinkifiedText
                      textClassName="text-[14px] leading-5 text-white"
                      linkClassName="text-blue-400"
                    >
                      {displayText}
                    </LinkifiedText>

                    {/* SEE MORE */}
                    {hasMoreText && (
                      <Pressable
                        onPress={() =>
                          setExpandedMessages((prev) => ({
                            ...prev,
                            [msg.id]:
                              (prev[msg.id] || 700) + 700,
                          }))
                        }
                        className="mt-2 self-start"
                      >
                        <Text className="text-xs font-semibold text-green-400">
                          See more
                        </Text>
                      </Pressable>
                    )}

                    {/* SEE LESS */}
                    {!hasMoreText &&
                      visibleLength > 700 &&
                      messageText.length > 700 && (
                        <Pressable
                          onPress={() =>
                            setExpandedMessages((prev) => ({
                              ...prev,
                              [msg.id]: 700,
                            }))
                          }
                          className="mt-2 self-start"
                        >
                          <Text className="text-xs font-semibold text-green-400">
                            See less
                          </Text>
                        </Pressable>
                      )}
                  </View>
                )}

              {/* POLL */}
              {msg.type === "poll" && (
                <PollMessage
                  key={msg.id}
                  message={msg}
                  currentUser={authUser}
                  isAdmin={isAdmin}
                  selectedOption={selectedOption}
                  setShowVoters={setShowVoters}
                  setSelectedOption={setSelectedOption}
                  showVoters={showVoters}
                />
              )}
            </>
          )}

          {/* MESSAGE FOOTER */}
          <View className="mt-3 flex-row items-center justify-between px-4">
            {/* DESKTOP ACTIONS */}
            {!isMobile && hoverMsgId === msg.id && (
              <View className="absolute -top-10 right-2 z-50 flex-row items-center gap-3 rounded-xl bg-white px-3 py-2 shadow-lg">
                {Boolean(Number(msg.response_mode)) &&
                  msg.replied_to === null &&
                  isAdmin && (
                    <Pressable
                      onPress={() =>
                        setReplyingToCommunity(true)
                      }
                    >
                      <Reply size={19} color="#222222" />
                    </Pressable>
                  )}

                <Pressable
                  onPress={() => setReactionMsg(msg)}
                >
                  <Smile size={19} color="#222222" />
                </Pressable>

                <Pressable
                  ref={menuButtonRef}
                  onPress={openMessageMenu}
                >
                  <MoreVertical
                    size={19}
                    color="#222222"
                  />
                </Pressable>

                <Pressable
                  onPress={() => handleForward(msg)}
                >
                  <Forward size={19} color="#222222" />
                </Pressable>
              </View>
            )}

            <View className="mb-2 flex-1 flex-row items-center justify-end gap-2">
              {Boolean(Number(msg.edited)) && (
                <Text className="text-xs italic text-white">
                  edited
                </Text>
              )}

              {msg.is_system === 0 && (
                <Text className="text-[10px] text-white">
                  {formatMessageTime(msg.created_at)}
                </Text>
              )}

              {msg.status === "failed" && (
                <Pressable
                  onPress={() =>
                    retryCommunityMessage(msg)
                  }
                >
                  <Text className="text-xs font-semibold text-red-500">
                    Retry
                  </Text>
                </Pressable>
              )}

              {msg.status === "sending" && (
                <Clock size={16} color="#ffffff" />
              )}
            </View>
          </View>

          {/* REACTIONS */}
          {groupedReactions.length > 0 && (
            <View className="absolute -bottom-3 left-2 flex-row items-center gap-2 rounded-full bg-white px-3 py-1">
              {groupedReactions.map((reaction, index) => (
                <Text
                  key={`${reaction.emoji}-${index}`}
                  className="text-xs text-black"
                >
                  {reaction.emoji}
                  {reaction.count > 1
                    ? ` ${reaction.count}`
                    : ""}
                </Text>
              ))}
            </View>
          )}

          {/* RESPOND BUTTON */}
          {Boolean(Number(msg.response_mode)) &&
            msg.replied_to === null &&
            !isAdmin &&
            msg.type !== "poll" && (
              <View className="mx-auto mt-3 w-full items-center border-t border-gray-500/30 py-3">
                <Pressable onPress={openRespondModal}>
                  <Text className="text-sm font-bold text-green-700">
                    Respond
                  </Text>
                </Pressable>
              </View>
            )}

          {/* REACTION POPUP */}
          {reactionMsg?.id === msg.id && (
            <View className="absolute bottom-0 left-0 z-50">
              <CommunityReactionPopup
                onReact={react}
                message={reactionMsg}
                setShowReactions={() =>
                  setReactionMsg(null)
                }
              />
            </View>
          )}
        </Pressable>
      </Animated.View>

      {/* RESPOND MODAL */}
      <CommunityRespondModal
        open={respondModal}
        setOpen={setRespondModal}
        message={respondingMessage}
        onSend={sendTextCommunity}
        text={textCommunity}
        setText={setTextCommunity}
      />

      {/* MEDIA PREVIEW */}
      <MediaPreview
        showPreview={showPreview}
        setShowPreview={setShowPreview}
        previewMessage={previewMessage}
        authUser={authUser}
        isAdmin={isAdmin}
        handleDownloadMessage={handleDownloadMessage}
        setActionType={setActionType}
        showToast={showToast}
        setMessages={setMessages}
        communityMessageAction={communityMessageAction}
        react={react}
        setActionMessage={setActionMessage}
        actionMessage={actionMessage}
        msg={msg}
        openForward={openForward}
        activeCommunity={activeCommunity}
        reactionMsg={reactionMsg}
        setReactionMsg={setReactionMsg}
        actionType={actionType}
        setSelectedMessage={setSelectedMessage}
        selectedMessage={selectedMessage}
        setShowActionModal={setShowActionModal}
        showActionModal={showActionModal}
      />

      {/* APPROVAL MODAL */}
      <ApprovalModal
        open={approvalModal}
        setOpen={setApprovalModal}
        messages={pendingMessages}
        setMessages={setPendingMessages}
        onApprove={approveMessage}
        onReject={rejectMessage}
      />

      {/* POLL VOTERS */}
      {showVoters && selectedOption && (
        <OptionVotersModal
          option={selectedOption}
          onClose={() => {
            setShowVoters(false);
            setSelectedOption(null);
          }}
        />
      )}
    </View>
  );
}
