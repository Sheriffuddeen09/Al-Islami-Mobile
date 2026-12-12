
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";

import {
  Check,
  X,
  XCircle,
} from "lucide-react-native";

import api from "../../Api/axios";

export default function PendingMembersModal({
  chat,
  isOpen,
  onClose,
  authUser,
  pending = [],
  setPending,
}) {
  const [loadingState, setLoadingState] = useState({
    userId: null,
    action: null,
  });

  const [isFetching, setIsFetching] = useState(false);

  const isAdmin = !!authUser?.id && chat?.my_role === "admin";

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
    const index = name
      ? name.charCodeAt(0) % colors.length
      : 0;

    return colors[index];
  };

  const getInitial = (name = "") =>
    name?.charAt(0).toUpperCase() || "?";

  // FETCH PENDING USERS
  useEffect(() => {
    if (!isOpen || !chat?.id || !isAdmin) return;

    let mounted = true;

    const fetchPending = async () => {
      try {
        setIsFetching(true);

        const res = await api.get(
          `/api/groups/${chat.id}/pending-members`
        );

        if (mounted) {
          setPending(res.data);
        }
      } catch (err) {
        console.error("Fetch pending members error:", err);

        if (mounted) {
          Alert.alert("Error", "Failed to load requests");
        }
      } finally {
        if (mounted) {
          setIsFetching(false);
        }
      }
    };

    fetchPending();

    return () => {
      mounted = false;
    };
  }, [isOpen, chat?.id, isAdmin]);

  // APPROVE MEMBER
  const approve = async (userId) => {
    try {
      setLoadingState({
        userId,
        action: "approve",
      });

      await api.post(
        `/api/groups/${chat.id}/approve-member`,
        {
          user_id: userId,
        }
      );

      setPending((prev) =>
        prev.filter((u) => u.id !== userId)
      );

      Alert.alert("Success", "Member approved");
    } catch (err) {
      console.error("Approve member error:", err);
      Alert.alert("Error", "Failed to approve");
    } finally {
      setLoadingState({
        userId: null,
        action: null,
      });
    }
  };

  // REJECT MEMBER
  const reject = async (userId) => {
    try {
      setLoadingState({
        userId,
        action: "reject",
      });

      await api.post(
        `/api/groups/${chat.id}/reject-member`,
        {
          user_id: userId,
        }
      );

      setPending((prev) =>
        prev.filter((u) => u.id !== userId)
      );

      Alert.alert("Success", "Member rejected");
    } catch (err) {
      console.error("Reject member error:", err);
      Alert.alert("Error", "Failed to reject");
    } finally {
      setLoadingState({
        userId: null,
        action: null,
      });
    }
  };

  if (!isAdmin) return null;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-5">
        <View className="bg-white dark:bg-neutral-900 w-full max-w-sm rounded-2xl overflow-hidden max-h-[75%]">

          {/* HEADER */}
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200 dark:border-neutral-700">
            <Text className="font-semibold text-base text-gray-900 dark:text-white">
              Pending Requests{" "}
              {!isFetching && `(${pending.length})`}
            </Text>

            <Pressable
              onPress={onClose}
              className="p-2 rounded-full"
              hitSlop={8}
            >
              <X size={20} color="#6B7280" />
            </Pressable>
          </View>

          {/* LIST */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 8 }}
            showsVerticalScrollIndicator
          >
            {/* LOADING SKELETON */}
            {isFetching ? (
              Array.from({ length: 5 }).map((_, index) => (
                <View
                  key={index}
                  className="flex-row items-center justify-between p-3"
                >
                  <View className="flex-row items-center gap-3">
                    <View className="w-10 h-10 rounded-full bg-gray-300 dark:bg-neutral-700" />

                    <View className="w-24 h-3 rounded bg-gray-300 dark:bg-neutral-700" />
                  </View>

                  <ActivityIndicator
                    size="small"
                    color="#9CA3AF"
                  />
                </View>
              ))
            ) : pending.length === 0 ? (
              <Text className="text-center text-gray-400 py-8">
                No pending requests
              </Text>
            ) : (
              pending.map((user) => {
                const approving =
                  loadingState.userId === user.id &&
                  loadingState.action === "approve";

                const rejecting =
                  loadingState.userId === user.id &&
                  loadingState.action === "reject";

                const busy =
                  loadingState.userId === user.id;

                return (
                  <View
                    key={user.id}
                    className="flex-row items-center justify-between p-3 border-b border-gray-100 dark:border-neutral-800"
                  >
                    {/* USER */}
                    <View className="flex-row items-center gap-3 flex-1">
                      <View
                        className="w-10 h-10 rounded-full items-center justify-center"
                        style={{
                          backgroundColor: getColor(
                            user.first_name
                          ),
                        }}
                      >
                        <Text className="text-white font-bold text-base">
                          {getInitial(user.first_name)}
                        </Text>
                      </View>

                      <Text
                        className="text-sm text-gray-800 dark:text-white flex-1"
                        numberOfLines={1}
                      >
                        {user.first_name} {user.last_name}
                      </Text>
                    </View>

                    {/* ACTIONS */}
                    <View className="flex-row items-center gap-2">

                      {/* APPROVE */}
                      <Pressable
                        onPress={() => approve(user.id)}
                        disabled={busy}
                        className="p-2 rounded-lg bg-green-100"
                      >
                        {approving ? (
                          <ActivityIndicator
                            size="small"
                            color="#15803D"
                          />
                        ) : (
                          <Check
                            size={17}
                            color="#15803D"
                          />
                        )}
                      </Pressable>

                      {/* REJECT */}
                      <Pressable
                        onPress={() => reject(user.id)}
                        disabled={busy}
                        className="p-2 rounded-lg bg-red-100"
                      >
                        {rejecting ? (
                          <ActivityIndicator
                            size="small"
                            color="#B91C1C"
                          />
                        ) : (
                          <XCircle
                            size={17}
                            color="#B91C1C"
                          />
                        )}
                      </Pressable>

                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
