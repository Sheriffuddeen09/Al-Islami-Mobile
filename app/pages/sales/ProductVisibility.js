
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function ProductVisibility({
  onBackToDashboard,
  onContact,
}) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [upgradingId, setUpgradingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);

  const [adsWatched, setAdsWatched] = useState(0);

  const [badges, setBadges] = useState({
    total: 0,
  });

  const visibilityOptions = [
    {
      value: "25",
      title: "1/4 Locations",
      badges: 80,
      months: 1,
      description:
        "Visible to approximately one quarter of available locations.",
      icon: "location-outline",
    },
    {
      value: "50",
      title: "1/2 Locations",
      badges: 180,
      months: 2,
      description:
        "Visible to approximately half of available locations.",
      icon: "location-outline",
    },
    {
      value: "75",
      title: "3/4 Locations",
      badges: 270,
      months: 3,
      description:
        "Visible to approximately three quarters of available locations.",
      icon: "globe-outline",
    },
    {
      value: "100",
      title: "All Locations",
      badges: 300,
      months: 4,
      description:
        "Visible across all available locations.",
      icon: "globe-outline",
    },
  ];

  const apiBaseURL =
    api?.defaults?.baseURL || "http://127.0.0.1:8000/api";

  const storageBaseURL = `${apiBaseURL
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "")}/storage/`;

  const getProductImage = (product) => {
    const path = product?.images?.[0]?.image_path;

    if (!path) return null;

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${storageBaseURL}${path.replace(/^\/+/, "")}`;
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  useEffect(() => {
    fetchProducts();
    fetchBadges();
  }, []);

  const fetchBadges = async () => {
    try {
      const response = await api.get("/api/user/badges");

      setBadges(response.data || { total: 0 });
    } catch (error) {
      setBadges({ total: 0 });
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);

      const response = await api.get(
        "/api/my-products/visibility"
      );

      setProducts(response.data.products || []);
    } catch (error) {
      console.error(error);

      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleWatchAd = async () => {
    if (adsWatched >= 6) return;

    try {
      const response = await api.post("/api/student/watch-ad");

      setBadges({
        total: response.data.total,
      });

      setAdsWatched((prev) => prev + 1);

      Alert.alert("Success", "You earned 5 badges!");
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to watch ad."
      );
    }
  };

  const openRenewModal = (product) => {
    setSelectedProduct(product);
    setSelectedPlan(null);
    setShowModal(true);
  };

  const closeRenewModal = () => {
    setShowModal(false);
    setSelectedProduct(null);
    setSelectedPlan(null);
  };

  const renewVisibility = async () => {
    if (!selectedProduct || !selectedPlan) {
      Alert.alert("Notice", "Select a visibility plan.");
      return;
    }

    try {
      setUpgradingId(selectedProduct.id);

      const response = await api.post(
        `/api/product/${selectedProduct.id}/visibility`,
        {
          visibility: selectedPlan.value,
        }
      );

      Alert.alert(
        "Success",
        response.data.message || "Visibility updated successfully."
      );

      setShowUnlockModal(false);
      setShowModal(false);

      setSelectedProduct(null);
      setSelectedPlan(null);

      await fetchProducts();
      await fetchBadges();
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to renew visibility."
      );
    } finally {
      setUpgradingId(null);
    }
  };

  const deleteVisibility = (product) => {
    Alert.alert(
      "Remove Visibility",
      "Are you sure you want to remove the expired visibility?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => confirmDeleteVisibility(product),
        },
      ]
    );
  };

  const confirmDeleteVisibility = async (product) => {
    try {
      setDeletingId(product.id);

      const response = await api.delete(
        `/api/product/${product.id}/visibility`
      );

      Alert.alert(
        "Success",
        response.data.message || "Visibility deleted."
      );

      await fetchProducts();
    } catch (error) {
      Alert.alert(
        "Error",
        error.response?.data?.message ||
          "Unable to delete visibility."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const closeUnlockModal = () => {
    setShowUnlockModal(false);
  };

  // LOADING
  if (loading) {
    return (
      <ScrollView
        className="flex-1 bg-white"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 35,
          paddingBottom: 40,
        }}
      >
        <View className="gap-4">
          {[1, 2, 3].map((item) => (
            <View
              key={item}
              className="h-48 rounded-3xl bg-gray-200"
            />
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 25,
          paddingBottom: 50,
        }}
      >
        {/* HEADER */}
        <View className="mb-8 gap-4">
          <View>
            <Text className="text-3xl font-bold text-gray-900">
              Product Visibility
            </Text>

            <Text className="text-gray-600 mt-2">
              Manage how far your products can reach beyond your location.
            </Text>
          </View>

          <Pressable
            onPress={onBackToDashboard}
            className="self-start px-5 py-3 rounded-xl border border-gray-300"
          >
            <Text className="font-semibold text-gray-800">
              Back to Dashboard
            </Text>
          </Pressable>
        </View>

        {/* NO PRODUCTS */}
        {products.length === 0 ? (
          <View className="items-center justify-center py-20 rounded-3xl border border-gray-200 bg-white">
            <Ionicons
              name="globe-outline"
              size={55}
              color="#9CA3AF"
            />

            <Text className="text-2xl font-bold mt-4 text-gray-900">
              No Products
            </Text>

            <Text className="mt-2 text-gray-500 text-center px-5">
              You don't have any products to manage.
            </Text>
          </View>
        ) : (
          <View className="gap-5">
            {products.map((product) => {
              const isVisibilitySelected =
                product.visibility_unlocked &&
                product.visibility_expires_at;

              const isExpired =
                isVisibilitySelected &&
                new Date(product.visibility_expires_at) < new Date();

              const isActive = product.visibility_active;

              const isUpgrading =
                upgradingId === product.id;

              const isDeleting =
                deletingId === product.id;

              const imageUrl = getProductImage(product);

              return (
                <View
                  key={product.id}
                  className="bg-white border border-gray-200 rounded-3xl overflow-hidden"
                >
                  {/* PRODUCT IMAGE */}
                  {imageUrl ? (
                    <Image
                      source={{ uri: imageUrl }}
                      className="w-full h-56"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="w-full h-56 bg-gray-100 items-center justify-center">
                      <Ionicons
                        name="image-outline"
                        size={55}
                        color="#9CA3AF"
                      />
                      <Text className="text-gray-400 mt-2">
                        No product image
                      </Text>
                    </View>
                  )}

                  {/* PRODUCT BODY */}
                  <View className="p-5 gap-5">
                    {/* PRODUCT DETAILS */}
                    <View className="flex-1">
                      <Text className="text-xl font-bold text-gray-900">
                        {product.title}
                      </Text>

                      <View className="flex-row items-center gap-2 mt-3">
                        <Ionicons
                          name="location-outline"
                          size={17}
                          color="#6B7280"
                        />

                        <Text className="text-sm text-gray-600 flex-1">
                          {product.location || "Location not set"}
                        </Text>
                      </View>

                      {/* CURRENT VISIBILITY */}
                      <View className="mt-4 p-3 border border-blue-500 rounded-lg self-start">
                        <Text className="text-xs text-gray-500">
                          Current Visibility
                        </Text>

                        <Text className="font-semibold mt-1 text-gray-900">
                          {product.visibility_label ||
                            "Only your location"}
                        </Text>
                      </View>
                    </View>

                    {/* EXPIRY STATUS */}
                    <View
                      className={`rounded-2xl px-4 py-3 ${
                        isExpired ? "bg-red-50" : "bg-green-50"
                      }`}
                    >
                      <View className="flex-row items-center gap-2">
                        <Ionicons
                          name={
                            isExpired
                              ? "time-outline"
                              : isVisibilitySelected
                              ? "checkmark-circle-outline"
                              : "time-outline"
                          }
                          size={19}
                          color={
                            isExpired
                              ? "#EF4444"
                              : isVisibilitySelected
                              ? "#16A34A"
                              : "#9CA3AF"
                          }
                        />

                        <Text
                          className={`font-bold ${
                            isExpired
                              ? "text-red-700"
                              : "text-green-700"
                          }`}
                        >
                          {isExpired
                            ? "Visibility Expired"
                            : isVisibilitySelected
                            ? "Visibility Active"
                            : "Visibility Not Selected"}
                        </Text>
                      </View>

                      {isVisibilitySelected && (
                        <Text
                          className={`text-sm mt-2 ml-7 ${
                            isExpired
                              ? "text-red-700"
                              : "text-green-700"
                          }`}
                        >
                          {isExpired ? "Expired on " : "Expires on "}
                          {formatDate(product.visibility_expires_at)}
                        </Text>
                      )}
                    </View>

                    {/* ACTIONS */}
                    <View className="gap-3">
                      {isExpired ? (
                        <>
                          {/* RENEW */}
                          <Pressable
                            disabled={isUpgrading}
                            onPress={() => openRenewModal(product)}
                            className={`w-full flex-row items-center justify-center gap-2 bg-blue-600 rounded-xl py-3 ${
                              isUpgrading ? "opacity-50" : ""
                            }`}
                          >
                            {isUpgrading ? (
                              <ActivityIndicator color="white" />
                            ) : (
                              <Ionicons
                                name="refresh"
                                size={20}
                                color="white"
                              />
                            )}

                            <Text className="text-white font-semibold">
                              Renew
                            </Text>
                          </Pressable>

                          {/* DELETE */}
                          <Pressable
                            disabled={isDeleting}
                            onPress={() => deleteVisibility(product)}
                            className={`w-full flex-row items-center justify-center gap-2 border border-red-500 rounded-xl py-3 ${
                              isDeleting ? "opacity-50" : ""
                            }`}
                          >
                            {isDeleting ? (
                              <ActivityIndicator color="#DC2626" />
                            ) : (
                              <Ionicons
                                name="trash-outline"
                                size={20}
                                color="#DC2626"
                              />
                            )}

                            <Text className="text-red-600 font-semibold">
                              Delete
                            </Text>
                          </Pressable>
                        </>
                      ) : isActive ? (
                        <View className="p-3">
                          <Text className="text-center text-sm text-green-700">
                            Visibility is currently active.
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => openRenewModal(product)}
                          className="w-full bg-blue-600 rounded-xl py-3"
                        >
                          <Text className="text-white text-center font-semibold">
                            Upgrade Visibility
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* RENEW VISIBILITY MODAL */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={closeRenewModal}
      >
        <View className="flex-1 bg-black/60 justify-center px-4 py-6">
          <View className="bg-white rounded-3xl max-h-[90%] overflow-hidden">
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 22 }}
            >
              {/* HEADER */}
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-2xl font-bold text-gray-900">
                    Update Visibility
                  </Text>

                  <Text className="text-sm text-gray-500 mt-1">
                    {selectedProduct?.title}
                  </Text>
                </View>

                <Pressable
                  onPress={closeRenewModal}
                  className="p-2"
                >
                  <Ionicons
                    name="close"
                    size={27}
                    color="#374151"
                  />
                </Pressable>
              </View>

              {/* VISIBILITY OPTIONS */}
              <View className="gap-4 mt-6">
                {visibilityOptions.map((option) => {
                  const selected =
                    selectedPlan?.value === option.value;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setSelectedPlan(option)}
                      className={`p-5 rounded-2xl border-2 ${
                        selected
                          ? "border-blue-600 bg-blue-50"
                          : "border-gray-200 bg-white"
                      }`}
                    >
                      <View className="flex-row items-center justify-between">
                        <Ionicons
                          name={option.icon}
                          size={27}
                          color={selected ? "#2563EB" : "#6B7280"}
                        />

                        <View className="flex-row items-center gap-1">
                          <MaterialCommunityIcons
                            name="medal"
                            size={19}
                            color="#D97706"
                          />

                          <Text className="font-bold text-gray-900">
                            {option.badges}
                          </Text>
                        </View>
                      </View>

                      <Text className="font-bold text-lg mt-4 text-gray-900">
                        {option.title}
                      </Text>

                      <Text className="text-sm text-gray-500 mt-2">
                        {option.description}
                      </Text>

                      <Text className="text-sm font-semibold mt-3 text-gray-800">
                        {option.months}{" "}
                        {option.months === 1 ? "month" : "months"}
                      </Text>

                      {selected && (
                        <View className="flex-row items-center mt-3 gap-1">
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color="#2563EB"
                          />
                          <Text className="text-blue-700 font-semibold text-sm">
                            Selected
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {/* CONFIRM */}
              <Pressable
                onPress={() => setShowUnlockModal(true)}
                disabled={!selectedPlan}
                className={`mt-6 w-full rounded-xl py-4 ${
                  selectedPlan ? "bg-blue-600" : "bg-gray-400"
                }`}
              >
                <Text className="text-white text-center font-bold">
                  Upgrade with Badges
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* UNLOCK / BADGES MODAL */}
      <Modal
        visible={showUnlockModal}
        transparent
        animationType="fade"
        onRequestClose={closeUnlockModal}
      >
        <View className="flex-1 bg-black/50 justify-center items-center px-5">
          <View className="bg-white rounded-2xl p-5 w-full max-w-sm">
            {/* CLOSE */}
            <Pressable
              onPress={closeUnlockModal}
              className="absolute top-3 right-3 z-10 p-1"
            >
              <Ionicons
                name="close-circle"
                size={30}
                color="#374151"
              />
            </Pressable>

            {/* TITLE */}
            <View className="flex-row items-center justify-center gap-2 mt-2">
              <Ionicons
                name="lock-closed"
                size={23}
                color="#111827"
              />

              <Text className="font-bold text-base text-gray-900">
                Unlock Product Visibility
              </Text>
            </View>

            <View className="border-b border-gray-200 mt-4" />

            {/* WATCH AD */}
            <Pressable
              disabled={adsWatched >= 6}
              onPress={handleWatchAd}
              className={`self-center w-52 py-3 mt-8 mb-8 rounded-lg ${
                adsWatched >= 6
                  ? "bg-gray-300"
                  : "bg-blue-600"
              }`}
            >
              <Text className="text-white text-xs text-center font-semibold">
                Watch Ad (+5 badges) ({adsWatched}/6)
              </Text>
            </Pressable>

            {/* BADGES REQUIRED */}
            <View className="items-center gap-3 mb-8">
              <View className="w-12 h-12 rounded-full border-2 border-gray-900 items-center justify-center">
                <Ionicons
                  name="lock-closed"
                  size={22}
                  color="#111827"
                />
              </View>

              <Text className="font-bold text-sm text-gray-900 text-center">
                Badges Required{" "}
                {selectedPlan?.badges ?? 0} 🏅
              </Text>
            </View>

            {/* UPDATE BUTTON */}
            <Pressable
              disabled={
                !selectedPlan ||
                badges?.total < (selectedPlan?.badges ?? 0) ||
                upgradingId !== null
              }
              onPress={renewVisibility}
              className={`w-full py-4 rounded-full ${
                selectedPlan &&
                badges?.total >= selectedPlan.badges &&
                upgradingId === null
                  ? "bg-red-600"
                  : "bg-gray-400"
              }`}
            >
              {upgradingId ? (
                <View className="flex-row justify-center items-center gap-2">
                  <ActivityIndicator color="white" />

                  <Text className="text-white font-bold">
                    Updating
                  </Text>
                </View>
              ) : (
                <Text className="text-white text-center font-bold">
                  {selectedPlan
                    ? "Update With Badges"
                    : "Select a Visibility Plan"}
                </Text>
              )}
            </Pressable>

            {/* INSUFFICIENT BADGES */}
            {selectedPlan &&
              badges?.total < selectedPlan.badges && (
                <Text className="text-sm text-red-500 mt-3 font-semibold text-center">
                  Your badge balance is low. Watch ads or pass an exam to earn badges.
                </Text>
              )}

            {/* BALANCE */}
            <View className="items-center mt-5 gap-3">
              <Text className="font-bold text-sm text-gray-900">
                Balance: {badges?.total ?? 0} 🏅
              </Text>

              {(badges?.total ?? 0) < 20 && (
                <Pressable onPress={onContact}>
                  <Text className="font-bold text-blue-700 text-sm">
                    Inquiry for more Badges 🏅
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
