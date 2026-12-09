
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";
import {
  Lock,
  Unlock,
  UserX,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function BlockButton({
  activeChat,
  authUser,
  chatPartner,
  setActiveChat,
  setChats,
}) {
  const [loading, setLoading] = useState(false);

  const handleBlock = async () => {
    if (!activeChat || !chatPartner || loading) return;

    setLoading(true);

    try {
      const res = await api.post(
        `/api/chats/${activeChat.id}/block`
      );

      const newBlockInfo = res.data.block_info;

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === activeChat.id
            ? { ...chat, block_info: newBlockInfo }
            : chat
        )
      );

      setActiveChat((prev) =>
        prev
          ? { ...prev, block_info: newBlockInfo }
          : prev
      );

      Toast.show({
        type: "success",
        text1: "User blocked successfully",
      });
    } catch (err) {
      console.error(
        "Block user error:",
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1: "Failed to block user",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUnblock = async () => {
    if (!activeChat || loading) return;

    setLoading(true);

    try {
      await api.delete(
        `/api/chats/${activeChat.id}/unblock`
      );

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === activeChat.id
            ? { ...chat, block_info: null }
            : chat
        )
      );

      setActiveChat((prev) =>
        prev ? { ...prev, block_info: null } : prev
      );

      Toast.show({
        type: "success",
        text1: "User unblocked successfully",
      });
    } catch (err) {
      console.error("Unblock user error:", err);

      Toast.show({
        type: "error",
        text1: "Failed to unblock user",
      });
    } finally {
      setLoading(false);
    }
  };

  const isBlocked = !!activeChat?.block_info?.blocked;

  const isCurrentUserBlocker =
    activeChat?.block_info?.blocker_id === authUser?.id;

  // BLOCK BUTTON
  if (!isBlocked) {
    return (
      <Pressable
        onPress={handleBlock}
        disabled={loading || !chatPartner}
        className="flex-row items-center gap-2 px-3 py-2 rounded-lg active:bg-green-50"
      >
        {loading ? (
          <>
            <ActivityIndicator size="small" color="#166534" />
            <Text className="text-sm font-bold text-green-800">
              Blocking
            </Text>
          </>
        ) : (
          <>
            <UserX size={18} color="#166534" />
            <Text className="text-sm font-bold text-green-800">
              Block
            </Text>
          </>
        )}
      </Pressable>
    );
  }

  // UNBLOCK BUTTON: only the original blocker can unblock.
  if (isCurrentUserBlocker) {
    return (
      <Pressable
        onPress={handleUnblock}
        disabled={loading}
        className="flex-row items-center gap-2 px-3 py-2 rounded-lg active:bg-green-50"
      >
        {loading ? (
          <>
            <ActivityIndicator size="small" color="#166534" />
            <Text className="text-sm font-bold text-green-800">
              Unblocking
            </Text>
          </>
        ) : (
          <>
            <Unlock size={18} color="#166534" />
            <Text className="text-sm font-bold text-green-800">
              Unblock
            </Text>
          </>
        )}
      </Pressable>
    );
  }

  return null;
}
