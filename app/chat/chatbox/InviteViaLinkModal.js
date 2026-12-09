
import { useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { X, Link2 } from "lucide-react-native";
import QRCode from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function InviteViaLinkModal({ chat, onClose }) {
  const [loading, setLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState("");

  const generateInviteLink = async () => {
    if (!chat?.id || loading) return;

    try {
      setLoading(true);

      const res = await api.get(
        `/api/groups/${chat.id}/invite-link`
      );

      const link = res.data?.invite_link;

      if (!link) {
        throw new Error("No invite link returned by server");
      }

      setInviteLink(link);

      Toast.show({
        type: "success",
        text1: "Invite link generated",
      });
    } catch (error) {
      console.error(error.response?.data || error);

      Toast.show({
        type: "error",
        text1: "Failed to generate link",
        text2:
          error.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    if (!inviteLink) return;

    try {
      await Clipboard.setStringAsync(inviteLink);

      Toast.show({
        type: "success",
        text1: "Copied!",
        text2: "Invite link copied to clipboard.",
      });
    } catch (error) {
      console.error(error);

      Toast.show({
        type: "error",
        text1: "Could not copy invite link",
      });
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-5">
        <View className="bg-white dark:bg-gray-900 w-80 max-w-full rounded-2xl p-5 relative">
          
          {/* CLOSE */}
          <Pressable
            onPress={onClose}
            className="absolute top-3 right-3 z-10 p-2 rounded-full"
            disabled={loading}
          >
            <X size={23} color="#888" />
          </Pressable>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ alignItems: "center" }}
          >
            {/* TITLE */}
            <Text className="text-lg font-bold text-gray-900 dark:text-white text-center mb-4 mt-2">
              Invite Via Link
            </Text>

            {/* ICON */}
            <View className="items-center justify-center mb-4">
              <View className="bg-blue-50 dark:bg-blue-950 p-3 rounded-full">
                <Link2 size={28} color="#3b82f6" />
              </View>
            </View>

            {/* QR CODE */}
            <View className="bg-white p-3 rounded-xl border border-gray-200 mb-4 items-center justify-center">
              {inviteLink ? (
                <QRCode
                  value={inviteLink}
                  size={160}
                  backgroundColor="#ffffff"
                  color="#000000"
                />
              ) : (
                <View className="w-40 h-40 items-center justify-center bg-gray-50 rounded-lg">
                  <Link2 size={35} color="#9ca3af" />
                  <Text className="text-xs text-gray-400 mt-2">
                    QR code will appear here
                  </Text>
                </View>
              )}
            </View>

            {/* GENERATE BUTTON */}
            {!inviteLink && !loading && (
              <Pressable
                onPress={generateInviteLink}
                className="w-full bg-blue-500 py-3 rounded-lg items-center"
              >
                <Text className="text-white font-semibold">
                  Generate Link
                </Text>
              </Pressable>
            )}

            {/* LOADING */}
            {loading && (
              <View className="py-4 items-center">
                <ActivityIndicator
                  size="large"
                  color="#3b82f6"
                />
                <Text className="text-gray-500 text-sm mt-2">
                  Generating invite link...
                </Text>
              </View>
            )}

            {/* LINK DISPLAY */}
            {inviteLink ? (
              <View className="w-full bg-gray-100 dark:bg-gray-800 p-3 rounded-lg mt-2">
                <Text className="text-blue-600 dark:text-blue-400 text-sm text-center">
                  {inviteLink}
                </Text>
              </View>
            ) : null}

            {/* COPY BUTTON */}
            {inviteLink ? (
              <Pressable
                onPress={copyLink}
                className="mt-3 w-full bg-blue-500 py-3 rounded-lg items-center"
              >
                <Text className="text-white font-semibold">
                  Copy Link
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

