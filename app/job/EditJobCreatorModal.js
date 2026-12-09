
import React, { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { Loader2, X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import AsyncStorage from "@react-native-async-storage/async-storage";

import api from "../Api/imageAxios";
import EditJobCreatorForm from "./EditJobCreatorForm";

export default function EditJobCreatorModal({
  show,
  onClose,
  refresh,
}) {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [editProfile, setEditProfile] = useState(null);

  useEffect(() => {
    if (!show) return;

    let cancelled = false;

    const fetchProfile = async () => {
      try {
        setFetching(true);

        const res = await api.get("/api/job-profile");

        if (!cancelled) {
          setEditProfile(res.data);
        }
      } catch (error) {
        console.error("Fetch profile error:", error);

        if (!cancelled) {
          Toast.show({
            type: "error",
            text1: "Unable to fetch profile",
            text2:
              error.response?.data?.message ||
              "Please try again.",
          });
        }
      } finally {
        if (!cancelled) {
          setFetching(false);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [show]);

  const handleUpdate = async (formData) => {
    if (!editProfile?.id) {
      Toast.show({
        type: "error",
        text1: "Profile information is unavailable",
      });
      return;
    }

    try {
      setLoading(true);

      formData.append("_method", "PUT");

      const token = await AsyncStorage.getItem("token");

      const response = await api.post(
        `/api/job-profile/${editProfile.id}`,
        formData,
        {
          headers: {
            ...(token
              ? { Authorization: `Bearer ${token}` }
              : {}),
            Accept: "application/json",
          },
        }
      );

      console.log("Profile updated:", response.data);

      Toast.show({
        type: "success",
        text1: "Profile updated successfully",
      });

      refresh?.();
      onClose?.();
    } catch (error) {
      console.error(
        "Update profile error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Unable to update profile",
        text2:
          error.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={show}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 bg-black/60 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="flex-1 justify-end">
          <Pressable
            className="flex-1"
            onPress={loading ? undefined : onClose}
          />

          <View className="bg-white rounded-t-3xl flex-1 max-h-[95%] overflow-hidden">
            {/* HEADER */}
            <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-5">
              <View className="flex-1 pr-3">
                <Text className="text-xl font-bold text-gray-900">
                  Edit Company Profile
                </Text>

                <Text className="text-sm text-gray-500 mt-1">
                  Update your company information.
                </Text>
              </View>

              <Pressable
                onPress={onClose}
                disabled={loading}
                className="p-2 rounded-full bg-gray-100"
              >
                <X size={22} color="#374151" />
              </Pressable>
            </View>

            {/* BODY */}
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                padding: 20,
                paddingBottom: 40,
              }}
            >
              {fetching ? (
                <View className="items-center justify-center py-16">
                  <ActivityIndicator
                    size="large"
                    color="#2563eb"
                  />

                  <Text className="text-gray-500 mt-3">
                    Loading profile...
                  </Text>
                </View>
              ) : editProfile ? (
                <EditJobCreatorForm
                  profile={editProfile}
                  loading={loading}
                  onSubmit={handleUpdate}
                  buttonText={
                    loading ? "Updating..." : "Update Profile"
                  }
                />
              ) : (
                <View className="items-center py-12">
                  <Text className="text-gray-500 text-center">
                    Unable to load company profile.
                  </Text>

                  <Pressable
                    onPress={() => {
                      setEditProfile(null);
                      setShowRetry(true);
                    }}
                    className="mt-4 bg-blue-600 px-5 py-3 rounded-xl"
                  >
                    <Text className="text-white font-semibold">
                      Retry
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
