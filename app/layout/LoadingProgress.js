
import React, { useEffect, useState } from "react";
import {
    View,
    Text,
} from "react-native";

export default function LoadingProgress() {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress((previous) => {
                if (previous >= 95) {
                    clearInterval(interval);
                    return 95;
                }

                return Math.min(previous + 2, 95);
            });
        }, 100);

        return () => clearInterval(interval);
    }, []);

    return (
        <View className="flex-1 min-h-screen items-center justify-center bg-white dark:bg-black px-4">

            <View className="w-44 items-center">

                {/* DIAMOND */}
                <View className="items-center justify-center mb-3">

                    <View className="w-16 h-16 items-center justify-center">

                        <Text
                            className="text-blue-500 text-6xl"
                            style={{
                                transform: [{ rotate: "45deg" }],
                            }}
                        >
                            ◆
                        </Text>

                    </View>

                </View>

                {/* APP NAME */}
                <View className="items-center mb-3">

                    <Text
                        className="text-4xl font-bold italic text-gray-900 dark:text-white"
                        style={{
                            fontFamily: "serif",
                        }}
                    >
                        An-Nuvia
                    </Text>

                </View>

                {/* PROGRESS BAR */}
                <View className="w-full h-2 rounded-full bg-blue-100 dark:bg-blue-950 border border-blue-400/40 overflow-hidden">

                    <View
                        className="h-full rounded-full bg-blue-500"
                        style={{
                            width: `${progress}%`,
                        }}
                    />

                </View>

            </View>

        </View>
    );
}
