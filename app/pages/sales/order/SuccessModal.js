
import React from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../layout/AuthProvider";

export default function SuccessModal({
  onClose,
  type = "order",
  message = "Action completed successfully!",
  onViewOrders,
  onContinueShopping,
}) {
  const authContext = useAuth();
  const user = authContext?.user ?? authContext ?? null;

  const config = {
    order: {
      title: "Order Successful 🎉",
      icon: "cart-outline",
      iconColor: "#16A34A",
      primaryBtn: "View Orders",
      secondaryBtn: "Continue Shopping",
    },
    save: {
      title: "Saved Successfully 💾",
      icon: "save-outline",
      iconColor: "#2563EB",
      primaryBtn: "View Drafts",
      secondaryBtn: "Continue Shopping",
    },
    payment: {
      title: "Payment Successful 🎉",
      icon: "checkmark-circle-outline",
      iconColor: "#16A34A",
      primaryBtn: "View Orders",
      secondaryBtn: "Continue Shopping",
    },
  };

  const current = config[type] || config.order;

  const handlePrimary = () => {
    if (onViewOrders) {
      onViewOrders({
        role: user?.role,
        destination:
          user?.role === "admin"
            ? "AdminDashboard"
            : "StudentDashboard",
        type,
      });
    }

    onClose?.();
  };

  const handleSecondary = () => {
    if (onContinueShopping) {
      onContinueShopping();
    }

    onClose?.();
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/90 justify-center items-center px-5">
        <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl p-6 items-center shadow-2xl">
          {/* ICON */}
          <View className="bg-green-100 dark:bg-green-950 w-24 h-24 rounded-full items-center justify-center mb-5">
            <Ionicons
              name={current.icon}
              size={48}
              color={current.iconColor}
            />
          </View>

          {/* TITLE */}
          <Text className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-3">
            {current.title}
          </Text>

          {/* MESSAGE */}
          <Text className="text-sm text-center text-gray-600 dark:text-gray-300 mb-7">
            {message}
          </Text>

          {/* ACTION BUTTONS */}
          <View className="w-full gap-3">
            <Pressable
              onPress={handlePrimary}
              className="w-full bg-blue-600 py-4 rounded-xl items-center active:bg-blue-700"
            >
              <Text className="text-white font-bold text-sm">
                {current.primaryBtn}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSecondary}
              className="w-full bg-gray-100 dark:bg-gray-800 py-4 rounded-xl items-center"
            >
              <Text className="text-gray-800 dark:text-white font-bold text-sm">
                {current.secondaryBtn}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
