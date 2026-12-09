
import { useEffect } from "react";
import {
    View,
    Text,
    TouchableOpacity,
} from "react-native";

import { useRouter } from "expo-router";
import { AlertTriangle } from "lucide-react-native";

export default function AssignmentBlocked() {
    const router = useRouter();

    // =====================================
    // REDIRECT AFTER 6 SECONDS
    // =====================================

    useEffect(() => {
        const timer = setTimeout(() => {
            router.replace("/student/dashboard");
        }, 6000);

        return () => clearTimeout(timer);
    }, [router]);

    // =====================================
    // MAIN UI
    // =====================================

    return (
        <View className="flex-1 bg-gray-100 items-center justify-center px-5">

            <View className="bg-white p-6 rounded-2xl shadow-md w-full max-w-md items-center">

                {/* WARNING ICON */}

                <View className="mb-4">
                    <AlertTriangle
                        size={56}
                        color="#ef4444"
                        strokeWidth={2}
                    />
                </View>

                {/* TITLE */}

                <Text className="text-xl font-bold text-red-600 text-center">
                    Assignment Blocked
                </Text>

                {/* MESSAGE */}

                <Text className="mt-3 text-gray-600 text-center leading-6">
                    Sorry, this Assignment link has been blocked.

                    {"\n\n"}

                    Please contact your teacher to unblock it or reshare another link.
                </Text>

                {/* DASHBOARD BUTTON */}

                <View className="mt-6 w-full">

                    <TouchableOpacity
                        onPress={() =>
                            router.replace("/student/dashboard")
                        }
                        activeOpacity={0.8}
                        className="w-full bg-blue-600 py-3 rounded-lg items-center justify-center"
                    >
                        <Text className="text-white font-semibold text-base">
                            Go to Dashboard
                        </Text>
                    </TouchableOpacity>

                </View>

                {/* REDIRECT NOTICE */}

                <Text className="text-gray-400 text-xs mt-4 text-center">
                    You will be redirected to your dashboard shortly.
                </Text>

            </View>

        </View>
    );
}
