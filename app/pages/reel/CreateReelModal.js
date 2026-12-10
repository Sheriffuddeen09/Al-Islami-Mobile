
import React, { useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import ReelVideoImageDescription from "./ReelVideoImageDescription";
import ReelDescriptionOnly from "./ReelDescriptionOnly";

export default function CreateReelModal({
  setCreateReel,
  handleReelCreated,
}) {
  const [selected, setSelected] = useState(null);

  const options = [
    {
      id: "reel-description",
      title: "Reel Description",
      description: "Create reel using description only.",
      icon: "film",
    },
    {
      id: "reel-full",
      title: "Reel",
      description: "Upload video, image and description.",
      icon: "movie-open",
    },
  ];

  // Description-only reel
  if (selected === "reel-description") {
    return (
      <ReelDescriptionOnly
        closeModal={() => setCreateReel(false)}
        onCreated={handleReelCreated}
      />
    );
  }

  // Video and image reel
  if (selected === "reel-full") {
    return (
      <ReelVideoImageDescription
        closeModal={() => setCreateReel(false)}
        onCreated={handleReelCreated}
      />
    );
  }

  return (
    <View className="flex-1 justify-center items-center px-3 bg-black/50">
      <View className="w-full max-w-xl rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-4 shadow-xl">
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <Text className="text-2xl font-bold text-gray-900 dark:text-white">
            Create Post
          </Text>

          <Pressable
            onPress={() => setCreateReel(false)}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
          >
            <Ionicons
              name="close"
              size={25}
              color="#9ca3af"
            />
          </Pressable>
        </View>

        {/* Options */}
        <View className="gap-4">
          {options.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setSelected(item.id)}
              className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 active:bg-gray-100 dark:active:bg-gray-800"
            >
              <View className="w-14 h-14 rounded-full bg-blue-100 items-center justify-center mb-3">
                <MaterialCommunityIcons
                  name={item.icon}
                  size={27}
                  color="#2563eb"
                />
              </View>

              <Text className="font-bold text-lg text-gray-900 dark:text-white">
                {item.title}
              </Text>

              <Text className="text-sm mt-2 leading-5 text-gray-600 dark:text-gray-400">
                {item.description}
              </Text>

              <View className="flex-row justify-end mt-3">
                <Ionicons
                  name="arrow-forward-circle-outline"
                  size={24}
                  color="#2563eb"
                />
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
