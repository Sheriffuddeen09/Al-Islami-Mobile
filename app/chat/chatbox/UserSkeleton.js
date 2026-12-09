
import React from "react";
import { View } from "react-native";

export function UserSkeleton({ type = "list" }) {
  if (type === "list") {
    return (
      <View className="px-6 py-3">
        {[1, 2, 3, 4, 5, 6, 7].map((item) => (
          <View
            key={item}
            className="flex-row flex-wrap gap-3 items-center mt-10"
          >
            {/* AVATAR */}
            <View className="w-12 h-12 bg-gray-300 rounded-full" />

            {/* FIRST COLUMN */}
            <View className="flex-1 gap-2">
              <View className="h-8 bg-gray-300 rounded w-full" />
              <View className="h-6 bg-gray-200 rounded w-2/3" />
              <View className="h-3 bg-gray-200 rounded w-2/3" />
            </View>

            {/* SECOND COLUMN */}
            <View className="flex-1 gap-2">
              <View className="h-6 bg-gray-200 rounded w-full" />
              <View className="h-4 bg-gray-200 rounded w-3/4" />
              <View className="h-2 bg-gray-200 rounded w-1/2" />
            </View>

            {/* THIRD COLUMN */}
            <View className="flex-1 gap-2">
              <View className="h-6 bg-gray-200 rounded w-full" />
              <View className="h-4 bg-gray-200 rounded w-3/4" />
              <View className="h-2 bg-gray-200 rounded w-1/3" />
            </View>
          </View>
        ))}
      </View>
    );
  }

  return null;
}
