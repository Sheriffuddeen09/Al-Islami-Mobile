
import React, { useState, useEffect } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Modal,
    StatusBar,
} from "react-native";

import {
    Home,
    KeyRound,
    Menu,
    X,
    Eye,
    EyeOff,
    ArrowLeft,
} from "lucide-react-native";

import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import api from "../Api/axios";

// Images
const dua_success = require("./image/dua_success.png");
const success = require("./image/path_islam.png");
const dua = require("./image/dua.png");
const knowledge = require("./image/dua_beneficial.png");
const logos = require("./image/favicon.png");

// Islamic quotes
const texts = [
    {
        id: 1,
        title: "O Allah benefit me with what you taught me, and teach me that which will benefit me, and grant me knowledge which will benefit me",
    },
    {
        id: 2,
        title: "O Allah, I ask you for beneficial knowledge, goodly provision and acceptable deeds",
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

export default function LoginPage() {

    const router = useRouter();

    const [menuOpen, setMenuOpen] = useState(false);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [remember, setRemember] = useState(false);
    const [errors, setErrors] = useState({});

    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [passkeyLoading, setPasskeyLoading] = useState(false);

    const [notify, setNotify] = useState({
        message: "",
        type: "",
    });

    const [quoteIndex, setQuoteIndex] = useState(0);
    const [imageIndex, setImageIndex] = useState(0);

    // --------------------------------
    // Notification
    // --------------------------------

    const showNotification = (message, type = "success") => {

        setNotify({ message, type });

    };

    useEffect(() => {

        if (!notify.message) return;

        const timer = setTimeout(() => {
            setNotify({ message: "", type: "" });
        }, 5000);

        return () => clearTimeout(timer);

    }, [notify]);

    // --------------------------------
    // Clear field errors
    // --------------------------------

    const clearError = (field) => {

        setErrors(prev => ({
            ...prev,
            [field]: "",
        }));

    };

    // --------------------------------
    // Navigation
    // --------------------------------

    const navigateTo = (path) => {

        setMenuOpen(false);
        router.push(path);

    };

    // --------------------------------
    // Login
    // --------------------------------

    const loginUser = async () => {

        if (loading) return;

        setLoading(true);

        if (!email.trim()) {

            showNotification("Email is required", "error");
            setLoading(false);
            return;

        }

        if (!email.includes("@")) {

            showNotification("Enter a valid email address", "error");
            setLoading(false);
            return;

        }

        if (!password) {

            showNotification("Password is required", "error");
            setLoading(false);
            return;

        }

        if (password.length < 6) {

            showNotification(
                "Password must be at least 6 characters",
                "error"
            );

            setLoading(false);
            return;

        }

        try {

            // Mobile API authentication does not need
            // the browser Sanctum CSRF cookie.

            const res = await api.post("/api/login", {
                email: email.trim(),
                password,
                remember_me: remember,
            });

            // Two-step verification

            if (res.data.requires_two_step) {

                router.push({
                    pathname: "/verify-two-step",
                    params: {
                        user_id: String(res.data.user_id),
                    },
                });

                return;

            }

            // Normal login

            if (res.data.status) {

                if (res.data.token) {

                    await AsyncStorage.setItem(
                        "token",
                        res.data.token
                    );

                }

                const redirect = res.data.redirect;

                // Map backend redirects to Expo routes
                // if your backend returns web URLs.

                if (redirect) {

                    const route = redirect.startsWith("/")
                        ? redirect
                        : "/";

                    router.replace(route);

                } else {

                    router.replace("/");

                }

                return;

            }

            showNotification(
                res.data.message || "Login failed",
                "error"
            );

        } catch (err) {

            const res = err.response;

            if (
                res?.status === 422 &&
                res.data?.errors
            ) {

                const firstError =
                    Object.values(res.data.errors)[0]?.[0];

                showNotification(
                    firstError || "Please check your details",
                    "error"
                );

                return;

            }

            if (res?.data?.message) {

                showNotification(
                    res.data.message,
                    "error"
                );

                return;

            }

            showNotification(
                "Something went wrong. Please try again.",
                "error"
            );

        } finally {

            setLoading(false);

        }

    };

    // --------------------------------
    // Passkey login
    // --------------------------------

    const handlePasskeyLogin = async () => {

        if (passkeyLoading) return;

        setPasskeyLoading(true);

        try {

            // navigator.credentials.get() is browser-only.
            // Native Expo passkey authentication must be
            // integrated using a compatible native module.

            showNotification(
                "Native passkey authentication has not been configured yet.",
                "error"
            );

        } catch (err) {

            console.log(err);

            showNotification(
                "Passkey login failed",
                "error"
            );

        } finally {

            setPasskeyLoading(false);

        }

    };

    // --------------------------------
    // Quotes slider
    // --------------------------------

    const handleQuoteScroll = (event) => {

        const width = event.nativeEvent.layoutMeasurement.width;

        const offset = event.nativeEvent.contentOffset.x;

        if (width > 0) {
            setQuoteIndex(Math.round(offset / width));
        }

    };

    // --------------------------------
    // Images slider
    // --------------------------------

    const images = [
        success,
        knowledge,
        dua,
        dua_success,
    ];

    const handleImageScroll = (event) => {

        const width = event.nativeEvent.layoutMeasurement.width;

        const offset = event.nativeEvent.contentOffset.x;

        if (width > 0) {
            setImageIndex(Math.round(offset / width));
        }

    };

    // --------------------------------
    // Notification UI
    // --------------------------------

    const NotificationView = () => {

        if (!notify.message) return null;

        return (

            <View
                className={`absolute top-16 left-4 right-4 z-[100] p-4 rounded-xl flex-row items-center justify-between ${
                    notify.type === "error"
                        ? "bg-red-600"
                        : "bg-green-600"
                }`}
            >

                <Text className="text-white font-semibold text-sm flex-1 mr-3">
                    {notify.message}
                </Text>

                <TouchableOpacity
                    onPress={() =>
                        setNotify({
                            message: "",
                            type: "",
                        })
                    }
                >
                    <X size={20} color="#ffffff" />
                </TouchableOpacity>

            </View>

        );

    };

    return (

        <View className="flex-1 bg-white">

            <StatusBar
                backgroundColor="#ffffff"
                barStyle="dark-content"
            />

            {/* HEADER */}

            <View className="h-16 flex-row items-center justify-between px-4 border-b border-gray-200 shadow-sm">

                {/* Homepage */}

                <TouchableOpacity
                    onPress={() => router.replace("/")}
                    className="flex-row items-center gap-1"
                >

                    <ArrowLeft size={18} color="#1d4ed8" />

                    <Text className="text-blue-700 font-bold text-xs">
                        Homepage
                    </Text>

                </TouchableOpacity>

                {/* Logo */}

                <View className="flex-row items-center gap-1">

                    <Home size={21} color="#1e40af" />

                    <Image
                        source={logos}
                        className="w-7 h-7"
                        resizeMode="contain"
                    />

                    <Text className="text-gray-900 font-bold text-lg">
                        Al-Islami
                    </Text>

                </View>

                {/* Menu */}

                <TouchableOpacity
                    onPress={() => setMenuOpen(true)}
                    className="p-2"
                >

                    <Menu size={27} color="#1f2937" />

                </TouchableOpacity>

            </View>

            {/* MENU MODAL */}

            <Modal
                visible={menuOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setMenuOpen(false)}
            >

                <View className="flex-1 bg-black/50 justify-center items-center px-8">

                    <View className="w-full bg-white rounded-2xl p-6 gap-6 shadow-2xl">

                        <TouchableOpacity
                            onPress={() => setMenuOpen(false)}
                            className="items-end"
                        >

                            <X size={27} color="#1f2937" />

                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigateTo("/")}
                            className="border border-blue-600 rounded-full py-4 items-center"
                        >

                            <Text className="font-bold text-gray-800">
                                Homepage
                            </Text>

                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => navigateTo("/about")}
                            className="bg-blue-900 rounded-full py-4 items-center"
                        >

                            <Text className="text-white font-bold">
                                About Us
                            </Text>

                        </TouchableOpacity>

                    </View>

                </View>

            </Modal>

            {/* MAIN CONTENT */}

            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
            >

                <ScrollView
                    className="flex-1"
                    contentContainerClassName="pb-10"
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >

                    {/* ISLAMIC QUOTES SLIDER */}

                    <View className="mx-4 mt-5 rounded-2xl overflow-hidden bg-blue-50 shadow-lg">

                        <ScrollView
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onScroll={handleQuoteScroll}
                            scrollEventThrottle={16}
                        >

                            {texts.map(item => (

                                <View
                                    key={item.id}
                                    className="w-[340px] min-h-[145px] justify-center items-center px-6 py-5"
                                >

                                    <Text className="text-blue-900 text-sm leading-7 text-center font-medium">

                                        {item.title}

                                    </Text>

                                </View>

                            ))}

                        </ScrollView>

                        {/* Quote indicators */}

                        <View className="flex-row justify-center gap-2 pb-3">

                            {texts.map((item, index) => (

                                <View
                                    key={item.id}
                                    className={`h-2 rounded-full ${
                                        quoteIndex === index
                                            ? "w-6 bg-blue-700"
                                            : "w-2 bg-blue-200"
                                    }`}
                                />

                            ))}

                        </View>

                    </View>

                    {/* LOGIN FORM */}

                    <View className="mx-4 mt-7 p-6 border border-blue-200 rounded-2xl shadow-xl bg-white">

                        <Text className="text-2xl font-bold text-center text-gray-900 mb-2">
                            Welcome Back
                        </Text>

                        <Text className="text-center text-gray-500 text-xs mb-10">
                            Login to continue your journey of knowledge.
                        </Text>

                        {/* EMAIL */}

                        <View className="mb-9">

                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Email
                            </Text>

                            <TextInput
                                className="w-full border-2 border-blue-200 rounded-lg px-4 py-3 text-gray-900 text-sm"
                                value={email}
                                onChangeText={(value) => {
                                    setEmail(value);
                                    clearError("email");
                                }}
                                placeholder="Enter your email"
                                placeholderTextColor="#9ca3af"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                autoCorrect={false}
                            />

                            {!!errors.email && (

                                <Text className="text-red-600 text-xs mt-2">
                                    {errors.email}
                                </Text>

                            )}

                        </View>

                        {/* PASSWORD */}

                        <View className="mb-6">

                            <Text className="text-gray-800 font-bold text-sm mb-2">
                                Password
                            </Text>

                            <View className="flex-row items-center border-2 border-blue-200 rounded-lg px-4">

                                <TextInput
                                    className="flex-1 py-3 text-gray-900 text-sm"
                                    value={password}
                                    onChangeText={(value) => {
                                        setPassword(value);
                                        clearError("password");
                                    }}
                                    placeholder="Enter your password"
                                    placeholderTextColor="#9ca3af"
                                    secureTextEntry={!showPassword}
                                    autoCapitalize="none"
                                />

                                <TouchableOpacity
                                    onPress={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >

                                    {showPassword ? (

                                        <EyeOff
                                            size={21}
                                            color="#6b7280"
                                        />

                                    ) : (

                                        <Eye
                                            size={21}
                                            color="#6b7280"
                                        />

                                    )}

                                </TouchableOpacity>

                            </View>

                            {!!errors.password && (

                                <Text className="text-red-600 text-xs mt-2">
                                    {errors.password}
                                </Text>

                            )}

                        </View>

                        {/* REMEMBER ME */}

                        <View className="flex-row justify-between items-center mb-7">

                            <TouchableOpacity
                                onPress={() => setRemember(!remember)}
                                className="flex-row items-center gap-2"
                            >

                                <View
                                    className={`w-5 h-5 rounded border items-center justify-center ${
                                        remember
                                            ? "bg-blue-700 border-blue-700"
                                            : "border-gray-400"
                                    }`}
                                >

                                    {remember && (

                                        <Text className="text-white text-xs font-bold">
                                            ✓
                                        </Text>

                                    )}

                                </View>

                                <Text className="text-gray-700 text-xs">
                                    Remember me
                                </Text>

                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() =>
                                    navigateTo("/forget-password")
                                }
                            >

                                <Text className="text-blue-600 font-semibold text-xs">
                                    Forgot Password?
                                </Text>

                            </TouchableOpacity>

                        </View>

                        {/* LOGIN BUTTON */}

                        <TouchableOpacity
                            onPress={loginUser}
                            disabled={loading}
                            className={`w-full bg-blue-700 rounded-lg py-4 items-center justify-center ${
                                loading ? "opacity-60" : ""
                            }`}
                        >

                            {loading ? (

                                <ActivityIndicator
                                    color="#ffffff"
                                    size="small"
                                />

                            ) : (

                                <Text className="text-white font-bold text-base">
                                    Login
                                </Text>

                            )}

                        </TouchableOpacity>

                        {/* DIVIDER */}

                        <View className="flex-row items-center gap-3 my-6">

                            <View className="flex-1 h-px bg-gray-300" />

                            <Text className="text-gray-500 text-[10px] font-semibold">
                                OR CONTINUE WITH
                            </Text>

                            <View className="flex-1 h-px bg-gray-300" />

                        </View>

                        {/* PASSKEY */}

                        <TouchableOpacity
                            onPress={handlePasskeyLogin}
                            disabled={passkeyLoading}
                            className="flex-row items-center justify-center gap-3 bg-gray-100 rounded-lg py-3 mb-6"
                        >

                            {passkeyLoading ? (

                                <ActivityIndicator
                                    size="small"
                                    color="#1f2937"
                                />

                            ) : (

                                <KeyRound
                                    size={19}
                                    color="#1f2937"
                                />

                            )}

                            <Text className="text-gray-800 font-bold text-sm">
                                {passkeyLoading
                                    ? "Login Processing"
                                    : "Login with Passkeys"}
                            </Text>

                        </TouchableOpacity>

                        {/* REGISTER */}

                        <View className="flex-row justify-center flex-wrap">

                            <Text className="text-gray-600 text-xs">
                                Don't have an account?{" "}
                            </Text>

                            <TouchableOpacity
                                onPress={() => navigateTo("/register")}
                            >

                                <Text className="text-blue-600 text-xs font-bold">
                                    Create Account
                                </Text>

                            </TouchableOpacity>

                        </View>

                    </View>

                    {/* IMAGE SLIDER */}

                    <View className="mt-8 mx-4 rounded-2xl overflow-hidden bg-blue-600">

                        <ScrollView
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            onScroll={handleImageScroll}
                            scrollEventThrottle={16}
                        >

                            {images.map((image, index) => (

                                <Image
                                    key={index}
                                    source={image}
                                    className="w-[340px] h-64"
                                    resizeMode="cover"
                                />

                            ))}

                        </ScrollView>

                        {/* Image indicators */}

                        <View className="flex-row justify-center gap-2 py-3">

                            {images.map((image, index) => (

                                <View
                                    key={index}
                                    className={`h-2 rounded-full ${
                                        imageIndex === index
                                            ? "w-6 bg-white"
                                            : "w-2 bg-blue-300"
                                    }`}
                                />

                            ))}

                        </View>

                    </View>

                </ScrollView>

            </KeyboardAvoidingView>

            {/* NOTIFICATION */}

            <NotificationView />

        </View>

    );

}
