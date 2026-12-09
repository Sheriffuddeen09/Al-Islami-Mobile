
import { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  Image,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import {
  ChevronLeft,
  CheckCircle2,
  Circle,
} from "lucide-react-native";

import api from "../../Api/axios";

const disappearingImage = require("../image/disappearingImage.png");

export default function DisappearingMessagesModal({
  chat,
  onClose,
  onUpdated,
  showToast,
}) {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [selected, setSelected] = useState(
    chat?.disappearing_mode || "off"
  );

  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const options = [
    { label: "24 hours", value: "24h" },
    { label: "7 days", value: "7d" },
    { label: "90 days", value: "90d" },
    { label: "Off", value: "off" },
  ];

  // Save disappearing message duration.
  const updateMode = async () => {
    if (!chat?.id || loading) return;

    try {
      setLoading(true);

      await api.post(
        `/api/chats/${chat.id}/disappearing`,
        {
          mode: selected,
        }
      );

      // Notify parent.
      onUpdated?.(selected);

      // Show success state.
      setSuccess(true);

      showToast?.("Disappearing messages updated");

      // Automatically close after success.
      timeoutRef.current = setTimeout(() => {
        setSuccess(false);
        onClose?.();
      }, 1200);
    } catch (err) {
      console.error(
        "Disappearing messages error:",
        err.response?.data || err.message
      );

      showToast?.("Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={loading ? undefined : onClose}
    >
      <View className="flex-1 bg-black">
        {/* HEADER */}
        <View className="flex-row items-center gap-4 px-4 py-4 border-b border-gray-800">
          <Pressable
            onPress={onClose}
            disabled={loading}
            hitSlop={10}
          >
            <ChevronLeft size={26} color="white" />
          </Pressable>

          <Text className="text-xl font-semibold text-white">
            Disappearing messages
          </Text>
        </View>

        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {/* IMAGE */}
          <View className="items-center">
            <Image
              source={disappearingImage}
              resizeMode="contain"
              className="w-32 h-32 my-6"
            />
          </View>

          {/* DESCRIPTION */}
          <View className="px-8">
            <Text className="text-white text-sm font-semibold mb-4">
              Make messages in this chat disappear
            </Text>

            <Text className="text-gray-200 text-xs leading-5">
              For more privacy and storage, new messages
              will disappear from this chat for everyone
              after the selected duration.
            </Text>
          </View>

          {/* OPTIONS */}
          <View className="mt-5 border-b border-gray-800">
            <View className="px-6 py-5 border-b border-gray-700 mb-3">
              <Text className="text-white text-sm">
                Message timer
              </Text>
            </View>

            <View className="px-6 pt-2 pb-8 gap-6">
              {options.map((item) => {
                const active = selected === item.value;

                return (
                  <Pressable
                    key={item.value}
                    onPress={() => setSelected(item.value)}
                    disabled={loading || success}
                    className="flex-row items-center gap-3"
                  >
                    {active ? (
                      <View className="w-5 h-5 rounded-full border-2 border-green-500 items-center justify-center">
                        <View className="w-3 h-3 rounded-full bg-green-500" />
                      </View>
                    ) : (
                      <Circle
                        size={20}
                        color="#6B7280"
                      />
                    )}

                    <Text className="text-white text-sm">
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* UPDATE BUTTON */}
          <View className="items-end px-6 mt-6">
            {success ? (
              <View className="bg-green-600 px-5 py-3 rounded-xl flex-row items-center gap-2">
                <CheckCircle2 size={20} color="white" />

                <Text className="text-white font-semibold">
                  Updated
                </Text>
              </View>
            ) : loading ? (
              <View className="bg-gray-800 px-5 py-3 rounded-xl flex-row items-center gap-2">
                <ActivityIndicator
                  size="small"
                  color="white"
                />

                <Text className="text-white font-semibold">
                  Updating
                </Text>
              </View>
            ) : (
              <Pressable
                onPress={updateMode}
                className="bg-green-600 px-6 py-3 rounded-xl"
              >
                <Text className="text-white font-semibold">
                  Update
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
