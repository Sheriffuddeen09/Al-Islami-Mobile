
import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

export default function CopyLinkModalExam({ link, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;

    const timer = setTimeout(() => {
      setCopied(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      if (!link) {
        Toast.show({
          type: "error",
          text1: "No examination link available",
        });
        return;
      }

      await Clipboard.setStringAsync(link);
      setCopied(true);

      Toast.show({
        type: "success",
        text1: "Link copied successfully",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "Failed to copy link",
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
      <View className="flex-1 bg-black/40 items-center justify-center px-5">
        <View className="bg-white rounded-2xl p-6 w-full max-w-md shadow-lg">

          <Text className="text-lg font-bold text-gray-900 mb-2">
            Exam Published 🎉
          </Text>

          <Text className="text-sm text-gray-600 mb-4 leading-5">
            Copy the link below and share it with your students.
            Only students with this link can access the exam.
          </Text>

          <View className="bg-gray-100 p-3 rounded-lg mb-3">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              <Text
                selectable
                className="text-sm text-gray-800"
              >
                {link || "No link available"}
              </Text>
            </ScrollView>
          </View>

          <Text className="text-center text-black p-2 rounded-lg text-sm mb-3 leading-5">
            Note: After the exam is due, students will no longer be able to access it.
          </Text>

          <View className="flex-row justify-end gap-2 mt-2">
            <Pressable
              onPress={copy}
              disabled={copied}
              className={`flex-1 py-3 rounded-lg items-center ${
                copied ? "bg-green-600" : "bg-blue-600"
              }`}
            >
              <Text className="text-white font-semibold">
                {copied ? "Copied" : "Copy Link"}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              className="flex-1 py-3 rounded-lg items-center bg-gray-200"
            >
              <Text className="text-gray-800 font-semibold">
                Close
              </Text>
            </Pressable>
          </View>

        </View>
      </View>
    </Modal>
  );
}
