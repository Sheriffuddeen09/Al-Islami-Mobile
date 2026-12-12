
import React from "react";
import { Stack } from "expo-router";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AuthProvider from "../app/layout/AuthProvider";
import { CartProvider } from "../app/pages/sales/cart/CartContext";
import { WishlistProvider } from "../app/pages/sales/cart/WishlistContext";
import { HeaderMenuProvider } from "../app/layout/HeaderMenuContext";
import { registerGlobals } from "@livekit/react-native";
// Shared application state
import AppStateProviderWrapper from "../app/context/AppStateProviderWrapper";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            refetchOnWindowFocus: false,
        },
    },
});
// registerGlobals();
export default function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <CartProvider>
                    <WishlistProvider>
                        <HeaderMenuProvider>
                            <AppStateProviderWrapper>

                                <Stack
                                    screenOptions={{
                                        headerShown: false,
                                    }}
                                >
                                    {/* Screens with tab navigation */}
                                    <Stack.Screen name="(tabs)" />

                                    {/* Authentication screens - no tabs */}
                                    <Stack.Screen name="login" />
                                    <Stack.Screen name="register" />
                                    <Stack.Screen name="forgot-password" />
                                    <Stack.Screen name="reset-password" />

                                    {/* Student screens - no tabs */}
                                    <Stack.Screen name="student/assignment/[token]" />
                                    <Stack.Screen name="student/assignment/result/[resultId]" />
                                    <Stack.Screen name="student/exams/[token]" />
                                    <Stack.Screen name="student/exams/result/[resultId]" />

                                    {/* Other screens - no tabs */}
                                    <Stack.Screen name="post/image/[id]" />
                                    <Stack.Screen name="post/video/[id]" />
                                    <Stack.Screen name="post/text/[id]" />
                                    <Stack.Screen name="reel/video/[id]" />
                                </Stack>

                            </AppStateProviderWrapper>
                        </HeaderMenuProvider>
                    </WishlistProvider>
                </CartProvider>
            </AuthProvider>
        </QueryClientProvider>
    );
}
