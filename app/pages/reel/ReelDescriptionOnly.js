
import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    Pressable,
    ScrollView,
    Modal,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../Api/axios";

const backgrounds = [
    "#111827", "#000000", "#1e293b", "#334155",
    "#475569", "#7c3aed", "#6d28d9", "#2563eb",
    "#1d4ed8", "#0891b2", "#0f766e", "#059669",
    "#16a34a", "#65a30d", "#ca8a04", "#ea580c",
    "#dc2626", "#be123c", "#db2777", "#9333ea",
    "#c026d3", "#4f46e5", "#0369a1", "#164e63",
];

const fonts = [
    "Poppins",
    "Inter",
    "Arial",
    "Helvetica",
    "Georgia",
    "Times New Roman",
    "Courier New",
    "Verdana",
    "Trebuchet MS",
    "Impact",
    "Comic Sans MS",
    "Lucida Console",
    "Garamond",
    "Palatino Linotype",
    "Book Antiqua",
    "Tahoma",
    "Century Gothic",
    "Arial Black",
    "Franklin Gothic Medium",
    "Gill Sans",
    "Segoe UI",
    "Calibri",
    "Cambria",
    "Consolas",
    "Monaco",
    "Brush Script MT",
    "Copperplate",
    "Papyrus",
    "Rockwell",
    "Baskerville",
];

const visibilityOptions = [
    {
        value: "public",
        label: "Public",
        description: "Anyone can view this reel.",
        icon: "earth-outline",
    },
    {
        value: "friends",
        label: "Friends",
        description: "Only your friends can view this reel.",
        icon: "people-outline",
    },
];

