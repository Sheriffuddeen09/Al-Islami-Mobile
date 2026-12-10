
import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useCart } from "./cart/CartContext";
import api from "../../Api/axios";

export default function ProductGallery({ images, isOwner, product }) {
  const { addToCart, loading } = useCart();

  const [showPreview, setShowPreview] = useState(false);
  const [active, setActive] = useState(0);

  const symbols = {
    USD: "$",
    NGN: "₦",
    EUR: "€",
    GBP: "£",
  };

  const symbol = symbols[product?.currency] || product?.currency || "";

  // Derive the storage URL from the configured API URL.
  // For a physical device, configure Axios with your computer's LAN IP
  // or your deployed backend URL instead of 127.0.0.1.
  const apiBaseURL = api?.defaults?.baseURL || "http://127.0.0.1:8000/api";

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

  const validImages = Array.isArray(images) ? images : [];
  const currentImage = validImages[active];

  const imageUrl = getImageUrl(currentImage?.image_path);

  const screenWidth = Dimensions.get("window").width;

  const handleAddToCart = () => {
    if (product?.stock <= 0 || loading || isOwner) return;
    addToCart(product);
  };

  const closePreview = () => {
    setShowPreview(false);
  };

  const previousImage = () => {
    setActive((prev) => Math.max(0, prev - 1));
  };

  const nextImage = () => {
    setActive((prev) => Math.min(validImages.length - 1, prev + 1));
  };

  if (validImages.length === 0) {
    return (
      <View className="w-full items-center justify-center bg-gray-100 rounded-xl p-10">
        <Ionicons name="image-outline" size={55} color="#9CA3AF" />
        <Text className="text-gray-500 mt-2">No product image</Text>
      </View>
    );
  }

  return (
    <View className="w-full overflow-hidden">
      {/* MAIN IMAGE */}
      <View className="w-full">
        <Pressable
          onPress={() => setShowPreview(true)}
          className="w-full items-center justify-center bg-gray-50 rounded-xl overflow-hidden"
        >
          <Image
            source={{ uri: imageUrl }}
            style={{
              width: "100%",
              height: Math.min(screenWidth * 0.9, 420),
            }}
            resizeMode="contain"
          />

          <View className="absolute bottom-3 right-3 bg-black/60 rounded-full p-2">
            <Ionicons name="expand-outline" size={20} color="white" />
          </View>
        </Pressable>

        {/* PRODUCT INFO */}
        <View className="mt-5 gap-3">
          {/* TITLE */}
          <Text className="text-2xl font-bold text-gray-900">
            {product?.title}
          </Text>

          {/* RATING */}
          <View className="flex-row items-center gap-2">
            <View className="flex-row">
              {[...Array(5)].map((_, i) => (
                <Ionicons
                  key={i}
                  name="star"
                  size={18}
                  color="#F97316"
                />
              ))}
            </View>

            <Text className="text-sm text-gray-600">
              ({product?.reviews_count || 0} reviews)
            </Text>
          </View>

          {/* PRICE */}
          <Text className="text-2xl font-bold text-gray-900">
            {symbol} {product?.price}
          </Text>

          {/* EXTRA INFORMATION */}
          <View className="border-t border-gray-200 py-3 px-2 gap-2">
            <View className="flex-row items-center gap-2">
              <Ionicons name="checkmark-circle" size={17} color="#16A34A" />
              <Text className="text-sm text-gray-700">Track Product</Text>
            </View>

            <View className="flex-row items-center gap-2">
              <Ionicons name="checkmark-circle" size={17} color="#16A34A" />
              <Text className="text-sm text-gray-700">Secure checkout</Text>
            </View>

            <View className="flex-row items-center gap-2">
              <Ionicons name="checkmark-circle" size={17} color="#16A34A" />
              <Text className="text-sm text-gray-700">
                30-day return policy
              </Text>
            </View>
          </View>

          {/* ADD TO CART */}
          <Pressable
            onPress={handleAddToCart}
            disabled={product?.stock <= 0 || loading || isOwner}
            className={`mt-2 w-full py-3 rounded-lg flex-row items-center justify-center ${
              product?.stock <= 0 || loading || isOwner
                ? "bg-orange-300"
                : "bg-orange-600"
            }`}
          >
            {isOwner ? (
              <Text className="text-white font-bold">Your Product</Text>
            ) : loading ? (
              <ActivityIndicator color="white" />
            ) : product?.stock <= 0 ? (
              <Text className="text-white font-bold">Out of Stock</Text>
            ) : (
              <Text className="text-white font-bold">Add to Cart</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* THUMBNAILS */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mt-5"
        contentContainerStyle={{ gap: 10 }}
      >
        {validImages.map((img, index) => {
          const thumbnailUrl = getImageUrl(img.image_path);

          return (
            <Pressable
              key={img.id ?? index}
              onPress={() => {
                setActive(index);
                setShowPreview(true);
              }}
              className={`rounded-lg overflow-hidden border-2 ${
                active === index
                  ? "border-orange-500"
                  : "border-gray-200"
              }`}
            >
              <Image
                source={{ uri: thumbnailUrl }}
                className="w-20 h-20"
                resizeMode="cover"
              />
            </Pressable>
          );
        })}
      </ScrollView>

      {/* FULL-SCREEN IMAGE PREVIEW */}
      <Modal
        visible={showPreview}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closePreview}
      >
        <View className="flex-1 bg-black/95 items-center justify-center">
          {/* CLOSE BUTTON */}
          <Pressable
            onPress={closePreview}
            className="absolute top-12 right-5 z-20 p-3"
          >
            <Ionicons name="close" size={32} color="white" />
          </Pressable>

          {/* IMAGE COUNTER */}
          <View className="absolute top-14 left-5 z-20">
            <Text className="text-white text-sm">
              {active + 1} / {validImages.length}
            </Text>
          </View>

          {/* IMAGE */}
          <Image
            source={{ uri: getImageUrl(currentImage?.image_path) }}
            style={{
              width: "90%",
              height: "75%",
            }}
            resizeMode="contain"
          />

          {/* PREVIOUS BUTTON */}
          {active > 0 && (
            <Pressable
              onPress={previousImage}
              className="absolute left-3 bg-black/50 rounded-full p-3"
            >
              <Ionicons name="chevron-back" size={28} color="white" />
            </Pressable>
          )}

          {/* NEXT BUTTON */}
          {active < validImages.length - 1 && (
            <Pressable
              onPress={nextImage}
              className="absolute right-3 bg-black/50 rounded-full p-3"
            >
              <Ionicons name="chevron-forward" size={28} color="white" />
            </Pressable>
          )}

          {/* PREVIEW THUMBNAILS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="absolute bottom-8"
            contentContainerStyle={{
              gap: 8,
              paddingHorizontal: 15,
            }}
          >
            {validImages.map((img, index) => (
              <Pressable
                key={img.id ?? index}
                onPress={() => setActive(index)}
                className={`rounded-md overflow-hidden border-2 ${
                  active === index
                    ? "border-orange-500"
                    : "border-white/30"
                }`}
              >
                <Image
                  source={{ uri: getImageUrl(img.image_path) }}
                  className="w-14 h-14"
                  resizeMode="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
