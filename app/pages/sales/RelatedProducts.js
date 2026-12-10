
import React from "react";

import {
  View,
  Text,
  Image,
  Pressable,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";

export default function RelatedProducts({
  products,
  onProductPress,
}) {
  if (!products || products.length === 0) return null;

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

  return (
    <View className="mt-10">
      {/* HEADER */}
      <Text className="text-2xl px-2 font-bold mb-4 text-gray-900">
        Related Products
      </Text>

      {/* PRODUCTS GRID */}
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
              className="w-[48%] border border-gray-200 p-3 rounded-xl bg-white active:opacity-80"
            >
              {/* IMAGE */}
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  className="h-40 w-full rounded-lg mb-2 bg-gray-100"
                  resizeMode="cover"
                />
              ) : (
                <View className="h-40 w-full rounded-lg mb-2 bg-gray-100 items-center justify-center">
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

              {/* TITLE */}
              <Text
                className="font-medium text-gray-900"
                numberOfLines={2}
              >
                {product.title}
              </Text>

              {/* PRICE */}
              <Text className="mt-1 font-semibold text-gray-800">
                {symbol} {product.price}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
