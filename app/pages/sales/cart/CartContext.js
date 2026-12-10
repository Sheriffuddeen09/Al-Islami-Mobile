
import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  View,
  Text,
  Pressable,
} from "react-native";

import api from "../../../Api/axios";
import { useAuth } from "../../../layout/AuthProvider";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState([]);
  const [notify, setNotify] = useState({
    message: "",
    type: "",
  });
  const [loadingId, setLoadingId] = useState(null);

  const authContext = useAuth();
  const authUser = authContext?.user ?? authContext ?? null;

  const notificationTimer = useRef(null);

  const showNotification = useCallback((message, type = "success") => {
    setNotify({ message, type });

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
    }

    notificationTimer.current = setTimeout(() => {
      setNotify({ message: "", type: "" });
      notificationTimer.current = null;
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current);
      }
    };
  }, []);

  const addToCart = async (product) => {
    if (!product) return;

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

    try {
      setLoadingId(product.id);

      const res = await api.post("/api/cart", {
        product_id: product.id,
        quantity: 1,
      });

      setCart(res.data.cart || []);

      showNotification(
        "Product added to cart",
        "success"
      );

    } catch (err) {
      console.error(
        "ADD TO CART ERROR:",
        err.response?.data || err
      );

      showNotification(
        err.response?.data?.message ||
          "Failed to add product to cart",
        "error"
      );

    } finally {
      setLoadingId(null);
    }
  };

  const closeNotification = () => {
    setNotify({ message: "", type: "" });

    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
      notificationTimer.current = null;
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        setCart,
        addToCart,
        loadingId,
      }}
    >
      <View className="flex-1">
        {children}

        {Boolean(notify.message) && (
          <View
            className={`absolute top-12 left-4 right-4 z-[999] rounded-xl p-4 flex-row items-center justify-between shadow-lg ${
              notify.type === "error"
                ? "bg-red-600"
                : "bg-green-600"
            }`}
          >
            <Text className="flex-1 text-white font-medium text-sm">
              {notify.message}
            </Text>

            <Pressable
              onPress={closeNotification}
              className="ml-3 p-1"
              accessibilityLabel="Close notification"
            >
              <Text className="text-white text-lg font-bold">
                ×
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
};
