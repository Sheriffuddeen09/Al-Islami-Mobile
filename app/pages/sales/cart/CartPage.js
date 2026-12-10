
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import CartDelete from "./CartDelete";
import CheckoutModal from "./CheckoutPage";

const symbols = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

const exchangeRatesToUSD = {
  USD: 1,
  NGN: 0.00065,
  EUR: 1.17,
  GBP: 1.35,
};

// Resolve product image URLs from the Laravel backend.
const getImageUrl = (path) => {
  if (!path) return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const baseURL = api.defaults.baseURL || "http://127.0.0.1:8000/api";
  const origin = baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");

  return `${origin}/storage/${path.replace(/^\/?storage\//, "")}`;
};

const ReadMore = ({ text = "No description", maxWords = 12 }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const words = String(text).trim().split(/\s+/);

  if (words.length <= maxWords) {
    return (
      <Text className="text-gray-600 dark:text-gray-300 text-xs leading-5">
        {text}
      </Text>
    );
  }

  return (
    <View>
      <Text className="text-gray-600 dark:text-gray-300 text-xs leading-5">
        {isExpanded
          ? text
          : `${words.slice(0, maxWords).join(" ")}...`}
      </Text>

      <Pressable
        onPress={() => setIsExpanded(!isExpanded)}
        className="mt-1"
      >
        <Text className="text-blue-600 text-xs font-semibold">
          {isExpanded ? "Read less" : "Read more"}
        </Text>
      </Pressable>
    </View>
  );
};

const CartLoading = () => (
  <View className="mt-10 gap-4">
    {[1, 2].map((item) => (
      <View
        key={item}
        className="bg-gray-200 dark:bg-gray-800 rounded-xl p-4 gap-3"
      >
        <View className="h-24 bg-gray-300 dark:bg-gray-700 rounded-lg" />
        <View className="h-5 w-3/4 bg-gray-300 dark:bg-gray-700 rounded" />
        <View className="h-4 w-1/2 bg-gray-300 dark:bg-gray-700 rounded" />
        <View className="h-8 w-full bg-gray-300 dark:bg-gray-700 rounded" />
      </View>
    ))}
  </View>
);

const QuantityControl = ({ quantity, onChange, disabled }) => (
  <View className="flex-row items-center gap-3">
    <Pressable
      onPress={() => onChange(quantity - 1)}
      disabled={disabled || quantity <= 1}
      className="w-9 h-9 rounded-lg bg-gray-700 items-center justify-center"
    >
      <Ionicons name="remove" size={20} color="#ffffff" />
    </Pressable>

    <Text className="text-gray-900 dark:text-white font-bold text-base min-w-5 text-center">
      {quantity}
    </Text>

    <Pressable
      onPress={() => onChange(quantity + 1)}
      disabled={disabled}
      className="w-9 h-9 rounded-lg bg-gray-700 items-center justify-center"
    >
      <Ionicons name="add" size={20} color="#ffffff" />
    </Pressable>
  </View>
);

const CartProductCard = ({
  item,
  onUpdateQuantity,
  onRemoveItem,
  updatingId,
}) => {
  const product = item.product || {};
  const quantity = Number(item.quantity || 1);
  const price = Number(item.price ?? product.price ?? 0);
  const currency = product.currency || "USD";
  const symbol = symbols[currency] || currency;
  const imagePath = product.images?.[0]?.image_path;
  const imageUrl = getImageUrl(imagePath);

  return (
    <View className="bg-white dark:bg-gray-900 rounded-xl p-4 mb-4 border border-gray-200 dark:border-gray-700">
      <View className="flex-row items-start gap-3">
        {/* Product image */}
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            className="w-24 h-24 rounded-lg bg-gray-100 dark:bg-gray-800"
            resizeMode="cover"
          />
        ) : (
          <View className="w-24 h-24 rounded-lg bg-gray-100 dark:bg-gray-800 items-center justify-center">
            <Ionicons
              name="image-outline"
              size={35}
              color="#9ca3af"
            />
          </View>
        )}

        {/* Product details */}
        <View className="flex-1">
          <Text
            className="text-gray-900 dark:text-white font-bold text-base"
            numberOfLines={2}
          >
            {product.title || "Untitled product"}
          </Text>

          <Text className="text-blue-600 font-bold mt-2">
            {symbol}{price.toFixed(2)}
          </Text>

          <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
            Subtotal: {symbol}{(price * quantity).toFixed(2)}
          </Text>

          <View className="mt-3">
            <QuantityControl
              quantity={quantity}
              disabled={updatingId === item.id}
              onChange={(newQuantity) =>
                onUpdateQuantity(item, newQuantity)
              }
            />
          </View>

          {updatingId === item.id && (
            <Text className="text-blue-500 text-xs mt-2">
              Updating quantity...
            </Text>
          )}
        </View>

        {/* Delete */}
        <CartDelete
          cartId={item.id}
          handleRemoveItem={onRemoveItem}
        />
      </View>

      {/* Description */}
      <View className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
        <Text className="text-gray-900 dark:text-white font-semibold text-xs mb-2">
          Product Description
        </Text>

        <ReadMore
          text={product.description || "No description"}
          maxWords={12}
        />
      </View>
    </View>
  );
};

