
import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  FlatList,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";
import EditProductModal from "./EditProductModal";

export default function MyProducts() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modal, setModal] = useState(false);

  const [deleteModal, setDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const symbols = {
    USD: "$",
    NGN: "₦",
    EUR: "€",
    GBP: "£",
  };

  const getBaseUrl = () => {
    const base = api.defaults?.baseURL || "http://127.0.0.1:8000/api";
    return base.replace(/\/api\/?$/, "").replace(/\/$/, "");
  };

  const getImageUrl = (path) => {
    if (!path) return null;

    if (
      path.startsWith("http://") ||
      path.startsWith("https://") ||
      path.startsWith("file://")
    ) {
      return path;
    }

    return `${getBaseUrl()}/storage/${path.replace(/^\/+/, "")}`;
  };

  const fetchProducts = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const res = await api.get("/api/my-products");
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch products error:", err);
      Alert.alert("Error", "Unable to load your products.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProducts(false);
  };

  const openModal = (product) => {
    setSelectedProduct(product);
    setModal(true);
  };

  const closeEditModal = () => {
    setModal(false);
    setSelectedProduct(null);
  };

  const askDeleteProduct = (product) => {
    setProductToDelete(product);
    setDeleteModal(true);
  };

  const deleteProduct = async () => {
    if (!productToDelete || deleting) return;

    try {
      setDeleting(true);

      const productId = productToDelete.id;

      await api.delete(`/api/my-product/${productId}`);

      setProducts((prev) =>
        prev.filter((p) => p.id !== productId)
      );

      setDeleteModal(false);
      setProductToDelete(null);

      Alert.alert("Deleted", "Product deleted successfully.");
    } catch (err) {
      console.error("Delete product error:", err);

      Alert.alert(
        "Error",
        err?.response?.data?.message || "Unable to delete this product."
      );
    } finally {
      setDeleting(false);
    }
  };

  const renderProduct = ({ item: p }) => {
    const firstImage = getImageUrl(
      p.images?.[0]?.image_path
    );

    const symbol = symbols[p.currency] || p.currency || "";

    const price = Number(p.price) || 0;
    const discount = Number(p.discount) || 0;

    const discountedPrice =
      price - (price * discount) / 100;

    return (
      <View className="flex-1 bg-white dark:bg-gray-900 border border-blue-900 rounded-xl p-3 shadow-sm">
        <View className="relative">
          {firstImage ? (
            <Image
              source={{ uri: firstImage }}
              className="w-full h-40 rounded-lg bg-gray-200"
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-40 rounded-lg bg-gray-200 items-center justify-center">
              <Ionicons
                name="image-outline"
                size={42}
                color="#9ca3af"
              />
              <Text className="text-gray-500 text-xs mt-1">
                No image
              </Text>
            </View>
          )}

          <View className="absolute top-2 right-2 gap-2">
            <Pressable
              onPress={() => openModal(p)}
              className="bg-gray-800 px-3 py-2 rounded-lg flex-row items-center"
            >
              <Ionicons name="create-outline" size={15} color="white" />
              <Text className="text-white text-xs font-semibold ml-1">
                Edit
              </Text>
            </Pressable>

            <Pressable
              onPress={() => askDeleteProduct(p)}
              className="bg-red-600 px-3 py-2 rounded-lg flex-row items-center"
            >
              <Ionicons name="trash-outline" size={15} color="white" />
              <Text className="text-white text-xs font-semibold ml-1">
                Delete
              </Text>
            </Pressable>
          </View>
        </View>

        <Text
          className="text-gray-900 dark:text-white font-bold text-base mt-3"
          numberOfLines={2}
        >
          {p.title}
        </Text>

        <View className="flex-row items-center flex-wrap mt-2">
          {discount > 0 ? (
            <>
              <Text className="text-gray-500 line-through text-sm mr-2">
                {symbol}{price.toFixed(2)}
              </Text>

              <Text className="text-green-600 font-bold text-sm">
                {symbol}{discountedPrice.toFixed(2)}
              </Text>
            </>
          ) : (
            <Text className="text-gray-900 dark:text-white font-semibold text-sm">
              {symbol}{price.toFixed(2)}
            </Text>
          )}
        </View>

        {p.stock !== undefined && (
          <Text className="text-gray-500 dark:text-gray-400 text-xs mt-2">
            Stock: {p.stock}
          </Text>
        )}
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950 px-4 pt-4">
      <View className="border-b-2 border-blue-700 pb-3 mb-5">
        <Text className="text-gray-900 dark:text-white text-2xl font-bold">
          Product Lists
        </Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563eb" />
          <Text className="text-gray-500 mt-3">
            Loading products...
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ paddingBottom: 30, flexGrow: 1 }}
          ItemSeparatorComponent={() => <View className="h-3" />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2563eb"]}
            />
          }
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-16">
              <Ionicons
                name="cube-outline"
                size={55}
                color="#9ca3af"
              />
              <Text className="text-gray-500 dark:text-gray-400 mt-3 text-base">
                No products found
              </Text>
            </View>
          }
        />
      )}

      {/* Delete confirmation */}
      <Modal
        visible={deleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setDeleteModal(false);
        }}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="bg-white dark:bg-gray-900 w-full rounded-2xl p-5">
            <View className="items-center mb-3">
              <Ionicons
                name="warning-outline"
                size={48}
                color="#dc2626"
              />
            </View>

            <Text className="text-gray-900 dark:text-white font-bold text-xl text-center">
              Delete Product?
            </Text>

            <Text className="text-gray-600 dark:text-gray-300 text-center mt-3">
              You are about to delete "{productToDelete?.title}".
              This action cannot be undone.
            </Text>

            <View className="flex-row gap-3 mt-6">
              <Pressable
                onPress={() => setDeleteModal(false)}
                disabled={deleting}
                className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-lg py-3 items-center"
              >
                <Text className="text-gray-800 dark:text-white font-semibold">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={deleteProduct}
                disabled={deleting}
                className="flex-1 bg-red-600 rounded-lg py-3 items-center justify-center"
              >
                {deleting ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-semibold">
                    Yes, delete
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit product modal */}
      {modal && selectedProduct && (
        <EditProductModal
          product={selectedProduct}
          setModal={closeEditModal}
          fetchProducts={() => fetchProducts(false)}
        />
      )}
    </View>
  );
}
