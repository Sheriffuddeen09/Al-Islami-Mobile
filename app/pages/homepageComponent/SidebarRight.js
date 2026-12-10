
import React, { useState, useMemo } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Linking,
    Alert,
} from "react-native";

import { quranList } from "./QuranData";
import { Ionicons } from "@expo/vector-icons";

export default function SidebarRight() {
    const [showMoreMale, setShowMoreMale] = useState(false);
    const [showMoreFemale, setShowMoreFemale] = useState(false);

    const males = useMemo(
        () => quranList.filter((item) => item.gender === "male"),
        []
    );

    const females = useMemo(
        () => quranList.filter((item) => item.gender === "female"),
        []
    );

    const visibleMales = showMoreMale
        ? males
        : males.slice(0, 5);

    const visibleFemales = showMoreFemale
        ? females
        : females.slice(0, 5);

    const openRecitation = async (url) => {
        if (!url) return;

        try {
            await Linking.openURL(url);
        } catch (error) {
            Alert.alert(
                "Unable to open link",
                "Please try again later."
            );
        }
    };

    const ReciterItem = ({ item }) => (
        <TouchableOpacity
            onPress={() => openRecitation(item.link)}
            activeOpacity={0.7}
            className="flex-row items-center gap-3 p-2 rounded-xl mb-1"
        >
            <View
                className={`w-9 h-9 items-center justify-center rounded-full ${
                    item.background || "bg-blue-600"
                }`}
            >
                <Text className="text-white text-base font-bold">
                    {item.image}
                </Text>
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm text-gray-800 dark:text-gray-100"
                >
                    {item.name}
                </Text>

                {!!item.link && (
                    <Text className="text-xs text-green-600 dark:text-green-400 mt-1">
                        Listen / Download
                    </Text>
                )}
            </View>

            {!!item.link && (
                <Ionicons
                    name="open-outline"
                    size={16}
                    color="#16a34a"
                />
            )}
        </TouchableOpacity>
    );

    return (
        <ScrollView
            className="flex-1 bg-white dark:bg-gray-950"
            contentContainerStyle={{
                paddingHorizontal: 14,
                paddingTop: 16,
                paddingBottom: 30,
            }}
            showsVerticalScrollIndicator={false}
        >
            {/* MALE QURAN RECITATION */}
            <View className="mb-7">

                <TouchableOpacity
                    onPress={() =>
                        openRecitation(
                            "https://qurancentral.com/audio/search"
                        )
                    }
                    activeOpacity={0.7}
                    className="flex-row items-center justify-between p-2 mb-3"
                >
                    <Text className="flex-1 text-sm text-gray-800 dark:text-gray-100">
                        Search More Male Quran Recitation
                    </Text>

                    <Ionicons
                        name="open-outline"
                        size={16}
                        color="#16a34a"
                    />
                </TouchableOpacity>

                {visibleMales.map((item) => (
                    <ReciterItem
                        key={`male-${item.id}`}
                        item={item}
                    />
                ))}

                {males.length > 5 && (
                    <TouchableOpacity
                        onPress={() =>
                            setShowMoreMale((prev) => !prev)
                        }
                        className="mt-3 py-2"
                    >
                        <Text className="text-xs font-semibold text-blue-600">
                            {showMoreMale ? "See Less" : "See More"}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* FEMALE QURAN RECITATION */}
            <View>
                <Text className="text-xs font-bold uppercase text-gray-800 dark:text-gray-100 mb-3 pb-2 border-b border-green-700">
                    Female Quran Recitation
                </Text>

                {visibleFemales.map((item) => (
                    <ReciterItem
                        key={`female-${item.id}`}
                        item={item}
                    />
                ))}

                {females.length > 5 && (
                    <TouchableOpacity
                        onPress={() =>
                            setShowMoreFemale((prev) => !prev)
                        }
                        className="my-3 py-2"
                    >
                        <Text className="text-xs font-semibold text-blue-600">
                            {showMoreFemale ? "See Less" : "See More"}
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </ScrollView>
    );
}
