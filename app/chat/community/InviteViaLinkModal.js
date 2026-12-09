
import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ActivityIndicator,
} from "react-native";

import { Link2, X, Copy } from "lucide-react-native";
import { QRCode } from "react-native-qrcode-svg";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import Toast from "react-native-toast-message";

export default function InviteViaLinkModal({
  community,
  onClose,
}) {
  const [loading, setLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState("");

  const generateInviteLink = async () => {
    if (!community?.id || loading) return;

    try {
      setLoading(true);

      const res = await api.get(
        `/api/communities/${community.id}/invite-link`
      );

      const link = res.data?.invite_link;

      if (!link) {
        throw new Error("No invite link was returned.");
      }

      setInviteLink(link);

      Toast.show({
        type: "success",
        text1: "Invite link generated",
      });
    } catch (err) {
      console.error(
        "GENERATE INVITE LINK ERROR:",
        err?.response?.data || err
      );

      Toast.show({
        type: "error",
        text1:
          err?.response?.data?.message ||
          err?.message ||
          "Failed to generate link",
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
      console.error("COPY LINK ERROR:", error);

      Toast.show({
        type: "error",
        text1: "Unable to copy invite link",
      });
    }
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-5">
        <View className="bg-white w-full max-w-sm rounded-2xl p-5 relative">
          
          {/* Close */}
          <Pressable
            onPress={onClose}
            disabled={loading}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full items-center justify-center active:bg-gray-100"
          >
            <X size={23} color="#374151" />
          </Pressable>

          {/* Title */}
          <Text className="text-center text-lg font-bold text-gray-900 mt-2 mb-5">
            Invite Via Link
          </Text>

          {/* QR Code */}
          <View className="items-center justify-center mb-5">
            <View className="p-4 bg-white rounded-xl border border-gray-200">
              {inviteLink ? (
                <QRCode
                  value={inviteLink}
                  size={160}
                  backgroundColor="#FFFFFF"
                  color="#000000"
                />
              ) : (
                <View className="w-40 h-40 items-center justify-center bg-gray-50 rounded-lg">
                  <Link2 size={38} color="#9CA3AF" />
                  <Text className="text-xs text-gray-400 mt-2">
                    QR code will appear here
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Generate */}
          {!inviteLink && !loading && (
            <Pressable
              onPress={generateInviteLink}
              className="w-full bg-blue-600 py-3 rounded-xl items-center active:bg-blue-700"
            >
              <Text className="text-white font-semibold">
                Generate Link
              </Text>
            </Pressable>
          )}

          {/* Loading */}
          {loading && (
            <View className="py-4 items-center">
              <ActivityIndicator
                size="large"
                color="#2563EB"
              />
              <Text className="text-gray-500 text-xs mt-2">
                Generating invite link...
              </Text>
            </View>
          )}

          {/* Link display */}
          {!!inviteLink && (
            <View className="bg-gray-100 p-3 rounded-xl mt-2">
              <Text className="text-blue-600 text-sm text-center">
                {inviteLink}
              </Text>
            </View>
          )}

          {/* Copy */}
          {!!inviteLink && (
            <Pressable
              onPress={copyLink}
              className="mt-4 w-full bg-blue-600 py-3 rounded-xl flex-row items-center justify-center gap-2 active:bg-blue-700"
            >
              <Copy size={17} color="#FFFFFF" />
              <Text className="text-white font-semibold">
                Copy Invite Link
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}
