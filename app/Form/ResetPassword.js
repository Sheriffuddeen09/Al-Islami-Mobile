
import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from "react-native";

import { useRouter, useLocalSearchParams } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";

import api from "../Api/axios";

const texts = [
    "O Allah benefit me with what you taught me, and teach me that which will benefit me, and grant me knowledge which will benefit me",
    "O Allah, I ask you for beneficiary knowledge, goodly provision and acceptable deeds",
    "My Lord, truly I am in need of whatever good you bestow upon me",
    "My Lord, Increase me in Knowledge",
];

export default function ResetPassword() {
    const router = useRouter();

    const { token, email } = useLocalSearchParams();

    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [msg, setMsg] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const [passwordError, setPasswordError] = useState("");
    const [confirmError, setConfirmError] = useState("");

    const [textIndex, setTextIndex] = useState(0);

    // Rotate Islamic reminders
    useEffect(() => {
        const timer = setInterval(() => {
            setTextIndex((previous) => (previous + 1) % texts.length);
        }, 5000);

        return () => clearInterval(timer);
    }, []);

    // -----------------------------------
    // PASSWORD VALIDATION
    // -----------------------------------

    const handlePasswordChange = (value) => {
        setPassword(value);

        if (value.length < 8) {
            setPasswordError(
                "Password must be at least 8 characters"
            );
        } else {
            setPasswordError("");
        }

        if (confirm && value !== confirm) {
            setConfirmError("Passwords do not match");
        } else {
            setConfirmError("");
        }
    };

    const handleConfirmChange = (value) => {
        setConfirm(value);

        if (value !== password) {
            setConfirmError("Passwords do not match");
        } else {
            setConfirmError("");
        }
    };

    const isDisabled =
        !password ||
        !confirm ||
        !!passwordError ||
        !!confirmError ||
        !token ||
        !email;

    // -----------------------------------
    // RESET PASSWORD
    // -----------------------------------

    const handleReset = async () => {
        if (isDisabled || isLoading) return;

        setIsLoading(true);
        setMsg("");

        try {
            const res = await api.post("/api/reset-password", {
                token,
                email,
                password,
                password_confirmation: confirm,
            });

            const successMessage =
                res.data.message || "Password reset successfully.";

            setMsg(successMessage);

            Alert.alert(
                "Password Reset",
                successMessage,
                [
                    {
                        text: "Login",
                        onPress: () => router.replace("/login"),
                    },
                ]
            );

        } catch (err) {
            console.error(
                "Password reset failed:",
                err.response?.data || err
            );

            const errorMessage =
                err.response?.data?.message ||
                "Password reset failed. Please try again.";

            setMsg(errorMessage);

            Alert.alert(
                "Reset Failed",
                errorMessage
            );

        } finally {
            setIsLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            className="flex-1 bg-gray-50"
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingBottom: 40,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {/* ISLAMIC REMINDER */}
                <View className="mx-5 mt-7 p-5 bg-blue-900 rounded-2xl shadow-lg">
                    <Text className="text-white text-center text-base leading-7 font-medium">
                        {texts[textIndex]}
                    </Text>

                    <View className="flex-row justify-center gap-2 mt-4">
                        {texts.map((_, index) => (
                            <View
                                key={index}
                                className={`h-2 rounded-full ${
                                    textIndex === index
                                        ? "w-6 bg-white"
                                        : "w-2 bg-blue-300"
                                }`}
                            />
                        ))}
                    </View>
                </View>

                {/* RESET PASSWORD FORM */}
                <View className="flex-1 justify-center px-5 mt-8">
                    <View className="w-full bg-white border border-blue-200 rounded-2xl p-6 shadow-xl">

                        <Text className="text-2xl font-bold text-gray-800 text-center mb-3">
                            Reset Password
                        </Text>

                        <Text className="text-gray-500 text-center mb-7">
                            Create a new password for your account.
                        </Text>

                        {/* EMAIL */}
                        <View className="mb-5">
                            <Text className="text-gray-700 font-semibold mb-2">
                                Email Address
                            </Text>

                            <View className="border border-gray-200 rounded-xl bg-gray-100 px-3 py-3">
                                <Text
                                    className="text-gray-600"
                                    numberOfLines={1}
                                >
                                    {email || "Email not provided"}
                                </Text>
                            </View>
                        </View>

                        {/* NEW PASSWORD */}
                        <View className="mb-2">
                            <Text className="text-gray-700 font-semibold mb-2">
                                New Password
                            </Text>

                            <View className="flex-row items-center border border-blue-300 rounded-xl px-3 bg-white">
                                <TextInput
                                    value={password}
                                    onChangeText={handlePasswordChange}
                                    placeholder="Enter new password"
                                    placeholderTextColor="#9CA3AF"
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                    className="flex-1 py-3 text-black text-base"
                                />

                                <TouchableOpacity
                                    onPress={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="p-2"
                                >
                                    {showPassword ? (
                                        <EyeOff
                                            size={21}
                                            color="#6B7280"
                                        />
                                    ) : (
                                        <Eye
                                            size={21}
                                            color="#6B7280"
                                        />
                                    )}
                                </TouchableOpacity>
                            </View>

                            {passwordError ? (
                                <Text className="text-red-500 text-xs mt-2">
                                    {passwordError}
                                </Text>
                            ) : null}
                        </View>

                        {/* CONFIRM PASSWORD */}
                        <View className="mt-5">
                            <Text className="text-gray-700 font-semibold mb-2">
                                Confirm Password
                            </Text>

                            <View className="flex-row items-center border border-blue-300 rounded-xl px-3 bg-white">
                                <TextInput
                                    value={confirm}
                                    onChangeText={handleConfirmChange}
                                    placeholder="Confirm new password"
                                    placeholderTextColor="#9CA3AF"
                                    secureTextEntry={!showConfirmPassword}
                                    autoCapitalize="none"
                                    className="flex-1 py-3 text-black text-base"
                                />

                                <TouchableOpacity
                                    onPress={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                    className="p-2"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff
                                            size={21}
                                            color="#6B7280"
                                        />
                                    ) : (
                                        <Eye
                                            size={21}
                                            color="#6B7280"
                                        />
                                    )}
                                </TouchableOpacity>
                            </View>

                            {confirmError ? (
                                <Text className="text-red-500 text-xs mt-2">
                                    {confirmError}
                                </Text>
                            ) : null}
                        </View>

                        {/* SERVER MESSAGE */}
                        {msg ? (
                            <Text className="text-center text-sm text-gray-700 mt-4">
                                {msg}
                            </Text>
                        ) : null}

                        {/* RESET BUTTON */}
                        <TouchableOpacity
                            onPress={handleReset}
                            disabled={isDisabled || isLoading}
                            activeOpacity={0.8}
                            className={`w-full mt-7 py-4 rounded-xl items-center justify-center ${
                                isDisabled || isLoading
                                    ? "bg-green-600/60"
                                    : "bg-green-600"
                            }`}
                        >
                            {isLoading ? (
                                <View className="flex-row items-center gap-2">
                                    <ActivityIndicator color="#FFFFFF" />

                                    <Text className="text-white font-bold">
                                        Resetting...
                                    </Text>
                                </View>
                            ) : (
                                <Text className="text-white font-bold text-base">
                                    Reset Password
                                </Text>
                            )}
                        </TouchableOpacity>

                        {/* BACK TO LOGIN */}
                        <TouchableOpacity
                            onPress={() => router.replace("/login")}
                            className="mt-6"
                        >
                            <Text className="text-center text-blue-700 font-semibold">
                                Back to Login
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}
