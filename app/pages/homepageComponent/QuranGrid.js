
import React, { useMemo } from "react";
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Linking,
    Alert,
} from "react-native";

import { quranList } from "./QuranData";

const QuranGrid = () => {
    const males = useMemo(
        () => quranList.filter((q) => q.gender === "male"),
        []
    );

    const females = useMemo(
        () => quranList.filter((q) => q.gender === "female"),
        []
    );

    const openLink = async (url) => {
        try {
            const supported = await Linking.canOpenURL(url);

            if (supported) {
                await Linking.openURL(url);
            } else {
                Alert.alert("Error", "Unable to open this link.");
            }
        } catch (error) {
            Alert.alert("Error", "Could not open the link.");
        }
    };

    const ReciterCard = ({ reciter, female = false }) => (
        <View className="w-[48%] rounded-2xl bg-white p-4 mb-4 shadow-md border border-gray-100 items-center">
            <View
                className={`w-16 h-16 rounded-full items-center justify-center ${
                    female ? "bg-pink-600" : "bg-blue-600"
                }`}
            >
                <Text className="text-white text-2xl font-bold">
                    {reciter.image}
                </Text>
            </View>

            <Text className="mt-3 mb-2 font-semibold text-black text-center">
                {reciter.name}
            </Text>

            {reciter.link && (
                <TouchableOpacity
                    onPress={() => openLink(reciter.link)}
                    activeOpacity={0.8}
                    className="mt-2 bg-gray-800 rounded-lg px-3 py-2"
                >
                    <Text className="text-white text-xs font-semibold">
                        Listen / Download
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );

    return (
        <ScrollView
            className="flex-1 bg-gray-50"
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 24, paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
        >
            {/* SEARCH MORE */}
            <View className="flex-row items-center justify-between gap-2 border-b-2 border-blue-600 pb-3 mb-5">
                <TouchableOpacity
                    onPress={() =>
                        openLink("https://qurancentral.com/audio/search")
                    }
                >
                    <Text className="text-blue-700 text-sm font-semibold">
                        Search More Quran Recitation
                    </Text>
                </TouchableOpacity>

                <Text className="text-black text-lg font-bold">
                    Male
                </Text>
            </View>

            {/* MALE RECITERS */}
            <View className="flex-row flex-wrap justify-between mb-8">
                {males.map((reciter) => (
                    <ReciterCard
                        key={`male-${reciter.id}`}
                        reciter={reciter}
                    />
                ))}
            </View>

            {/* FEMALE SECTION */}
            <View className="border-b-2 border-pink-600 pb-3 mb-5">
                <Text className="text-2xl font-bold text-black">
                    Female Reciters
                </Text>
            </View>

            {/* FEMALE RECITERS */}
            <View className="flex-row flex-wrap justify-between">
                {females.map((reciter) => (
                    <ReciterCard
                        key={`female-${reciter.id}`}
                        reciter={reciter}
                        female
                    />
                ))}
            </View>
        </ScrollView>
    );
};

export default QuranGrid;
