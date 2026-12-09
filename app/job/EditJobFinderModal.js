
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

import { X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import AsyncStorage from "@react-native-async-storage/async-storage";

import api from "../Api/imageAxios";
import EditJobFinderForm from "./EditJobFinderForm";

export default function EditJobFinderModal({
  show,
  onClose,
  refresh,
}) {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [editProfile, setEditProfile] = useState(null);

  const fetchProfile = async () => {
    try {
      setFetching(true);

      const res = await api.get("/api/job-profile");

      setEditProfile(res.data);
    } catch (error) {
      console.error("Fetch profile error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to fetch profile",
        text2:
          error.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (!show) return;

    let cancelled = false;

    const loadProfile = async () => {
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

    loadProfile();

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

      if (!formData.has("_method")) {
        formData.append("_method", "PUT");
      }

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

      console.log("Update response:", response.data);

      Toast.show({
        type: "success",
        text1:
          response.data?.message ||
          "Profile updated successfully.",
      });

      refresh?.();
      onClose?.();
    } catch (error) {
      console.error(
        "Update error:",
        error.response?.data || error
      );

      if (error.response?.status === 422) {
        const errors = error.response?.data?.errors;

        if (errors) {
          Object.values(errors)
            .flat()
            .forEach((message) => {
              Toast.show({
                type: "error",
                text1: String(message),
              });
            });
        } else {
          Toast.show({
            type: "error",
            text1: "Please check your inputs.",
          });
        }
      } else {
        Toast.show({
          type: "error",
          text1: "Unable to update profile",
          text2:
            error.response?.data?.message ||
            "Please try again.",
        });
      }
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
      onRequestClose={loading ? undefined : onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 bg-black/60 justify-end"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="flex-1 justify-end">
          <Pressable
            className="flex-1"
            disabled={loading}
            onPress={onClose}
          />

          <View className="bg-white rounded-t-3xl flex-1 max-h-[95%] overflow-hidden">
            {/* HEADER */}
            <View className="flex-row justify-between items-center border-b border-gray-200 px-5 py-5">
              <View className="flex-1 pr-3">
                <Text className="text-xl font-bold text-gray-900">
                  Edit Job Finder Profile
                </Text>

                <Text className="text-sm text-gray-500 mt-1">
                  Update your professional profile.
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
                <EditJobFinderForm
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
                    Unable to load your job finder profile.
                  </Text>

                  <Pressable
                    onPress={fetchProfile}
                    className="bg-blue-600 px-6 py-3 rounded-xl mt-5"
                  >
                    <Text className="text-white font-semibold">
                      Try Again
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
