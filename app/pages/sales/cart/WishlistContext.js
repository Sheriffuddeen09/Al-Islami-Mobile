
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";

import {
  View,
  Text,
  Pressable,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import { useAuth } from "../../../layout/AuthProvider";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const [wishlist, setWishlist] = useState([]);
  const [notify, setNotify] = useState({
    message: "",
    type: "",
  });

  const [loadingId, setLoadingId] = useState(null);

  const authContext = useAuth();
  const authUser = authContext?.user ?? authContext ?? null;

  const notificationTimer = useRef(null);

  const showNotification = (message, type = "success") => {
    setNotify({ message, type });

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
    }

    notificationTimer.current = setTimeout(() => {
      setNotify({
        message: "",
        type: "",
      });
    }, 5000);
  };

  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current);
      }
    };
  }, []);

  const addToWishlist = async (product) => {
    if (!product?.id) return;

    if (Number(product.user_id) === Number(authUser?.id)) {
      showNotification(
        "You cannot buy your own product",
        "error"
      );
      return;
    }

    if (Number(product.stock) <= 0) {
      showNotification("This product is out of stock", "error");
      return;
    }

    if (loadingId === product.id) return;

    try {
      setLoadingId(product.id);

      const res = await api.post("/api/wishlist", {
        product_id: product.id,
        quantity: 1,
      });

      setWishlist(res.data.wishlist || []);

      showNotification(
        "Product added to Wishlist",
        "success"
      );
    } catch (err) {
      console.error(
        "ADD TO WISHLIST ERROR:",
        err.response?.data || err.message
      );

      showNotification(
        err.response?.data?.message ||
          "Failed to add product to Wishlist",
        "error"
      );
    } finally {
      setLoadingId(null);
    }
  };

  const closeNotification = () => {
    setNotify({
      message: "",
      type: "",
    });

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
      notificationTimer.current = null;
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        loadingId,
        addToWishlist,
        wishlist,
        setWishlist,
      }}
    >
      <View className="flex-1">
        {children}

        {notify.message !== "" && (
          <View className="absolute top-12 left-4 right-4 z-50">
            <View
              className={`rounded-xl px-4 py-4 flex-row items-center shadow-lg ${
                notify.type === "error"
                  ? "bg-red-600"
                  : "bg-green-600"
              }`}
            >
              <Ionicons
                name={
                  notify.type === "error"
                    ? "alert-circle"
                    : "checkmark-circle"
                }
                size={23}
                color="#ffffff"
              />

              <Text className="text-white font-semibold ml-3 flex-1">
                {notify.message}
              </Text>

              <Pressable onPress={closeNotification}>
                <Ionicons
                  name="close"
                  size={21}
                  color="#ffffff"
                />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error(
      "useWishlist must be used inside WishlistProvider"
    );
  }

  return context;
};
