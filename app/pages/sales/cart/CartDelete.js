
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";

const CartDelete = ({ cartId, handleRemoveItem }) => {
  const [showModal, setShowModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [loading, setLoading] = useState(false);

  const toastTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const handleDelete = async () => {
    if (loading) return;

    try {
      setLoading(true);

      const response = await api.delete(`/api/cart/${cartId}`);

      handleRemoveItem?.(response.data);

      setShowModal(false);
      setShowToast(true);

      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }

      toastTimer.current = setTimeout(() => {
        setShowToast(false);
        toastTimer.current = null;
      }, 3000);

    } catch (error) {
      console.error(
        "Failed to delete cart item:",
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      {/* Delete button */}
      <Pressable
        onPress={() => setShowModal(true)}
        disabled={loading}
        className="p-2 rounded-lg active:bg-gray-700"
        accessibilityRole="button"
        accessibilityLabel="Delete cart item"
      >
        <Ionicons
          name="trash-outline"
          size={21}
          color="#ef4444"
        />
      </Pressable>

      {/* Confirmation modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!loading) setShowModal(false);
        }}
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-5">
          <View className="w-full max-w-sm rounded-2xl bg-white dark:bg-gray-900 p-6">
            {/* Close button */}
            <View className="flex-row justify-end">
              <Pressable
                onPress={() => setShowModal(false)}
                disabled={loading}
                className="p-1"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#9ca3af"
                />
              </Pressable>
            </View>

            {/* Title */}
            <Text className="text-gray-900 dark:text-white text-lg font-bold text-center mb-4">
              Delete Cart Item
            </Text>

            {/* Description */}
            <Text className="text-gray-600 dark:text-gray-300 text-center mb-7">
              Are you sure you want to delete this item?
            </Text>

            {/* Buttons */}
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowModal(false)}
                disabled={loading}
                className="flex-1 py-3 rounded-xl bg-gray-200 dark:bg-gray-700 items-center justify-center"
              >
                <Text className="font-semibold text-gray-800 dark:text-white">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDelete}
                disabled={loading}
                className={`flex-1 py-3 rounded-xl bg-red-600 flex-row items-center justify-center gap-2 ${
                  loading ? "opacity-60" : ""
                }`}
              >
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />
                ) : (
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color="#ffffff"
                  />
                )}

                <Text className="text-white font-semibold">
                  {loading ? "Deleting..." : "Delete"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success toast */}
      {showToast && (
        <View className="absolute bottom-8 left-4 right-4 z-[9999]">
          <View className="bg-green-600 rounded-xl px-4 py-3 flex-row items-center shadow-lg">
            <Ionicons
              name="checkmark-circle"
              size={21}
              color="#ffffff"
            />

            <Text className="text-white font-medium ml-2 flex-1">
              Item removed from cart 🛒
            </Text>

            <Pressable onPress={() => setShowToast(false)}>
              <Ionicons
                name="close"
                size={20}
                color="#ffffff"
              />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
};

export default CartDelete;
