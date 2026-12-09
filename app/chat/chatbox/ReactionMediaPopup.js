
import { useState } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
} from "react-native";
import { Plus, X } from "lucide-react-native";

export default function ReactionMediaPopup({
  onReact,
  setShowReactions,
  message,
  showReactions,
  setSelectedMessages,
  setSelectedMsg,
  isMine,
  setUiState,
}) {
  const emojis = ["❤️", "😂", "😮", "😢", "🙏", "👍"];

  const [openPicker, setOpenPicker] = useState(false);

  const extraEmojis = [
    "😍", "🥰", "😘", "😊", "😁", "🤣",
    "😭", "🥺", "😎", "🤔", "🙄", "😡",
    "👏", "🙌", "🤝", "💪", "🔥", "💯",
    "✨", "🎉", "❤️‍🔥", "💕", "💖", "💔",
    "🙏", "🤲", "☝️", "👀", "💐", "🌹",
    "😇", "🤗", "😴", "🤯", "😔", "😅",
  ];

  const closeAll = () => {
    setSelectedMessages([]);
    setSelectedMsg(null);
    setShowReactions(null);
    setOpenPicker(false);
    setUiState((prev) => ({
      ...prev,
      openMenu: false,
    }));
  };

  const handleReact = (emoji) => {
    onReact(message.id, emoji);
    closeAll();
  };

  if (showReactions !== message?.id) {
    return null;
  }

  return (
    <View className="z-50">
      {/* QUICK REACTIONS */}
      <View
        className={`flex-row items-center justify-center gap-2 bg-black rounded-full px-3 py-2 ${
          isMine ? "self-end" : "self-start"
        }`}
      >
        {emojis.map((emoji) => (
          <Pressable
            key={emoji}
            onPress={() => handleReact(emoji)}
            className="px-1 active:scale-110"
            hitSlop={6}
          >
            <Text className="text-2xl">
              {emoji}
            </Text>
          </Pressable>
        ))}

        {/* ADD EMOJI */}
        <Pressable
          onPress={() => setOpenPicker(true)}
          className="w-8 h-8 rounded-full border-2 border-white items-center justify-center"
          hitSlop={6}
        >
          <Plus size={20} color="#ffffff" />
        </Pressable>
      </View>

      {/* EMOJI PICKER */}
      <Modal
        visible={openPicker}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpenPicker(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <Pressable
            className="absolute inset-0"
            onPress={() => setOpenPicker(false)}
          />

          <View className="w-full max-w-sm bg-gray-950 border border-white/10 rounded-2xl p-4">
            {/* HEADER */}
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-white text-base font-semibold">
                Choose an emoji
              </Text>

              <Pressable
                onPress={() => setOpenPicker(false)}
                className="p-2"
              >
                <X size={20} color="#ffffff" />
              </Pressable>
            </View>

            {/* EMOJI GRID */}
            <ScrollView
              style={{ maxHeight: 320 }}
              showsVerticalScrollIndicator={false}
            >
              <View className="flex-row flex-wrap justify-between">
                {extraEmojis.map((emoji, index) => (
                  <Pressable
                    key={`${emoji}-${index}`}
                    onPress={() => handleReact(emoji)}
                    className="w-[16.5%] h-12 items-center justify-center rounded-lg active:bg-white/10"
                  >
                    <Text className="text-2xl">
                      {emoji}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
