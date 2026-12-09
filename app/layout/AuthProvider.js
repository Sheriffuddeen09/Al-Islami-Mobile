
import React, {
    createContext,
    useState,
    useEffect,
    useContext,
    useCallback,
} from "react";

import {
    View,
    Text,
    ActivityIndicator,
} from "react-native";

import api from "../Api/axios";
import { useNavigation, useRoute } from "@react-navigation/native";

const AuthContext = createContext(null);

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigation = useNavigation();
    const route = useRoute();

    const bootstrapAuth = useCallback(async () => {
        try {
            setLoading(true);

            // 1. Sanctum CSRF cookie
            await api.get("/sanctum/csrf-cookie", {
                withCredentials: true,
            });

            // 2. Check authentication status
            const res = await api.get("/api/user-status", {
                withCredentials: true,
            });

            const currentUser =
                res.data.status === "logged_in"
                    ? res.data.user
                    : null;

            setUser(currentUser);

            // 3. Protect routes
            const protectedRoutes = [
                "StudentDashboard",
            ];

            const currentRoute = route.name;

            if (
                !currentUser &&
                protectedRoutes.includes(currentRoute)
            ) {
                navigation.reset({
                    index: 0,
                    routes: [
                        {
                            name: "Login",
                        },
                    ],
                });
            }
        } catch (error) {
            console.error(
                "Auth bootstrap failed:",
                error
            );

            setUser(null);
        } finally {
            setLoading(false);
        }
    }, [navigation, route.name]);

    useEffect(() => {
        bootstrapAuth();
    }, [bootstrapAuth]);

    const isLoggedin = Boolean(user);

    // Global loading screen
    if (loading) {
        return (
            <View className="flex-1 bg-white dark:bg-black items-center justify-center">
                <ActivityIndicator
                    size="large"
                    color="#2563eb"
                />

                <Text className="text-gray-600 dark:text-gray-400 mt-4 text-sm">
                    Loading your account...
                </Text>
            </View>
        );
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,

                authUser: user,
                setAuthUser: setUser,

                isLoggedin,
                loading,

                refreshAuth: bootstrapAuth,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};
