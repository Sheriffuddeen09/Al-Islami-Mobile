
import React from "react";
import { View } from "react-native";

export default function ProductSkeleton() {
  return (
    <View className="w-full px-2 pt-8 pb-6 gap-6">
      {/* PRODUCT IMAGE SECTION */}
      <View className="w-full">
        {/* MAIN IMAGE SKELETON */}
        <View className="w-full h-[400px] bg-gray-300 rounded-xl" />

        {/* THUMBNAIL SKELETONS */}
        <View className="flex-row gap-2 mt-4">
          {[1, 2, 3, 4].map((item) => (
            <View
              key={item}
              className="w-20 h-20 bg-gray-300 rounded-lg"
            />
          ))}
        </View>
      </View>

      {/* PRODUCT INFORMATION SKELETON */}
      <View className="gap-4">
        <View className="w-full h-32 bg-gray-300 rounded-lg" />

        <View className="w-full h-20 bg-gray-300 rounded-lg" />

        <View className="w-1/2 h-10 bg-gray-300 rounded-lg" />

        {/* ADD TO CART BUTTON */}
        <View className="w-full h-12 bg-gray-300 rounded-lg" />
      </View>
    </View>
  );
}
