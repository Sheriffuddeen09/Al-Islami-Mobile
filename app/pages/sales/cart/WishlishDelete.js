
import React, { useEffect, useRef, useState } from "react";

import {
  View,
  Text,
  Pressable,
  Modal,
  ActivityIndicator,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import api from "../../../Api/axios";

const WishlistDelete = ({ wishlistId, handleRemoveItem }) => {
  const [showModal, setShowModal] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [loading, setLoading] = useState(false);

  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleDelete = async () => {
    if (loading) return;

    try {
      setLoading(true);

      const response = await api.delete(
        `/api/wishlist/${wishlistId}`
      );

      handleRemoveItem?.(response.data);

      setShowModal(false);
      setShowToast(true);

      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }

      toastTimerRef.current = setTimeout(() => {
        setShowToast(false);
      }, 3000);
    } catch (err) {
      console.error(
        "WISHLIST DELETE ERROR:",
        err.response?.data || err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Delete button */}
      <Pressable
        onPress={() => setShowModal(true)}
        disabled={loading}
        className="p-2 rounded-lg active:bg-gray-200 dark:active:bg-gray-700"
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
        <View className="flex-1 bg-black/50 justify-center items-center px-5">
          <View className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-6">

            {/* Close button */}
            <View className="flex-row justify-end">
              <Pressable
                onPress={() => setShowModal(false)}
                disabled={loading}
                className="p-2"
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#9ca3af"
                />
              </Pressable>
            </View>

            {/* Icon */}
            <View className="items-center mb-4">
              <View className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950 items-center justify-center">
                <Ionicons
                  name="trash-outline"
                  size={30}
                  color="#ef4444"
                />
              </View>
            </View>

            {/* Title */}
            <Text className="text-gray-900 dark:text-white text-lg font-bold text-center mb-3">
              Remove Wishlist Item
            </Text>

            <Text className="text-gray-600 dark:text-gray-300 text-center mb-7">
              Are you sure you want to remove this item from your wishlist?
            </Text>

            {/* Buttons */}
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowModal(false)}
                disabled={loading}
                className="flex-1 py-3 bg-gray-200 dark:bg-gray-700 rounded-xl items-center justify-center"
              >
                <Text className="text-gray-800 dark:text-white font-bold">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleDelete}
                disabled={loading}
                className="flex-1 py-3 bg-red-600 rounded-xl flex-row items-center justify-center"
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

                <Text className="text-white font-bold ml-2">
                  {loading ? "Removing..." : "Remove"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Success toast */}
      {showToast && (
        <View className="absolute top-14 left-4 right-4 z-50">
          <View className="bg-green-600 rounded-xl px-4 py-4 flex-row items-center shadow-lg">
            <Ionicons
              name="checkmark-circle"
              size={23}
              color="#ffffff"
            />

            <Text className="text-white font-semibold ml-3 flex-1">
              Item removed from wishlist 🛒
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
    </>
  );
};

export default WishlistDelete;
