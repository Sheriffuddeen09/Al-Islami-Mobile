
import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    Image,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Modal,
    Alert,
    Linking,
    Share,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import api from "../../Api/axios";
import AuthorCreateProfileModal from "./AuthorCreateProfileModal";

const STORAGE_URL = "http://127.0.0.1:8000/storage";
const APP_URL = "https://your-domain.com";

export default function AuthorDashboard() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);

    const [generatingLink, setGeneratingLink] = useState(false);
    const [copied, setCopied] = useState(false);

    const publicUrl = profile?.upgrade?.subscription_url || "";

    // --------------------------------------------------
    // LOAD AUTHOR PROFILE
    // --------------------------------------------------

    const loadProfile = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            const { data } = await api.get("/api/author/profile");

            setProfile(data.profile || null);
        } catch (error) {
            if (error.response?.status === 404) {
                setProfile(null);
            } else {
                Alert.alert(
                    "Error",
                    error.response?.data?.message ||
                    "Unable to load author profile."
                );
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    // --------------------------------------------------
    // PROFILE SAVED
    // --------------------------------------------------

    const handleProfileSaved = async () => {
        await loadProfile();
        setShowProfileModal(false);
    };

    // --------------------------------------------------
    // GENERATE PUBLIC AUTHOR LINK
    // --------------------------------------------------

    const handleGeneratePublicLink = async () => {
        if (!profile?.username) {
            Alert.alert(
                "Author Profile",
                "Create and save your author profile first."
            );
            return;
        }

        if (publicUrl) {
            setShowLinkModal(false);
            return;
        }

        setGeneratingLink(true);

        try {
            const { data } = await api.post(
                "/api/author/generate-public-link"
            );

            const generatedUrl = data.public_url;

            if (!generatedUrl) {
                throw new Error(
                    "The server did not return the public URL."
                );
            }

            setProfile((previous) => ({
                ...previous,
                upgrade: {
                    ...previous?.upgrade,
                    subscription_url: generatedUrl,
                },
            }));

            setShowLinkModal(false);

            Alert.alert(
                "Success",
                "Public author profile link generated."
            );
        } catch (error) {
            Alert.alert(
                "Error",
                error.response?.data?.message ||
                error.message ||
                "Unable to generate public author link."
            );
        } finally {
            setGeneratingLink(false);
        }
    };

    // --------------------------------------------------
    // COPY PUBLIC AUTHOR LINK
    // --------------------------------------------------

    const handleCopyPublicLink = async () => {
        if (!publicUrl) {
            Alert.alert(
                "Error",
                "No public profile link is available."
            );
            return;
        }

        try {
            await Clipboard.setStringAsync(publicUrl);

            setCopied(true);

            Alert.alert(
                "Copied",
                "Author profile link copied."
            );

            setTimeout(() => {
                setCopied(false);
            }, 2000);
        } catch {
            Alert.alert(
                "Error",
                "Unable to copy the link."
            );
        }
    };

    // --------------------------------------------------
    // OPEN PUBLIC PAGE
    // --------------------------------------------------

    const handleOpenPublicPage = async () => {
        if (!profile?.username) return;

        const url = `${APP_URL}/authors/${profile.username}`;

        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert(
                "Error",
                "Unable to open your public author page."
            );
        }
    };

    // --------------------------------------------------
    // OPEN AUTHOR WEBSITE
    // --------------------------------------------------

    const handleOpenWebsite = async () => {
        if (!profile?.website) return;

        let url = profile.website.trim();

        if (!/^https?:\/\//i.test(url)) {
            url = `https://${url}`;
        }

        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert(
                "Error",
                "Unable to open author website."
            );
        }
    };

    // --------------------------------------------------
    // SHARE PUBLIC PROFILE
    // --------------------------------------------------

    const handleSharePublicPage = async () => {
        if (!publicUrl) return;

        try {
            await Share.share({
                message: `Visit my author profile: ${publicUrl}`,
                url: publicUrl,
            });
        } catch (error) {
            console.error("Share error:", error);
        }
    };

    // --------------------------------------------------
    // IMAGE URL
    // --------------------------------------------------

    const getCoverImage = () => {
        if (!profile?.cover_image) return null;

        if (
            profile.cover_image.startsWith("http://") ||
            profile.cover_image.startsWith("https://")
        ) {
            return profile.cover_image;
        }

        return `${STORAGE_URL}/${profile.cover_image}`;
    };

    // --------------------------------------------------
    // LOADING
    // --------------------------------------------------

    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
                <ActivityIndicator
                    size="large"
                    color="#16a34a"
                />

                <Text className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                    Loading author dashboard
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // NO AUTHOR PROFILE
    // --------------------------------------------------

    if (!profile) {
        return (
            <View className="flex-1 bg-gray-50 dark:bg-gray-950">
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        justifyContent: "center",
                        padding: 20,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={() => loadProfile(true)}
                        />
                    }
                >
                    <View className="max-w-3xl w-full self-center rounded-2xl border border-gray-200 dark:border-gray-700 p-7 items-center bg-white dark:bg-gray-900">
                        <View className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center mb-4">
                            <MaterialCommunityIcons
                                name="book-open-page-variant"
                                size={31}
                                color="#16a34a"
                            />
                        </View>

                        <Text className="text-xl font-bold text-gray-900 dark:text-white text-center mb-2">
                            Create Your Author Profile
                        </Text>

                        <Text className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6 leading-6">
                            Set up your author profile before generating
                            your public author profile link.
                        </Text>

                        <TouchableOpacity
                            onPress={() => setShowProfileModal(true)}
                            className="flex-row items-center gap-2 px-5 py-3 rounded-xl bg-black dark:bg-green-600"
                        >
                            <Ionicons
                                name="add"
                                size={20}
                                color="#ffffff"
                            />

                            <Text className="text-white font-semibold">
                                Create Author Profile
                            </Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>

                {showProfileModal && (
                    <AuthorCreateProfileModal
                        profile={null}
                        onClose={() => setShowProfileModal(false)}
                        onSaved={handleProfileSaved}
                    />
                )}
            </View>
        );
    }

    // --------------------------------------------------
    // DASHBOARD
    // --------------------------------------------------

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => loadProfile(true)}
                        tintColor="#16a34a"
                    />
                }
            >
                <View className="max-w-6xl w-full self-center">

                    {/* HEADER */}
                    <View className="flex-row items-center justify-between gap-3 mb-5">
                        <View className="flex-1">
                            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                                Author Dashboard
                            </Text>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                Manage your author profile and content.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={() => loadProfile(true)}
                            disabled={refreshing}
                            className="flex-row items-center gap-2 px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                        >
                            {refreshing ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#16a34a"
                                />
                            ) : (
                                <Ionicons
                                    name="refresh"
                                    size={17}
                                    color="#6b7280"
                                />
                            )}

                            <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                                Refresh
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* AUTHOR PROFILE CARD */}
                    <View className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">

                        {/* COVER */}
                        <View className="h-40 bg-gray-200 dark:bg-gray-800 relative">
                            {getCoverImage() ? (
                                <Image
                                    source={{
                                        uri: getCoverImage(),
                                    }}
                                    className="w-full h-full"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="flex-1 items-center justify-center">
                                    <MaterialCommunityIcons
                                        name="image-outline"
                                        size={40}
                                        color="#9ca3af"
                                    />
                                </View>
                            )}

                            <View
                                pointerEvents="none"
                                className="absolute inset-0 bg-black/20"
                            />
                        </View>

                        <View className="p-4">

                            {/* AUTHOR DETAILS */}
                            <View className="flex-row items-start gap-4">

                                <View className="w-20 h-20 rounded-2xl bg-gray-100 dark:bg-gray-800 border-4 border-white dark:border-gray-900 items-center justify-center -mt-12">
                                    <Ionicons
                                        name="person-outline"
                                        size={35}
                                        color="#16a34a"
                                    />
                                </View>

                                <View className="flex-1 min-w-0 pt-1">
                                    <View className="flex-row flex-wrap items-center gap-2">
                                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                                            {profile.display_name || "Author"}
                                        </Text>

                                        <View className="px-2 py-1 rounded-full bg-green-100 dark:bg-green-900/30">
                                            <Text className="text-xs text-green-700 dark:text-green-400 font-semibold">
                                                Author
                                            </Text>
                                        </View>
                                    </View>

                                    <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                        @{profile.username}
                                    </Text>
                                </View>
                            </View>

                            {profile.specialization ? (
                                <Text className="text-sm font-medium text-gray-800 dark:text-gray-200 mt-4">
                                    {profile.specialization}
                                </Text>
                            ) : null}

                            {profile.bio ? (
                                <Text className="text-sm text-gray-600 dark:text-gray-400 mt-3 leading-6">
                                    {profile.bio}
                                </Text>
                            ) : null}

                            {profile.website ? (
                                <TouchableOpacity
                                    onPress={handleOpenWebsite}
                                    className="flex-row items-center gap-2 mt-3"
                                >
                                    <Ionicons
                                        name="open-outline"
                                        size={16}
                                        color="#2563eb"
                                    />

                                    <Text className="text-sm text-blue-600 dark:text-blue-400 font-medium">
                                        Visit Website
                                    </Text>
                                </TouchableOpacity>
                            ) : null}

                            {/* ACTION BUTTONS */}
                            <View className="gap-3 mt-6">

                                {/* MANAGE AUTHOR */}
                                <TouchableOpacity
                                    onPress={() =>
                                        setShowProfileModal(true)
                                    }
                                    className="flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black dark:bg-green-600"
                                >
                                    <Ionicons
                                        name="create-outline"
                                        size={18}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-semibold">
                                        Manage Author
                                    </Text>
                                </TouchableOpacity>

                                {/* GENERATE LINK */}
                                {!publicUrl && (
                                    <TouchableOpacity
                                        onPress={() =>
                                            setShowLinkModal(true)
                                        }
                                        className="flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600"
                                    >
                                        <Ionicons
                                            name="link-outline"
                                            size={18}
                                            color="#6b7280"
                                        />

                                        <Text className="text-gray-800 dark:text-gray-200 font-semibold">
                                            Generate Profile Link
                                        </Text>
                                    </TouchableOpacity>
                                )}

                                {/* VIEW PUBLIC PAGE */}
                                <TouchableOpacity
                                    onPress={handleOpenPublicPage}
                                    className="flex-row items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-600"
                                >
                                    <Ionicons
                                        name="open-outline"
                                        size={18}
                                        color="#16a34a"
                                    />

                                    <Text className="text-gray-800 dark:text-gray-200 font-semibold">
                                        View Public Page
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* PUBLIC LINK DISPLAY */}
                            {publicUrl ? (
                                <View className="mt-5 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                                    <Text className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
                                        Public Author Profile Link
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() =>
                                            Linking.openURL(publicUrl).catch(
                                                () =>
                                                    Alert.alert(
                                                        "Error",
                                                        "Unable to open public link."
                                                    )
                                            )
                                        }
                                        className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800 mb-3"
                                    >
                                        <Text className="text-sm text-blue-600 dark:text-blue-400">
                                            {publicUrl}
                                        </Text>
                                    </TouchableOpacity>

                                    <View className="flex-row gap-2">
                                        <TouchableOpacity
                                            onPress={handleCopyPublicLink}
                                            className="flex-1 flex-row items-center justify-center gap-2 px-3 py-3 rounded-lg bg-gray-900 dark:bg-gray-700"
                                        >
                                            <Ionicons
                                                name={
                                                    copied
                                                        ? "checkmark"
                                                        : "copy-outline"
                                                }
                                                size={16}
                                                color="#ffffff"
                                            />

                                            <Text className="text-white font-semibold text-sm">
                                                {copied ? "Copied" : "Copy"}
                                            </Text>
                                        </TouchableOpacity>

                                        <TouchableOpacity
                                            onPress={handleSharePublicPage}
                                            className="flex-1 flex-row items-center justify-center gap-2 px-3 py-3 rounded-lg bg-green-600"
                                        >
                                            <Ionicons
                                                name="share-social-outline"
                                                size={16}
                                                color="#ffffff"
                                            />

                                            <Text className="text-white font-semibold text-sm">
                                                Share
                                            </Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ) : null}
                        </View>
                    </View>

                    {/* AUTHOR MANAGEMENT INFORMATION */}
                    <View className="gap-4 mt-5">

                        {/* STORIES */}
                        <View className="rounded-xl border border-gray-200 dark:border-gray-700 p-5 bg-white dark:bg-gray-900">
                            <View className="flex-row items-center gap-3 mb-2">
                                <View className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800">
                                    <MaterialCommunityIcons
                                        name="book-open-page-variant"
                                        size={21}
                                        color="#16a34a"
                                    />
                                </View>

                                <Text className="font-semibold text-gray-900 dark:text-white">
                                    Stories and Write-ups
                                </Text>
                            </View>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 leading-5">
                                Create and manage your author stories and write-ups.
                            </Text>

                            <TouchableOpacity
                                onPress={() =>
                                    setShowProfileModal(true)
                                }
                                className="mt-4 flex-row items-center gap-2"
                            >
                                <Text className="text-sm font-semibold text-green-700 dark:text-green-400">
                                    Manage Stories
                                </Text>

                                <Ionicons
                                    name="arrow-forward"
                                    size={15}
                                    color="#16a34a"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* PURCHASE CONTENT */}
                        <View className="rounded-xl border border-gray-200 dark:border-gray-700 p-5 bg-white dark:bg-gray-900">
                            <View className="flex-row items-center gap-3 mb-2">
                                <View className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800">
                                    <MaterialCommunityIcons
                                        name="shopping-outline"
                                        size={21}
                                        color="#d97706"
                                    />
                                </View>

                                <Text className="font-semibold text-gray-900 dark:text-white">
                                    Purchase Content
                                </Text>
                            </View>

                            <Text className="text-sm text-gray-500 dark:text-gray-400 leading-5">
                                Add and manage content that readers can purchase from your author profile.
                            </Text>

                            <TouchableOpacity
                                onPress={() =>
                                    setShowProfileModal(true)
                                }
                                className="mt-4 flex-row items-center gap-2"
                            >
                                <Text className="text-sm font-semibold text-green-700 dark:text-green-400">
                                    Manage Purchase Content
                                </Text>

                                <Ionicons
                                    name="arrow-forward"
                                    size={15}
                                    color="#16a34a"
                                />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </ScrollView>

            {/* AUTHOR PROFILE / CONTENT MODAL */}
            {showProfileModal && (
                <AuthorCreateProfileModal
                    profile={profile}
                    onClose={() => setShowProfileModal(false)}
                    onSaved={handleProfileSaved}
                />
            )}

            {/* GENERATE PUBLIC LINK MODAL */}
            <Modal
                visible={showLinkModal}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    if (!generatingLink) {
                        setShowLinkModal(false);
                    }
                }}
            >
                <View className="flex-1 bg-black/60 justify-center px-4">
                    <View className="w-full max-w-md self-center rounded-2xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 overflow-hidden">

                        {/* MODAL HEADER */}
                        <View className="flex-row items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700">
                            <View className="flex-row items-center gap-2">
                                <View className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800">
                                    <Ionicons
                                        name="sparkles-outline"
                                        size={20}
                                        color="#16a34a"
                                    />
                                </View>

                                <Text className="font-bold text-gray-900 dark:text-white">
                                    Generate Profile Link
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() =>
                                    setShowLinkModal(false)
                                }
                                disabled={generatingLink}
                                className="p-2 rounded-lg"
                            >
                                <Ionicons
                                    name="close"
                                    size={21}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>
                        </View>

                        {/* MODAL BODY */}
                        <View className="p-5">
                            <Text className="text-sm text-gray-600 dark:text-gray-300 leading-6">
                                Generate a permanent public link for your
                                author profile. You can share this link with
                                readers so they can visit your public author
                                page.
                            </Text>

                            <View className="mt-4 p-3 rounded-lg bg-gray-100 dark:bg-gray-800">
                                <Text className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                                    Your public profile address
                                </Text>

                                <Text className="text-sm font-medium text-gray-900 dark:text-white">
                                    /authors/{profile.username}
                                </Text>
                            </View>

                            <View className="flex-row items-center justify-end gap-2 mt-6">
                                <TouchableOpacity
                                    onPress={() =>
                                        setShowLinkModal(false)
                                    }
                                    disabled={generatingLink}
                                    className="px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600"
                                >
                                    <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                                        Cancel
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={handleGeneratePublicLink}
                                    disabled={generatingLink}
                                    className="flex-row items-center gap-2 px-4 py-3 rounded-lg bg-black dark:bg-green-600"
                                >
                                    {generatingLink ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#ffffff"
                                        />
                                    ) : (
                                        <Ionicons
                                            name="link-outline"
                                            size={17}
                                            color="#ffffff"
                                        />
                                    )}

                                    <Text className="text-white font-semibold">
                                        {generatingLink
                                            ? "Generating..."
                                            : "Generate Link"}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
