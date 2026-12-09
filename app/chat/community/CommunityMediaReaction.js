
import { useState } from "react";

import {
  View,
  Text,
  Pressable,
} from "react-native";

import { Plus, X } from "lucide-react-native";

export default function CommunityMediaReaction({
  onReact,
  setShowReactions,
  message,
  isMine,
}) {
  const emojis = ["❤️", "😂", "😮", "😢", "🙏", "👍"];

  const extraEmojis = [
    "😀", "😁", "🤣", "🥰", "😍",
    "😘", "😊", "😎", "😭", "😅",
    "😡", "🤔", "🥳", "😴", "🤗",
    "👏", "🙌", "💪", "🔥", "💯",
    "✨", "🎉", "💔", "❤️‍🔥", "🤝",
    "👀", "💐", "🌹", "🙏", "🤲",
    "☝️", "🤍", "💚", "💙", "💜",
  ];

  const [openPicker, setOpenPicker] = useState(false);

  const closeAll = () => {
    setShowReactions(null);
    setOpenPicker(false);
  };

  const handleReact = (emoji) => {
    if (!message?.id) return;

    onReact?.(message.id, emoji);
    closeAll();
  };

  if (!message) {
    return null;
  }

  return (
    <View className="absolute bottom-16 left-0 z-50">
      {/* QUICK REACTIONS */}
      <View className="flex-row items-center gap-2 bg-[#111b21] rounded-full px-3 py-2 shadow-xl">

        {emojis.map((emoji) => (
          <Pressable
            key={emoji}
            onPress={() => handleReact(emoji)}
            className="items-center justify-center active:scale-110"
            hitSlop={5}
          >
            <Text className="text-xl">
              {emoji}
            </Text>
          </Pressable>
        ))}

        {/* MORE EMOJIS */}
        <Pressable
          onPress={() => setOpenPicker((prev) => !prev)}
          className="w-7 h-7 rounded-full border border-white items-center justify-center"
          hitSlop={5}
        >
          {openPicker ? (
            <X size={17} color="white" />
          ) : (
            <Plus size={18} color="white" />
          )}
        </Pressable>
      </View>

      {/* EXTRA EMOJI PICKER */}
      {openPicker && (
        <View
          className={`absolute bottom-14 z-[999] w-[280px] bg-[#202c33] rounded-2xl p-3 shadow-2xl ${
            isMine ? "right-0" : "left-0"
          }`}
        >
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-white font-semibold">
              Choose a reaction
            </Text>

            <Pressable onPress={() => setOpenPicker(false)}>
              <X size={19} color="white" />
            </Pressable>
          </View>

          <View className="flex-row flex-wrap">
            {extraEmojis.map((emoji, index) => (
              <Pressable
                key={`${emoji}-${index}`}
                onPress={() => handleReact(emoji)}
                className="w-[12.5%] items-center justify-center py-2"
              >
                <Text className="text-2xl">
                  {emoji}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
