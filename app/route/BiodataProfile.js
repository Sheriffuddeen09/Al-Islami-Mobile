
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../Api/axios";

export default function BioDataProfile({
  userId,
  visibility = {},
  handleToggleVisibility,
  profile = {},
}) {
  const [loading, setLoading] = useState(true);
  const [bio, setBio] = useState(null);

  useEffect(() => {
    if (!userId) {
      setBio(null);
      setLoading(false);
      return;
    }

    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      setLoading(true);

      const response = await api.get(
        `/api/biodata/${userId}`
      );

      setBio(response.data);
    } catch (error) {
      console.log("Failed to fetch biodata:", error);
      setBio(null);
    } finally {
      setLoading(false);
    }
  };

  // LOADING
  if (loading) {
    return <Loader />;
  }

  // EMPTY
  if (!bio) {
    return (
      <View className="items-center justify-center p-10">
        <Ionicons
          name="document-text-outline"
          size={45}
          color="#9CA3AF"
        />

        <Text className="text-gray-500 mt-3 text-center">
          No biodata found
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 pt-4"
      showsVerticalScrollIndicator={false}
    >
      <View className="border border-green-400 rounded-3xl overflow-hidden mb-6">

        {/* PERSONAL INFORMATION */}
        <Section
          title="Personal Information"
          icon="calendar-outline"
        >
          <InfoRow
            icon="heart-outline"
            label="Date of Birth"
            value={
              visibility.dob
                ? profile.dob
                : "Hidden"
            }
            onToggle={() =>
              handleToggleVisibility?.("dob")
            }
            isVisible={visibility.dob}
            editable
          />

          <InfoRow
            icon="location-outline"
            label="Location"
            value={
              visibility.location
                ? profile.location
                : "Hidden"
            }
            onToggle={() =>
              handleToggleVisibility?.("location")
            }
            isVisible={visibility.location}
            editable
          />

          <InfoRow
            icon="mail-outline"
            label="Email"
            value={
              visibility.email
                ? "Hidden"
                : profile.email
            }
            onToggle={() =>
              handleToggleVisibility?.("email")
            }
            isVisible={!visibility.email}
            editable
          />

          <InfoRow
            icon="call-outline"
            label="Phone"
            value={
              visibility.phone
                ? "Hidden"
                : profile.phone
            }
            onToggle={() =>
              handleToggleVisibility?.("phone")
            }
            isVisible={!visibility.phone}
            editable
          />

          <InfoRow
            icon="person-outline"
            label="Gender"
            value={
              visibility.gender
                ? profile.gender
                : "Hidden"
            }
            onToggle={() =>
              handleToggleVisibility?.("gender")
            }
            isVisible={visibility.gender}
            editable
          />
        </Section>

        {/* BIODATA */}
        {(bio.marital_status ||
          bio.address ||
          bio.state) && (
          <Section
            title="Bio Data"
            icon="person-circle-outline"
          >
            {bio.marital_status && (
              <InfoRow
                icon="heart-outline"
                label="Marital Status"
                value={bio.marital_status}
              />
            )}

            {bio.address && (
              <InfoRow
                icon="location-outline"
                label="Address"
                value={bio.address}
              />
            )}

            {bio.state && (
              <InfoRow
                icon="globe-outline"
                label="State"
                value={bio.state}
              />
            )}
          </Section>
        )}

        {/* EDUCATION */}
        {bio.educations?.length > 0 && (
          <Section
            title="Education"
            icon="school-outline"
          >
            <View className="gap-3">
              {bio.educations.map((item) => (
                <View
                  key={item.id}
                  className="bg-black/10 dark:bg-black/30 p-4 rounded-2xl"
                >
                  <Text className="font-bold text-gray-900 dark:text-white">
                    {item.school}
                  </Text>

                  <Text className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    {item.course}
                  </Text>

                  {item.year && (
                    <View className="self-start mt-3 px-3 py-1 rounded-full bg-green-500/20">
                      <Text className="text-xs font-semibold text-green-700 dark:text-green-300">
                        {item.year}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </Section>
        )}

        {/* CAREER */}
        {bio.careers?.length > 0 && (
          <Section
            title="Career"
            icon="briefcase-outline"
          >
            <View className="gap-3">
              {bio.careers.map((item) => (
                <View
                  key={item.id}
                  className="bg-black/10 dark:bg-black/30 p-4 rounded-2xl"
                >
                  <Text className="font-bold text-gray-900 dark:text-white">
                    {item.company}
                  </Text>

                  <Text className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    {item.role}
                  </Text>

                  {item.duration && (
                    <View className="self-start mt-3 px-3 py-1 rounded-full bg-orange-500/20">
                      <Text className="text-xs font-semibold text-orange-700 dark:text-orange-300">
                        {item.duration}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </Section>
        )}
      </View>
    </ScrollView>
  );
}


// ============================================
// SECTION COMPONENT
// ============================================

function Section({ title, icon, children }) {
  return (
    <View className="bg-white/10 border-b border-white/10 p-5">

      <View className="flex-row items-center gap-3 mb-5">
        <View className="w-10 h-10 rounded-xl bg-blue-500/10 items-center justify-center">
          <Ionicons
            name={icon}
            size={23}
            color="#60A5FA"
          />
        </View>

        <Text className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </Text>
      </View>

      <View className="gap-4">
        {children}
      </View>
    </View>
  );
}


// ============================================
// INFO ROW COMPONENT
// ============================================

function InfoRow({
  icon,
  label,
  value,
  editable = false,
  onToggle,
  isVisible,
}) {
  return (
    <View className="flex-row items-start gap-3">

      {/* ICON */}
      <View className="bg-black/5 dark:bg-white/10 p-2 rounded-xl">
        <Ionicons
          name={icon}
          size={19}
          color="#60A5FA"
        />
      </View>

      {/* INFORMATION */}
      <View className="flex-1">
        <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1">
          {label}
        </Text>

        <Text className="font-medium text-gray-900 dark:text-white">
          {value || "Not added"}
        </Text>
      </View>

      {/* VISIBILITY TOGGLE */}
      {editable && (
        <Pressable
          onPress={onToggle}
          hitSlop={8}
          className="p-2"
        >
          <Ionicons
            name={
              isVisible
                ? "eye-outline"
                : "eye-off-outline"
            }
            size={21}
            color={isVisible ? "#22C55E" : "#EF4444"}
          />
        </Pressable>
      )}
    </View>
  );
}


// ============================================
// LOADING SKELETON
// ============================================

function Loader() {
  return (
    <View className="w-full py-4">
      <View className="w-full bg-gray-500/20 border border-white/10 rounded-3xl p-5">

        {/* HEADER */}
        <View className="flex-row items-center gap-3 mb-7">
          <View className="w-12 h-12 rounded-2xl bg-gray-400/30" />

          <View className="h-5 w-40 rounded bg-gray-400/30" />
        </View>

        {/* CONTENT */}
        <View className="gap-6">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <View
              key={item}
              className="flex-row items-start gap-3"
            >
              <View className="w-10 h-10 rounded-xl bg-gray-400/30" />

              <View className="flex-1 gap-2">
                <View className="h-3 w-24 rounded bg-gray-400/30" />

                <View className="h-4 w-full rounded bg-gray-400/30" />

                <View className="h-4 w-4/5 rounded bg-gray-400/30" />
              </View>
            </View>
          ))}
        </View>

        <View className="items-center mt-5">
          <ActivityIndicator
            size="small"
            color="#60A5FA"
          />
        </View>
      </View>
    </View>
  );
}
