
import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  ScrollView,
} from "react-native";

import { Plus, X } from "lucide-react-native";

export default function CommunityReactionPopup({
  onReact,
  setShowReactions,
  message,
}) {
  const emojis = ["❤️", "😂", "😮", "😢", "🙏", "👍"];

  const extraEmojis = [
    "😀", "😁", "😂", "🤣", "🥰", "😍",
    "😘", "😊", "😎", "😭", "😅", "😡",
    "🤔", "🥳", "😴", "🤗", "👏", "🙌",
    "💪", "🔥", "💯", "✨", "🎉", "💔",
    "❤️‍🔥", "🤝", "👀", "💐", "🌹", "🤲",
    "🤍", "💚", "💙", "💜", "👍", "👎",
    "🙏", "🫶", "🥹", "😇", "😋", "🤩",
    "😬", "🤯", "😱", "😔", "😤", "💖",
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

  if (!message) return null;

  return (
    <View className="absolute bottom-8 left-0 z-50">

      {/* QUICK REACTIONS */}
      <View className="flex-row items-center gap-2 bg-[#111b21] shadow-lg rounded-full px-3 py-2">

        {emojis.map((emoji) => (
          <Pressable
            key={emoji}
            onPress={() => handleReact(emoji)}
            className="items-center justify-center active:opacity-70"
            hitSlop={5}
          >
            <Text className="text-xl">
              {emoji}
            </Text>
          </Pressable>
        ))}

        {/* ADD MORE */}
        <Pressable
          onPress={() => setOpenPicker((prev) => !prev)}
          className="w-7 h-7 border border-white rounded-full items-center justify-center"
          hitSlop={5}
        >
          {openPicker ? (
            <X size={17} color="white" />
          ) : (
            <Plus size={18} color="white" />
          )}
        </Pressable>
      </View>

      {/* EMOJI PICKER */}
      {openPicker && (
        <View className="absolute bottom-14 left-0 z-[999] w-[280px] bg-[#202c33] rounded-2xl p-3 shadow-2xl">

          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-white font-semibold">
              Choose an emoji
            </Text>

            <Pressable onPress={() => setOpenPicker(false)}>
              <X size={19} color="white" />
            </Pressable>
          </View>

          <ScrollView
            style={{ maxHeight: 220 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
          >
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
          </ScrollView>
        </View>
      )}
    </View>
  );
}
