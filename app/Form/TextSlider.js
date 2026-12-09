
import React, { useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    Animated,
    useWindowDimensions,
} from "react-native";

export default function TextSlider({ texts = [] }) {
    const [index, setIndex] = useState(0);

    const { width } = useWindowDimensions();

    const translateX = useRef(new Animated.Value(0)).current;

    const total = texts.length;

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
        <View className="h-[140px] px-2 py-4 overflow-hidden">

            {/* SLIDES */}
            <Animated.View
                className="flex-row h-full"
                style={{
                    width: width * total,
                    transform: [{ translateX }],
                }}
            >
                {texts.map((text, i) => (
                    <View
                        key={text.id ?? i}
                        style={{ width }}
                        className="h-full items-center justify-center px-3"
                    >
                        <Text className="text-sm font-bold text-center text-gray-800 leading-6">
                            {text.title ?? text}
                        </Text>
                    </View>
                ))}
            </Animated.View>

            {/* DOTS */}
            <View className="absolute bottom-2 left-0 right-0 flex-row justify-center items-center gap-2">
                {texts.map((_, i) => (
                    <TouchableOpacity
                        key={i}
                        onPress={() => setIndex(i)}
                        activeOpacity={0.7}
                        className={`h-3 rounded-full ${
                            i === index
                                ? "bg-blue-600 w-6"
                                : "bg-gray-300 w-3"
                        }`}
                    />
                ))}
            </View>

        </View>
    );
}
