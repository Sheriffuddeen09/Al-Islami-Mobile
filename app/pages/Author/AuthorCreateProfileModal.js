
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Modal,
    Image,
    ActivityIndicator,
    Alert,
    Linking,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import api from "../../Api/axios";

const STORAGE_URL = "http://127.0.0.1:8000/storage";

const initialForm = {
    username: "",
    display_name: "",
    bio: "",
    website: "",
    specialization: "",
};

const sections = [
    {
        id: "story",
        label: "Create Story",
        icon: "book-open-variant",
    },
    {
        id: "profile",
        label: "Edit Profile",
        icon: "account-outline",
    },
    {
        id: "purchase",
        label: "Purchase Content",
        icon: "shopping-outline",
    },
];

const currencies = [
    { label: "USD ($)", value: "$" },
    { label: "NGN (₦)", value: "₦" },
    { label: "EUR (€)", value: "€" },
];

export default function AuthorCreateProfileModal({
    profile,
    onClose,
    onSaved,
}) {
    const [activeSection, setActiveSection] = useState("story");

    const [form, setForm] = useState(initialForm);
    const [coverImage, setCoverImage] = useState(null);
    const [coverPreview, setCoverPreview] = useState("");

    const [story, setStory] = useState("");
    const [publishingStory, setPublishingStory] = useState(false);

    const [savingProfile, setSavingProfile] = useState(false);

    const [purchaseForm, setPurchaseForm] = useState({
        title: "",
        amount: "",
        description: "",
        currency: "",
    });

    const [savingPurchase, setSavingPurchase] = useState(false);
    const [purchaseContents, setPurchaseContents] = useState([]);
    const [loadingPurchases, setLoadingPurchases] = useState(true);
    const [deletingId, setDeletingId] = useState(null);
    const [visibility, setVisibility] = useState("public");

    useEffect(() => {
        if (profile) {
            setForm({
                username: profile.username || "",
                display_name: profile.display_name || "",
                bio: profile.bio || "",
                website: profile.website || "",
                specialization: profile.specialization || "",
            });

            if (profile.cover_image) {
                setCoverPreview(
                    `${STORAGE_URL}/${profile.cover_image}`
                );
            }
        } else {
            setForm(initialForm);
            setCoverPreview("");
        }

        loadPurchaseContents();
    }, [profile]);

    const showError = (message) => {
        Alert.alert("Al-Islami", message);
    };

    const showSuccess = (message) => {
        Alert.alert("Success", message);
    };

    const loadPurchaseContents = async () => {
        setLoadingPurchases(true);

        try {
            const { data } = await api.get(
                "/api/author/purchase-content"
            );

            setPurchaseContents(data.contents || []);
        } catch (error) {
            console.error(
                "Purchase content loading error:",
                error
            );

            showError(
                error.response?.data?.message ||
                "Unable to load purchase content."
            );
        } finally {
            setLoadingPurchases(false);
        }
    };

    const updateForm = (name, value) => {
        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const updatePurchaseForm = (name, value) => {
        setPurchaseForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Select author cover image.
    const handleCoverChange = async () => {
        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                showError(
                    "Please allow photo library access to select a cover image."
                );
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [16, 9],
                quality: 0.85,
            });

            if (result.canceled || !result.assets?.length) {
                return;
            }

            const image = result.assets[0];

            if (
                image.fileSize &&
                image.fileSize > 5 * 1024 * 1024
            ) {
                showError("Cover image must not exceed 5MB.");
                return;
            }

            const extension =
                image.fileName?.split(".").pop()?.toLowerCase() ||
                image.uri.split(".").pop()?.split("?")[0]?.toLowerCase();

            const mimeTypes = {
                jpg: "image/jpeg",
                jpeg: "image/jpeg",
                png: "image/png",
                webp: "image/webp",
            };

            const mimeType =
                image.mimeType || mimeTypes[extension];

            if (!mimeType || !mimeType.startsWith("image/")) {
                showError("Please select a valid image.");
                return;
            }

            setCoverImage({
                uri: image.uri,
                name: image.fileName || `author-cover.${extension || "jpg"}`,
                type: mimeType,
            });

            setCoverPreview(image.uri);
        } catch (error) {
            console.error("Cover image selection error:", error);
            showError("Unable to select cover image.");
        }
    };

    // Publish story through the existing normal post system.
    const handlePublishStory = async () => {
        if (!story.trim()) {
            showError("Write something before publishing.");
            return;
        }

        setPublishingStory(true);

        try {
            await api.post("/api/posts", {
                content: story.trim(),
                visibility,
                post_type: "post",
            });

            showSuccess("Your story has been published.");

            setStory("");
            setActiveSection("profile");
        } catch (error) {
            console.error(
                "Author story publishing error:",
                error.response?.data || error
            );

            showError(
                error.response?.data?.message ||
                "Unable to publish your story."
            );
        } finally {
            setPublishingStory(false);
        }
    };

    // Create or update author profile.
    const handleSaveProfile = async () => {
        if (
            !form.username.trim() ||
            !form.display_name.trim()
        ) {
            showError(
                "Username and display name are required."
            );
            return;
        }

        const data = new FormData();

        Object.entries(form).forEach(([key, value]) => {
            data.append(key, value || "");
        });

        if (coverImage) {
            data.append("cover_image", coverImage);
        }

        setSavingProfile(true);

        try {
            const response = await api.post(
                "/api/author/profile",
                data,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            showSuccess(
                response.data.message ||
                "Profile saved successfully."
            );

            onSaved?.(response.data.profile);
        } catch (error) {
            console.error(
                "Author profile save error:",
                error.response?.data || error
            );

            const errors = error.response?.data?.errors;

            if (errors) {
                const messages = Object.values(errors)
                    .flat()
                    .join("\n");

                showError(messages);
            } else {
                showError(
                    error.response?.data?.message ||
                    "Unable to save author profile."
                );
            }
        } finally {
            setSavingProfile(false);
        }
    };

    // Create purchase content.
    const handleCreatePurchase = async () => {
        if (
            !purchaseForm.title.trim() ||
            !purchaseForm.description.trim() ||
            !purchaseForm.amount ||
            !purchaseForm.currency
        ) {
            showError(
                "Complete all purchase content fields."
            );
            return;
        }

        if (
            !Number.isFinite(Number(purchaseForm.amount)) ||
            Number(purchaseForm.amount) <= 0
        ) {
            showError("Enter a valid purchase amount.");
            return;
        }

        if (!profile) {
            showError(
                "Save your author profile before creating purchase content."
            );
            return;
        }

        setSavingPurchase(true);

        try {
            const { data } = await api.post(
                "/api/author/purchase-content",
                {
                    title: purchaseForm.title.trim(),
                    currency: purchaseForm.currency.trim(),
                    amount: Number(purchaseForm.amount),
                    description: purchaseForm.description.trim(),
                }
            );

            setPurchaseContents((previous) => [
                data.content,
                ...previous,
            ]);

            setPurchaseForm({
                title: "",
                amount: "",
                description: "",
                currency: "",
            });

            showSuccess(
                data.message ||
                "Purchase content created successfully."
            );
        } catch (error) {
            console.error(
                "Purchase content creation error:",
                error.response?.data || error
            );

            showError(
                error.response?.data?.message ||
                "Unable to create purchase content."
            );
        } finally {
            setSavingPurchase(false);
        }
    };

    // Delete purchase content.
    const handleDeletePurchase = (id) => {
        Alert.alert(
            "Delete Purchase Content",
            "Are you sure you want to delete this purchase content?",
            [
                {
                    text: "Cancel",
                    style: "cancel",
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: () => confirmDeletePurchase(id),
                },
            ]
        );
    };

    const confirmDeletePurchase = async (id) => {
        setDeletingId(id);

        try {
            const { data } = await api.delete(
                `/api/author/purchase-content/${id}`
            );

            setPurchaseContents((previous) =>
                previous.filter((item) => item.id !== id)
            );

            showSuccess(
                data.message || "Purchase content deleted."
            );
        } catch (error) {
            console.error(
                "Purchase content deletion error:",
                error.response?.data || error
            );

            showError(
                error.response?.data?.message ||
                "Unable to delete purchase content."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const openPublicPage = () => {
        if (!profile?.username) return;

        Linking.openURL(
            `https://your-domain.com/authors/${profile.username}`
        ).catch(() => {
            showError("Unable to open your public author page.");
        });
    };

    const renderSectionIcon = (icon, color = "#16a34a", size = 22) => (
        <MaterialCommunityIcons
            name={icon}
            size={size}
            color={color}
        />
    );

    const renderInput = ({
        label,
        name,
        value,
        placeholder,
        multiline = false,
        maxLength,
        keyboardType = "default",
        autoCapitalize = "sentences",
    }) => (
        <View className="mb-5">
            <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                {label}
            </Text>

            <TextInput
                value={value}
                onChangeText={(text) => updateForm(name, text)}
                placeholder={placeholder}
                placeholderTextColor="#9ca3af"
                multiline={multiline}
                maxLength={maxLength}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                textAlignVertical={multiline ? "top" : "center"}
                className={`w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-900 dark:text-white ${
                    multiline ? "min-h-[120px]" : "min-h-[48px]"
                }`}
            />
        </View>
    );

    const renderStorySection = () => (
        <View>
            <View className="mb-5">
                <View className="flex-row items-center gap-2">
                    {renderSectionIcon("book-open-variant")}
                    <Text className="font-bold text-lg text-gray-900 dark:text-white">
                        Create Story or Write-up
                    </Text>
                </View>

                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    Share your knowledge with your audience.
                    Your story will be published as a normal post.
                </Text>
            </View>

            <View className="border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden">
                <View className="flex-row items-center gap-3 p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                    <View className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 items-center justify-center">
                        <Ionicons
                            name="person-outline"
                            size={21}
                            color="#15803d"
                        />
                    </View>

                    <View className="flex-1">
                        <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                            {profile?.display_name || "Your Author Name"}
                        </Text>

                        <Text className="text-xs text-gray-500 dark:text-gray-400">
                            Author write-up
                        </Text>
                    </View>
                </View>

                <TextInput
                    value={story}
                    onChangeText={setStory}
                    multiline
                    maxLength={10000}
                    textAlignVertical="top"
                    placeholder="Write your story, knowledge or message here..."
                    placeholderTextColor="#9ca3af"
                    className="min-h-[220px] p-4 bg-white dark:bg-gray-950 text-sm leading-6 text-gray-900 dark:text-white"
                />

                <View className="flex-row items-center justify-between gap-3 px-4 py-3 border-t border-gray-200 dark:border-gray-700">
                    <Text className="text-xs text-gray-400">
                        {story.length.toLocaleString()}/10,000
                    </Text>

                    <TouchableOpacity
                        onPress={handlePublishStory}
                        disabled={publishingStory || !story.trim()}
                        className={`flex-row items-center gap-2 px-4 py-3 rounded-xl ${
                            publishingStory || !story.trim()
                                ? "bg-green-400"
                                : "bg-green-600"
                        }`}
                    >
                        {publishingStory ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <Ionicons
                                name="send"
                                size={17}
                                color="#fff"
                            />
                        )}

                        <Text className="text-white text-sm font-semibold">
                            {publishingStory
                                ? "Publishing..."
                                : "Publish Story"}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View className="mt-5">
                <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-3">
                    Post Visibility
                </Text>

                <View className="flex-row gap-3">
                    {["public", "friends"].map((item) => (
                        <TouchableOpacity
                            key={item}
                            onPress={() => setVisibility(item)}
                            className={`flex-1 flex-row items-center justify-center gap-2 p-3 rounded-xl border ${
                                visibility === item
                                    ? "bg-green-50 dark:bg-green-900/20 border-green-500"
                                    : "border-gray-200 dark:border-gray-700"
                            }`}
                        >
                            <Ionicons
                                name={
                                    item === "public"
                                        ? "globe-outline"
                                        : "people-outline"
                                }
                                size={17}
                                color={
                                    visibility === item
                                        ? "#16a34a"
                                        : "#9ca3af"
                                }
                            />

                            <Text
                                className={`text-sm font-semibold capitalize ${
                                    visibility === item
                                        ? "text-green-700 dark:text-green-400"
                                        : "text-gray-600 dark:text-gray-300"
                                }`}
                            >
                                {item}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>
        </View>
    );

    const renderProfileSection = () => (
        <View>
            <View className="mb-5">
                <View className="flex-row items-center gap-2">
                    {renderSectionIcon("account-outline")}
                    <Text className="font-bold text-lg text-gray-900 dark:text-white">
                        {profile
                            ? "Edit Your Profile"
                            : "Create Your Profile"}
                    </Text>
                </View>

                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    These details will appear on your public author page.
                </Text>
            </View>

            {/* COVER IMAGE */}
            <View className="mb-6">
                <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    Author Cover Book
                </Text>

                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleCoverChange}
                    className="h-48 rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700 overflow-hidden bg-gray-50 dark:bg-gray-900 items-center justify-center"
                >
                    {coverPreview ? (
                        <Image
                            source={{ uri: coverPreview }}
                            className="w-full h-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="items-center">
                            <Ionicons
                                name="image-outline"
                                size={35}
                                color="#9ca3af"
                            />

                            <Text className="text-sm font-medium text-gray-500 mt-2">
                                Choose cover image
                            </Text>

                            <Text className="text-xs text-gray-400 mt-1">
                                JPG, PNG or WEBP · Max 5MB
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>

                {coverPreview ? (
                    <TouchableOpacity
                        onPress={handleCoverChange}
                        className="mt-2 flex-row items-center justify-center gap-2"
                    >
                        <Ionicons
                            name="camera-outline"
                            size={16}
                            color="#16a34a"
                        />
                        <Text className="text-sm text-green-600 font-semibold">
                            Change cover image
                        </Text>
                    </TouchableOpacity>
                ) : null}
            </View>

            {renderInput({
                label: "Username",
                name: "username",
                value: form.username,
                placeholder: "e.g. islamicwriter",
                autoCapitalize: "none",
            })}

            <Text className="text-xs text-gray-400 -mt-3 mb-5">
                Used in your public profile URL.
            </Text>

            {renderInput({
                label: "Display Name",
                name: "display_name",
                value: form.display_name,
                placeholder: "Your author name",
            })}

            {renderInput({
                label: "Specialization",
                name: "specialization",
                value: form.specialization,
                placeholder: "e.g. Islamic Studies, History, Education",
            })}

            {renderInput({
                label: "Biography",
                name: "bio",
                value: form.bio,
                placeholder: "Tell readers about yourself...",
                multiline: true,
                maxLength: 2000,
            })}

            <Text className="text-xs text-gray-400 text-right -mt-3 mb-5">
                {form.bio.length}/2000
            </Text>

            {renderInput({
                label: "Website",
                name: "website",
                value: form.website,
                placeholder: "https://example.com",
                keyboardType: "url",
                autoCapitalize: "none",
            })}

            <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={savingProfile}
                className={`w-full flex-row items-center justify-center gap-2 rounded-xl p-4 ${
                    savingProfile ? "bg-green-400" : "bg-green-600"
                }`}
            >
                {savingProfile ? (
                    <ActivityIndicator color="#fff" size="small" />
                ) : (
                    <Ionicons
                        name="save-outline"
                        size={19}
                        color="#fff"
                    />
                )}

                <Text className="text-white font-semibold">
                    {savingProfile
                        ? "Saving Profile..."
                        : "Save Author Profile"}
                </Text>
            </TouchableOpacity>
        </View>
    );

    const renderPurchaseSection = () => (
        <View>
            <View className="mb-5">
                <View className="flex-row items-center gap-2">
                    {renderSectionIcon("shopping-outline", "#d97706")}
                    <Text className="font-bold text-lg text-gray-900 dark:text-white">
                        Create Purchase Content
                    </Text>
                </View>

                <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                    Add content that readers can purchase from your public author page.
                </Text>
            </View>

            {!profile && (
                <View className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                    <Text className="text-sm text-amber-800 dark:text-amber-300">
                        Save your author profile before creating purchase content.
                    </Text>
                </View>
            )}

            <View className="border border-gray-200 dark:border-gray-800 rounded-2xl p-4 mb-8">
                <View className="mb-5">
                    <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                        Content Title
                    </Text>

                    <TextInput
                        value={purchaseForm.title}
                        onChangeText={(value) =>
                            updatePurchaseForm("title", value)
                        }
                        placeholder="e.g. Complete Islamic Studies Guide"
                        placeholderTextColor="#9ca3af"
                        maxLength={200}
                        className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-sm text-gray-900 dark:text-white"
                    />
                </View>

                {/* CURRENCY */}
                <View className="mb-5">
                    <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                        Currency
                    </Text>

                    <View className="flex-row gap-2">
                        {currencies.map((currency) => {
                            const selected =
                                purchaseForm.currency === currency.value;

                            return (
                                <TouchableOpacity
                                    key={currency.value}
                                    onPress={() =>
                                        updatePurchaseForm(
                                            "currency",
                                            currency.value
                                        )
                                    }
                                    className={`flex-1 items-center p-3 rounded-xl border ${
                                        selected
                                            ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                                            : "border-gray-200 dark:border-gray-700"
                                    }`}
                                >
                                    <Text
                                        className={`text-sm font-semibold ${
                                            selected
                                                ? "text-green-700 dark:text-green-400"
                                                : "text-gray-600 dark:text-gray-300"
                                        }`}
                                    >
                                        {currency.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {/* AMOUNT */}
                <View className="mb-5">
                    <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                        Purchase Amount
                    </Text>

                    <View className="flex-row items-center border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-xl px-3">
                        <MaterialCommunityIcons
                            name="wallet-outline"
                            size={19}
                            color="#9ca3af"
                        />

                        <TextInput
                            value={purchaseForm.amount}
                            onChangeText={(value) =>
                                updatePurchaseForm("amount", value)
                            }
                            keyboardType="decimal-pad"
                            placeholder="5000"
                            placeholderTextColor="#9ca3af"
                            className="flex-1 p-3 text-sm text-gray-900 dark:text-white"
                        />
                    </View>
                </View>

                {/* DESCRIPTION */}
                <View className="mb-5">
                    <Text className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2">
                        Short Description
                    </Text>

                    <TextInput
                        value={purchaseForm.description}
                        onChangeText={(value) =>
                            updatePurchaseForm("description", value)
                        }
                        multiline
                        maxLength={1000}
                        textAlignVertical="top"
                        placeholder="Briefly explain what buyers will receive..."
                        placeholderTextColor="#9ca3af"
                        className="min-h-[100px] rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-sm text-gray-900 dark:text-white"
                    />
                </View>

                <TouchableOpacity
                    onPress={handleCreatePurchase}
                    disabled={savingPurchase || !profile}
                    className={`w-full flex-row items-center justify-center gap-2 rounded-xl p-4 ${
                        savingPurchase || !profile
                            ? "bg-green-400"
                            : "bg-green-600"
                    }`}
                >
                    {savingPurchase ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <Ionicons
                            name="add-circle-outline"
                            size={20}
                            color="#fff"
                        />
                    )}

                    <Text className="text-white font-semibold">
                        {savingPurchase
                            ? "Creating..."
                            : "Create Purchase Content"}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* EXISTING PURCHASE CONTENT */}
            <View className="mb-4">
                <View className="flex-row items-center justify-between gap-3 mb-4">
                    <View className="flex-1">
                        <Text className="font-bold text-gray-900 dark:text-white">
                            Your Purchase Content
                        </Text>

                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Manage content listed on your author page.
                        </Text>
                    </View>

                    <View className="bg-gray-100 dark:bg-gray-800 px-3 py-2 rounded-full">
                        <Text className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                            {purchaseContents.length} items
                        </Text>
                    </View>
                </View>

                {loadingPurchases ? (
                    <View className="py-10 items-center">
                        <ActivityIndicator
                            size="large"
                            color="#16a34a"
                        />
                    </View>
                ) : purchaseContents.length === 0 ? (
                    <View className="items-center py-10 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700">
                        <Ionicons
                            name="bag-outline"
                            size={35}
                            color="#9ca3af"
                        />

                        <Text className="font-semibold text-gray-800 dark:text-gray-200 mt-3">
                            No purchase content yet
                        </Text>

                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Your created content will appear here.
                        </Text>
                    </View>
                ) : (
                    <View className="gap-3">
                        {purchaseContents.map((item) => (
                            <View
                                key={item.id}
                                className="flex-row items-start gap-3 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900"
                            >
                                <View className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 items-center justify-center">
                                    <MaterialCommunityIcons
                                        name="wallet-outline"
                                        size={21}
                                        color="#b45309"
                                    />
                                </View>

                                <View className="flex-1 min-w-0">
                                    <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                        {item.title}
                                    </Text>

                                    <Text className="text-green-700 dark:text-green-400 font-bold text-sm mt-1">
                                        {item.currency}
                                        {Number(item.amount).toLocaleString("en-NG")}
                                    </Text>

                                    <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                        {item.description}
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() =>
                                        handleDeletePurchase(item.id)
                                    }
                                    disabled={deletingId === item.id}
                                    className="w-9 h-9 items-center justify-center rounded-lg bg-red-50 dark:bg-red-900/20"
                                >
                                    {deletingId === item.id ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#dc2626"
                                        />
                                    ) : (
                                        <Ionicons
                                            name="trash-outline"
                                            size={18}
                                            color="#dc2626"
                                        />
                                    )}
                                </TouchableOpacity>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );

    return (
        <Modal
            visible={true}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                className="flex-1 bg-black/60 justify-center px-2 py-4"
            >
                <View className="w-full max-w-3xl max-h-[95%] self-center bg-white dark:bg-gray-950 rounded-3xl overflow-hidden">
                    {/* HEADER */}
                    <View className="flex-row items-center justify-between gap-3 p-4 border-b border-gray-200 dark:border-gray-800">
                        <View className="flex-1">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                {profile
                                    ? "Manage Author Profile"
                                    : "Create Author Profile"}
                            </Text>

                            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Manage your stories, profile and paid content.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            className="w-10 h-10 rounded-xl items-center justify-center bg-gray-100 dark:bg-gray-800"
                        >
                            <Ionicons
                                name="close"
                                size={23}
                                color="#9ca3af"
                            />
                        </TouchableOpacity>
                    </View>

                    {/* NAVIGATION */}
                    <View className="px-3 pt-4">
                        <View className="flex-row gap-2 bg-gray-100 dark:bg-gray-900 p-1.5 rounded-xl">
                            {sections.map((section) => {
                                const active =
                                    activeSection === section.id;

                                const label =
                                    section.id === "profile"
                                        ? profile
                                            ? "Edit Profile"
                                            : "Create Profile"
                                        : section.label;

                                return (
                                    <TouchableOpacity
                                        key={section.id}
                                        onPress={() =>
                                            setActiveSection(section.id)
                                        }
                                        className={`flex-1 items-center justify-center gap-1 px-1 py-3 rounded-lg ${
                                            active
                                                ? "bg-white dark:bg-gray-800"
                                                : ""
                                        }`}
                                    >
                                        <MaterialCommunityIcons
                                            name={section.icon}
                                            size={19}
                                            color={
                                                active
                                                    ? "#15803d"
                                                    : "#9ca3af"
                                            }
                                        />

                                        <Text
                                            className={`text-center text-[10px] font-semibold ${
                                                active
                                                    ? "text-green-700 dark:text-green-400"
                                                    : "text-gray-500 dark:text-gray-400"
                                            }`}
                                        >
                                            {label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </View>

                    {/* BODY */}
                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{
                            padding: 16,
                            paddingBottom: 25,
                        }}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {activeSection === "story" &&
                            renderStorySection()}

                        {activeSection === "profile" &&
                            renderProfileSection()}

                        {activeSection === "purchase" &&
                            renderPurchaseSection()}
                    </ScrollView>

                    {/* FOOTER */}
                    <View className="border-t border-gray-200 dark:border-gray-800 p-3 flex-row justify-between items-center gap-3">
                        {profile?.username ? (
                            <TouchableOpacity
                                onPress={openPublicPage}
                                className="flex-row items-center gap-2 flex-1"
                            >
                                <Ionicons
                                    name="open-outline"
                                    size={17}
                                    color="#15803d"
                                />

                                <Text className="text-sm text-green-700 dark:text-green-400 font-semibold">
                                    Public page
                                </Text>
                            </TouchableOpacity>
                        ) : (
                            <Text className="text-xs text-gray-400 flex-1">
                                Create your profile to get a public page.
                            </Text>
                        )}

                        <TouchableOpacity
                            onPress={onClose}
                            className="px-5 py-3 rounded-xl bg-gray-100 dark:bg-gray-800"
                        >
                            <Text className="text-sm font-semibold text-gray-800 dark:text-white">
                                Close
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
