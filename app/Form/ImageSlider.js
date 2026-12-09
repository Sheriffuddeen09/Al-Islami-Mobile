
import React, { useEffect, useRef, useState } from "react";

import {
    View,
    Image,
    Text,
    TouchableOpacity,
    Animated,
    useWindowDimensions,
} from "react-native";

export default function ImageSlider({ images = [] }) {
    const [index, setIndex] = useState(0);

    const { width } = useWindowDimensions();

    const translateX = useRef(new Animated.Value(0)).current;

    const total = images.length;

    // --------------------------------
    // SLIDE ANIMATION
    // --------------------------------

    useEffect(() => {
        if (!total) return;

        Animated.timing(translateX, {
            toValue: -index * width,
            duration: 700,
            useNativeDriver: true,
        }).start();
    }, [index, width, translateX, total]);

    // --------------------------------
    // AUTOMATIC SLIDING
    // --------------------------------

    useEffect(() => {
        if (total <= 1) return;

        const autoSlide = setInterval(() => {
            setIndex((prev) => (prev + 1) % total);
        }, 3000);

        return () => clearInterval(autoSlide);
    }, [total]);

    // --------------------------------
    // EMPTY STATE
    // --------------------------------

    if (!total) return null;

    // --------------------------------
    // UI
    // --------------------------------

    return (
        <View className="w-full h-[500px] rounded-2xl shadow-2xl overflow-hidden">

            {/* SLIDES */}
            <Animated.View
                className="flex-row h-full"
                style={{
                    width: width * total,
                    transform: [{ translateX }],
                }}
            >
                {images.map((img, i) => (
                    <View
                        key={i}
                        style={{ width }}
                        className="h-full"
                    >
                        <Image
                            source={
                                typeof img === "string"
                                    ? { uri: img }
                                    : img
                            }
                            resizeMode="cover"
                            className="w-full h-full"
                        />
                    </View>
                ))}
            </Animated.View>

            {/* DOTS */}
            <View className="absolute bottom-4 left-0 right-0 flex-row justify-center items-center gap-2">
                {images.map((_, i) => (
                    <TouchableOpacity
                        key={i}
                        onPress={() => setIndex(i)}
                        activeOpacity={0.7}
                        className={`h-3 rounded-full ${
                            i === index
                                ? "bg-blue-600 w-6"
                                : "bg-black/60 w-3"
                        }`}
                    />
                ))}
            </View>

            {/* COUNTER */}
            <View className="absolute top-4 right-4 bg-black/70 px-3 py-2 rounded-full">
                <Text className="text-white text-sm font-semibold">
                    {index + 1} / {total}
                </Text>
            </View>

        </View>
    );
}
