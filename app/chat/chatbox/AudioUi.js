
import React from "react";
import { View } from "react-native";
import AudioBubble from "./AudioBubble";

export default function AudioPlayer({
  msg,
  isMine,
  uiMode,
  toggleSelect,
}) {
  const files = msg?.files?.length
    ? msg.files
    : [
        {
          file_url: msg?.file_url,
          file: msg?.file,
          type: msg?.type,
          duration: msg?.duration,
        },
      ];

  return (
    <View className="flex-col">
      {files.map((file, index) => (
        <AudioBubble
          key={`${msg?.id}_${index}`}
          file={file}
          msg={msg}
          isMine={isMine}
          index={index}
          uiMode={uiMode}
          toggleSelect={toggleSelect}
        />
      ))}
    </View>
  );
}
