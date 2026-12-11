import React from "react";
import { Stack } from "expo-router";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AuthProvider from "../src/layout/AuthProvider";
import { CartProvider } from "../src/pages/sales/cart/CartContext";
import { WishlistProvider } from "../src/pages/sales/cart/WishlistContext";

import { HeaderMenuProvider } from "../src/layout/HeaderMenuContext";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            refetchOnWindowFocus: false,
        },
    },
});

export default function RootLayout() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <CartProvider>
                    <WishlistProvider>
                        <HeaderMenuProvider>
                            <Stack
                                screenOptions={{
                                    headerShown: false,
                                }}
                            >
                                <Stack.Screen
                                    name="(tabs)"
                                    options={{
                                        headerShown: false,
                                    }}
                                />
                            </Stack>
                        </HeaderMenuProvider>
                    </WishlistProvider>
                </CartProvider>
            </AuthProvider>
        </QueryClientProvider>
    );
}