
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

export default function AdminProfileFriend({
  id,
  route,
  setMessages,
  setActiveChat,
  togglePopup,
}) {
  const profileId = id ?? route?.params?.id;
  const { user } = useAuth();

  const [acceptedAdmins, setAcceptedAdmins] = useState([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [visibleCount, setVisibleCount] = useState(4);
  const [btnLoading, setBtnLoading] = useState(false);
  const [loadingMessageId, setLoadingMessageId] = useState(null);
  const [showAllAdminsModal, setShowAllAdminsModal] = useState(false);

  const fetchAccepted = useCallback(async () => {
    if (!profileId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const res = await api.get(
        `/api/admin/profile/accepted/${profileId}`
      );

      setAcceptedAdmins(res.data.acceptedAdmins || []);
      setIsOwner(!!res.data.isOwner);
    } catch (error) {
      console.error("Fetch accepted admins error:", error);
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to load friends."
      );
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    fetchAccepted();
  }, [fetchAccepted]);

  const sendFriendRequest = async (adminId) => {
    if (btnLoading) return;

    setBtnLoading(true);

    try {
      await api.post("/api/admin-friend/request", {
        admin_id: adminId,
      });

      // Update the local status so the button changes immediately.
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

  const showLess = () => {
    setVisibleCount(4);
  };

  if (loading) {
    return <AdminFriendsLoader />;
  }

  if (!profileId) {
    return (
      <View className="mx-4 rounded-xl bg-gray-900 p-5">
        <Text className="text-center text-gray-300">
          Profile ID is missing.
        </Text>
      </View>
    );
  }

  return (
    <View className="mx-auto w-full max-w-2xl">
      {/* FRIENDS HEADER */}
      {acceptedAdmins.length >= 1 && (
        <View className="mx-4 mb-2 border-b-2 border-blue-400 py-3">
          <Text className="text-lg font-semibold text-white">
            Friends ({acceptedAdmins.length})
          </Text>
        </View>
      )}

      {/* NO FRIENDS */}
      {acceptedAdmins.length === 0 ? (
        <View className="mx-4 mb-4 rounded-xl bg-gray-900 p-6">
          <Text className="text-center text-base font-medium text-gray-400">
            No friend added yet.
          </Text>
        </View>
      ) : (
        <View className="flex-row flex-wrap justify-center p-3">
          {acceptedAdmins.slice(0, 2).map((admin) => (
            <AdminFriendCard
              key={admin.id}
              admin={admin}
              user={user}
              btnLoading={btnLoading}
              loadingMessageId={loadingMessageId}
              onSendRequest={sendFriendRequest}
              onOpenChat={openChat}
            />
          ))}
        </View>
      )}

      {/* SEE MORE / LESS */}
      <View className="mt-4 items-center">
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
        animationType="slide"
        transparent
        statusBarTranslucent
        onRequestClose={() => setShowAllAdminsModal(false)}
      >
        <View className="flex-1 justify-center bg-black/70 px-3 py-8">
          <View className="max-h-[85%] overflow-hidden rounded-2xl bg-gray-950">
            {/* HEADER */}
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
                <Text className="text-xl text-white">✕</Text>
              </Pressable>
            </View>

            {/* BODY */}
            <ScrollView
              className="p-3"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                flexDirection: "row",
                flexWrap: "wrap",
                justifyContent: "center",
                paddingBottom: 20,
              }}
            >
              {acceptedAdmins.map((admin) => (
                <AdminFriendCard
                  key={admin.id}
                  admin={admin}
                  user={user}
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

  return (
    <View
      className={`m-2 items-center rounded-xl border-2 border-blue-500 bg-white px-3 py-4 ${
        compact ? "w-[46%]" : "w-[46%] max-w-[190px]"
      }`}
    >
      {/* AVATAR */}
      <View className="h-16 w-16 items-center justify-center rounded-full bg-purple-600">
        <Text className="text-3xl font-bold text-white">
          {firstName ? firstName.charAt(0).toUpperCase() : "?"}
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

      {/* OWNER */}
      {isOwnerUser ? (
        <View className="mt-3 rounded-lg bg-gray-200 px-5 py-3">
          <Text className="text-sm text-gray-500">
            None
          </Text>
        </View>
      ) : status === "accepted" ? (
        /* MESSAGE */
        <Pressable
          onPress={() => onOpenChat(admin.id)}
          disabled={isMessageLoading}
          className="mt-3 min-w-[110px] flex-row items-center justify-center rounded-lg bg-blue-800 px-4 py-3"
        >
          {isMessageLoading ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-sm font-semibold text-white">
              💬 Message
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
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="whitespace-nowrap text-sm font-semibold text-white">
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
    <View className="mx-4 rounded-2xl bg-gray-800 p-5">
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
        <ActivityIndicator size="small" color="#60a5fa" />
      </View>
    </View>
  );
}
