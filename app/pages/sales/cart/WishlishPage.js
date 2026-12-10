
import React, { useEffect, useState, useCallback, useRef } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import WishlistDelete from "./WishlistDelete";
import CheckoutModal from "./CheckoutPage";

const symbols = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

const getImageUrl = (path) => {
  if (!path) return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const baseURL =
    api.defaults.baseURL || "http://127.0.0.1:8000/api";

  const origin = baseURL
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "");

  return `${origin}/storage/${path.replace(/^\/?storage\//, "")}`;
};

const ReadMore = ({ text = "No description", maxWords = 10 }) => {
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

const WishlistLoading = () => (
  <View className="mt-8 gap-4">
    {[1, 2].map((item) => (
      <View
        key={item}
        className="bg-gray-200 dark:bg-gray-800 rounded-xl p-4 gap-3"
      >
        <View className="h-24 bg-gray-300 dark:bg-gray-700 rounded-lg" />
        <View className="h-5 w-3/4 bg-gray-300 dark:bg-gray-700 rounded" />
        <View className="h-4 w-1/2 bg-gray-300 dark:bg-gray-700 rounded" />
        <View className="h-8 bg-gray-300 dark:bg-gray-700 rounded" />
      </View>
    ))}
  </View>
);

const WishlistProductCard = ({
  item,
  updateQuantity,
  moveToCart,
  loadingItems,
  loadingMove,
  handleRemoveItem,
}) => {
  const product = item.product || {};
  const quantity = Number(item.quantity || 1);
  const currency = product.currency || "USD";
  const symbol = symbols[currency] || currency;
  const price = Number(product.price || 0);
  const imagePath = product.images?.[0]?.image_path;
  const imageUrl = getImageUrl(imagePath);

  const isUpdating = loadingItems[item.id] === "quantity";
  const isMoving = loadingMove[item.id] === "cart";

  return (
    <View className="bg-white dark:bg-gray-900 rounded-xl p-4 mb-4 border border-gray-200 dark:border-gray-700">

      {/* Product information */}
      <View className="flex-row items-start gap-3">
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
        </View>

        <WishlistDelete
          wishlistId={item.id}
          handleRemoveItem={handleRemoveItem}
        />
      </View>

      {/* Description */}
      <View className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
        <Text className="text-gray-900 dark:text-white font-semibold text-xs mb-2">
          Product Description
        </Text>

        <ReadMore
          text={product.description || "No description"}
          maxWords={10}
        />
      </View>

      {/* Quantity controls */}
      <View className="flex-row items-center justify-between mt-4">
        <Text className="text-gray-700 dark:text-gray-300 font-semibold text-sm">
          Quantity
        </Text>

        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => updateQuantity(item, quantity - 1)}
            disabled={isUpdating || quantity <= 1}
            className="w-9 h-9 rounded-lg bg-gray-700 items-center justify-center"
          >
            <Ionicons name="remove" size={20} color="#ffffff" />
          </Pressable>

          <Text className="text-gray-900 dark:text-white font-bold min-w-5 text-center">
            {quantity}
          </Text>

          <Pressable
            onPress={() => updateQuantity(item, quantity + 1)}
            disabled={isUpdating}
            className="w-9 h-9 rounded-lg bg-gray-700 items-center justify-center"
          >
            <Ionicons name="add" size={20} color="#ffffff" />
          </Pressable>
        </View>
      </View>

      {isUpdating && (
        <View className="flex-row items-center mt-2">
          <ActivityIndicator size="small" color="#2563eb" />
          <Text className="text-blue-500 text-xs ml-2">
            Updating quantity...
          </Text>
        </View>
      )}

      {/* Move to cart */}
      <Pressable
        onPress={() => moveToCart(item)}
        disabled={isMoving}
        className="bg-blue-600 active:bg-blue-700 rounded-xl py-3 mt-4 flex-row items-center justify-center"
      >
        {isMoving ? (
          <>
            <ActivityIndicator size="small" color="#ffffff" />
            <Text className="text-white font-bold ml-2">
              Adding...
            </Text>
          </>
        ) : (
          <>
            <Ionicons
              name="cart-outline"
              size={20}
              color="#ffffff"
            />

            <Text className="text-white font-bold ml-2">
              Add to Cart
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
};

const WishlistPage = ({
  savedCount,
  setSavedCount,
  onGoToShop,
}) => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [loadingItems, setLoadingItems] = useState({});
  const [loadingMove, setLoadingMove] = useState({});

  const toastTimerRef = useRef(null);

  const showToast = (message) => {
    setToastMessage(message);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setToastMessage("");
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Fetch wishlist
  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);

      const res = await api.get("/api/wishlist");

      setWishlist(res.data.wishlist || []);
    } catch (err) {
      console.error(
        "FETCH WISHLIST ERROR:",
        err.response?.data || err.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  // Update quantity
  const updateQuantity = async (item, quantity) => {
    if (quantity < 1 || loadingItems[item.id] === "quantity") {
      return;
    }

    try {
      setLoadingItems((previous) => ({
        ...previous,
        [item.id]: "quantity",
      }));

      const res = await api.put(`/api/wishlist/${item.id}`, {
        quantity,
      });

      setWishlist(res.data.wishlist || []);
    } catch (err) {
      console.error(
        "UPDATE WISHLIST ERROR:",
        err.response?.data || err.message
      );
    } finally {
      setLoadingItems((previous) => ({
        ...previous,
        [item.id]: null,
      }));
    }
  };

  // Move wishlist item to cart
  const moveToCart = async (item) => {
    if (loadingMove[item.id] === "cart") return;

    try {
      setLoadingMove((previous) => ({
        ...previous,
        [item.id]: "cart",
      }));

      const res = await api.post(
        `/api/wishlist/move-to-cart/${item.id}`,
        {
          quantity: item.quantity,
        }
      );

      setWishlist(res.data.wishlist || []);

      showToast("Item moved to cart ✅");
    } catch (err) {
      console.error(
        "MOVE TO CART ERROR:",
        err.response?.data || err.message
      );
    } finally {
      setLoadingMove((previous) => ({
        ...previous,
        [item.id]: null,
      }));
    }
  };

  // Remove wishlist item
  const handleRemoveItem = (updatedWishlist) => {
    setWishlist(updatedWishlist?.wishlist || []);

    showToast("Item removed from wishlist 🛒");
  };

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
          <WishlistLoading />
        ) : wishlist.length > 0 ? (
          <>
            <Text className="text-gray-900 dark:text-white text-xl font-bold text-center mb-5">
              🛒 Wishlist Products
            </Text>

            {wishlist.map((item) => (
              <WishlistProductCard
                key={item.id}
                item={item}
                updateQuantity={updateQuantity}
                moveToCart={moveToCart}
                loadingItems={loadingItems}
                loadingMove={loadingMove}
                handleRemoveItem={handleRemoveItem}
              />
            ))}
          </>
        ) : (
          <View className="flex-1 items-center justify-center py-32">
            <Ionicons
              name="heart-outline"
              size={75}
              color="#9ca3af"
            />

            <Text className="text-gray-900 dark:text-white text-xl font-bold mt-5">
              Your wishlist is empty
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

      {/* Native success notification */}
      {toastMessage !== "" && (
        <View className="absolute top-14 left-4 right-4 z-50">
          <View className="bg-green-600 rounded-xl px-4 py-4 flex-row items-center shadow-lg">
            <Ionicons
              name="checkmark-circle"
              size={23}
              color="#ffffff"
            />

            <Text className="text-white font-semibold ml-3 flex-1">
              {toastMessage}
            </Text>

            <Pressable onPress={() => setToastMessage("")}>
              <Ionicons
                name="close"
                size={20}
                color="#ffffff"
              />
            </Pressable>
          </View>
        </View>
      )}

      {/* Checkout */}
      <CheckoutModal
        open={checkoutOpen}
        setOpen={setCheckoutOpen}
        cart={wishlist}
        savedCount={savedCount}
        setSavedCount={setSavedCount}
      />
    </View>
  );
};

export default WishlistPage;
