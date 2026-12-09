
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import {
  Trash2,
  RefreshCw,
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle,
  LoaderCircle,
  Video,
  Image as ImageIcon,
  X,
} from "lucide-react-native";
import { useRouter } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import Toast from "react-native-toast-message";
import api from "../Api/axios";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

function getMediaUrl(media) {
  if (!media) return null;

  if (media.startsWith("http://") || media.startsWith("https://")) {
    return media;
  }

  return `${API_URL.replace(/\/$/, "")}/storage/${media.replace(/^\//, "")}`;
}

function AdvertisementVideo({ uri }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={{ width: "100%", height: 240 }}
      nativeControls
      contentFit="contain"
    />
  );
}

function ConfirmModal({
  visible,
  title,
  children,
  loading,
  confirmText,
  confirmColor,
  icon,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-5">
        <View className="w-full max-w-md rounded-3xl bg-white dark:bg-gray-900 p-6">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-bold text-gray-900 dark:text-white flex-1">
              {title}
            </Text>

            <Pressable onPress={onCancel} disabled={loading}>
              <X size={24} color="#9ca3af" />
            </Pressable>
          </View>

          {children}

          <View className="flex-row gap-3 mt-6">
            <Pressable
              disabled={loading}
              onPress={onCancel}
              className="flex-1 border border-gray-300 dark:border-gray-700 rounded-xl py-3 items-center"
            >
              <Text className="font-semibold text-gray-800 dark:text-white">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              disabled={loading}
              onPress={onConfirm}
              className={`flex-1 rounded-xl py-3 flex-row items-center justify-center gap-2 ${confirmColor}`}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  {icon}
                  <Text className="text-white font-bold">
                    {confirmText}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function MyAdvertisements() {
  const router = useRouter();

  const [advertisements, setAdvertisements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [renewLoading, setRenewLoading] = useState(false);

  const [selectedAdvertisement, setSelectedAdvertisement] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRenewModal, setShowRenewModal] = useState(false);

  const fetchAdvertisements = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await api.get("/api/my-advertisements");

      setAdvertisements(response.data.advertisements || []);
    } catch (error) {
      console.error("MY ADVERTISEMENTS ERROR:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to load your advertisements.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAdvertisements();
  }, [fetchAdvertisements]);

  const isExpired = (advertisement) => {
    if (!advertisement.visibility_expires_at) return false;

    return (
      new Date(advertisement.visibility_expires_at).getTime() <
      Date.now()
    );
  };

  const getVisibilityLabel = (audience) => {
    switch (String(audience)) {
      case "25":
        return "1/4 of users";
      case "50":
        return "1/2 of users";
      case "75":
        return "3/4 of users";
      case "100":
        return "All users";
      default:
        return "Not selected";
    }
  };

  const getVisibilityStatus = (advertisement) => {
    if (
      !advertisement.visibility_unlocked ||
      !advertisement.audience
    ) {
      return { label: "Not selected", type: "none" };
    }

    if (isExpired(advertisement)) {
      return { label: "Expired", type: "expired" };
    }

    return { label: "Active", type: "active" };
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const openDeleteModal = (advertisement) => {
    setSelectedAdvertisement(advertisement);
    setShowDeleteModal(true);
  };

  const deleteAdvertisement = async () => {
    if (!selectedAdvertisement) return;

    try {
      setDeleteLoading(true);

      // Keep this endpoint aligned with your Laravel route.
      await api.delete(
        `/api/advertisement/${selectedAdvertisement.id}/visibility`
      );

      setAdvertisements((previous) =>
        previous.filter(
          (item) => item.id !== selectedAdvertisement.id
        )
      );

      Toast.show({
        type: "success",
        text1: "Advertisement deleted successfully.",
      });

      setShowDeleteModal(false);
      setSelectedAdvertisement(null);
    } catch (error) {
      console.error("DELETE ADVERTISEMENT ERROR:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to delete advertisement.",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const openRenewModal = (advertisement) => {
    setSelectedAdvertisement(advertisement);
    setShowRenewModal(true);
  };

  const renewAdvertisement = async () => {
    if (!selectedAdvertisement) return;

    try {
      setRenewLoading(true);

      const response = await api.post(
        `/api/advertisement/${selectedAdvertisement.id}/renew`
      );

      const updatedAdvertisement = response.data.advertisement;

      if (updatedAdvertisement) {
        setAdvertisements((previous) =>
          previous.map((item) =>
            item.id === updatedAdvertisement.id
              ? updatedAdvertisement
              : item
          )
        );
      } else {
        await fetchAdvertisements(true);
      }

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Advertisement renewed successfully.",
      });

      setShowRenewModal(false);
      setSelectedAdvertisement(null);
    } catch (error) {
      console.error("RENEW ADVERTISEMENT ERROR:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to renew advertisement.",
      });
    } finally {
      setRenewLoading(false);
    }
  };

  const navigateToCreate = () => {
    router.push("/advertisement");
  };

  const renderAdvertisement = (advertisement) => {
    const status = getVisibilityStatus(advertisement);
    const expired = status.type === "expired";
    const mediaUrl = getMediaUrl(advertisement.media);

    const statusColor =
      advertisement.status === "approved"
        ? "bg-green-100 text-green-700"
        : advertisement.status === "pending"
        ? "bg-yellow-100 text-yellow-700"
        : "bg-red-100 text-red-700";

    const visibilityColor =
      status.type === "active"
        ? "bg-green-100"
        : status.type === "expired"
        ? "bg-red-100"
        : "bg-gray-100";

    const visibilityTextColor =
      status.type === "active"
        ? "text-green-700"
        : status.type === "expired"
        ? "text-red-700"
        : "text-gray-600";

    return (
      <View
        key={advertisement.id}
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden mb-5"
      >
        {/* MEDIA */}
        <View className="bg-black">
          {advertisement.media_type === "image" && mediaUrl ? (
            <Image
              source={{ uri: mediaUrl }}
              className="w-full h-64"
              resizeMode="cover"
            />
          ) : advertisement.media_type === "video" && mediaUrl ? (
            <AdvertisementVideo uri={mediaUrl} />
          ) : (
            <View className="h-48 items-center justify-center">
              <ImageIcon color="#9ca3af" size={42} />
              <Text className="text-gray-400 mt-2">
                No media available
              </Text>
            </View>
          )}
        </View>

        {/* CONTENT */}
        <View className="p-5">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {advertisement.title}
              </Text>

              <View className="flex-row flex-wrap gap-2 mt-3">
                <View className="bg-blue-100 px-3 py-1 rounded-full">
                  <Text className="text-blue-700 text-xs font-semibold capitalize">
                    {advertisement.type}
                  </Text>
                </View>

                <View className={`px-3 py-1 rounded-full ${statusColor.split(" ")[0]}`}>
                  <Text className={`text-xs font-semibold capitalize ${statusColor.split(" ")[1]}`}>
                    {advertisement.status}
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row items-center gap-1">
              {advertisement.media_type === "video" ? (
                <Video size={18} color="#9ca3af" />
              ) : (
                <ImageIcon size={18} color="#9ca3af" />
              )}
              <Text className="text-xs text-gray-500 capitalize">
                {advertisement.media_type}
              </Text>
            </View>
          </View>

          <Text
            numberOfLines={3}
            className="mt-4 text-sm leading-6 text-gray-600 dark:text-gray-300"
          >
            {advertisement.description}
          </Text>

          {/* VISIBILITY */}
          <View className="mt-5 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
            <View className="flex-row items-center justify-between flex-wrap gap-3">
              <View>
                <Text className="text-xs text-gray-500">
                  Visibility
                </Text>

                <Text className="font-bold mt-1 text-gray-900 dark:text-white">
                  {getVisibilityLabel(advertisement.audience)}
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                {status.type === "none" && (
                  <Pressable
                    onPress={() =>
                      router.push(`/advertisement/${advertisement.id}`)
                    }
                    className="bg-blue-100 px-3 py-2 rounded-full"
                  >
                    <Text className="text-blue-700 text-xs font-bold">
                      Select Visibility
                    </Text>
                  </Pressable>
                )}

                <View
                  className={`flex-row items-center gap-1 px-3 py-2 rounded-full ${visibilityColor}`}
                >
                  {status.type === "active" && (
                    <CheckCircle size={15} color="#15803d" />
                  )}

                  {status.type === "expired" && (
                    <Clock size={15} color="#b91c1c" />
                  )}

                  {status.type === "none" && (
                    <XCircle size={15} color="#6b7280" />
                  )}

                  <Text className={`text-xs font-bold ${visibilityTextColor}`}>
                    {status.label}
                  </Text>
                </View>
              </View>
            </View>

            {advertisement.visibility_expires_at && (
              <View className="flex-row items-center gap-2 mt-4">
                <CalendarDays size={16} color="#9ca3af" />
                <Text className="text-sm text-gray-600 dark:text-gray-300">
                  {expired ? "Expired on " : "Expires on "}
                  <Text className="font-bold">
                    {formatDate(advertisement.visibility_expires_at)}
                  </Text>
                </Text>
              </View>
            )}

            {Number(advertisement.required_badges) > 0 && (
              <Text className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                {advertisement.required_badges} badges used
              </Text>
            )}
          </View>

          {/* ACTIONS */}
          <View className="flex-row gap-3 mt-5">
            {expired && (
              <Pressable
                onPress={() => openRenewModal(advertisement)}
                className="flex-1 flex-row items-center justify-center gap-2 bg-blue-600 rounded-xl py-3"
              >
                <RefreshCw size={18} color="#fff" />
                <Text className="text-white font-semibold">
                  Renew
                </Text>
              </Pressable>
            )}

            {(expired || advertisement.status === "declined") && (
              <Pressable
                onPress={() => openDeleteModal(advertisement)}
                className="flex-1 flex-row items-center justify-center gap-2 bg-red-600 rounded-xl py-3"
              >
                <Trash2 size={18} color="#fff" />
                <Text className="text-white font-semibold">
                  Delete
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 min-h-[400px] items-center justify-center bg-gray-50 dark:bg-black">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (advertisements.length === 0) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-black px-5 justify-center">
        <View className="bg-white dark:bg-gray-900 rounded-3xl p-8 items-center">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
            My Advertisements
          </Text>

          <Text className="text-gray-500 text-center mb-6">
            You have not created any advertisements yet.
          </Text>

          {/* <Pressable
            onPress={navigateToCreate}
            className="bg-blue-600 px-6 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold">
              Create Advertisement
            </Text>
          </Pressable> */}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-black">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAdvertisements(true)}
          />
        }
      >
        {/* HEADER */}
        <View className="flex-row items-center justify-between gap-3 mb-7">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              My Advertisements
            </Text>

            <Text className="text-sm text-gray-500 mt-2">
              Manage your advertisements, visibility and expiry.
            </Text>
          </View>

          <Pressable
            onPress={() => fetchAdvertisements(true)}
            disabled={refreshing}
            className="flex-row items-center gap-2 border border-gray-300 dark:border-gray-700 px-3 py-3 rounded-xl"
          >
            {refreshing ? (
              <ActivityIndicator size="small" color="#2563eb" />
            ) : (
              <RefreshCw size={17} color="#6b7280" />
            )}

            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              Refresh
            </Text>
          </Pressable>
        </View>

        {advertisements.map(renderAdvertisement)}
      </ScrollView>

      {/* DELETE CONFIRMATION */}
      <ConfirmModal
        visible={showDeleteModal}
        title="Delete Advertisement"
        loading={deleteLoading}
        confirmText="Delete"
        confirmColor="bg-red-600"
        icon={<Trash2 size={17} color="#fff" />}
        onCancel={() => {
          if (!deleteLoading) setShowDeleteModal(false);
        }}
        onConfirm={deleteAdvertisement}
      >
        <Text className="mt-5 leading-7 text-gray-700 dark:text-gray-300">
          Are you sure you want to permanently delete{" "}
          <Text className="font-bold text-gray-900 dark:text-white">
            {selectedAdvertisement?.title}
          </Text>
          ?
        </Text>
      </ConfirmModal>

      {/* RENEW CONFIRMATION */}
      <ConfirmModal
        visible={showRenewModal}
        title="Renew Advertisement"
        loading={renewLoading}
        confirmText="Renew"
        confirmColor="bg-blue-600"
        icon={<RefreshCw size={17} color="#fff" />}
        onCancel={() => {
          if (!renewLoading) setShowRenewModal(false);
        }}
        onConfirm={renewAdvertisement}
      >
        <View className="mt-5 rounded-2xl bg-blue-50 p-4">
          <Text className="font-semibold text-blue-900">
            {selectedAdvertisement?.title}
          </Text>

          <Text className="text-sm text-blue-800 mt-2">
            Your advertisement will be renewed using the same visibility level.
          </Text>
        </View>

        <View className="mt-5 gap-3">
          <Text className="text-sm text-gray-700 dark:text-gray-300">
            Visibility:{" "}
            <Text className="font-bold">
              {getVisibilityLabel(selectedAdvertisement?.audience)}
            </Text>
          </Text>

          <Text className="text-sm text-gray-700 dark:text-gray-300">
            Badges required:{" "}
            <Text className="font-bold">
              {selectedAdvertisement?.required_badges || 0}
            </Text>
          </Text>
        </View>
      </ConfirmModal>
    </View>
  );
}
