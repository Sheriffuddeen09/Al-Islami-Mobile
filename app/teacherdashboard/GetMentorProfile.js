
import React, { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
  Alert,
} from "react-native";

import { BookOpen, Bookmark, MapPin, UserRound, Award, MessageSquareQuote } from "lucide-react-native";

import api from "../Api/axios";

export default function GetMentorProfile() {
  const [loading, setLoading] = useState(true);
  const [teacher, setTeacher] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const res = await api.get("/api/teacher-single");

        if (!isMounted) return;

        if (!res.data.status) {
          setError(res.data.message || "Unable to load teacher profile.");
        } else {
          setTeacher(res.data.teacher || null);
        }
      } catch (err) {
        if (!isMounted) return;

        if (err.response?.status === 403) {
          setError("Teacher profile not completed");
        } else {
          setError("Failed to load profile");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Open teacher CV
  const openCV = async () => {
    if (!teacher?.cv) return;

    try {
      const supported = await Linking.canOpenURL(teacher.cv);

      if (supported) {
        await Linking.openURL(teacher.cv);
      } else {
        Alert.alert("Error", "Unable to open this CV.");
      }
    } catch (err) {
      console.error("CV opening error:", err);
      Alert.alert("Error", "Failed to open CV.");
    }
  };

  // Loading
  if (loading) {
    return (
      <View className="mt-10 items-center justify-center">
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  // Error
  if (error) {
    return (
      <View className="mx-4 mt-6 rounded-xl bg-red-50 p-4">
        <Text className="text-center font-medium text-red-600">
          {error}
        </Text>
      </View>
    );
  }

  // Empty profile
  if (!teacher) {
    return (
      <View className="px-4 py-10">
        <Text className="text-center text-lg font-medium text-gray-400">
          No teacher available
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="w-full flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 12,
        paddingTop: 20,
        paddingBottom: 30,
      }}
    >
      <View className="overflow-hidden rounded-2xl border border-gray-700 bg-gray-900 shadow-lg">

        {/* TOP SECTION */}
        <View className="flex-row flex-wrap items-center p-4">

          {/* TEACHER AVATAR */}
          {teacher.logo ? (
            <Image
              source={{ uri: teacher.logo }}
              className="h-28 w-28 rounded-full border-4 border-white"
              resizeMode="cover"
            />
          ) : (
            <View className="h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-purple-600">
              <Text className="text-4xl font-bold text-white">
                {teacher.first_name?.[0]?.toUpperCase() || "T"}
              </Text>
            </View>
          )}

          {/* PAYMENT AND CV */}
          <View className="ml-4 mt-3 flex-1">

            {teacher.course_payment && (
              <View>
                <Text className="text-sm text-gray-300">
                  Payment
                </Text>

                <Text className="mt-1 text-lg font-bold text-white">
                  {teacher.currency} {teacher.course_payment}
                </Text>
              </View>
            )}

            {/* CV BUTTON */}
            {teacher.cv ? (
              <Pressable
                onPress={openCV}
                className="mt-4 self-start rounded-xl bg-blue-600 px-5 py-3 active:bg-blue-700"
              >
                <Text className="text-xs font-bold text-white">
                  View CV
                </Text>
              </Pressable>
            ) : (
              <View className="mt-4 self-start rounded-xl bg-gray-600 px-5 py-3">
                <Text className="text-xs font-bold text-white">
                  No CV
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* PROFILE DETAILS */}
        <View className="px-5 pb-6">

          {/* COURSE AND EXPERIENCE */}
          {teacher.coursetitle_name && teacher.experience && (
            <View className="mt-3 flex-row flex-wrap items-center">

              <View className="mb-3 mr-5 flex-row items-center">
                <BookOpen size={18} color="#ffffff" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  {teacher.coursetitle_name}
                </Text>
              </View>

              <View className="mb-3 flex-row items-center">
                <Bookmark size={18} color="#ffffff" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  {teacher.experience}
                </Text>
              </View>
            </View>
          )}

          {/* LOCATION AND GENDER */}
          <View className="mt-4 flex-row flex-wrap items-center">

            {teacher.location && (
              <View className="mb-3 mr-5 flex-row items-center">
                <MapPin size={18} color="#ffffff" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  {teacher.location}
                </Text>
              </View>
            )}

            {teacher.gender && (
              <View className="mb-3 flex-row items-center">
                <UserRound size={18} color="#ffffff" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  {teacher.gender}
                </Text>
              </View>
            )}
          </View>

          {/* QUALIFICATION */}
          {teacher.qualification && (
            <View className="mt-5">

              <View className="mb-3 flex-row items-center">
                <Award size={22} color="#ffffff" />

                <Text className="ml-2 text-base font-bold text-white">
                  Qualification
                </Text>
              </View>

              <Text className="text-sm leading-6 text-gray-200">
                {teacher.qualification}
              </Text>
            </View>
          )}

          {/* COMPLIMENT */}
          {teacher.compliment && (
            <View className="mt-6">

              <View className="mb-3 flex-row items-center">
                <MessageSquareQuote size={22} color="#ffffff" />

                <Text className="ml-2 text-base font-bold text-white">
                  Compliment
                </Text>
              </View>

              <Text className="text-sm italic leading-6 text-gray-200">
                {teacher.compliment}
              </Text>
            </View>
          )}

        </View>
      </View>
    </ScrollView>
  );
}
