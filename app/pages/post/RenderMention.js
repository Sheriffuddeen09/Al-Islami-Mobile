
import React from "react";
import { Text, Pressable } from "react-native";

export function RenderMention(text = "", onOpenProfile) {
  const regex = /@([\w\s]+)/g;
  const parts = String(text).split(regex);

  return parts.map((part, index) => {
    if (index % 2 === 1) {
      const username = part.trim();

      return (
        <Text
          key={index}
          onPress={() => onOpenProfile?.(username)}
          className="text-blue-600 font-semibold"
        >
          @{username}
        </Text>
      );
    }

    return (
      <Text key={index}>
        {part}
      </Text>
    );
  });
}
