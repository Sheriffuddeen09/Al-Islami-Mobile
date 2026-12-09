
import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Linking,
  Pressable,
} from "react-native";

export default function PreviewMessageText({ msg }) {
  const [expandedMessages, setExpandedMessages] = useState({});

  const messageText = useMemo(() => {
    if (
      typeof msg?.message === "string" &&
      msg.message.trim()
    ) {
      return msg.message.trim();
    }

    if (
      typeof msg?.description === "string" &&
      msg.description.trim()
    ) {
      return msg.description.trim();
    }

    if (Array.isArray(msg?.files)) {
      const descriptions = msg.files
        .map((file) =>
          typeof file?.description === "string"
            ? file.description.trim()
            : ""
        )
        .filter(Boolean);

      if (descriptions.length > 0) {
        return descriptions.join("\n");
      }
    }

    if (
      typeof msg?.content === "string" &&
      msg.content.trim()
    ) {
      return msg.content.trim();
    }

    return "";
  }, [msg]);

  const visibleLength =
    expandedMessages[msg?.id] || 700;

  const hasMoreText =
    messageText.length > visibleLength;

  const displayText = hasMoreText
    ? `${messageText.slice(0, visibleLength)}...`
    : messageText;

  // Detect clickable URLs
  const renderLinkifiedText = (text) => {
    const urlRegex =
      /((https?:\/\/|www\.)[^\s]+)/gi;

    const parts = text.split(urlRegex);

    // Use a URL matcher that retains the original URL text.
    const matches = text.match(
      /(?:https?:\/\/|www\.)[^\s]+/gi
    ) || [];

    if (!matches.length) {
      return (
        <Text className="text-white text-sm leading-6">
          {text}
        </Text>
      );
    }

    const elements = [];
    let lastIndex = 0;

    matches.forEach((match, index) => {
      const startIndex = text.indexOf(
        match,
        lastIndex
      );

      if (startIndex === -1) return;

      const before = text.slice(
        lastIndex,
        startIndex
      );

      if (before) {
        elements.push(
          <Text key={`text-${index}`}>
            {before}
          </Text>
        );
      }

      // Remove punctuation from the clickable URL.
      const cleanUrl = match.replace(
        /[.,!?;:)\]}]+$/,
        ""
      );

      const trailing = match.slice(
        cleanUrl.length
      );

      elements.push(
        <Text
          key={`link-${index}`}
          className="text-blue-300 underline"
          onPress={() => {
            const url = cleanUrl.startsWith("www.")
              ? `https://${cleanUrl}`
              : cleanUrl;

            Linking.openURL(url).catch((error) =>
              console.error("Unable to open link:", error)
            );
          }}
        >
          {cleanUrl}
        </Text>
      );

      if (trailing) {
        elements.push(
          <Text key={`punctuation-${index}`}>
            {trailing}
          </Text>
        );
      }

      lastIndex = startIndex + match.length;
    });

    if (lastIndex < text.length) {
      elements.push(
        <Text key="text-last">
          {text.slice(lastIndex)}
        </Text>
      );
    }

    return (
      <Text className="text-white text-sm leading-6">
        {elements}
      </Text>
    );
  };

  if (!messageText.trim()) {
    return null;
  }

  return (
    <View className="w-full px-3 pb-2">
      <View className="w-full self-center max-w-2xl rounded-xl bg-black/40 border border-white/10 px-3 py-2.5">
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator
          persistentScrollbar={false}
          style={{ maxHeight: 180 }}
          contentContainerStyle={{ paddingRight: 8 }}
        >
          {renderLinkifiedText(displayText)}

          {hasMoreText && (
            <Pressable
              onPress={() =>
                setExpandedMessages((prev) => ({
                  ...prev,
                  [msg.id]:
                    (prev[msg.id] || 700) + 700,
                }))
              }
              className="mt-2 self-start"
            >
              <Text className="text-green-400 text-xs font-semibold">
                See more
              </Text>
            </Pressable>
          )}

          {!hasMoreText &&
            visibleLength > 700 &&
            messageText.length > 700 && (
              <Pressable
                onPress={() =>
                  setExpandedMessages((prev) => ({
                    ...prev,
                    [msg.id]: 700,
                  }))
                }
                className="mt-2 self-start"
              >
                <Text className="text-green-400 text-xs font-semibold">
                  See less
                </Text>
              </Pressable>
            )}
        </ScrollView>
      </View>
    </View>
  );
}
