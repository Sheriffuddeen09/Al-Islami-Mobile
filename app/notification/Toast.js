
import React, { useEffect, useRef } from "react";
import {
    View,
    Text,
    Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const Toast = ({ message, show }) => {
    const translateY = useRef(new Animated.Value(-20)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, {
                toValue: show ? 1 : 0,
                duration: 300,
                useNativeDriver: true,
            }),
            Animated.timing(translateY, {
                toValue: show ? 0 : -20,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start();
    }, [show, opacity, translateY]);

    if (!message && !show) return null;

    return (
        <Animated.View
            pointerEvents="none"
            style={{
                position: "absolute",
                top: 20,
                left: 16,
                right: 16,
                zIndex: 10000,
                elevation: 10000,
                opacity,
                transform: [{ translateY }],
            }}
        >
            <View className="bg-black flex-row items-center gap-2 px-4 py-3 rounded-lg shadow-lg">
                <Ionicons
                    name="close-circle"
                    size={21}
                    color="#ffffff"
                />

                <Text className="flex-1 text-white text-sm font-medium">
                    {message}
                </Text>
            </View>
        </Animated.View>
    );
};

export default Toast;
