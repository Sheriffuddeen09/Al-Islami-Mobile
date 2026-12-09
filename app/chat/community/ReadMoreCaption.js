
import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";

export default function ReadMoreCaption({
  text,
  maxLength = 120,
}) {
  const [expanded, setExpanded] = useState(false);

  if (!text) return null;

  const shouldTrim = text.length > maxLength;

  const displayText =
    expanded || !shouldTrim
      ? text
      : text.slice(0, maxLength) + "...";

  return (
    <View className="items-center">
      <Text className="text-white text-center text-[13px] leading-5 font-medium">
        {displayText}

        {shouldTrim && (
          <Text
            onPress={() => setExpanded((prev) => !prev)}
            className="font-bold text-white"
          >
            {expanded ? " Show less" : " Read more"}
          </Text>
        )}
      </Text>
    </View>
  );
}
