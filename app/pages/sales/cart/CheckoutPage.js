
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import OrderSteps from "../order/OrderSteps";
import { useAuth } from "../../../layout/AuthProvider";

const CheckoutModal = ({
  open,
  setOpen,
  cart = [],
  setSavedCount,
}) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const authContext = useAuth();
  const user = authContext?.user ?? authContext ?? null;

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address: "",
    addressSecond: "",
    city: "",
    state: "",
    zip: "",
    payment_method: "cod",
  });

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

  // API image URL helper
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

  // Update form fields
  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Automatically load user information
  useEffect(() => {
    if (!open) return;

    let active = true;

    const fetchUser = async () => {
      try {
        setLoading(true);

        const res = await api.get("/api/user");

        if (!active) return;

        const userData = res.data;

        setForm((previous) => ({
          ...previous,
          first_name: userData.first_name || "",
          last_name: userData.last_name || "",
          email: userData.email || "",
          phone: userData.phone || "",
          address: userData.address || "",
          addressSecond: userData.addressSecond || "",
          city: userData.city || "",
          state: userData.state || "",
          zip: userData.zip || "",
        }));
      } catch (error) {
        console.error(
          "CHECKOUT USER ERROR:",
          error.response?.data || error.message
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchUser();

    return () => {
      active = false;
    };
  }, [open]);

  // Calculate subtotal in USD
  const subTotalUSD = cart.reduce((total, item) => {
    const currency = item?.product?.currency || "USD";

    const price = Number(
      item?.price ?? item?.product?.price ?? 0
    );

    const quantity = Number(item?.quantity || 1);

    const rate = exchangeRatesToUSD[currency] || 1;

    return total + price * quantity * rate;
  }, 0);

  // Calculate discounts in USD
  const discountUSD = cart.reduce((total, item) => {
    const currency = item?.product?.currency || "USD";

    const discount = Number(item?.product?.discount || 0);

    const rate = exchangeRatesToUSD[currency] || 1;

    return total + discount * rate;
  }, 0);

  const totalInUSD = subTotalUSD - discountUSD;

  // Original currency totals
  const subtotal = cart.reduce((acc, item) => {
    const price = Number(item?.product?.price || 0);
    const quantity = Number(item?.quantity || 1);

    return acc + price * quantity;
  }, 0);

  const discount = cart.reduce((total, item) => {
    return total + Number(item?.product?.discount || 0);
  }, 0);

  // Order data
  const orderData = {
    user_id: user?.id,

    first_name: form.first_name,
    last_name: form.last_name,
    email: form.email,
    phone: form.phone,

    address: form.address,
    addressSecond: form.addressSecond,
    city: form.city,
    state: form.state,
    zip: form.zip,

    payment_method: form.payment_method,

    subtotal: subtotal,
    discount: 0,
    total_price: subtotal,

    items: cart.map((item) => ({
      product_id: item.product?.id,
      name: item.product?.title,
      price: Number(item.product?.price || 0),
      quantity: Number(item.quantity || 1),

      image: item.product?.images?.[0]?.image_path
        ? getImageUrl(item.product.images[0].image_path)
        : null,

      description: item.product?.description
        ? item.product.description
            .split(" ")
            .slice(0, 20)
            .join(" ") + "..."
        : "",
    })),
  };

  // Reusable input component
  const FormInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = "default",
    autoCapitalize = "sentences",
  }) => (
    <View className="mb-4">
      <Text className="text-gray-800 dark:text-gray-200 font-semibold text-sm mb-2">
        {label}
      </Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9ca3af"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        className="w-full bg-white dark:bg-gray-800 text-gray-900 dark:text-white border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-3"
      />
    </View>
  );

  if (!open) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setOpen(false)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 bg-black/70 justify-center"
      >
        <View className="flex-1 bg-gray-50 dark:bg-gray-950 mt-10 rounded-t-3xl overflow-hidden">

          {/* Header */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-800">
            <View>
              <Text className="text-gray-900 dark:text-white font-bold text-lg">
                Checkout
              </Text>

              <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                Step {step} of 3
              </Text>
            </View>

            <Pressable
              onPress={() => setOpen(false)}
              className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-800 items-center justify-center"
            >
              <Ionicons
                name="close"
                size={23}
                color="#9ca3af"
              />
            </Pressable>
          </View>

          {/* Progress indicator */}
          <View className="flex-row px-5 py-3 gap-2">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className={`h-1.5 flex-1 rounded-full ${
                  step >= item
                    ? "bg-blue-600"
                    : "bg-gray-300 dark:bg-gray-700"
                }`}
              />
            ))}
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              paddingHorizontal: 18,
              paddingTop: 15,
              paddingBottom: 40,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ================= STEP 1 ================= */}
            {step === 1 && (
              <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
                <Text className="text-gray-900 dark:text-white text-xl font-bold mb-6">
                  User Information
                </Text>

                {loading && (
                  <View className="flex-row items-center mb-4">
                    <ActivityIndicator color="#2563eb" />

                    <Text className="text-gray-500 ml-2 text-sm">
                      Loading your information...
                    </Text>
                  </View>
                )}

                <FormInput
                  label="First Name"
                  value={form.first_name}
                  placeholder="First name"
                  onChangeText={(value) =>
                    updateForm("first_name", value)
                  }
                />

                <FormInput
                  label="Last Name"
                  value={form.last_name}
                  placeholder="Last name"
                  onChangeText={(value) =>
                    updateForm("last_name", value)
                  }
                />

                <FormInput
                  label="Email Address"
                  value={form.email}
                  placeholder="Email address"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onChangeText={(value) =>
                    updateForm("email", value)
                  }
                />

                <FormInput
                  label="Phone Number"
                  value={form.phone}
                  placeholder="+234 801 234 5678"
                  keyboardType="phone-pad"
                  onChangeText={(value) =>
                    updateForm("phone", value)
                  }
                />

                <FormInput
                  label="Address Line 1"
                  value={form.address}
                  placeholder="Apartment, suite, street address"
                  onChangeText={(value) =>
                    updateForm("address", value)
                  }
                />

                <FormInput
                  label="Street Address Line 2 (Optional)"
                  value={form.addressSecond}
                  placeholder="Apartment, suite, additional address"
                  onChangeText={(value) =>
                    updateForm("addressSecond", value)
                  }
                />

                <FormInput
                  label="Country"
                  value={form.city}
                  placeholder="Country"
                  onChangeText={(value) =>
                    updateForm("city", value)
                  }
                />

                <FormInput
                  label="State / City"
                  value={form.state}
                  placeholder="State or city"
                  onChangeText={(value) =>
                    updateForm("state", value)
                  }
                />

                <FormInput
                  label="ZIP Code"
                  value={form.zip}
                  placeholder="ZIP code"
                  keyboardType="default"
                  onChangeText={(value) =>
                    updateForm("zip", value)
                  }
                />

                {/* Step 1 buttons */}
                <View className="flex-row gap-3 mt-4">
                  <Pressable
                    onPress={() => setOpen(false)}
                    className="flex-1 bg-gray-500 rounded-xl py-3 items-center"
                  >
                    <Text className="text-white font-bold">
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setStep(2)}
                    className="flex-1 bg-blue-600 rounded-xl py-3 items-center"
                  >
                    <Text className="text-white font-bold">
                      Continue
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* ================= STEP 2 ================= */}
            {step === 2 && (
              <View className="bg-white dark:bg-gray-900 rounded-2xl p-5">
                <Text className="text-gray-900 dark:text-white text-xl font-bold mb-5">
                  Order Summary
                </Text>

                {/* Products */}
                {cart.map((item) => {
                  const product = item.product || {};
                  const currency = product.currency || "USD";
                  const symbol = symbols[currency] || currency;

                  const imagePath =
                    product.images?.[0]?.image_path;

                  const imageUrl = getImageUrl(imagePath);

                  return (
                    <View
                      key={item.id}
                      className="flex-row gap-3 mb-4 p-3 border border-gray-200 dark:border-gray-700 rounded-xl"
                    >
                      {imageUrl ? (
                        <Image
                          source={{ uri: imageUrl }}
                          className="w-20 h-20 rounded-lg bg-gray-100 dark:bg-gray-800"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="w-20 h-20 rounded-lg bg-gray-100 dark:bg-gray-800 items-center justify-center">
                          <Ionicons
                            name="image-outline"
                            size={30}
                            color="#9ca3af"
                          />
                        </View>
                      )}

                      <View className="flex-1">
                        <Text className="text-gray-900 dark:text-white font-bold text-sm mb-2">
                          {product.title}
                        </Text>

                        <Text className="text-gray-600 dark:text-gray-300 text-xs mb-1">
                          Quantity: {item.quantity}
                        </Text>

                        <Text className="text-gray-600 dark:text-gray-300 text-xs mb-1">
                          Price: {symbol}
                          {Number(product.price || 0).toFixed(2)}
                        </Text>

                        <Text
                          className="text-gray-500 dark:text-gray-400 text-xs"
                          numberOfLines={3}
                        >
                          {product.description || "No description"}
                        </Text>
                      </View>
                    </View>
                  );
                })}

                {/* Totals */}
                <View className="gap-3 mt-3">
                  <View className="flex-row justify-between">
                    <Text className="text-gray-700 dark:text-gray-300">
                      Subtotal
                    </Text>

                    <Text className="text-gray-900 dark:text-white font-semibold">
                      ${subTotalUSD.toFixed(2)}
                    </Text>
                  </View>

                  <View className="flex-row justify-between">
                    <Text className="text-gray-700 dark:text-gray-300">
                      Discount
                    </Text>

                    <Text className="text-red-600 font-semibold">
                      -${discountUSD.toFixed(2)}
                    </Text>
                  </View>

                  <View className="border-t border-gray-300 dark:border-gray-700 pt-3 flex-row justify-between">
                    <Text className="text-gray-900 dark:text-white font-bold text-base">
                      Total
                    </Text>

                    <Text className="text-green-600 font-bold text-lg">
                      ${totalInUSD.toFixed(2)}
                    </Text>
                  </View>
                </View>

                {/* Delivery information */}
                <View className="mt-6 border border-blue-500 rounded-xl p-4">
                  <Text className="text-gray-900 dark:text-white font-bold mb-3">
                    Deliver To
                  </Text>

                  <View className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                    <View className="flex-row justify-between items-center mb-3">
                      <Text className="text-gray-900 dark:text-white font-semibold">
                        Delivery Address
                      </Text>

                      <Text className="text-green-600 text-xs font-semibold bg-green-100 px-2 py-1 rounded">
                        Default
                      </Text>
                    </View>

                    <Text className="text-gray-900 dark:text-white font-bold text-sm mb-3">
                      {form.first_name} {form.last_name}
                    </Text>

                    <View className="flex-row items-center gap-2 mb-2">
                      <Ionicons
                        name="call-outline"
                        size={17}
                        color="#6b7280"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 text-sm">
                        {form.phone}
                      </Text>
                    </View>

                    <View className="flex-row items-start gap-2">
                      <Ionicons
                        name="location-outline"
                        size={18}
                        color="#6b7280"
                      />

                      <View className="flex-1">
                        <Text className="text-gray-700 dark:text-gray-300 text-sm">
                          {form.address}
                        </Text>

                        {!!form.addressSecond && (
                          <Text className="text-gray-700 dark:text-gray-300 text-sm mt-1">
                            {form.addressSecond}
                          </Text>
                        )}

                        {!!(form.city || form.state) && (
                          <Text className="text-gray-700 dark:text-gray-300 text-sm mt-1">
                            {form.city}
                            {form.city && form.state ? ", " : ""}
                            {form.state}
                          </Text>
                        )}

                        {!!form.zip && (
                          <Text className="text-gray-700 dark:text-gray-300 text-sm mt-1">
                            ZIP: {form.zip}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>
                </View>

                {/* Step 2 buttons */}
                <View className="flex-row justify-between gap-3 mt-6">
                  <Pressable
                    onPress={() => setStep(1)}
                    className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-xl py-3 items-center"
                  >
                    <Text className="text-gray-800 dark:text-white font-bold">
                      Back
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setStep(3)}
                    className="flex-1 bg-blue-600 rounded-xl py-3 items-center"
                  >
                    <Text className="text-white font-bold">
                      Continue
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* ================= STEP 3 ================= */}
            {step === 3 && (
              <View className="flex-1">
                <OrderSteps
                  form={form}
                  setForm={setForm}
                  orderData={orderData}
                  setStep={setStep}
                  setSavedCount={setSavedCount}
                  cart={cart}
                />
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default CheckoutModal;
