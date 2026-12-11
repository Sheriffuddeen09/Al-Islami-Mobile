
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import AuthProvider from "../layout/AuthProvider";
import { CartProvider } from "../pages/sales/cart/CartContext";
import { WishlistProvider } from "../pages/sales/cart/WishlistContext";

import App from "../Main";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootApp() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <WishlistProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </WishlistProvider>
      </CartProvider>
    </QueryClientProvider>
  );
}
