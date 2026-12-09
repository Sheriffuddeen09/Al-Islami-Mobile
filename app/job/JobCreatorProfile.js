
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import {
  Building2,
  MapPin,
  Users,
  Pencil,
  Eye,
} from "lucide-react-native";

import api from "../Api/axios";

import EditJobCreatorModal from "./EditJobCreatorModal";
import JobCreatorProfileModal from "./JobCreatorProfileModal";
import JobPosterApplications from "./JobPosterApplications";
import MyPostedJobs from "./MyPostedJobs";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

export default function JobCreatorProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showEdit, setShowEdit] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showPostedJobs, setShowPostedJobs] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get("/api/job-profile");
      setProfile(res.data);
    } catch (error) {
      console.error(
        "Job creator profile error:",
        error.response?.data || error
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const logo = profile?.company_logo
    ? profile.company_logo.startsWith("http")
      ? profile.company_logo
      : `${API_URL}/storage/${profile.company_logo}`
    : null;

  if (loading) {
    return (
      <ScrollView className="flex-1 bg-white dark:bg-gray-950 px-4 pt-16">
        <View className="flex-row flex-wrap gap-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <View
              key={item}
              className="w-full bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 mb-2"
            >
              <View className="h-6 w-10 bg-gray-200 dark:bg-gray-700 rounded mb-4" />

              <View className="h-5 w-40 bg-gray-200 dark:bg-gray-700 rounded mb-3" />

              <View className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded mb-2" />

              <View className="h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded" />
            </View>
          ))}
        </View>

        <ActivityIndicator
          size="large"
          color="#2563eb"
          className="my-5"
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 24,
        paddingBottom: 40,
      }}
    >
      {/* PROFILE HEADER */}
      <View className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 p-5 mb-6">
        <View className="gap-5">
          {/* COMPANY INFORMATION */}
          <View className="flex-row items-center gap-4">
            {logo ? (
              <Image
                source={{ uri: logo }}
                className="w-24 h-24 rounded-full border-4 border-gray-100"
                resizeMode="cover"
              />
            ) : (
              <View className="w-24 h-24 rounded-full bg-blue-600 items-center justify-center">
                <Text className="text-white text-4xl font-bold">
                  {profile?.company_name?.charAt(0)?.toUpperCase() || "C"}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Assalamu Alaykum,
              </Text>

              <Text
                className="text-lg font-semibold text-gray-800 dark:text-gray-200 mt-1"
                numberOfLines={2}
              >
                {profile?.company_name || "Company"}
              </Text>

              <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {profile?.company_type || ""}
              </Text>

              <View className="self-start mt-2 bg-green-100 px-3 py-1 rounded-full">
                <Text className="text-sm text-green-700 font-semibold">
                  Job {profile?.type}
                </Text>
              </View>
            </View>
          </View>

          {/* ACTION BUTTONS */}
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setShowProfile(true)}
              className="flex-1 bg-green-600 py-3 rounded-xl flex-row items-center justify-center gap-2"
            >
              <Eye size={18} color="white" />

              <Text className="text-white font-semibold text-sm">
                View Profile
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setShowPostedJobs(true)}
              className="flex-1 bg-blue-600 py-3 rounded-xl flex-row items-center justify-center gap-2"
            >
              <Pencil size={18} color="white" />

              <Text className="text-white font-semibold text-sm">
                Posted Jobs
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* JOB APPLICATIONS */}
      <JobPosterApplications />

      {/* POSTED JOBS */}
      <MyPostedJobs
        isOpen={showPostedJobs}
        onClose={() => setShowPostedJobs(false)}
      />

      {/* PROFILE DETAILS MODAL */}
      <JobCreatorProfileModal
        show={showProfile}
        profile={profile}
        onClose={() => setShowProfile(false)}
        setShowEdit={setShowEdit}
      />

      {/* EDIT PROFILE MODAL */}
      <EditJobCreatorModal
        show={showEdit}
        profile={profile}
        onClose={() => setShowEdit(false)}
        refresh={fetchProfile}
      />
    </ScrollView>
  );
}