export default function ReelDescriptionOnly({
    closeModal,
    onCreated,
}) {
    const [description, setDescription] = useState("");
    const [backgroundColor, setBackgroundColor] = useState("#111827");
    const [font, setFont] = useState("Poppins");
    const [visibility, setVisibility] = useState("public");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [showVisibilityModal, setShowVisibilityModal] = useState(false);
    const [showBackgrounds, setShowBackgrounds] = useState(false);
    const [showFonts, setShowFonts] = useState(false);

    const createReel = async () => {
        if (!description.trim()) {
            setError("Please write something for your reel.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const formData = new FormData();

            formData.append("reel_type", "text");
            formData.append("content", description.trim());
            formData.append("background_color", backgroundColor);
            formData.append("font", font);
            formData.append("visibility", visibility);
            formData.append("reel_duration", "30");

            const response = await api.post(
                "/api/reels",
                formData
            );

            onCreated?.(response.data.post);
            closeModal?.();

        } catch (err) {
            console.error("CREATE TEXT REEL ERROR:", err);

            setError(
                err.response?.data?.message ||
                "Unable to create reel."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            visible
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => {
                if (!loading) closeModal?.();
            }}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 bg-black/80 justify-center px-3"
            >
                <View className="bg-white dark:bg-gray-900 rounded-2xl max-h-[95%] overflow-hidden">

                    {/* HEADER */}
                    <View className="flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                            Create text reel
                        </Text>

                        <Pressable
                            onPress={closeModal}
                            disabled={loading}
                            className="w-9 h-9 rounded-full items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={26}
                                color="#9CA3AF"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {/* PREVIEW */}
                        <View className="p-4">
                            <View
                                className="w-full h-[250px] rounded-2xl items-center justify-center p-4 overflow-hidden"
                                style={{
                                    backgroundColor,
                                }}
                            >
                                <TextInput
                                    value={description}
                                    onChangeText={(value) => {
                                        setDescription(value);
                                        if (error) setError("");
                                    }}
                                    maxLength={700}
                                    multiline
                                    textAlignVertical="center"
                                    placeholder="Write something..."
                                    placeholderTextColor="rgba(255,255,255,0.6)"
                                    editable={!loading}
                                    className="w-full h-full text-white text-center text-base"
                                    style={{
                                        fontFamily: font,
                                        includeFontPadding: false,
                                    }}
                                />
                            </View>

                            <View className="flex-row justify-between mt-2">
                                <Text className="text-xs text-gray-500 dark:text-gray-400">
                                    Text reel · 30 seconds
                                </Text>

                                <Text
                                    className={`text-xs ${
                                        description.length >= 700
                                            ? "text-red-500 font-semibold"
                                            : "text-gray-500 dark:text-gray-400"
                                    }`}
                                >
                                    {description.length}/700
                                </Text>
                            </View>

                            {description.length >= 700 && (
                                <Text className="text-red-500 text-xs mt-1 text-right">
                                    You have reached the maximum amount.
                                </Text>
                            )}
                        </View>

                        {/* CUSTOMIZATION BUTTONS */}
                        <View className="px-4 flex-row items-center gap-3 mb-3">
                            <Pressable
                                onPress={() => {
                                    setShowBackgrounds(!showBackgrounds);
                                    setShowFonts(false);
                                }}
                                className={`w-11 h-11 rounded-full items-center justify-center ${
                                    showBackgrounds
                                        ? "bg-green-600"
                                        : "bg-gray-600"
                                }`}
                            >
                                <Ionicons
                                    name="color-palette-outline"
                                    size={21}
                                    color="white"
                                />
                            </Pressable>

                            <Pressable
                                onPress={() => {
                                    setShowFonts(!showFonts);
                                    setShowBackgrounds(false);
                                }}
                                className={`w-11 h-11 rounded-full items-center justify-center ${
                                    showFonts
                                        ? "bg-green-600"
                                        : "bg-gray-600"
                                }`}
                            >
                                <MaterialCommunityIcons
                                    name="format-font"
                                    size={22}
                                    color="white"
                                />
                            </Pressable>

                            <Pressable
                                onPress={() => setShowVisibilityModal(true)}
                                className="ml-auto flex-row items-center gap-2 px-3 py-2 rounded-full bg-gray-200 dark:bg-gray-700"
                            >
                                <Ionicons
                                    name={
                                        visibility === "public"
                                            ? "earth-outline"
                                            : "people-outline"
                                    }
                                    size={17}
                                    color="#9CA3AF"
                                />

                                <Text className="text-gray-800 dark:text-white text-xs font-semibold">
                                    {visibility === "public" ? "Public" : "Friends"}
                                </Text>

                                <Ionicons
                                    name="chevron-down"
                                    size={14}
                                    color="#9CA3AF"
                                />
                            </Pressable>
                        </View>

                        {/* BACKGROUND COLORS */}
                        {showBackgrounds && (
                            <View className="px-4 mb-4">
                                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                                    Choose background
                                </Text>

                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{
                                        gap: 12,
                                        paddingBottom: 5,
                                    }}
                                >
                                    {backgrounds.map((color) => (
                                        <Pressable
                                            key={color}
                                            onPress={() => setBackgroundColor(color)}
                                            className={`w-10 h-10 rounded-full border-2 ${
                                                backgroundColor === color
                                                    ? "border-white"
                                                    : "border-gray-400/30"
                                            }`}
                                            style={{
                                                backgroundColor: color,
                                            }}
                                        >
                                            {backgroundColor === color && (
                                                <View className="flex-1 items-center justify-center">
                                                    <Ionicons
                                                        name="checkmark"
                                                        size={19}
                                                        color="white"
                                                    />
                                                </View>
                                            )}
                                        </Pressable>
                                    ))}
                                </ScrollView>
                            </View>
                        )}

                        {/* FONT OPTIONS */}
                        {showFonts && (
                            <View className="px-4 mb-4">
                                <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                                    Choose font
                                </Text>

                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={{
                                        gap: 10,
                                        paddingBottom: 5,
                                    }}
                                >
                                    {fonts.map((item) => (
                                        <Pressable
                                            key={item}
                                            onPress={() => setFont(item)}
                                            className={`w-12 h-12 rounded-xl border-2 items-center justify-center ${
                                                font === item
                                                    ? "bg-green-600 border-green-600"
                                                    : "bg-gray-200 dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                                            }`}
                                        >
                                            <Text
                                                className={`text-sm ${
                                                    font === item
                                                        ? "text-white"
                                                        : "text-gray-800 dark:text-white"
                                                }`}
                                            >
                                                Aa
                                            </Text>
                                        </Pressable>
                                    ))}
                                </ScrollView>

                                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                    Selected: {font}
                                </Text>
                            </View>
                        )}

                        {/* ERROR */}
                        {error ? (
                            <View className="mx-4 mb-4 p-3 rounded-lg bg-red-100">
                                <Text className="text-red-600 text-sm">
                                    {error}
                                </Text>
                            </View>
                        ) : null}
                    </ScrollView>

                    {/* SUBMIT */}
                    <View className="p-4 border-t border-gray-200 dark:border-gray-700">
                        <Pressable
                            onPress={createReel}
                            disabled={loading || !description.trim()}
                            className={`w-full py-3 rounded-xl items-center justify-center flex-row ${
                                loading || !description.trim()
                                    ? "bg-blue-400"
                                    : "bg-blue-600"
                            }`}
                        >
                            {loading ? (
                                <>
                                    <ActivityIndicator
                                        size="small"
                                        color="white"
                                    />
                                    <Text className="text-white font-semibold ml-2">
                                        Creating reel...
                                    </Text>
                                </>
                            ) : (
                                <Text className="text-white font-semibold">
                                    Share Reel
                                </Text>
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* VISIBILITY MODAL */}
                <Modal
                    visible={showVisibilityModal}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setShowVisibilityModal(false)}
                >
                    <Pressable
                        onPress={() => setShowVisibilityModal(false)}
                        className="flex-1 bg-black/70 justify-center px-6"
                    >
                        <Pressable
                            onPress={() => {}}
                            className="bg-white dark:bg-gray-900 rounded-2xl p-5"
                        >
                            <View className="flex-row items-center justify-between mb-4">
                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                    Reel visibility
                                </Text>

                                <Pressable
                                    onPress={() => setShowVisibilityModal(false)}
                                >
                                    <Ionicons
                                        name="close"
                                        size={23}
                                        color="#9CA3AF"
                                    />
                                </Pressable>
                            </View>

                            {visibilityOptions.map((option) => (
                                <Pressable
                                    key={option.value}
                                    onPress={() => {
                                        setVisibility(option.value);
                                        setShowVisibilityModal(false);
                                    }}
                                    className="flex-row items-center p-3 rounded-xl mb-2 bg-gray-100 dark:bg-gray-800"
                                >
                                    <Ionicons
                                        name={option.icon}
                                        size={23}
                                        color="#3B82F6"
                                    />

                                    <View className="flex-1 ml-3">
                                        <Text className="font-semibold text-gray-900 dark:text-white">
                                            {option.label}
                                        </Text>

                                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            {option.description}
                                        </Text>
                                    </View>

                                    <Ionicons
                                        name={
                                            visibility === option.value
                                                ? "radio-button-on"
                                                : "radio-button-off"
                                        }
                                        size={21}
                                        color={
                                            visibility === option.value
                                                ? "#2563EB"
                                                : "#9CA3AF"
                                        }
                                    />
                                </Pressable>
                            ))}
                        </Pressable>
                    </Pressable>
                </Modal>
            </KeyboardAvoidingView>
        </Modal>
    );
}
