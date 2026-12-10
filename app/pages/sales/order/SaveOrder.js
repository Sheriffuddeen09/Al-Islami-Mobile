
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../../../Api/axios";
import { useAuth } from "../../../layout/AuthProvider";

const SYMBOLS = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

const EXCHANGE_RATES = {
  USD: 1,
  NGN: 0.000735527,
  EUR: 1.09,
  GBP: 1.27,
};

const formatNumber = (value) => {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const formatDate = (value) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString();
};

const getImageUrl = (image) => {
  if (!image) return null;

  if (
    image.startsWith("http://") ||
    image.startsWith("https://") ||
    image.startsWith("file://") ||
    image.startsWith("data:")
  ) {
    return image;
  }

  const baseURL = api.defaults?.baseURL || "http://127.0.0.1:8000";
  const origin = baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");
  const cleanPath = image.replace(/^\/+/, "");

  if (cleanPath.startsWith("storage/")) {
    return `${origin}/${cleanPath}`;
  }

  return `${origin}/storage/${cleanPath}`;
};

const getDraftData = (draft) => draft?.data || {};

const getDraftItems = (draft) => {
  const items = getDraftData(draft)?.items;
  return Array.isArray(items) ? items : [];
};

function InfoBox({ label, value, valueClass = "" }) {
  return (
    <View className="flex-1 min-w-[42%] bg-gray-100 dark:bg-gray-800 p-3 rounded-xl">
      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </Text>
      <Text className={`text-sm font-bold text-gray-900 dark:text-white mt-1 ${valueClass}`}>
        {value}
      </Text>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View className="flex-row flex-wrap mb-2">
      <Text className="text-sm text-gray-500 dark:text-gray-400">
        {label}:{" "}
      </Text>
      <Text className="text-sm font-semibold text-gray-900 dark:text-white flex-1">
        {value || "N/A"}
      </Text>
    </View>
  );
}

function ToastMessage({ toast }) {
  if (!toast) return null;

  const isError = toast.type === "error";

  return (
    <View
      className={`absolute top-3 left-4 right-4 z-[100] rounded-xl p-4 flex-row items-center shadow-lg ${
        isError ? "bg-red-600" : "bg-green-600"
      }`}
    >
      <Ionicons
        name={isError ? "alert-circle" : "checkmark-circle"}
        size={21}
        color="white"
      />
      <Text className="text-white font-semibold ml-2 flex-1">
        {toast.msg}
      </Text>
    </View>
  );
}

function LoadingSkeleton() {
  return (
    <View className="border border-gray-200 dark:border-gray-700 rounded-2xl p-4 mb-4">
      <View className="flex-row items-center">
        <View className="w-20 h-20 rounded-xl bg-gray-200 dark:bg-gray-700" />
        <View className="flex-1 ml-4 gap-3">
          <View className="h-3 w-3/4 bg-gray-200 dark:bg-gray-700 rounded" />
          <View className="h-3 w-1/2 bg-gray-200 dark:bg-gray-700 rounded" />
          <View className="h-3 w-2/3 bg-gray-200 dark:bg-gray-700 rounded" />
        </View>
      </View>
      <View className="flex-row gap-2 mt-4">
        <View className="h-10 flex-1 bg-gray-200 dark:bg-gray-700 rounded-lg" />
        <View className="h-10 flex-1 bg-gray-200 dark:bg-gray-700 rounded-lg" />
      </View>
    </View>
  );
}