const CartPage = ({
  savedCount,
  setSavedCount,
  onGoToShop,
}) => {
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Fetch cart
  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);

      const res = await api.get("/api/cart");

      setCart(res.data.cart || []);
    } catch (err) {
      console.error(
        "FETCH CART ERROR:",
        err.response?.data || err.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Update quantity
  const updateQuantity = async (item, quantity) => {
    if (quantity < 1 || updatingId === item.id) return;

    const previousCart = cart;

    const updatedCart = cart.map((cartItem) =>
      cartItem.id === item.id
        ? { ...cartItem, quantity }
        : cartItem
    );

    setCart(updatedCart);

    try {
      setUpdatingId(item.id);

      await api.put(`/api/cart/${item.id}`, {
        quantity,
      });
    } catch (err) {
      console.error(
        "UPDATE CART QUANTITY ERROR:",
        err.response?.data || err.message
      );

      // Restore the previous cart if the request fails.
      setCart(previousCart);
    } finally {
      setUpdatingId(null);
    }
  };

  // Remove item
  const handleRemoveItem = (updatedCart) => {
    setCart(updatedCart?.cart || []);
  };

  // Currency calculations
  const subTotalUSD = cart.reduce((total, item) => {
    const currency = item?.product?.currency || "USD";

    const price = Number(
      item?.price ?? item?.product?.price ?? 0
    );

    const quantity = Number(item?.quantity || 1);
    const rate = exchangeRatesToUSD[currency] || 1;

    return total + price * quantity * rate;
  }, 0);

  const discountUSD = cart.reduce((total, item) => {
    const currency = item?.product?.currency || "USD";
    const discount = Number(item?.product?.discount || 0);
    const rate = exchangeRatesToUSD[currency] || 1;

    return total + discount * rate;
  }, 0);

  const totalInUSD = subTotalUSD - discountUSD;

  const deliveryMethods = [
    ...new Set(
      cart
        .map((item) =>
          item.product?.delivery_method?.replaceAll("_", " ")
        )
        .filter(Boolean)
    ),
  ];

  return (
    <View className="flex-1 bg-gray-50 dark:bg-black">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 24,
          paddingBottom: 50,
        }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <CartLoading />
        ) : cart.length > 0 ? (
          <>
            {/* Cart heading */}
            <Text className="text-gray-900 dark:text-white text-xl font-bold text-center mb-5">
              🛒 Cart Products
            </Text>

            {/* Cart products */}
            <View className="flex-1">
              {cart.map((item) => (
                <CartProductCard
                  key={item.id}
                  item={item}
                  onUpdateQuantity={updateQuantity}
                  onRemoveItem={handleRemoveItem}
                  updatingId={updatingId}
                />
              ))}
            </View>

            {/* Cart totals */}
            <View className="mt-4 bg-white dark:bg-gray-900 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
              <Text className="text-gray-900 dark:text-white text-xl font-bold mb-5">
                Cart Totals
              </Text>

              <View className="border border-blue-500 rounded-xl p-4 gap-4">
                {/* Subtotal */}
                <View className="flex-row justify-between items-center">
                  <Text className="text-gray-800 dark:text-gray-200 font-semibold text-sm">
                    Subtotal
                  </Text>

                  <Text className="text-gray-900 dark:text-white font-bold">
                    ${subTotalUSD.toFixed(2)}
                  </Text>
                </View>

                {/* Delivery method */}
                <View className="flex-row justify-between items-start">
                  <Text className="text-gray-800 dark:text-gray-200 font-semibold text-sm flex-1">
                    Delivery Method
                  </Text>

                  <Text className="text-gray-600 dark:text-gray-300 text-right text-xs flex-1">
                    {deliveryMethods.length > 0
                      ? deliveryMethods.join(", ")
                      : "Pick Up Station"}
                  </Text>
                </View>

                {/* Discount */}
                <View className="flex-row justify-between items-center">
                  <Text className="text-gray-800 dark:text-gray-200 font-semibold text-sm">
                    Estimated Discount
                  </Text>

                  <Text className="text-red-500 font-bold">
                    -${discountUSD.toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Total */}
              <View className="flex-row justify-between items-center py-5">
                <Text className="text-gray-900 dark:text-white font-bold text-lg">
                  Total
                </Text>

                <Text className="text-green-600 font-bold text-xl">
                  ${totalInUSD.toFixed(2)}
                </Text>
              </View>

              {/* Checkout */}
              <Pressable
                onPress={() => setCheckoutOpen(true)}
                className="bg-blue-600 active:bg-blue-700 rounded-xl py-4 flex-row justify-center items-center"
              >
                <Ionicons
                  name="card-outline"
                  size={20}
                  color="#ffffff"
                />

                <Text className="text-white font-bold ml-2">
                  Proceed to Checkout
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          /* Empty cart */
          <View className="flex-1 items-center justify-center py-32">
            <Ionicons
              name="cart-outline"
              size={75}
              color="#9ca3af"
            />

            <Text className="text-gray-900 dark:text-white text-xl font-bold mt-5">
              Your cart is empty
            </Text>

            <Pressable
              onPress={onGoToShop}
              disabled={!onGoToShop}
              className="mt-5 bg-blue-600 rounded-xl px-6 py-3"
            >
              <Text className="text-white font-bold">
                Go to Shop
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Checkout modal */}
      <CheckoutModal
        open={checkoutOpen}
        setOpen={setCheckoutOpen}
        cart={cart}
        savedCount={savedCount}
        setSavedCount={setSavedCount}
      />
    </View>
  );
};

export default CartPage;
