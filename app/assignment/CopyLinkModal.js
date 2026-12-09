
import { useState, useEffect } from "react";

import {
    View,
    Text,
    TouchableOpacity,
    Modal,
} from "react-native";

import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";

export default function CopyLinkModal({ link, onClose }) {
    const [copied, setCopied] = useState(false);

    // =====================================
    // COPY LINK
    // =====================================

    const copy = async () => {
        try {
            if (!link) {
                Toast.show({
                    type: "error",
                    text1: "Copy failed",
                    text2: "No assignment link available.",
                });
                return;
            }

            await Clipboard.setStringAsync(link);

            setCopied(true);

            Toast.show({
                type: "success",
                text1: "Link copied!",
                text2: "Assignment link copied successfully.",
            });

        } catch (error) {
            console.log("Copy link error:", error);

            Toast.show({
                type: "error",
                text1: "Copy failed",
                text2: "Failed to copy link.",
            });
        }
    };

    // =====================================
    // RESET COPIED STATE AFTER 5 SECONDS
    // =====================================

    useEffect(() => {
        if (!copied) return;

        const timer = setTimeout(() => {
            setCopied(false);
        }, 5000);

        return () => clearTimeout(timer);
    }, [copied]);

    // =====================================
    // UI
    // =====================================

    return (
        <Modal
            visible={true}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View className="flex-1 bg-black/40 items-center justify-center px-5">

                <View className="bg-white rounded-xl p-6 w-full max-w-md shadow-lg">

                    {/* TITLE */}

                    <Text className="text-lg font-bold text-gray-900 mb-2">
                        Assignment Published 🎉
                    </Text>

                    {/* DESCRIPTION */}

                    <Text className="text-sm text-gray-600 mb-4 leading-6">
                        Copy the link below and share it with your students.
                        Only students with this link can access the assignment.
                    </Text>

                    {/* ASSIGNMENT LINK */}

                    <View className="bg-gray-100 p-3 rounded-lg mb-3">

                        <Text
                            selectable
                            className="text-sm text-gray-800"
                        >
                            {link}
                        </Text>

                    </View>

                    {/* NOTE */}

                    <View className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg mb-4">

                        <Text className="text-center text-yellow-800 text-sm leading-5">
                            Note: After the assignment is due, students will no longer be able to access it.
                        </Text>

                    </View>

                    {/* BUTTONS */}

                    <View className="flex-row justify-end gap-2">

                        {/* COPY BUTTON */}

                        <TouchableOpacity
                            onPress={copy}
                            disabled={copied}
                            activeOpacity={0.8}
                            className={`px-5 py-3 rounded-lg ${
                                copied
                                    ? "bg-green-600"
                                    : "bg-blue-600"
                            }`}
                        >
                            <Text className="text-white text-sm font-semibold">
                                {copied ? "Copied ✓" : "Copy Link"}
                            </Text>
                        </TouchableOpacity>

                        {/* CLOSE BUTTON */}

                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.8}
                            className="bg-gray-200 px-5 py-3 rounded-lg"
                        >
                            <Text className="text-gray-800 text-sm font-semibold">
                                Close
                            </Text>
                        </TouchableOpacity>

                    </View>

                </View>

            </View>
        </Modal>
    );
}
