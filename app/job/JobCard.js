
import React from "react";

import {
  View,
  Text,
  Image,
  Pressable,
} from "react-native";

import {
  MapPin,
  Briefcase,
  CalendarDays,
} from "lucide-react-native";

import { useRouter } from "expo-router";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

export default function JobCard({ job }) {
  const router = useRouter();

  const currencySymbol = (currency) => {
    switch (currency) {
      case "NGN":
        return "₦";
      case "USD":
        return "$";
      case "EUR":
        return "€";
      default:
        return currency || "";
    }
  };

  const company = job?.user?.job_profile;

  const logo = company?.company_logo
    ? company.company_logo.startsWith("http")
      ? company.company_logo
      : `${API_URL}/storage/${company.company_logo}`
    : null;

  const timeAgo = (date) => {
    if (!date) return "";

    const created = new Date(date);

    if (Number.isNaN(created.getTime())) return "";

    const seconds = Math.floor(
      (Date.now() - created.getTime()) / 1000
    );

    if (seconds < 0) return "Just now";

    const intervals = [
      { label: "year", seconds: 31536000 },
      { label: "month", seconds: 2592000 },
      { label: "week", seconds: 604800 },
      { label: "day", seconds: 86400 },
      { label: "hour", seconds: 3600 },
      { label: "minute", seconds: 60 },
    ];

    for (const interval of intervals) {
      const count = Math.floor(seconds / interval.seconds);

      if (count >= 1) {
        return `${count} ${interval.label}${
          count > 1 ? "s" : ""
        } ago`;
      }
    }

    return "Just now";
  };

  return (
    <Pressable
      onPress={() => router.push(`/job-finder/${job.id}`)}
      className="active:opacity-80"
    >
      <View className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 overflow-hidden">
        <View className="p-5">
          {/* COMPANY */}
          <View className="flex-row items-center gap-4">
            {logo ? (
              <Image
                source={{ uri: logo }}
                className="w-16 h-16 rounded-2xl border border-gray-200"
                resizeMode="cover"
              />
            ) : (
              <View className="w-16 h-16 rounded-2xl bg-blue-100 items-center justify-center">
                <Text className="text-3xl font-bold text-blue-700">
                  {company?.company_name?.charAt(0)?.toUpperCase() || "C"}
                </Text>
              </View>
            )}

            <View className="flex-1">
              <Text
                className="font-bold text-lg text-gray-900 dark:text-white"
                numberOfLines={1}
              >
                {company?.company_name || "Company"}
              </Text>

              <Text
                className="text-sm text-gray-500 dark:text-gray-400 mt-1"
                numberOfLines={1}
              >
                {company?.company_type || ""}
              </Text>
            </View>
          </View>

          {/* JOB TITLE */}
          <View className="mt-4">
            <Text
              className="text-xl font-bold text-gray-900 dark:text-white"
              numberOfLines={2}
            >
              {job?.title}
            </Text>

            <Text
              className="mt-2 text-sm leading-5 text-gray-600 dark:text-gray-300"
              numberOfLines={2}
            >
              {job?.description}
            </Text>
          </View>

          {/* LOCATION + TYPE */}
          <View className="mt-4 flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-2">
              <MapPin size={18} color="#6b7280" />

              <Text
                className="text-sm text-gray-600 dark:text-gray-300 flex-1"
                numberOfLines={1}
              >
                {job?.location || "Not specified"}
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              <Briefcase size={18} color="#6b7280" />

              <Text
                className="text-sm text-gray-600 dark:text-gray-300 capitalize"
                numberOfLines={1}
              >
                {job?.job_type || "Not specified"}
              </Text>
            </View>
          </View>

          {/* SALARY + POSTED DATE */}
          <View className="mt-4 flex-row items-center justify-between gap-2">
            <View className="bg-green-100 px-4 py-2 rounded-full">
              <Text className="text-green-700 font-bold text-sm">
                {currencySymbol(job?.currency)}{" "}
                {Number(job?.payment || 0).toLocaleString()}
              </Text>
            </View>

            <View className="flex-row items-center gap-2 flex-1 justify-end">
              <CalendarDays size={17} color="#6b7280" />

              <Text
                className="text-xs text-gray-500 dark:text-gray-400"
                numberOfLines={1}
              >
                Posted {timeAgo(job?.approved_at)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
