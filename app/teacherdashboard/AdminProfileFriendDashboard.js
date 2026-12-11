
import React, { useEffect, useState, useCallback } from "react";

import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

export default function AdminProfileFriendDashboard({
  togglePopup,
  setMessages,
  setActiveChat,
}) {
  const { user } = useAuth();

  const [acceptedAdmins, setAcceptedAdmins] = useState([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(4);
  const [btnLoading, setBtnLoading] = useState(false);
  const [loadingMessageId, setLoadingMessageId] = useState(null);
  const [showAllAdminsModal, setShowAllAdminsModal] = useState(false);

  // Fetch current admin's accepted friends
  const fetchAccepted = useCallback(async () => {
    setLoading(true);

    try {
      const res = await api.get("/api/admin/me");

      setAcceptedAdmins(res.data.acceptedAdmins || []);
      setIsOwner(!!res.data.isOwner);
    } catch (error) {
      console.error("Fetch admin friends error:", error);

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to load friends."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccepted();
  }, [fetchAccepted]);

  // Send friend request
  const sendFriendRequest = async (adminId) => {
    if (btnLoading) return;

    setBtnLoading(true);

    try {
      await api.post("/api/admin-friend/request", {
        admin_id: adminId,
      });

      // Update status immediately
      setAcceptedAdmins((previous) =>
        previous.map((admin) =>
          admin.id === adminId
            ? { ...admin, status: "pending" }
            : admin
        )
      );

      Alert.alert("Success", "Friend request sent.");
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message || "Request failed."
      );
    } finally {
      setBtnLoading(false);
    }
  };

  // Open private chat
  const openChat = async (adminId) => {
    if (loadingMessageId !== null) return;

    setLoadingMessageId(adminId);

    try {
      const { data } = await api.get(
        `/api/chat/user/${adminId}`
      );

      setActiveChat(data.chat);
      setMessages(data.messages);

      setShowAllAdminsModal(false);
      togglePopup?.();
    } catch (error) {
      console.error("Open admin chat error:", error);

      Alert.alert("Error", "Failed to open chat.");
    } finally {
      setLoadingMessageId(null);
    }
  };

  const showMore = () => {
    setVisibleCount((previous) =>
      Math.min(previous + 4, acceptedAdmins.length)
    );
  };

  const showLess = () => {
    setVisibleCount(4);
  };

  if (loading) {
    return <AdminFriendsLoader />;
  }

  if (!acceptedAdmins.length) {
    return null;
  }

  return (
    <View className="mt-6 w-full">
      {/* HEADER */}
      <View className="mb-3 px-4">
        <Text className="text-lg font-semibold text-white">
          Friends ({acceptedAdmins.length})
        </Text>
      </View>

      {/* FRIENDS GRID */}
      <View className="flex-row flex-wrap justify-center px-2">
        {acceptedAdmins.slice(0, 2).map((admin) => (
          <AdminFriendCard
            key={admin.id}
            admin={admin}
            user={user}
            isOwner={isOwner}
            btnLoading={btnLoading}
            loadingMessageId={loadingMessageId}
            onSendRequest={sendFriendRequest}
            onOpenChat={openChat}
          />
        ))}
      </View>

      {/* SEE MORE / LESS */}
      <View className="mt-5 flex-row justify-center">
        {visibleCount < acceptedAdmins.length ? (
          <Pressable
            onPress={() => setShowAllAdminsModal(true)}
            className="rounded-full bg-gray-800 px-6 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              See more
            </Text>
          </Pressable>
        ) : acceptedAdmins.length > 4 ? (
          <Pressable
            onPress={showLess}
            className="rounded-full bg-gray-800 px-6 py-3"
          >
            <Text className="text-sm font-semibold text-white">
              Show less
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* ALL FRIENDS MODAL */}
      <Modal
        visible={showAllAdminsModal}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShowAllAdminsModal(false)}
      >
        <View className="flex-1 justify-center bg-black/70 px-3 py-8">
          <View className="max-h-[85%] overflow-hidden rounded-2xl bg-gray-950">
            {/* MODAL HEADER */}
            <View className="flex-row items-center justify-between border-b border-gray-800 px-5 py-4">
              <View>
                <Text className="text-xl font-bold text-white">
                  Accepted Members
                </Text>

                <Text className="mt-1 text-sm text-gray-400">
                  {acceptedAdmins.length} Members
                </Text>
              </View>

              <Pressable
                onPress={() => setShowAllAdminsModal(false)}
                className="h-10 w-10 items-center justify-center rounded-full bg-gray-800"
              >
                <Text className="text-xl text-white">
                  ✕
                </Text>
              </Pressable>
            </View>

            {/* MODAL BODY */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                padding: 8,
                paddingBottom: 24,
              }}
            >
              {acceptedAdmins.map((admin) => (
                <AdminFriendCard
                  key={admin.id}
                  admin={admin}
                  user={user}
                  isOwner={isOwner}
                  btnLoading={btnLoading}
                  loadingMessageId={loadingMessageId}
                  onSendRequest={sendFriendRequest}
                  onOpenChat={openChat}
                  compact
                />
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ---------------------------------------
// ADMIN FRIEND CARD
// ---------------------------------------

function AdminFriendCard({
  admin,
  user,
  isOwner,
  btnLoading,
  loadingMessageId,
  onSendRequest,
  onOpenChat,
  compact = false,
}) {
  const status = admin.status ?? "none";
  const isOwnerUser = user?.id === admin.id;
  const isMessageLoading = loadingMessageId === admin.id;

  const firstName = admin.first_name || "";
  const lastInitial = admin.last_name
    ? ` ${admin.last_name.charAt(0)}`
    : "";

  // Preserve the dashboard's original owner/message logic.
  const canMessage = isOwner || status === "accepted";

  return (
    <View
      className={`m-2 items-center rounded-xl border-2 border-blue-500 bg-white px-3 py-4 ${
        compact ? "w-[46%]" : "w-[46%] max-w-[190px]"
      }`}
    >
      {/* AVATAR */}
      <View className="h-16 w-16 items-center justify-center rounded-full bg-purple-600">
        <Text className="text-3xl font-bold text-white">
          {firstName
            ? firstName.charAt(0).toUpperCase()
            : "?"}
        </Text>
      </View>

      {/* NAME */}
      <Text
        numberOfLines={1}
        className="mt-3 text-center font-semibold text-gray-800"
      >
        {isOwnerUser
          ? "You"
          : `${firstName}${lastInitial}`}
      </Text>

      {/* MESSAGE */}
      {canMessage ? (
        <Pressable
          onPress={() => onOpenChat(admin.id)}
          disabled={isOwnerUser || isMessageLoading}
          className={`mt-3 min-w-[110px] flex-row items-center justify-center rounded-lg px-4 py-3 ${
            isOwnerUser
              ? "bg-gray-200"
              : "bg-blue-800"
          }`}
        >
          {isMessageLoading ? (
            <ActivityIndicator
              size="small"
              color="#ffffff"
            />
          ) : (
            <Text
              className={`text-sm font-semibold ${
                isOwnerUser
                  ? "text-gray-500"
                  : "text-white"
              }`}
            >
              {isOwnerUser ? "None" : "💬 Message"}
            </Text>
          )}
        </Pressable>
      ) : status === "pending" ? (
        /* PENDING */
        <View className="mt-3 min-w-[110px] items-center rounded-lg bg-gray-400 px-4 py-3">
          <Text className="text-sm font-semibold text-white">
            Pending
          </Text>
        </View>
      ) : (
        /* ADD FRIEND */
        <Pressable
          onPress={() => onSendRequest(admin.id)}
          disabled={btnLoading}
          className="mt-3 min-w-[110px] flex-row items-center justify-center rounded-lg bg-blue-800 px-4 py-3"
        >
          {btnLoading ? (
            <ActivityIndicator
              size="small"
              color="#ffffff"
            />
          ) : (
            <Text className="text-sm font-semibold text-white">
              ➕ Add Friend
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

// ---------------------------------------
// LOADING SKELETON
// ---------------------------------------

function AdminFriendsLoader() {
  return (
    <View className="mt-6 mx-4 rounded-2xl bg-gray-800 p-5">
      <View className="mb-6 flex-row items-center">
        <View className="h-12 w-12 rounded-2xl bg-gray-700" />

        <View className="ml-3 h-5 w-40 rounded bg-gray-700" />
      </View>

      <View className="flex-row flex-wrap justify-center">
        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="m-2 w-[44%] items-center rounded-xl bg-gray-700 p-4"
          >
            <View className="h-16 w-16 rounded-full bg-gray-600" />

            <View className="mt-4 h-4 w-24 rounded bg-gray-600" />

            <View className="mt-3 h-10 w-28 rounded-lg bg-gray-600" />
          </View>
        ))}
      </View>

      <View className="mt-4 items-center">
        <ActivityIndicator
          size="small"
          color="#60a5fa"
        />
      </View>
    </View>
  );
}
