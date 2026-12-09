
import React, { useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import api from "../Api/axios";

import dua_success from "./image/dua_success.png";
import success from "./image/path_islam.png";
import dua from "./image/dua.png";
import knowledge from "./image/dua_beneficial.png";

import ImageSlider from "./ImageSlider";
import TextSlider from "./TextSlider";
import Notification from "../notification/Notification";

const texts = [
    {
        id: 1,
        title: "O Allah benefit me with what you taught me, and teach me that which will benefit me, and grant me knowledge which will benefit me",
    },
    {
        id: 2,
        title: "O Allah, I ask you for beneficiary knowledge, goodly provision and acceptable deeds",
    },
    {
        id: 3,
        title: "My Lord, truly I am in need of whatever good you bestow upon me",
    },
    {
        id: 4,
        title: "My Lord, Increase me in Knowledge",
    },
];

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const [notify, setNotify] = useState({
        message: "",
        type: "",
    });

    // -----------------------------------
    // NOTIFICATION
    // -----------------------------------

    const showNotification = (message, type = "success") => {
        setNotify({ message, type });
    };

    const clearNotification = () => {
        setNotify({
            message: "",
            type: "",
        });
    };

    // -----------------------------------
    // CLEAR ERROR
    // -----------------------------------

    const clearError = (field) => {
        setErrors((prev) => ({
            ...prev,
            [field]: "",
        }));
    };

    // -----------------------------------
    // EMAIL VALIDATION
    // -----------------------------------

    const handleSubmit = async () => {
        if (isLoading) return;

        // Local validation
        if (!email.trim()) {
            showNotification("Email is required", "error");
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email.trim())) {
            showNotification(
                "Enter a valid email address",
                "error"
            );
            return;
        }

        setIsLoading(true);

        try {
            const res = await api.post(
                "/api/forgot-password",
                {
                    email: email.trim(),
                }
            );

            showNotification(
                res.data?.message ||
                "Reset link delivered to your email",
                "success"
            );

            setEmail("");
            setErrors({});

        } catch (err) {
            console.log(
                "Forgot password error:",
                err.response?.data || err
            );

            const res = err.response;

            // Backend validation error
            if (res?.status === 422 && res.data?.errors) {
                const firstError = Object.values(
                    res.data.errors
                )[0]?.[0];

                showNotification(
                    firstError || "Please check your email.",
                    "error"
                );

                return;
            }

            // Server error
            if (res?.status === 500 && res.data?.message) {
                showNotification(
                    res.data.message,
                    "error"
                );

                return;
            }

            // Other errors
            showNotification(
                res?.data?.message ||
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {
            setIsLoading(false);
        }
    };

    // -----------------------------------
    // UI
    // -----------------------------------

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

                {/* TEXT SLIDER */}
                <View className="mx-5 mt-6 rounded-2xl shadow-xl overflow-hidden bg-white">
                    <TextSlider texts={texts} />
                </View>

                {/* MAIN CONTENT */}
                <View className="flex-1 justify-center mt-8 px-5">

                    {/* FORM */}
                    <View className="w-full bg-white p-6 border border-blue-200 rounded-2xl shadow-xl">

                        {/* TITLE */}
                        <Text className="text-2xl text-gray-800 text-center font-bold my-5">
                            Forgot Password
                        </Text>

                        <Text className="text-sm text-gray-500 text-center mb-6 leading-6">
                            Enter your email address and we will send you a link to reset your password.
                        </Text>

                        {/* EMAIL INPUT */}
                        <Text className="text-gray-700 font-semibold mb-2">
                            Email Address
                        </Text>

                        <TextInput
                            value={email}
                            onChangeText={(value) => {
                                setEmail(value);
                                clearError("email");
                            }}
                            placeholder="Enter your email"
                            placeholderTextColor="#9CA3AF"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            editable={!isLoading}
                            returnKeyType="send"
                            onSubmitEditing={handleSubmit}
                            className="border border-blue-400 text-gray-900 p-4 w-full rounded-xl bg-white"
                        />

                        {/* EMAIL ERROR */}
                        {errors.email ? (
                            <Text className="text-red-600 text-xs mt-2">
                                {errors.email}
                            </Text>
                        ) : null}

                        {/* SUBMIT BUTTON */}
                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={isLoading}
                            activeOpacity={0.8}
                            className={`w-full mt-6 py-4 rounded-xl items-center justify-center ${
                                isLoading
                                    ? "bg-blue-600/50"
                                    : "bg-blue-600"
                            }`}
                        >
                            {isLoading ? (
                                <View className="flex-row items-center gap-2">
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-bold text-sm">
                                        Sending...
                                    </Text>
                                </View>
                            ) : (
                                <Text className="text-white font-bold text-base">
                                    Send Reset Link
                                </Text>
                            )}
                        </TouchableOpacity>

                    </View>

                    {/* IMAGE SLIDER */}
                    <View className="mt-8 rounded-2xl overflow-hidden shadow-2xl">
                        <ImageSlider
                            images={[
                                success,
                                knowledge,
                                dua,
                                dua_success,
                            ]}
                        />
                    </View>

                </View>

            </ScrollView>

            {/* NOTIFICATION */}
            <Notification
                message={notify.message}
                type={notify.type}
                onClose={clearNotification}
            />

        </KeyboardAvoidingView>
    );
}
