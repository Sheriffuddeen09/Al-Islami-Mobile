
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Image,
    ScrollView,
    Modal,
    ActivityIndicator,
    Pressable,
    StatusBar,
    Keyboard,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";

import api from "../Api/axios";

export default function SearchUser() {
    const navigation = useNavigation();

    const [searchOpen, setSearchOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [recentSearches, setRecentSearches] = useState([]);
    const [loading, setLoading] = useState(false);
    const [recentLoading, setRecentLoading] = useState(false);

    // Load recent searches
    const loadRecentSearches = async () => {
        try {
            setRecentLoading(true);

            const saved = await AsyncStorage.getItem("recentSearches");

            if (saved) {
                const parsed = JSON.parse(saved);

                setRecentSearches(
                    Array.isArray(parsed) ? parsed : []
                );
            } else {
                setRecentSearches([]);
            }
        } catch (error) {
            console.error("LOAD RECENT SEARCHES ERROR:", error);
        } finally {
            setRecentLoading(false);
        }
    };

    // Open search modal
    const openSearchModal = async () => {
        setQuery("");
        setResults([]);
        Keyboard.dismiss();

        setSearchOpen(true);

        await loadRecentSearches();
    };

    // Search users with debounce
    useEffect(() => {
        if (!searchOpen || !query.trim()) {
            setResults([]);
            setLoading(false);
            return;
        }

        let cancelled = false;

        const delay = setTimeout(async () => {
            try {
                setLoading(true);

                const res = await api.get(
                    `/api/search-users?q=${encodeURIComponent(query.trim())}`
                );

                if (!cancelled) {
                    setResults(res.data.users || []);
                }
            } catch (error) {
                if (!cancelled) {
                    console.error(
                        "USER SEARCH ERROR:",
                        error.response?.data || error
                    );

                    setResults([]);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }, 500);

        return () => {
            cancelled = true;
            clearTimeout(delay);
        };
    }, [query, searchOpen]);

    // Save recent search
    const handleRecentSearch = async (user) => {
        try {
            let updated = [
                user,
                ...recentSearches.filter(
                    item => item.id !== user.id
                ),
            ];

            updated = updated.slice(0, 10);

            setRecentSearches(updated);

            await AsyncStorage.setItem(
                "recentSearches",
                JSON.stringify(updated)
            );
        } catch (error) {
            console.error("SAVE RECENT SEARCH ERROR:", error);
        }
    };

    // Remove one recent search
    const removeRecent = async (id) => {
        try {
            const updated = recentSearches.filter(
                item => item.id !== id
            );

            setRecentSearches(updated);

            await AsyncStorage.setItem(
                "recentSearches",
                JSON.stringify(updated)
            );
        } catch (error) {
            console.error("REMOVE RECENT SEARCH ERROR:", error);
        }
    };

    // Clear all recent searches
    const clearAllRecent = async () => {
        try {
            setRecentSearches([]);

            await AsyncStorage.removeItem("recentSearches");
        } catch (error) {
            console.error("CLEAR RECENT SEARCHES ERROR:", error);
        }
    };

    // Open user profile
    const openUserProfile = async (user) => {
        await handleRecentSearch(user);

        Keyboard.dismiss();
        setSearchOpen(false);
        setQuery("");

        navigation.navigate("UserProfile", {
            userId: user.id,
        });
    };

    // User image
    const renderUserImage = (user, size = 48) => {
        const imageUrl = user?.image;

        return (
            <View
                style={{
                    width: size,
                    height: size,
                }}
                className="rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden items-center justify-center"
            >
                {imageUrl ? (
                    <Image
                        source={{ uri: imageUrl }}
                        className="w-full h-full"
                        resizeMode="cover"
                    />
                ) : (
                    <Text className="text-gray-600 dark:text-gray-300 font-bold text-lg">
                        {user?.name?.charAt(0)?.toUpperCase() || "?"}
                    </Text>
                )}
            </View>
        );
    };

    // User row
    const renderUser = (user, isRecent = false) => (
        <View
            key={user.id}
            className={`flex-row items-center justify-between ${
                isRecent
                    ? "px-3 py-3"
                    : "px-4 py-4 border-b border-gray-100 dark:border-gray-800"
            }`}
        >
            <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => openUserProfile(user)}
                className="flex-1 flex-row items-center"
            >
                {renderUserImage(user, isRecent ? 44 : 48)}

                <View className="ml-3 flex-1">
                    <Text
                        numberOfLines={1}
                        className="font-semibold text-black dark:text-white"
                    >
                        {user.name}
                    </Text>

                    <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {user.role}
                    </Text>
                </View>
            </TouchableOpacity>

            {isRecent && (
                <TouchableOpacity
                    onPress={() => removeRecent(user.id)}
                    className="p-2 ml-2"
                >
                    <Ionicons
                        name="close"
                        size={20}
                        color="#9ca3af"
                    />
                </TouchableOpacity>
            )}
        </View>
    );

    return (
        <>
            {/* SEARCH INPUT */}
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={openSearchModal}
                className="flex-row items-center bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-4 h-10"
            >
                <Ionicons
                    name="search"
                    size={19}
                    color="#9ca3af"
                />

                <Text className="text-gray-500 dark:text-gray-400 ml-2 text-sm">
                    Search
                </Text>
            </TouchableOpacity>

            {/* SEARCH MODAL */}
            <Modal
                visible={searchOpen}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setSearchOpen(false)}
            >
                <View className="flex-1 bg-white dark:bg-gray-950">

                    <StatusBar
                        barStyle="dark-content"
                        backgroundColor="#ffffff"
                    />

                    {/* HEADER */}
                    <View className="flex-row items-center px-4 py-3 border-b border-gray-200 dark:border-gray-800">

                        <TouchableOpacity
                            onPress={() => {
                                setSearchOpen(false);
                                Keyboard.dismiss();
                            }}
                            className="mr-3 p-1"
                        >
                            <Ionicons
                                name="arrow-back"
                                size={25}
                                color="#6b7280"
                            />
                        </TouchableOpacity>

                        <View className="flex-1 flex-row items-center bg-gray-100 dark:bg-gray-800 rounded-xl px-3">

                            <Ionicons
                                name="search"
                                size={20}
                                color="#9ca3af"
                            />

                            <TextInput
                                placeholder="Search users"
                                placeholderTextColor="#9ca3af"
                                value={query}
                                onChangeText={setQuery}
                                autoFocus
                                returnKeyType="search"
                                autoCorrect={false}
                                className="flex-1 px-3 py-3 text-black dark:text-white"
                            />

                            {query.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => {
                                        setQuery("");
                                        setResults([]);
                                    }}
                                >
                                    <Ionicons
                                        name="close-circle"
                                        size={20}
                                        color="#9ca3af"
                                    />
                                </TouchableOpacity>
                            )}

                        </View>

                    </View>

                    {/* CONTENT */}
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        className="flex-1"
                    >

                        {/* RECENT SEARCHES */}
                        {!query.trim() && recentSearches.length > 0 && (
                            <View className="p-4">

                                <View className="flex-row justify-between items-center mb-3">

                                    <Text className="font-bold text-black dark:text-white text-base">
                                        Recent Searches
                                    </Text>

                                    <TouchableOpacity
                                        onPress={clearAllRecent}
                                    >
                                        <Text className="text-blue-600 font-semibold text-sm">
                                            Clear All
                                        </Text>
                                    </TouchableOpacity>

                                </View>

                                {recentSearches.map(user =>
                                    renderUser(user, true)
                                )}

                            </View>
                        )}

                        {/* LOADING RECENT SEARCHES */}
                        {!query.trim() &&
                            recentLoading &&
                            recentSearches.length === 0 && (
                                <ActivityIndicator
                                    size="small"
                                    color="#2563eb"
                                    className="mt-6"
                                />
                            )}

                        {/* EMPTY RECENT SEARCHES */}
                        {!query.trim() &&
                            !recentLoading &&
                            recentSearches.length === 0 && (
                                <View className="items-center justify-center mt-16 px-6">

                                    <Ionicons
                                        name="time-outline"
                                        size={45}
                                        color="#9ca3af"
                                    />

                                    <Text className="text-gray-500 dark:text-gray-400 mt-3 text-center">
                                        Your recent searches will appear here.
                                    </Text>

                                </View>
                            )}

                        {/* SEARCH RESULTS */}
                        {query.trim().length > 0 && (
                            <View>

                                {loading && (
                                    <View className="items-center justify-center py-10">

                                        <ActivityIndicator
                                            size="large"
                                            color="#2563eb"
                                        />

                                        <Text className="text-gray-500 mt-3">
                                            Searching...
                                        </Text>

                                    </View>
                                )}

                                {!loading &&
                                    results.length === 0 && (
                                        <View className="items-center justify-center mt-16 px-6">

                                            <Ionicons
                                                name="people-outline"
                                                size={45}
                                                color="#9ca3af"
                                            />

                                            <Text className="text-gray-500 dark:text-gray-400 mt-3 text-center">
                                                No users found
                                            </Text>

                                        </View>
                                    )}

                                {!loading &&
                                    results.map(user =>
                                        renderUser(user, false)
                                    )}

                            </View>
                        )}

                    </ScrollView>

                </View>
            </Modal>
        </>
    );
}
