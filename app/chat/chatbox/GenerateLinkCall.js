
import { useState } from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";

import {
  X,
  Video,
  Phone,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

const expiryOptions = [
  { label: "30 Minutes", value: "30m" },
  { label: "1 Hour", value: "1h" },
  { label: "24 Hours", value: "24h" },
  { label: "7 Days", value: "7d" },
];

export default function GenerateLinkCall({
  showMeetingModal,
  setShowMeetingModal,
  generatedMeeting,
  setGeneratedMeeting,
  selectedExpiry,
  setSelectedExpiry,
  setForwardMessage,
}) {
  const [creatingMeeting, setCreatingMeeting] = useState(null);

  // ============================================
  // GENERATE MEETING LINK
  // ============================================

  const generateMeetingLink = async (type) => {
    if (creatingMeeting) return;

    try {
      setCreatingMeeting(type);

      const expiresAt = new Date();

      switch (selectedExpiry) {
        case "30m":
          expiresAt.setMinutes(expiresAt.getMinutes() + 30);
          break;

        case "1h":
          expiresAt.setHours(expiresAt.getHours() + 1);
          break;

        case "24h":
          expiresAt.setHours(expiresAt.getHours() + 24);
          break;

        case "7d":
          expiresAt.setDate(expiresAt.getDate() + 7);
          break;

        default:
          expiresAt.setHours(expiresAt.getHours() + 1);
      }

      const res = await api.post("/api/meeting/create", {
        call_type: type,
        expires_at: expiresAt.toISOString(),
      });

      const meeting = res.data?.meeting;

      if (!meeting) {
        Toast.show({
          type: "error",
          text1: "Meeting creation failed",
        });
        return;
      }

      setGeneratedMeeting(meeting);
      setShowMeetingModal(false);

      // Open the forward-message modal after closing this modal.
      setTimeout(() => {
        setForwardMessage({
          open: true,
          type: "meeting",
          meeting,
        });
      }, 100);

      Toast.show({
        type: "success",
        text1: "Meeting link generated",
      });
    } catch (error) {
      console.error(
        "Meeting creation error:",
        error.response?.data || error.message
      );

      Toast.show({
        type: "error",
        text1:
          error?.response?.data?.message ||
          "Failed to create meeting",
      });
    } finally {
      setCreatingMeeting(null);
    }
  };

  return (
    <Modal
      visible={showMeetingModal}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!creatingMeeting) {
          setShowMeetingModal(false);
        }
      }}
    >
      <View className="flex-1 bg-black/60 items-center justify-center px-4">
        <View className="bg-white w-full max-w-[400px] rounded-2xl p-5 relative">
          {/* ============================================
              CLOSE BUTTON
          ============================================ */}

          <Pressable
            disabled={creatingMeeting !== null}
            onPress={() => setShowMeetingModal(false)}
            hitSlop={10}
            className="absolute right-4 top-4 z-10"
          >
            <X
              size={25}
              color={creatingMeeting ? "#9CA3AF" : "#374151"}
            />
          </Pressable>

          {/* ============================================
              TITLE
          ============================================ */}

          <Text className="font-bold mb-6 text-center text-xl text-gray-900 mt-2">
            Generate Meeting Link
          </Text>

          {/* ============================================
              EXPIRY TIME
          ============================================ */}

          <Text className="text-sm font-bold mb-2 text-gray-800">
            Expired Time
          </Text>

          <View className="border border-gray-300 rounded-xl mb-5 overflow-hidden">
            {expiryOptions.map((option, index) => {
              const selected = selectedExpiry === option.value;

              return (
                <Pressable
                  key={option.value}
                  disabled={creatingMeeting !== null}
                  onPress={() => setSelectedExpiry(option.value)}
                  className={`flex-row items-center justify-between px-4 py-3 ${
                    index !== expiryOptions.length - 1
                      ? "border-b border-gray-200"
                      : ""
                  } ${selected ? "bg-green-50" : "bg-white"}`}
                >
                  <Text
                    className={`text-sm ${
                      selected
                        ? "text-green-700 font-semibold"
                        : "text-gray-700"
                    }`}
                  >
                    {option.label}
                  </Text>

                  <View
                    className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                      selected
                        ? "border-green-600"
                        : "border-gray-400"
                    }`}
                  >
                    {selected && (
                      <View className="w-2.5 h-2.5 rounded-full bg-green-600" />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* ============================================
              CALL TYPE
          ============================================ */}

          <Text className="text-sm font-bold mb-3 text-gray-800">
            Call Type
          </Text>

          <View className="gap-3">
            {/* VIDEO MEETING */}

            <Pressable
              disabled={creatingMeeting !== null}
              onPress={() => generateMeetingLink("video")}
              className={`w-full bg-green-600 rounded-xl py-4 flex-row items-center justify-center gap-3 ${
                creatingMeeting !== null
                  ? "opacity-50"
                  : "active:bg-green-700"
              }`}
            >
              {creatingMeeting === "video" ? (
                <>
                  <ActivityIndicator color="white" size="small" />

                  <Text className="text-white font-bold text-base">
                    Generating Link
                  </Text>
                </>
              ) : (
                <>
                  <Video size={23} color="white" />

                  <Text className="text-white font-bold text-base">
                    Video Meeting
                  </Text>
                </>
              )}
            </Pressable>

            {/* AUDIO MEETING */}

            <Pressable
              disabled={creatingMeeting !== null}
              onPress={() => generateMeetingLink("audio")}
              className={`w-full bg-blue-600 rounded-xl py-4 flex-row items-center justify-center gap-3 ${
                creatingMeeting !== null
                  ? "opacity-50"
                  : "active:bg-blue-700"
              }`}
            >
              {creatingMeeting === "audio" ? (
                <>
                  <ActivityIndicator color="white" size="small" />

                  <Text className="text-white font-bold text-base">
                    Generating Link
                  </Text>
                </>
              ) : (
                <>
                  <Phone size={23} color="white" />

                  <Text className="text-white font-bold text-base">
                    Audio Meeting
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
