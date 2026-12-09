
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  RefreshControl,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import {
  CheckCircle,
  XCircle,
  ExternalLink,
  X,
  FileText,
  Megaphone,
} from "lucide-react-native";

import api from "../Api/axios";
import Toast from "react-native-toast-message";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

const getMediaUrl = (path) => {
  if (!path) return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_URL}/storage/${path.replace(/^\/?storage\//, "")}`;
};

export default function AdminAdvertisementApproval() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [advertisements, setAdvertisements] = useState([]);
  const [approveLoading, setApproveLoading] = useState(null);

  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [selectedAdvertisementId, setSelectedAdvertisementId] =
    useState(null);

  const [declineReason, setDeclineReason] = useState("");
  const [declineLoading, setDeclineLoading] = useState(null);

  const fetchAdvertisements = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get(
        "/api/admin/advertisement/pending"
      );

      setAdvertisements(response.data.advertisements || []);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Unable to fetch advertisements.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAdvertisements();
  }, [fetchAdvertisements]);

  const openDeclineModal = (id) => {
    setSelectedAdvertisementId(id);
    setDeclineReason("");
    setShowDeclineModal(true);
  };

  const closeDeclineModal = () => {
    if (declineLoading === selectedAdvertisementId) return;

    setShowDeclineModal(false);
    setSelectedAdvertisementId(null);
    setDeclineReason("");
  };

  const handleApprove = async (id) => {
    try {
      setApproveLoading(id);

      const response = await api.post(
        `/api/advertisement/approve/${id}`
      );

      Toast.show({
        type: "success",
        text1: response.data.message || "Advertisement approved.",
      });

      await fetchAdvertisements();
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Unable to approve advertisement.",
      });
    } finally {
      setApproveLoading(null);
    }
  };

  const handleDecline = async () => {
    if (!selectedAdvertisementId) return;

    if (!declineReason.trim()) {
      Toast.show({
        type: "error",
        text1: "Please enter a reason for declining.",
      });
      return;
    }

    try {
      setDeclineLoading(selectedAdvertisementId);

      const response = await api.post(
        `/api/advertisement/decline/${selectedAdvertisementId}`,
        {
          decline_reason: declineReason.trim(),
        }
      );

      Toast.show({
        type: "success",
        text1: response.data.message || "Advertisement declined.",
      });

      setShowDeclineModal(false);
      setSelectedAdvertisementId(null);
      setDeclineReason("");

      await fetchAdvertisements();
    } catch (error) {
      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.errors?.decline_reason?.[0] ||
          error?.response?.data?.message ||
          "Unable to decline advertisement.",
      });
    } finally {
      setDeclineLoading(null);
    }
  };

  if (loading) {
    return (
      <ScrollView className="flex-1 bg-white dark:bg-black px-4 pt-6">
        <Text className="text-xl font-bold text-gray-900 dark:text-white mb-5">
          Pending Advertisements
        </Text>

        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="rounded-2xl bg-gray-100 dark:bg-gray-900 p-4 mb-5"
          >
            <View className="h-52 rounded-xl bg-gray-300 dark:bg-gray-700" />

            <View className="h-5 mt-4 rounded bg-gray-300 dark:bg-gray-700" />

            <View className="h-16 mt-4 rounded bg-gray-300 dark:bg-gray-700" />

            <View className="flex-row gap-3 mt-5">
              <View className="flex-1 h-12 rounded-xl bg-gray-300 dark:bg-gray-700" />
              <View className="flex-1 h-12 rounded-xl bg-gray-300 dark:bg-gray-700" />
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  return (
    <View className="flex-1 bg-white dark:bg-black">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 20,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAdvertisements(true)}
          />
        }
      >
        {/* HEADER */}
        <View className="flex-row items-center mb-6">
          <Megaphone color="#16a34a" size={25} />

          <Text className="text-xl font-bold text-gray-900 dark:text-white ml-3">
            Pending Advertisements
          </Text>
        </View>

        {/* EMPTY STATE */}
        {advertisements.length === 0 ? (
          <View className="bg-gray-100 dark:bg-gray-900 rounded-2xl p-10 items-center">
            <Megaphone color="#9ca3af" size={45} />

            <Text className="text-gray-600 dark:text-gray-300 text-center mt-4 font-medium">
              No Pending Advertisements.
            </Text>
          </View>
        ) : (
          <View className="gap-5">
            {advertisements.map((advertisement) => (
              <AdvertisementCard
                key={advertisement.id}
                advertisement={advertisement}
                approveLoading={approveLoading}
                declineLoading={declineLoading}
                onApprove={handleApprove}
                onDecline={openDeclineModal}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* DECLINE MODAL */}
      <Modal
        visible={showDeclineModal}
        transparent
        animationType="fade"
        onRequestClose={closeDeclineModal}
      >
        <View className="flex-1 bg-black/70 justify-center px-5">
          <Pressable
            className="absolute inset-0"
            onPress={closeDeclineModal}
          />

          <View className="bg-white dark:bg-gray-900 rounded-2xl overflow-hidden">
            {/* HEADER */}
            <View className="flex-row items-center justify-between border-b border-gray-200 dark:border-gray-700 px-5 py-5">
              <View className="flex-1 pr-3">
                <Text className="text-xl font-bold text-gray-900 dark:text-white">
                  Decline Advertisement
                </Text>

                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Enter the reason for declining this advertisement.
                </Text>
              </View>

              <Pressable
                onPress={closeDeclineModal}
                disabled={declineLoading === selectedAdvertisementId}
                className="p-2"
              >
                <X color="#9ca3af" size={23} />
              </Pressable>
            </View>

            {/* BODY */}
            <View className="px-5 py-5">
              <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                Reason for declining
              </Text>

              <TextInput
                value={declineReason}
                onChangeText={setDeclineReason}
                placeholder="Enter the reason why this advertisement is being declined..."
                placeholderTextColor="#9ca3af"
                multiline
                textAlignVertical="top"
                maxLength={2000}
                editable={declineLoading !== selectedAdvertisementId}
                className="border border-gray-300 dark:border-gray-700 bg-transparent rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white min-h-36"
              />

              <View className="flex-row justify-between mt-2">
                <Text className="text-xs text-gray-500 flex-1 pr-2">
                  This reason will be sent to the advertiser by email.
                </Text>

                <Text className="text-xs text-gray-500">
                  {declineReason.length}/2000
                </Text>
              </View>
            </View>

            {/* FOOTER */}
            <View className="flex-row gap-3 border-t border-gray-200 dark:border-gray-700 px-5 py-4">
              <Pressable
                onPress={closeDeclineModal}
                disabled={declineLoading === selectedAdvertisementId}
                className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 py-4 items-center"
              >
                <Text className="font-semibold text-gray-700 dark:text-gray-200">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDecline}
                disabled={
                  declineLoading === selectedAdvertisementId ||
                  !declineReason.trim()
                }
                className={`flex-1 rounded-xl py-4 items-center flex-row justify-center ${
                  !declineReason.trim()
                    ? "bg-red-400"
                    : "bg-red-600"
                }`}
              >
                {declineLoading === selectedAdvertisementId ? (
                  <>
                    <ActivityIndicator color="#ffffff" size="small" />

                    <Text className="text-white font-semibold ml-2">
                      Declining...
                    </Text>
                  </>
                ) : (
                  <>
                    <XCircle color="#ffffff" size={19} />

                    <Text className="text-white font-semibold ml-2">
                      Confirm Decline
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* --------------------------------------------------
   ADVERTISEMENT CARD
-------------------------------------------------- */

function AdvertisementCard({
  advertisement,
  approveLoading,
  declineLoading,
  onApprove,
  onDecline,
}) {
  const isApproving = approveLoading === advertisement.id;
  const isDeclining = declineLoading === advertisement.id;

  const mediaUrl = getMediaUrl(advertisement.media);

  return (
    <View className="bg-gray-100 dark:bg-gray-900 rounded-3xl overflow-hidden">
      {/* IMAGE */}
      {advertisement.media_type === "image" && mediaUrl && (
        <Image
          source={{ uri: mediaUrl }}
          className="w-full h-64"
          resizeMode="cover"
        />
      )}

      {/* VIDEO */}
      {advertisement.media_type === "video" && mediaUrl && (
        <AdvertisementVideo uri={mediaUrl} />
      )}

      {/* OTHER FILE */}
      {!["image", "video"].includes(advertisement.media_type) && (
        <View className="h-40 items-center justify-center bg-gray-200 dark:bg-gray-800">
          <FileText color="#9ca3af" size={50} />

          <Text className="text-gray-500 mt-2">
            Advertisement media
          </Text>
        </View>
      )}

      <View className="p-5">
        {/* TITLE */}
        <Text className="font-bold text-2xl text-gray-900 dark:text-white">
          {advertisement.title}
        </Text>

        {/* TYPE AND STATUS */}
        <View className="flex-row flex-wrap gap-2 mt-3">
          <View className="bg-blue-600 px-3 py-2 rounded-full">
            <Text className="text-white text-xs font-semibold">
              {advertisement.type}
            </Text>
          </View>

          <View className="bg-yellow-500 px-3 py-2 rounded-full">
            <Text className="text-black text-xs font-semibold">
              {advertisement.status} #{advertisement.id}
            </Text>
          </View>
        </View>

        {/* DESCRIPTION */}
        <AdvertisementDescription
          description={advertisement.description}
        />

        {/* LINK */}
        {advertisement.link && (
          <Pressable
            onPress={() => Linking.openURL(advertisement.link)}
            className="flex-row items-center mt-4"
          >
            <ExternalLink color="#3b82f6" size={18} />

            <Text className="text-blue-500 font-semibold ml-2">
              Visit Link
            </Text>
          </Pressable>
        )}

        {/* USER */}
        <View className="border border-blue-500 rounded-xl p-4 mt-5">
          <Text className="text-gray-800 dark:text-gray-200">
            <Text className="font-bold">User: </Text>
            {advertisement.user?.first_name || ""}{" "}
            {advertisement.user?.last_name || ""}
          </Text>

          <Text className="text-gray-800 dark:text-gray-200 mt-2">
            <Text className="font-bold">Email: </Text>
            {advertisement.user?.email || "Not available"}
          </Text>
        </View>

        {/* APPROVE AND DECLINE */}
        <View className="flex-row gap-3 mt-5">
          <Pressable
            onPress={() => onApprove(advertisement.id)}
            disabled={isApproving || isDeclining}
            className={`flex-1 rounded-xl py-4 items-center justify-center flex-row ${
              isApproving || isDeclining
                ? "bg-green-800"
                : "bg-green-600"
            }`}
          >
            {isApproving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <CheckCircle color="#ffffff" size={19} />
            )}

            <Text className="text-white font-bold ml-2">
              {isApproving ? "Approving..." : "Approve"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onDecline(advertisement.id)}
            disabled={isApproving || isDeclining}
            className={`flex-1 rounded-xl py-4 items-center justify-center flex-row ${
              isApproving || isDeclining
                ? "bg-red-800"
                : "bg-red-600"
            }`}
          >
            {isDeclining ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <XCircle color="#ffffff" size={19} />
            )}

            <Text className="text-white font-bold ml-2">
              Decline
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/* --------------------------------------------------
   VIDEO PREVIEW
-------------------------------------------------- */

function AdvertisementVideo({ uri }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={{
        width: "100%",
        height: 256,
        backgroundColor: "#000000",
      }}
      contentFit="contain"
      nativeControls
    />
  );
}

/* --------------------------------------------------
   DESCRIPTION WITH SEE MORE / SEE LESS
-------------------------------------------------- */

function AdvertisementDescription({ description }) {
  const [expanded, setExpanded] = useState(false);

  const words = (description || "").trim().split(/\s+/);
  const hasMore = description?.trim() && words.length > 70;

  const displayedText =
    expanded || !hasMore
      ? description || ""
      : words.slice(0, 70).join(" ") + "...";

  return (
    <View className="mt-4">
      <Text className="text-sm leading-6 text-gray-800 dark:text-gray-200">
        {displayedText}
      </Text>

      {hasMore && (
        <Pressable
          onPress={() => setExpanded((prev) => !prev)}
          className="mt-2 self-start"
        >
          <Text className="text-blue-500 font-semibold text-sm">
            {expanded ? "See Less" : "See More"}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
