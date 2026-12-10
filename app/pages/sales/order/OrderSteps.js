
import React, {
  useState,
  useEffect,
  useRef,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  Modal,
  ActivityIndicator,
  ScrollView,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import SuccessModal from "./SuccessModal";
import { useAuth } from "../../../layout/AuthProvider";

const USE_REAL_ADS = false;

const ads = [
  "https://via.placeholder.com/400x200?text=Ad+1",
  "https://via.placeholder.com/400x200?text=Ad+2",
  "https://via.placeholder.com/400x200?text=Ad+3",
];

const paymentOptions = [
  {
    id: "order",
    title: "Order Product",
    description: "Send order to seller and start processing.",
    emoji: "🛒",
    color: "bg-yellow-500",
    selectedColor: "border-yellow-500",
  },
  {
    id: "save",
    title: "Save for Later",
    description: "Save and continue anytime.",
    emoji: "💾",
    color: "bg-green-600",
    selectedColor: "border-green-600",
  },
];

export default function OrderSteps({
  form,
  setForm,
  orderData,
  setStep,
  setSavedCount,
  cart,
}) {
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const [showAd, setShowAd] = useState(false);
  const [adFinished, setAdFinished] = useState(false);
  const [countdown, setCountdown] = useState(5);

  const [currentAd, setCurrentAd] = useState(0);

  const [success, setSuccess] = useState({
    show: false,
    type: "order",
    message: "",
  });

  const toastTimerRef = useRef(null);
  const checkoutInProgressRef = useRef(false);

  const authContext = useAuth();
  const user = authContext?.user ?? authContext ?? null;

  // Notifications
  const showNotify = (type, message) => {
    setToast({ type, message });

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }

    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Select an action
  const selectOption = (optionId) => {
    if (loading) return;

    setForm((previous) => ({
      ...previous,
      payment_method: optionId,
    }));
  };

  // Start checkout / advertisement
  const handleCheckout = () => {
    if (loading) return;

    if (!form.payment_method) {
      showNotify("error", "Please select an option");
      return;
    }

    // Browser ad scripts are not available in Expo.
    // Connect a native ad SDK separately if real ads are required.

    setCountdown(5);
    setAdFinished(false);
    setCurrentAd(Math.floor(Math.random() * ads.length));
    setShowAd(true);
  };

  // Advertisement countdown
  useEffect(() => {
    if (!showAd || adFinished) return;

    const interval = setInterval(() => {
      setCountdown((previous) => {
        if (previous <= 1) {
          clearInterval(interval);
          setAdFinished(true);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showAd, adFinished]);

  // Save draft or create order
  const handleAfterAd = async () => {
    if (checkoutInProgressRef.current || loading) return;

    checkoutInProgressRef.current = true;

    setShowAd(false);
    setLoading(true);

    try {
      let res;

      // SAVE DRAFT
      if (form.payment_method === "save") {
        res = await api.post("/api/product/save-draft", {
          ...orderData,
          user_id: user?.id,
          status: "draft",
        });

        if (res.data.success) {
          setSuccess({
            show: true,
            type: "save",
            message: res.data.message || "Saved successfully",
          });
        } else {
          showNotify(
            "error",
            res.data.message || "Unable to save draft"
          );
        }
      }

      // PLACE ORDER
      if (form.payment_method === "order") {
        const order_token = `${Date.now()}-${user?.id}`;

        res = await api.post("/api/order/create", {
          ...orderData,
          first_name:
            orderData?.first_name || user?.first_name,
          last_name:
            orderData?.last_name || user?.last_name,
          email:
            orderData?.email || user?.email,
          phone:
            orderData?.phone || user?.phone,
          user_id: user?.id,
          order_token,
          status: "pending",
        });

        if (res.data.success) {
          setSuccess({
            show: true,
            type: "order",
            message: res.data.message || "Order sent!",
          });

          // Laravel clears the cart after successful order creation.
          // No separate DELETE /api/cart requests are needed.
        } else {
          showNotify(
            "error",
            res.data.message || "Unable to place order"
          );
        }
      }
    } catch (err) {
      console.error(
        "CHECKOUT ERROR:",
        err.response?.data || err.message
      );

      if (err.response) {
        showNotify(
          "error",
          err.response.data?.message || "Something went wrong"
        );
      } else {
        showNotify("error", "Network error");
      }
    } finally {
      setLoading(false);
      setAdFinished(false);
      checkoutInProgressRef.current = false;
    }
  };

  const closeSuccess = () => {
    setSuccess({
      show: false,
      type: "",
      message: "",
    });
  };

  return (
    <View className="flex-1 bg-white dark:bg-black">

      {/* Notification */}
      {toast && (
        <View className="absolute top-3 left-4 right-4 z-50">
          <View
            className={`rounded-xl p-4 flex-row items-center shadow-lg ${
              toast.type === "error"
                ? "bg-red-600"
                : "bg-green-600"
            }`}
          >
            <Ionicons
              name={
                toast.type === "error"
                  ? "alert-circle"
                  : "checkmark-circle"
              }
              size={22}
              color="#ffffff"
            />

            <Text className="text-white font-semibold ml-2 flex-1">
              {toast.message}
            </Text>

            <Pressable onPress={() => setToast(null)}>
              <Ionicons
                name="close"
                size={20}
                color="#ffffff"
              />
            </Pressable>
          </View>
        </View>
      )}

      {/* Success modal */}
      {success.show && (
        <SuccessModal
          type={success.type}
          message={success.message}
          onClose={closeSuccess}
        />
      )}

      {/* Main content */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-white dark:bg-gray-900 rounded-3xl p-5 border border-gray-200 dark:border-gray-700 shadow-sm">

          <Text className="text-gray-900 dark:text-white text-2xl font-bold text-center mb-2">
            Choose Action
          </Text>

          <Text className="text-gray-500 dark:text-gray-400 text-sm text-center mb-6">
            Select what you would like to do with your products.
          </Text>

          {/* Options */}
          <View className="gap-4">
            {paymentOptions.map((option) => {
              const selected =
                form.payment_method === option.id;

              return (
                <Pressable
                  key={option.id}
                  onPress={() => selectOption(option.id)}
                  disabled={loading}
                  className={`relative rounded-2xl border-2 p-5 ${
                    selected
                      ? `${option.selectedColor} bg-blue-50 dark:bg-gray-800`
                      : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                  }`}
                >
                  {/* Selected icon */}
                  {selected && (
                    <View className="absolute top-3 right-3">
                      <Ionicons
                        name="checkmark-circle"
                        size={25}
                        color="#2563eb"
                      />
                    </View>
                  )}

                  <View
                    className={`${option.color} w-16 h-16 rounded-full items-center justify-center`}
                  >
                    <Text className="text-3xl">
                      {option.emoji}
                    </Text>
                  </View>

                  <Text className="text-gray-900 dark:text-white text-lg font-bold mt-4">
                    {option.title}
                  </Text>

                  <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                    {option.description}
                  </Text>

                  {selected && (
                    <View className="flex-row items-center mt-3">
                      <Ionicons
                        name="checkmark-circle"
                        size={16}
                        color="#2563eb"
                      />

                      <Text className="text-blue-600 text-xs font-bold ml-2">
                        Selected
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Buttons */}
          <View className="flex-row gap-3 mt-7">
            <Pressable
              onPress={() => setStep(2)}
              disabled={loading}
              className="bg-gray-200 dark:bg-gray-700 rounded-xl px-5 py-4"
            >
              <Text className="text-gray-900 dark:text-white font-bold">
                Back
              </Text>
            </Pressable>

            <Pressable
              onPress={handleCheckout}
              disabled={loading}
              className={`flex-1 rounded-xl py-4 flex-row justify-center items-center ${
                loading
                  ? "bg-gray-400"
                  : "bg-blue-600"
              }`}
            >
              {loading ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color="#ffffff"
                  />

                  <Text className="text-white font-bold ml-2">
                    Processing
                  </Text>
                </>
              ) : (
                <Text className="text-white font-bold text-base">
                  Continue →
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Advertisement modal */}
      <Modal
        visible={showAd}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!loading) setShowAd(false);
        }}
      >
        <View className="flex-1 bg-black/90 justify-center items-center px-5">

          <View className="bg-white dark:bg-gray-900 rounded-2xl w-full overflow-hidden">

            {/* Fake advertisement */}
            {!USE_REAL_ADS && (
              <View>
                <Image
                  source={{ uri: ads[currentAd] }}
                  className="w-full h-52 bg-gray-200 dark:bg-gray-800"
                  resizeMode="cover"
                />

                <View className="absolute top-3 right-3 bg-black/60 px-3 py-1 rounded-full">
                  <Text className="text-white text-xs font-semibold">
                    Advertisement
                  </Text>
                </View>
              </View>
            )}

            {/* Real advertisement placeholder */}
            {USE_REAL_ADS && (
              <View className="p-8 items-center">
                <Ionicons
                  name="megaphone-outline"
                  size={45}
                  color="#9ca3af"
                />

                <Text className="text-gray-900 dark:text-white font-bold mt-3">
                  Advertisement
                </Text>

                <Text className="text-gray-500 dark:text-gray-400 text-sm text-center mt-2">
                  Real advertisement loading.
                </Text>
              </View>
            )}

            {/* Countdown and actions */}
            <View className="p-5 items-center">
              <Text className="text-gray-900 dark:text-white text-lg font-bold">
                {adFinished
                  ? "You're ready to continue"
                  : "Please wait"}
              </Text>

              {!adFinished && (
                <>
                  <Text className="text-gray-500 dark:text-gray-400 text-sm mt-2">
                    You can continue in
                  </Text>

                  <View className="w-14 h-14 rounded-full border-4 border-blue-600 items-center justify-center mt-3">
                    <Text className="text-blue-600 text-xl font-bold">
                      {countdown}
                    </Text>
                  </View>
                </>
              )}

              {adFinished && (
                <Ionicons
                  name="checkmark-circle"
                  size={45}
                  color="#16a34a"
                  style={{ marginTop: 12 }}
                />
              )}

              <View className="flex-row gap-3 mt-5 w-full">
                {!adFinished && (
                  <Pressable
                    onPress={handleAfterAd}
                    disabled={loading}
                    className="flex-1 bg-red-600 rounded-xl py-3 items-center"
                  >
                    <Text className="text-white font-bold">
                      Skip
                    </Text>
                  </Pressable>
                )}

                {adFinished && (
                  <Pressable
                    onPress={handleAfterAd}
                    disabled={loading}
                    className="flex-1 bg-green-600 rounded-xl py-3 flex-row justify-center items-center"
                  >
                    {loading ? (
                      <ActivityIndicator
                        size="small"
                        color="#ffffff"
                      />
                    ) : (
                      <>
                        <Ionicons
                          name="checkmark-circle"
                          size={19}
                          color="#ffffff"
                        />

                        <Text className="text-white font-bold ml-2">
                          Continue
                        </Text>
                      </>
                    )}
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