function DraftProduct({ item, index }) {
  const quantity = Number(item?.quantity || 1);
  const price = Number(item?.price || 0);
  const discount = Number(item?.discount || 0);
  const currency = item?.currency || "NGN";
  const symbol = SYMBOLS[currency] || currency;
  const rate = EXCHANGE_RATES[currency] ?? 1;

  const itemSubtotal = price * quantity;
  const afterDiscount = Math.max(itemSubtotal - discount, 0);
  const subtotalUSD = afterDiscount * rate;

  const imageUrl = getImageUrl(item?.image);

  return (
    <View className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 mb-3">
      <View className="flex-row">
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            className="w-24 h-24 rounded-lg bg-gray-100"
            resizeMode="cover"
          />
        ) : (
          <View className="w-24 h-24 rounded-lg bg-gray-100 dark:bg-gray-800 items-center justify-center">
            <Ionicons name="image-outline" size={30} color="#9CA3AF" />
          </View>
        )}

        <View className="flex-1 ml-3">
          <Text className="font-bold text-sm text-gray-900 dark:text-white">
            {item?.name || item?.title || "Unnamed Product"}
          </Text>

          {item?.description ? (
            <Text
              className="text-xs text-gray-500 dark:text-gray-400 mt-1"
              numberOfLines={3}
            >
              {item.description}
            </Text>
          ) : null}

          <Text className="text-xs text-gray-500 dark:text-gray-400 mt-3">
            {symbol} {currency} · Quantity: {quantity}
          </Text>

          <Text className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
            {symbol}{formatNumber(price)}
          </Text>
        </View>
      </View>

      <View className="border-t border-gray-200 dark:border-gray-700 mt-3 pt-3 gap-2">
        {discount > 0 ? (
          <View className="flex-row justify-between">
            <Text className="text-xs text-gray-500">Discount</Text>
            <Text className="text-xs text-red-500 font-semibold">
              -{symbol}{formatNumber(discount)}
            </Text>
          </View>
        ) : null}

        <View className="flex-row justify-between">
          <Text className="text-xs text-gray-500">Subtotal</Text>
          <Text className="text-sm font-bold text-green-700">
            {symbol}{formatNumber(afterDiscount)}
          </Text>
        </View>

        <View className="flex-row justify-between">
          <Text className="text-xs text-gray-500">USD equivalent</Text>
          <Text className="text-sm font-bold text-green-700">
            ${formatNumber(subtotalUSD)} USD
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function SaveOrder() {
  const authContext = useAuth();
  const user = authContext?.user ?? authContext ?? null;

  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState(null);

  const [orderingId, setOrderingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [selectedDraft, setSelectedDraft] = useState(null);
  const [showDraftDetails, setShowDraftDetails] = useState(false);

  const toastTimer = useRef(null);

  const showToast = useCallback((msg, type = "success") => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToast({ msg, type });

    toastTimer.current = setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const fetchDrafts = useCallback(async (isRefresh = false) => {
    if (!user?.id) return;

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await api.get("/api/product/drafts");
      setDrafts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch drafts error:", err);

      showToast(
        err?.response?.data?.message || "Failed to load drafts",
        "error"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, showToast]);

  useEffect(() => {
    if (user?.id) {
      fetchDrafts();
    }
  }, [user?.id, fetchDrafts]);

  const confirmDelete = async () => {
    if (!deleteId || deleting) return;

    const id = deleteId;

    setDeleting(true);

    try {
      await api.delete(`/api/product/draft/${id}`);

      setDrafts((prev) => prev.filter((draft) => draft.id !== id));

      showToast("Draft deleted");
      setDeleteId(null);

      if (selectedDraft?.id === id) {
        setSelectedDraft(null);
        setShowDraftDetails(false);
      }
    } catch (err) {
      console.error("Delete draft error:", err);

      showToast(
        err?.response?.data?.message || "Delete failed",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  };

  const placeOrder = async (draft) => {
    if (orderingId || !user?.id) return;

    const data = getDraftData(draft);

    setOrderingId(draft.id);

    try {
      const payload = {
        ...data,

        order_token:
          data?.order_token || `${Date.now()}_${user?.id}`,

        user_id: user?.id,
        first_name: user?.first_name,
        last_name: user?.last_name,
        email: user?.email,
        phone: user?.phone,

        address: data?.address || "No address",
        city: data?.city || "No city",
        state: data?.state || "No state",
        zip: data?.zip || "0000",

        payment_method: "save",
      };

      await api.post("/api/order/create", payload);

      // Remove the draft only after the order request succeeds.
      await api.delete(`/api/product/draft/${draft.id}`);

      setDrafts((prev) => prev.filter((item) => item.id !== draft.id));

      if (selectedDraft?.id === draft.id) {
        setSelectedDraft(null);
        setShowDraftDetails(false);
      }

      showToast("Order placed successfully!");
    } catch (err) {
      console.error("Place order error:", err);

      showToast(
        err?.response?.data?.message || "Order failed",
        "error"
      );
    } finally {
      setOrderingId(null);
    }
  };

  const openDetails = (draft) => {
    setSelectedDraft(draft);
    setShowDraftDetails(true);
  };

  const closeDetails = () => {
    setShowDraftDetails(false);
    setSelectedDraft(null);
  };

  const renderDraft = (draft) => {
    const data = getDraftData(draft);
    const items = getDraftItems(draft);

    const totalItems = items.length;

    const totalQuantity = items.reduce(
      (total, item) => total + Number(item?.quantity || 1),
      0
    );

    const totalInUSD = items.reduce((total, item) => {
      const currency = item?.currency || "USD";
      const price = Number(item?.price || 0);
      const quantity = Number(item?.quantity || 1);
      const discount = Number(item?.discount || 0);
      const rate = EXCHANGE_RATES[currency] ?? 1;

      return total + ((price * quantity) - discount) * rate;
    }, 0);

    const firstItem = items[0];
    const imageUrl = getImageUrl(firstItem?.image);
    const isOrdering = orderingId === draft.id;

    return (
      <View
        key={draft.id}
        className="border border-blue-500 rounded-2xl p-4 mb-4 bg-white dark:bg-gray-900"
      >
        <View className="flex-row">
          {imageUrl ? (
            <Image
              source={{ uri: imageUrl }}
              className="w-20 h-20 rounded-xl bg-gray-100"
              resizeMode="cover"
            />
          ) : (
            <View className="w-20 h-20 rounded-xl bg-gray-100 dark:bg-gray-800 items-center justify-center">
              <Ionicons name="image-outline" size={28} color="#9CA3AF" />
            </View>
          )}

          <View className="flex-1 ml-3">
            <Text className="text-base font-bold text-gray-900 dark:text-white">
              {firstItem?.name || "Saved Order"}
            </Text>

            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Saved on {formatDate(draft.created_at)}
            </Text>

            <View className="flex-row flex-wrap items-center mt-2 gap-2">
              <View className="bg-yellow-100 px-2 py-1 rounded-full">
                <Text className="text-xs font-bold text-yellow-700">
                  Saved
                </Text>
              </View>

              <Text className="text-xs text-gray-500 dark:text-gray-400">
                {totalItems} product{totalItems !== 1 ? "s" : ""}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row flex-wrap mt-4 gap-3">
          <View className="flex-1 min-w-[42%]">
            <Text className="text-xs text-gray-500">Customer</Text>
            <Text className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {user?.first_name} {user?.last_name}
            </Text>
          </View>

          <View className="flex-1 min-w-[42%]">
            <Text className="text-xs text-gray-500">Quantity</Text>
            <Text className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
              {totalQuantity}
            </Text>
          </View>

          <View className="flex-1 min-w-[42%]">
            <Text className="text-xs text-gray-500">Total Price</Text>
            <Text className="text-sm font-bold text-green-700 mt-1">
              ${formatNumber(totalInUSD)}
            </Text>
          </View>
        </View>

        <View className="border-t border-gray-200 dark:border-gray-700 mt-4 pt-3">
          <Text className="text-xs text-gray-500">Delivery Address</Text>
          <Text className="text-sm text-gray-900 dark:text-white mt-1">
            {data?.address || "No address"}
          </Text>

          {totalItems > 1 ? (
            <Text className="text-xs text-gray-500 mt-1">
              + {totalItems - 1} more product{totalItems - 1 > 1 ? "s" : ""}
            </Text>
          ) : null}
        </View>

        <View className="flex-row flex-wrap gap-2 mt-4">
          <Pressable
            onPress={() => placeOrder(draft)}
            disabled={isOrdering || orderingId !== null}
            className={`flex-1 min-w-[28%] rounded-lg py-3 px-2 items-center justify-center ${
              isOrdering || orderingId !== null
                ? "bg-gray-400"
                : "bg-green-600"
            }`}
          >
            {isOrdering ? (
              <View className="flex-row items-center">
                <ActivityIndicator size="small" color="white" />
                <Text className="text-white text-xs font-bold ml-2">
                  Ordering
                </Text>
              </View>
            ) : (
              <Text className="text-white text-sm font-bold">Order</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => setDeleteId(draft.id)}
            disabled={deleting}
            className="flex-1 min-w-[28%] rounded-lg py-3 px-2 items-center justify-center bg-red-500"
          >
            <Text className="text-white text-sm font-bold">Delete</Text>
          </Pressable>

          <Pressable
            onPress={() => openDetails(draft)}
            className="flex-1 min-w-[28%] rounded-lg py-3 px-2 items-center justify-center bg-gray-900"
          >
            <Text className="text-white text-sm font-bold">Details</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderDraftDetails = () => {
    if (!selectedDraft) return null;

    const draftData = getDraftData(selectedDraft);
    const items = getDraftItems(selectedDraft);

    const totalQuantity = items.reduce(
      (total, item) => total + Number(item?.quantity || 1),
      0
    );

    const totalSubtotalUSD = items.reduce((total, item) => {
      const currency = item?.currency || "NGN";
      const price = Number(item?.price || 0);
      const quantity = Number(item?.quantity || 1);
      const rate = EXCHANGE_RATES[currency] ?? 1;

      return total + price * quantity * rate;
    }, 0);

    const totalDiscountUSD = items.reduce((total, item) => {
      const currency = item?.currency || "NGN";
      const discount = Number(item?.discount || 0);
      const rate = EXCHANGE_RATES[currency] ?? 1;

      return total + discount * rate;
    }, 0);

    const totalInUSD = totalSubtotalUSD - totalDiscountUSD;

    const deliveryPrice = Number(draftData?.delivery_price || 0);
    const deliveryCurrency =
      draftData?.currency || items?.[0]?.currency || "NGN";

    const deliveryRate = EXCHANGE_RATES[deliveryCurrency] ?? 1;
    const deliveryUSD = deliveryPrice * deliveryRate;
    const finalTotalUSD = totalInUSD + deliveryUSD;

    return (
      <Modal
        visible={showDraftDetails}
        transparent
        animationType="slide"
        onRequestClose={closeDetails}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black/70 justify-end">
          <View className="bg-white dark:bg-gray-950 rounded-t-3xl flex-1 mt-12 overflow-hidden">
            <View className="p-4 border-b border-gray-200 dark:border-gray-800 flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                  Saved Order Details
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Saved Order #{selectedDraft.id}
                </Text>
                <Text className="text-xs text-gray-500 mt-1">
                  Saved on {formatDate(selectedDraft.created_at)}
                </Text>
              </View>

              <Pressable
                onPress={closeDetails}
                className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
              >
                <Ionicons name="close" size={23} color="#6B7280" />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
              showsVerticalScrollIndicator={false}
            >
              {items.length === 0 ? (
                <View className="py-16 items-center">
                  <Text className="text-4xl">🛒</Text>
                  <Text className="font-bold text-gray-900 dark:text-white mt-3">
                    No products found
                  </Text>
                  <Text className="text-sm text-gray-500 mt-1 text-center">
                    This saved order does not contain any products.
                  </Text>
                </View>
              ) : (
                <>
                  <View className="flex-row flex-wrap gap-2 mb-5">
                    <InfoBox
                      label="Customer"
                      value={`${draftData?.first_name || user?.first_name || ""} ${draftData?.last_name || user?.last_name || ""}`}
                    />
                    <InfoBox label="Products" value={items.length} />
                    <InfoBox label="Quantity" value={totalQuantity} />
                    <InfoBox
                      label="Total"
                      value={`$${formatNumber(finalTotalUSD)}`}
                      valueClass="text-green-700"
                    />
                  </View>

                  <View className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-5">
                    <View className="flex-row justify-between items-center mb-4">
                      <Text className="font-bold text-gray-900 dark:text-white">
                        Delivery Information
                      </Text>
                      <View className="bg-yellow-100 rounded-full px-3 py-1">
                        <Text className="text-xs font-bold text-yellow-700">
                          Saved
                        </Text>
                      </View>
                    </View>

                    <DetailRow
                      label="Name"
                      value={`${draftData?.first_name || user?.first_name || ""} ${draftData?.last_name || user?.last_name || ""}`}
                    />
                    <DetailRow
                      label="Email"
                      value={draftData?.email || user?.email}
                    />
                    <DetailRow
                      label="Phone"
                      value={draftData?.phone || user?.phone}
                    />
                    <DetailRow
                      label="Address"
                      value={draftData?.address || "No address"}
                    />
                    <DetailRow
                      label="City"
                      value={draftData?.city || "No city"}
                    />
                    <DetailRow
                      label="State"
                      value={draftData?.state || "No state"}
                    />
                    <DetailRow
                      label="ZIP"
                      value={draftData?.zip || "0000"}
                    />
                  </View>

                  <View className="mb-5">
                    <View className="flex-row justify-between items-center mb-3">
                      <Text className="font-bold text-gray-900 dark:text-white">
                        All Products
                      </Text>
                      <Text className="text-xs text-gray-500">
                        {items.length} product{items.length !== 1 ? "s" : ""}
                      </Text>
                    </View>

                    {items.map((item, index) => (
                      <DraftProduct
                        key={item?.product_id || index}
                        item={item}
                        index={index}
                      />
                    ))}
                  </View>

                  <View className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <View className="flex-row justify-between mb-3">
                      <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        Subtotal
                      </Text>
                      <Text className="text-sm font-bold text-gray-900 dark:text-white">
                        ${formatNumber(totalSubtotalUSD)}
                      </Text>
                    </View>

                    {totalDiscountUSD > 0 ? (
                      <View className="flex-row justify-between mb-3">
                        <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Discount
                        </Text>
                        <Text className="text-sm font-bold text-red-500">
                          -${formatNumber(totalDiscountUSD)}
                        </Text>
                      </View>
                    ) : null}

                    {deliveryPrice > 0 ? (
                      <View className="flex-row justify-between mb-3">
                        <Text className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                          Delivery
                        </Text>
                        <Text className="text-sm font-bold text-gray-900 dark:text-white">
                          ${formatNumber(deliveryUSD)}
                        </Text>
                      </View>
                    ) : null}

                    <View className="border-t border-gray-200 dark:border-gray-700 pt-4 flex-row justify-between items-center">
                      <View>
                        <Text className="text-base font-bold text-gray-900 dark:text-white">
                          Total Price
                        </Text>
                        <Text className="text-xs text-gray-500 mt-1">
                          Converted to USD
                        </Text>
                      </View>

                      <Text className="text-xl font-bold text-green-700">
                        ${formatNumber(finalTotalUSD)}
                      </Text>
                    </View>
                  </View>

                  <View className="mt-5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 p-3">
                    <Text className="text-xs text-blue-900 dark:text-blue-200">
                      Product prices are displayed in their original currency,
                      with the USD equivalent shown for reference.
                    </Text>
                    <Text className="text-xs text-blue-900 dark:text-blue-200 mt-2">
                      Exchange rates used: USD 1, NGN 0.000735527,
                      EUR 1.09 and GBP 1.27 per currency unit.
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>

            <View className="p-4 border-t border-gray-200 dark:border-gray-800">
              <Pressable
                onPress={closeDetails}
                className="bg-gray-900 rounded-xl py-3 items-center"
              >
                <Text className="text-white font-bold">Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <StatusBar barStyle="light-content" />

      <ToastMessage toast={toast} />

      <View className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
        <Text className="text-xl font-bold text-gray-900 dark:text-white">
          Saved Orders
        </Text>
        <View className="h-1 w-16 bg-blue-800 rounded-full mt-2" />
      </View>

      {loading ? (
        <ScrollView className="flex-1 px-4 pt-4">
          {[...Array(6)].map((_, index) => (
            <LoadingSkeleton key={index} />
          ))}
        </ScrollView>
      ) : (
        <ScrollView
          className="flex-1 px-4 pt-4"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchDrafts(true)}
            />
          }
          contentContainerStyle={{
            paddingBottom: 35,
            flexGrow: drafts.length === 0 ? 1 : 0,
          }}
          showsVerticalScrollIndicator={false}
        >
          {drafts.length > 0 ? (
            drafts.map(renderDraft)
          ) : (
            <View className="flex-1 items-center justify-center py-16">
              <Ionicons
                name="file-tray-outline"
                size={54}
                color="#9CA3AF"
              />
              <Text className="text-base font-bold text-gray-700 dark:text-gray-200 mt-3">
                No saved orders
              </Text>
              <Text className="text-sm text-gray-500 mt-1">
                Your saved orders will appear here.
              </Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* DELETE CONFIRMATION */}
      <Modal
        visible={deleteId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setDeleteId(null);
        }}
        statusBarTranslucent
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl p-6">
            <View className="items-center mb-4">
              <View className="w-16 h-16 rounded-full bg-red-100 items-center justify-center">
                <Ionicons
                  name="warning-outline"
                  size={32}
                  color="#DC2626"
                />
              </View>
            </View>

            <Text className="text-lg font-bold text-center text-gray-900 dark:text-white">
              Delete Saved Order?
            </Text>

            <Text className="text-sm text-center text-gray-600 dark:text-gray-300 mt-2">
              Are you sure you want to delete this saved order?
            </Text>

            <Text className="text-xs text-center text-red-500 mt-2">
              This action cannot be undone.
            </Text>

            <View className="flex-row gap-3 mt-6">
              <Pressable
                disabled={deleting}
                onPress={() => setDeleteId(null)}
                className="flex-1 bg-gray-600 rounded-lg py-3 items-center"
              >
                <Text className="text-white text-sm font-bold">
                  No, Keep It
                </Text>
              </Pressable>

              <Pressable
                disabled={deleting}
                onPress={confirmDelete}
                className="flex-1 bg-red-600 rounded-lg py-3 items-center justify-center"
              >
                {deleting ? (
                  <View className="flex-row items-center">
                    <ActivityIndicator color="white" size="small" />
                    <Text className="text-white font-bold ml-2">
                      Deleting
                    </Text>
                  </View>
                ) : (
                  <Text className="text-white text-sm font-bold">
                    Yes, Delete
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {renderDraftDetails()}
    </View>
  );
}
