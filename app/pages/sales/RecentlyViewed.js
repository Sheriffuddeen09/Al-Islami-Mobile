
import React, { useEffect } from "react";

import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function RecentlyViewed({
  products = [],
  setProducts,
  onProductPress,
}) {
  const symbols = {
    USD: "$",
    NGN: "₦",
    EUR: "€",
    GBP: "£",
  };

  const apiBaseURL =
    api?.defaults?.baseURL || "http://127.0.0.1:8000/api";

  const storageBaseURL = `${apiBaseURL
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "")}/storage/`;

  const getImageUrl = (path) => {
    if (!path) return null;

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${storageBaseURL}${path.replace(/^\/+/, "")}`;
  };

  useEffect(() => {
    let mounted = true;

    const fetchRecent = async () => {
      try {
        const storedIds = await AsyncStorage.getItem("recent_products");

        const ids = storedIds ? JSON.parse(storedIds) : [];

        if (!Array.isArray(ids) || ids.length === 0) {
          if (mounted) setProducts?.([]);
          return;
        }

        const response = await api.post("/api/products/by-ids", {
          ids,
        });

        if (mounted) {
          setProducts?.(response.data || []);
        }
      } catch (error) {
        console.error("Unable to fetch recently viewed products:", error);
      }
    };

    fetchRecent();

    return () => {
      mounted = false;
    };
  }, []);

  if (!products || products.length === 0) {
    return null;
  }

  return (
    <View className="mt-8">
      {/* HEADER */}
      <Text className="text-2xl font-bold text-gray-900 mb-4 px-2">
        Recently Viewed
      </Text>

      {/* PRODUCTS */}
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {products.map((product) => {
          const symbol =
            symbols[product.currency] || product.currency || "";

          const imagePath = product.images?.[0]?.image_path;
          const imageUrl = getImageUrl(imagePath);

          return (
            <Pressable
              key={product.id}
              onPress={() => onProductPress?.(product)}
              className="w-[48%] border border-gray-200 rounded-xl p-3 bg-white active:opacity-80"
            >
              {/* PRODUCT IMAGE */}
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  className="w-full h-40 rounded-lg bg-gray-100"
                  resizeMode="cover"
                />
              ) : (
                <View className="w-full h-40 rounded-lg bg-gray-100 items-center justify-center">
                  <Ionicons
                    name="image-outline"
                    size={40}
                    color="#9CA3AF"
                  />
                  <Text className="text-xs text-gray-400 mt-2">
                    No image
                  </Text>
                </View>
              )}

              {/* PRODUCT TITLE */}
              <Text
                className="mt-2 font-medium text-gray-900"
                numberOfLines={2}
              >
                {product.title}
              </Text>

              {/* PRODUCT PRICE */}
              <Text className="mt-2 font-bold text-gray-900">
                {symbol} {product.price}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
