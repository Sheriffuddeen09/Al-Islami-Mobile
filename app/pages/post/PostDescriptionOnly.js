
import React from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    Modal,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function PostDescriptionOnly({
    closeModal,
    text,
    setText,
    submitPost,
    loading,
}) {
    return (
        <Modal
            visible
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={closeModal}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 justify-center items-center bg-black/60 px-3"
            >
                <View className="w-full max-w-[600px] bg-white dark:bg-gray-900 border border-green-500 rounded-xl p-4">
                    {/* HEADER */}
                    <View className="flex-row justify-between items-center mb-5">
                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                            Description Post
                        </Text>

                        <Pressable
                            onPress={closeModal}
                            disabled={loading}
                            className="p-2 rounded-full"
                        >
                            <Ionicons
                                name="close"
                                size={25}
                                color="#64748b"
                            />
                        </Pressable>
                    </View>

                    {/* DESCRIPTION INPUT */}
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder="Write something"
                        placeholderTextColor="#9ca3af"
                        multiline
                        textAlignVertical="top"
                        editable={!loading}
                        className="w-full h-40 bg-white dark:bg-gray-800 text-black dark:text-white border border-gray-300 dark:border-gray-700 rounded-xl p-4"
                    />

                    {/* SEND BUTTON */}
                    <Pressable
                        onPress={submitPost}
                        disabled={loading}
                        className={`mt-6 w-full py-3 rounded-lg items-center justify-center flex-row ${
                            loading
                                ? "bg-blue-400"
                                : "bg-blue-600 active:bg-blue-700"
                        }`}
                    >
                        {loading ? (
                            <ActivityIndicator
                                size="small"
                                color="#ffffff"
                            />
                        ) : (
                            <View className="flex-row items-center gap-2">
                                <Ionicons
                                    name="send"
                                    size={19}
                                    color="#ffffff"
                                />

                                <Text className="text-white font-semibold">
                                    Send Post
                                </Text>
                            </View>
                        )}
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
