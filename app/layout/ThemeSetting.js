
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    StatusBar,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import api from "../Api/axios";
import { useTheme } from "../ThemeLoader";

const primaryThemes = [
    { id: "white", color: "#FFFFFF" },
    { id: "black", color: "#0b141a" },
    { id: "gray", color: "#202c33" },
    { id: "blue", color: "#f5f5f5" },
    { id: "darkblue", color: "#17191c" },
    { id: "skyblue", color: "#3B82F6" },
    { id: "green", color: "#22C55E" },
    { id: "purple", color: "#A855F7" },
    { id: "orange", color: "#F97316" },
    { id: "pink", color: "#EC4899" },
];

const textThemes = [
    { id: "auto", color: "auto" },
    { id: "white", color: "#FFFFFF" },
    { id: "black", color: "#000000" },
    { id: "gray", color: "#202c33" },
    { id: "blueText", color: "#3B82F6" },
    { id: "greenText", color: "#22C55E" },
    { id: "purpleText", color: "#A855F7" },
    { id: "orangeText", color: "#F97316" },
    { id: "pinkText", color: "#EC4899" },
];

export default function AppearanceModal({
    open,
    onClose,
}) {
    const {
        mode,
        themeId,
        textColorId,
        backgroundColor,
        cardColor,
        textColor,
        updateTheme,
    } = useTheme();

    const [previewMode, setPreviewMode] = useState("light");
    const [previewTheme, setPreviewTheme] = useState("blue");
    const [previewTextColor, setPreviewTextColor] = useState("auto");

    const [applyLoading, setApplyLoading] = useState(false);
    const [loadingTheme, setLoadingTheme] = useState(true);

    // Load the saved theme whenever the modal opens.
    useEffect(() => {
        if (!open) return;

        let mounted = true;

        const loadTheme = async () => {
            try {
                const [localMode, localColor, localText] =
                    await Promise.all([
                        AsyncStorage.getItem("theme_mode"),
                        AsyncStorage.getItem("theme_color"),
                        AsyncStorage.getItem("text_color"),
                    ]);

                if (!mounted) return;

                if (localMode && localColor && localText) {
                    setPreviewMode(localMode);
                    setPreviewTheme(localColor);
                    setPreviewTextColor(localText);
                    setLoadingTheme(false);
                    return;
                }

                const res = await api.get("/api/theme");

                if (!mounted) return;

                const user = res.data || {};

                const nextMode = user.theme_mode || "light";
                const nextTheme = user.theme_color || "blue";
                const nextText = user.text_color || "auto";

                setPreviewMode(nextMode);
                setPreviewTheme(nextTheme);
                setPreviewTextColor(nextText);

                await Promise.all([
                    AsyncStorage.setItem("theme_mode", nextMode),
                    AsyncStorage.setItem("theme_color", nextTheme),
                    AsyncStorage.setItem("text_color", nextText),
                ]);
            } catch (error) {
                console.log(
                    "APPEARANCE LOAD ERROR:",
                    error.response?.data || error.message
                );

                // Fall back to the currently active app theme.
                if (mounted) {
                    setPreviewMode(mode || "light");
                    setPreviewTheme(themeId || "blue");
                    setPreviewTextColor(textColorId || "auto");
                }
            } finally {
                if (mounted) {
                    setLoadingTheme(false);
                }
            }
        };

        setLoadingTheme(true);
        loadTheme();

        return () => {
            mounted = false;
        };
    }, [open]);

    // Resolve preview colors.
    const activeTheme =
        primaryThemes.find((item) => item.id === previewTheme);

    const selectedTextTheme =
        textThemes.find((item) => item.id === previewTextColor);

    const activeTextColor =
        previewTextColor === "auto"
            ? previewMode === "dark"
                ? "#FFFFFF"
                : "#000000"
            : selectedTextTheme?.color || "#000000";

    const isDark = previewMode === "dark";

    const previewBackground = isDark
        ? "#0b141a"
        : "#f9fafb";

    const previewCard = isDark
        ? "#202c33"
        : "#ffffff";

    const headingColor = isDark
        ? "#ffffff"
        : "#111827";

    const mutedColor = isDark
        ? "#9ca3af"
        : "#6b7280";

    // Apply and save the selected theme.
    const handleApply = async () => {
        if (applyLoading) return;

        try {
            setApplyLoading(true);

            const payload = {
                theme_mode: previewMode,
                theme_color: previewTheme,
                text_color: previewTextColor,
            };

            await api.post("/api/theme/update", payload);

            // Save locally.
            await Promise.all([
                AsyncStorage.setItem("theme_mode", previewMode),
                AsyncStorage.setItem("theme_color", previewTheme),
                AsyncStorage.setItem("text_color", previewTextColor),
            ]);

            // Update the entire app immediately.
            updateTheme(
                previewMode,
                previewTheme,
                previewTextColor
            );

            onClose?.();
        } catch (error) {
            console.log(
                "THEME UPDATE ERROR:",
                error.response?.data || error.message
            );

            Alert.alert(
                "Theme Update Failed",
                error.response?.data?.message ||
                    "Unable to save your appearance settings. Please try again."
            );
        } finally {
            setApplyLoading(false);
        }
    };

    const renderSectionTitle = (title) => (
        <Text
            className="font-bold text-base mb-4"
            style={{ color: headingColor }}
        >
            {title}
        </Text>
    );

    const renderColorOption = ({
        item,
        selected,
        onPress,
        isText = false,
    }) => {
        const isAuto = item.id === "auto";

        return (
            <TouchableOpacity
                key={item.id}
                onPress={onPress}
                activeOpacity={0.75}
                className={`w-[18%] aspect-square rounded-2xl border-2 items-center justify-center ${
                    selected
                        ? "border-green-500"
                        : isDark
                            ? "border-gray-600"
                            : "border-gray-200"
                }`}
                style={{
                    backgroundColor: isAuto
                        ? "#808080"
                        : item.color,
                }}
            >
                {isAuto && isText ? (
                    <View className="w-full h-full rounded-xl overflow-hidden flex-row">
                        <View className="flex-1 bg-black" />
                        <View className="flex-1 bg-white" />
                    </View>
                ) : null}

                {selected && (
                    <View
                        className="absolute inset-0 items-center justify-center rounded-xl"
                        style={{
                            backgroundColor: isAuto
                                ? "transparent"
                                : "rgba(0,0,0,0.10)",
                        }}
                    >
                        <Ionicons
                            name="checkmark-circle"
                            size={23}
                            color={
                                item.id === "white" ||
                                item.id === "auto" ||
                                item.id === "blue"
                                    ? "#16a34a"
                                    : "#ffffff"
                            }
                        />
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <Modal
            visible={open}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <StatusBar
                backgroundColor="rgba(0,0,0,0.6)"
                barStyle="light-content"
            />

            <View className="flex-1 bg-black/60 justify-center items-center px-4 py-6">
                <View
                    className="w-full max-w-md rounded-3xl overflow-hidden"
                    style={{
                        backgroundColor: isDark
                            ? "#0b141a"
                            : "#f9fafb",
                        maxHeight: "92%",
                    }}
                >
                    {/* HEADER */}
                    <View
                        className="flex-row items-center justify-between px-5 py-4 border-b"
                        style={{
                            borderBottomColor: isDark
                                ? "#374151"
                                : "#e5e7eb",
                        }}
                    >
                        <View className="flex-1">
                            <Text
                                className="text-xl font-bold mt-1"
                                style={{ color: headingColor }}
                            >
                                Appearance
                            </Text>

                            <Text
                                className="text-sm mt-2"
                                style={{ color: mutedColor }}
                            >
                                Customize your app theme
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            className="w-10 h-10 rounded-full items-center justify-center"
                            style={{
                                backgroundColor: isDark
                                    ? "#202c33"
                                    : "#e5e7eb",
                            }}
                        >
                            <Ionicons
                                name="close"
                                size={23}
                                color={headingColor}
                            />
                        </TouchableOpacity>
                    </View>

                    {loadingTheme ? (
                        <View className="py-16 items-center justify-center">
                            <ActivityIndicator
                                size="large"
                                color="#3B82F6"
                            />

                            <Text
                                className="mt-3 text-sm"
                                style={{ color: mutedColor }}
                            >
                                Loading appearance settings...
                            </Text>
                        </View>
                    ) : (
                        <>
                            {/* BODY */}
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    padding: 20,
                                    paddingBottom: 24,
                                }}
                            >
                                {/* THEME MODE */}
                                <View className="mb-8">
                                    <View className="flex-row items-center mb-4">
                                        <Ionicons
                                            name="color-palette-outline"
                                            size={21}
                                            color={headingColor}
                                        />

                                        <Text
                                            className="font-bold text-base ml-2"
                                            style={{ color: headingColor }}
                                        >
                                            Theme Mode
                                        </Text>
                                    </View>

                                    <View className="flex-row gap-3">
                                        {/* LIGHT */}
                                        <TouchableOpacity
                                            onPress={() => setPreviewMode("light")}
                                            className="flex-1 rounded-2xl border-2 p-4 items-center"
                                            style={{
                                                borderColor:
                                                    previewMode === "light"
                                                        ? "#22c55e"
                                                        : isDark
                                                            ? "#374151"
                                                            : "#e5e7eb",
                                                backgroundColor:
                                                    previewMode === "light"
                                                        ? "#f0fdf4"
                                                        : previewCard,
                                            }}
                                        >
                                            <View className="w-14 h-14 rounded-full bg-gray-100 items-center justify-center">
                                                <Ionicons
                                                    name="sunny-outline"
                                                    size={29}
                                                    color="#eab308"
                                                />
                                            </View>

                                            <Text className="font-semibold mt-3 text-gray-900">
                                                Light
                                            </Text>

                                            {previewMode === "light" && (
                                                <Ionicons
                                                    name="checkmark-circle"
                                                    size={19}
                                                    color="#16a34a"
                                                    style={{ marginTop: 5 }}
                                                />
                                            )}
                                        </TouchableOpacity>

                                        {/* DARK */}
                                        <TouchableOpacity
                                            onPress={() => setPreviewMode("dark")}
                                            className="flex-1 rounded-2xl border-2 p-4 items-center"
                                            style={{
                                                borderColor:
                                                    previewMode === "dark"
                                                        ? "#22c55e"
                                                        : isDark
                                                            ? "#374151"
                                                            : "#e5e7eb",
                                                backgroundColor:
                                                    previewMode === "dark"
                                                        ? "#111827"
                                                        : previewCard,
                                            }}
                                        >
                                            <View className="w-14 h-14 rounded-full bg-black items-center justify-center">
                                                <Ionicons
                                                    name="moon-outline"
                                                    size={28}
                                                    color="#ffffff"
                                                />
                                            </View>

                                            <Text
                                                className="font-semibold mt-3"
                                                style={{
                                                    color: previewMode === "dark"
                                                        ? "#ffffff"
                                                        : "#111827",
                                                }}
                                            >
                                                Dark
                                            </Text>

                                            {previewMode === "dark" && (
                                                <Ionicons
                                                    name="checkmark-circle"
                                                    size={19}
                                                    color="#22c55e"
                                                    style={{ marginTop: 5 }}
                                                />
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                {/* ACCENT COLOR */}
                                <View className="mb-8">
                                    {renderSectionTitle("Accent Color")}

                                    <View className="flex-row flex-wrap gap-3">
                                        {primaryThemes.map((item) =>
                                            renderColorOption({
                                                item,
                                                selected:
                                                    previewTheme === item.id,
                                                onPress: () =>
                                                    setPreviewTheme(item.id),
                                            })
                                        )}
                                    </View>
                                </View>

                                {/* TEXT COLOR */}
                                <View className="mb-8">
                                    {renderSectionTitle("Text Color")}

                                    <View className="flex-row flex-wrap gap-3">
                                        {textThemes.map((item) =>
                                            renderColorOption({
                                                item,
                                                selected:
                                                    previewTextColor === item.id,
                                                onPress: () =>
                                                    setPreviewTextColor(item.id),
                                                isText: true,
                                            })
                                        )}
                                    </View>
                                </View>

                                {/* LIVE PREVIEW */}
                                <View>
                                    {renderSectionTitle("Live Preview")}

                                    <View
                                        className="rounded-3xl overflow-hidden border"
                                        style={{
                                            backgroundColor: previewBackground,
                                            borderColor: isDark
                                                ? "#374151"
                                                : "#e5e7eb",
                                        }}
                                    >
                                        {/* PREVIEW HEADER */}
                                        <View
                                            className="p-4"
                                            style={{
                                                backgroundColor: isDark
                                                    ? "#000000"
                                                    : "#ffffff",
                                            }}
                                        >
                                            <Text
                                                className="font-bold"
                                                style={{
                                                    color: activeTextColor,
                                                }}
                                            >
                                                Website Header
                                            </Text>
                                        </View>

                                        {/* PREVIEW BODY */}
                                        <View className="p-4 gap-4">
                                            <View
                                                className="rounded-2xl px-4 py-3 self-start"
                                                style={{
                                                    backgroundColor: previewCard,
                                                }}
                                            >
                                                <Text
                                                    style={{
                                                        color: activeTextColor,
                                                    }}
                                                >
                                                    Hello 👋
                                                </Text>
                                            </View>

                                            <View
                                                className="rounded-2xl px-4 py-3 self-end"
                                                style={{
                                                    backgroundColor:
                                                        activeTheme?.color ||
                                                        "#f5f5f5",
                                                }}
                                            >
                                                <Text
                                                    style={{
                                                        color: activeTextColor,
                                                    }}
                                                >
                                                    Theme Applied
                                                </Text>
                                            </View>

                                            <View
                                                className="rounded-xl p-3"
                                                style={{
                                                    backgroundColor: previewCard,
                                                }}
                                            >
                                                <Text
                                                    className="font-bold"
                                                    style={{
                                                        color: activeTextColor,
                                                    }}
                                                >
                                                    Sample Card
                                                </Text>

                                                <Text
                                                    className="text-sm mt-1"
                                                    style={{
                                                        color: mutedColor,
                                                    }}
                                                >
                                                    This is how your selected
                                                    appearance will look.
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            </ScrollView>

                            {/* FOOTER */}
                            <View
                                className="flex-row gap-3 p-5 border-t"
                                style={{
                                    borderTopColor: isDark
                                        ? "#374151"
                                        : "#e5e7eb",
                                }}
                            >
                                <TouchableOpacity
                                    onPress={onClose}
                                    disabled={applyLoading}
                                    className="flex-1 py-4 rounded-2xl border items-center justify-center"
                                    style={{
                                        borderColor: isDark
                                            ? "#4b5563"
                                            : "#d1d5db",
                                    }}
                                >
                                    <Text
                                        className="font-semibold"
                                        style={{ color: headingColor }}
                                    >
                                        Cancel
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={handleApply}
                                    disabled={applyLoading}
                                    className="flex-1 py-4 rounded-2xl bg-blue-600 items-center justify-center"
                                >
                                    {applyLoading ? (
                                        <View className="flex-row items-center gap-2">
                                            <ActivityIndicator
                                                size="small"
                                                color="#ffffff"
                                            />

                                            <Text className="text-white font-semibold">
                                                Applying
                                            </Text>
                                        </View>
                                    ) : (
                                        <Text className="text-white font-semibold">
                                            Apply Change
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </>
                    )}
                </View>
            </View>
        </Modal>
    );
}
