
import { useState } from "react";
import {
  View,
  Text,
  Linking,
} from "react-native";
import MediaGrid from "./MediaGrid";

export default function MediaMessage({
  msg,
  setPreview,
  uiMode,
  toggleSelect,
  onLongPress,
}) {
  const [expandedMessages, setExpandedMessages] = useState({});

  const messageText =
    typeof msg?.message === "string" &&
    msg.message.trim() !== ""
      ? msg.message.trim()
      : typeof msg?.description === "string" &&
        msg.description.trim() !== ""
      ? msg.description.trim()
      : typeof msg?.content === "string"
      ? msg.content.trim()
      : "";

  const visibleLength =
    expandedMessages[msg?.id] || 700;

  const hasMoreText =
    messageText.length > visibleLength;

  const displayText = hasMoreText
    ? `${messageText.slice(0, visibleLength)}...`
    : messageText;

  const toggleExpanded = () => {
    setExpandedMessages((prev) => ({
      ...prev,
      [msg.id]:
        prev[msg.id] === 700
          ? messageText.length
          : 700,
    }));
  };

  if (!["image", "video"].includes(msg?.type)) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | CLICKABLE LINKS
  |--------------------------------------------------------------------------
  */

  const renderTextWithLinks = (text) => {
    const parts = text.split(
      /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
    );

    return parts.map((part, index) => {
      const isUrl =
        /^https?:\/\//i.test(part) ||
        /^www\./i.test(part);

      if (!isUrl) {
        return (
          <Text key={index}>
            {part}
          </Text>
        );
      }

      const url = part.startsWith("www.")
        ? `https://${part}`
        : part;

      return (
        <Text
          key={index}
          className="text-blue-400"
          onPress={() => {
            Linking.openURL(url).catch((error) =>
              console.error("Unable to open link:", error)
            );
          }}
        >
          {part}
        </Text>
      );
    });
  };

  return (
    <View className="w-full">
      {/* MEDIA */}
      <MediaGrid
        msg={msg}
        setPreview={setPreview}
        uiMode={uiMode}
        toggleSelect={toggleSelect}
        onLongPress={onLongPress}
      />

      {/* OVERALL MESSAGE / CAPTION */}
      {messageText !== "" && (
        <View className="mt-2">
          <Text className="text-sm leading-6 text-gray-800 dark:text-gray-200">
            {renderTextWithLinks(displayText)}

            {messageText.length > 700 && (
              <Text
                onPress={toggleExpanded}
                className="text-blue-400 font-semibold"
              >
                {hasMoreText
                  ? " See more"
                  : " See less"}
              </Text>
            )}
          </Text>
        </View>
      )}
    </View>
  );
}
