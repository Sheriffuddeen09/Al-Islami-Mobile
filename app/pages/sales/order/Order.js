
import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../../Api/axios";
import { useAuth } from "../../../layout/AuthProvider";

const symbols = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

const exchangeRatesToUSD = {
  USD: 1,
  NGN: 0.000735527,
  EUR: 1.09,
  GBP: 1.27,
};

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

const formatMoney = (value) =>
  Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (date) => {
  if (!date) return "N/A";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "N/A";

  return parsed.toLocaleDateString();
};

const getOrderItems = (order) =>
  Array.isArray(order?.items) ? order.items : [];

const getItemImage = (item) => {
  return getImageUrl(item?.product?.image || item?.image);
};

const getStatusStyle = (status) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "active":
      return "bg-green-100 text-green-800";
    case "cancelled":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-200 text-gray-700";
  }
};

// Reusable information row
const InfoRow = ({ label, value, valueClass = "" }) => (
  <View className="flex-row justify-between items-start py-2">
    <Text className="text-gray-500 dark:text-gray-400 text-sm flex-1">
      {label}
    </Text>

    <Text
      className={`text-gray-900 dark:text-white text-sm font-semibold flex-1 text-right ${valueClass}`}
    >
      {value || "N/A"}
    </Text>
  </View>
);

// Loading placeholder
const OrderLoading = () => (
  <View className="gap-4">
    {[1, 2, 3, 4].map((item) => (
      <View
        key={item}
        className="bg-white dark:bg-gray-900 rounded-xl p-4 gap-3"
      >
        <View className="h-24 w-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />

        <View className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />

        <View className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />

        <View className="h-10 bg-gray-200 dark:bg-gray-700 rounded" />
      </View>
    ))}
  </View>
);

// Order detail product card
const OrderItemCard = ({ item }) => {
  const currency = item?.product?.currency || "USD";
  const symbol = symbols[currency] || currency;
  const rate = exchangeRatesToUSD[currency] ?? 1;

  const price = Number(item?.price || 0);
  const quantity = Number(item?.quantity || 1);
  const discount = Number(item?.product?.discount || 0);

  const grossSubtotal = price * quantity;
  const finalSubtotal = grossSubtotal - discount;

  const priceUSD = price * rate;
  const discountUSD = discount * rate;
  const subtotalUSD = finalSubtotal * rate;

  const imageUrl = getItemImage(item);

  return (
    <View className="border border-gray-200 dark:border-gray-700 rounded-xl p-3 mb-3">
      <View className="flex-row gap-3">
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            className="w-24 h-24 rounded-xl bg-gray-100 dark:bg-gray-800"
            resizeMode="cover"
          />
        ) : (
          <View className="w-24 h-24 rounded-xl bg-gray-100 dark:bg-gray-800 items-center justify-center">
            <Ionicons name="image-outline" size={32} color="#9ca3af" />
          </View>
        )}

        <View className="flex-1">
          <Text className="text-gray-900 dark:text-white font-bold text-base">
            {item.title ||
              item.product?.name ||
              "Unnamed Product"}
          </Text>

          {item.description ? (
            <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
              {item.description}
            </Text>
          ) : null}

          <Text className="text-green-600 font-bold mt-2">
            {symbol}{formatMoney(price)}
          </Text>

          <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
            ${priceUSD.toFixed(2)} USD
          </Text>
        </View>
      </View>

      <View className="border-t border-gray-200 dark:border-gray-700 mt-3 pt-3">
        <InfoRow label="Quantity" value={quantity} />

        <InfoRow
          label="Price"
          value={`${symbol}${formatMoney(price)}`}
        />

        {discount > 0 && (
          <InfoRow
            label="Discount"
            value={`${symbol}${formatMoney(discount)} ($${discountUSD.toFixed(2)} USD)`}
            valueClass="text-red-500"
          />
        )}

        <InfoRow
          label="Subtotal"
          value={`${symbol}${formatMoney(finalSubtotal)} ($${subtotalUSD.toFixed(2)} USD)`}
          valueClass="text-green-600"
        />
      </View>
    </View>
  );
};

// Order detail modal
const OrderDetailsModal = ({
  visible,
  order,
  onClose,
}) => {
  if (!order) return null;

  const items = getOrderItems(order);

  const subtotalUSD = items.reduce((total, item) => {
    const currency = item?.product?.currency || "USD";
    const price = Number(item?.price || 0);
    const quantity = Number(item?.quantity || 1);
    const rate = exchangeRatesToUSD[currency] ?? 1;

    return total + price * quantity * rate;
  }, 0);

  const discountUSD = items.reduce((total, item) => {
    const currency =
      item?.currency || item?.product?.currency || "USD";

    const discount = Number(
      item?.discount || item?.product?.discount || 0
    );

    const rate = exchangeRatesToUSD[currency] ?? 1;

    return total + discount * rate;
  }, 0);

  const deliveryUSD = Number(order.delivery_price || 0);

  const totalUSD =
    subtotalUSD - discountUSD + deliveryUSD;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-center px-3 py-8">
        <View className="flex-1 bg-white dark:bg-gray-900 rounded-2xl overflow-hidden">
          {/* Header */}
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <View>
              <Text className="text-gray-900 dark:text-white font-bold text-lg">
                Order #{order.id}
              </Text>

              <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1 capitalize">
                {order.status}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 items-center justify-center"
            >
              <Ionicons
                name="close"
                size={23}
                color="#9ca3af"
              />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 35 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Customer information */}
            <View className="mb-5">
              <Text className="text-gray-900 dark:text-white font-bold text-lg mb-3">
                {order.first_name}'s Info
              </Text>

              <View className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 mb-3">
                <Text className="text-gray-900 dark:text-white font-semibold mb-3">
                  Customer Information
                </Text>

                <InfoRow
                  label="Name"
                  value={`${order.first_name || ""} ${order.last_name || ""}`}
                />

                <InfoRow label="Email" value={order.email} />

                <InfoRow label="Phone" value={order.phone} />
              </View>

              <View className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                <Text className="text-gray-900 dark:text-white font-semibold mb-3">
                  Delivery Address
                </Text>

                <InfoRow label="Address" value={order.address} />

                <InfoRow
                  label="City"
                  value={`${order.city || ""}, ${order.state || ""}`}
                />

                <InfoRow label="ZIP" value={order.zip} />
              </View>
            </View>

            {/* Order products */}
            <Text className="text-gray-900 dark:text-white font-bold text-lg mb-3">
              Order Products
            </Text>

            {items.length > 0 ? (
              items.map((item, index) => (
                <OrderItemCard
                  key={item.id || index}
                  item={item}
                />
              ))
            ) : (
              <Text className="text-gray-500 py-4">
                No products found.
              </Text>
            )}

            {/* Totals */}
            <View className="border-t border-gray-200 dark:border-gray-700 mt-3 pt-4">
              <InfoRow
                label="Subtotal"
                value={`$${subtotalUSD.toFixed(2)}`}
              />

              {discountUSD > 0 && (
                <InfoRow
                  label="Discount"
                  value={`-$${discountUSD.toFixed(2)}`}
                  valueClass="text-red-500"
                />
              )}

              {deliveryUSD > 0 && (
                <InfoRow
                  label="Delivery"
                  value={`$${deliveryUSD.toFixed(2)}`}
                />
              )}

              <View className="border-t border-gray-200 dark:border-gray-700 mt-2 pt-3">
                <InfoRow
                  label="Total"
                  value={`$${totalUSD.toFixed(2)} USD`}
                  valueClass="text-green-600 text-lg"
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// Confirmation modal
const ConfirmModal = ({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  loading,
  confirmText = "Confirm",
  confirmColor = "bg-red-600",
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    statusBarTranslucent
    onRequestClose={onClose}
  >
    <View className="flex-1 bg-black/60 justify-center items-center px-5">
      <View className="bg-white dark:bg-gray-900 rounded-2xl w-full p-5">
        <Text className="text-gray-900 dark:text-white font-bold text-lg text-center">
          {title}
        </Text>

        <Text className="text-gray-600 dark:text-gray-300 text-sm text-center mt-4 leading-6">
          {message}
        </Text>

        <View className="flex-row justify-end gap-3 mt-6">
          <Pressable
            onPress={onClose}
            disabled={loading}
            className="bg-gray-600 px-5 py-3 rounded-lg"
          >
            <Text className="text-white font-semibold">
              Cancel
            </Text>
          </Pressable>

          <Pressable
            onPress={onConfirm}
            disabled={loading}
            className={`${confirmColor} px-5 py-3 rounded-lg flex-row items-center justify-center`}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text className="text-white font-bold ml-2">
                  Processing
                </Text>
              </>
            ) : (
              <Text className="text-white font-bold">
                {confirmText}
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>
);

const Order = ({
  chats,
  setActiveChat,
  setMessages,
  togglePopup,
  setChats,
}) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [toast, setToast] = useState(null);

  const [deletingId, setDeletingId] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);
  const [chatLoading, setChatLoading] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const toastTimerRef = useRef(null);

  const authContext = useAuth();
  const user = authContext?.user ?? authContext ?? null;
  const authUserId = user?.id;

  const showToast = (type, message) => {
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

  // Fetch orders
  const fetchOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const res = await api.get("/api/orders", {
        params: {
          user_id: authUserId,
        },
      });

      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (error) {
      console.error(
        "FETCH ORDERS ERROR:",
        error.response?.data || error.message
      );

      showToast("error", "Failed to fetch orders");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [authUserId]);

  useEffect(() => {
    if (authUserId) {
      fetchOrders();
    }
  }, [authUserId, fetchOrders]);

  // Delete order
  const handleDelete = async (id) => {
    if (!id || deletingId) return;

    try {
      setDeletingId(id);

      await api.delete(`/api/orders/${id}`, {
        data: {
          user_id: authUserId,
        },
      });

      setOrders((previous) =>
        previous.filter((order) => order.id !== id)
      );

      showToast("success", "Order removed");

      setShowDeleteModal(false);
      setSelectedOrderId(null);
    } catch (err) {
      console.error(
        "DELETE ORDER ERROR:",
        err.response?.data || err.message
      );

      showToast("error", "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  // Find chat by order
  const getChatByOrder = (orderId) => {
    return Array.isArray(chats)
      ? chats.find(
          (chat) => Number(chat.order_id) === Number(orderId)
        )
      : null;
  };

  // Open existing chat
  const openChat = async (chat) => {
    if (!chat?.id) return;

    try {
      setActiveChat(chat);

      const res = await api.get(
        `/api/chats/${chat.id}/messages`
      );

      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(
        "OPEN CHAT ERROR:",
        err.response?.data || err.message
      );

      showToast("error", "Unable to open chat");
    }
  };

  // Create chat with order user
  const handleMessageUser = async (order) => {
    if (!order || !authUserId) return;

    const currentUserId = authUserId;

    const otherUserId =
      Number(order.user_id) === Number(currentUserId)
        ? order.seller_id
        : order.user_id;

    if (!otherUserId) {
      showToast("error", "Unable to identify chat user");
      return;
    }

    try {
      setChatLoading(order.id);

      const res = await api.post("/api/chat/create", {
        user_id: otherUserId,
        order_id: order.id,
      });

      const rawChat = res.data.chat;

      const other = {
        id: otherUserId,
        first_name: order.first_name ?? "User",
        last_name: order.last_name ?? "Name",
      };

      const chat = {
        ...rawChat,
        other,
      };

      setChats((previous) => {
        const existing = previous.some(
          (item) => item.id === chat.id
        );

        if (existing) return previous;

        return [chat, ...previous];
      });

      togglePopup?.();

      await openChat(chat);
    } catch (err) {
      console.error(
        "CHAT FAILED:",
        err.response?.data || err.message
      );

      showToast("error", "Unable to create chat");
    } finally {
      setChatLoading(null);
    }
  };

  // Cancel order
  const handleCancel = async (id) => {
    if (!id || cancelingId) return;

    try {
      setCancelingId(id);

      const res = await api.post(`/api/order/cancel/${id}`, {
        user_id: authUserId,
      });

      if (res.data.success) {
        showToast(
          "success",
          res.data.message || "Order cancelled"
        );

        await fetchOrders();
      }
    } catch (err) {
      console.error(
        "CANCEL ORDER ERROR:",
        err.response?.data || err.message
      );

      showToast("error", "Cancel failed");
    } finally {
      setCancelingId(null);
    }
  };

  const openDeleteConfirmation = (orderId) => {
    setSelectedOrderId(orderId);
    setShowDeleteModal(true);
  };

  const openCancelConfirmation = (orderId) => {
    setSelectedOrderId(orderId);
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    await handleCancel(selectedOrderId);

    setShowCancelModal(false);
    setSelectedOrderId(null);
  };

  return (
    <View className="flex-1 bg-gray-50 dark:bg-black">
      {/* Toast */}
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
              <Ionicons name="close" size={20} color="#ffffff" />
            </Pressable>
          </View>
        </View>
      )}

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 50,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchOrders(true)}
          />
        }
      >
        {/* Heading */}
        <View className="border-b-2 border-blue-700 pb-3 mb-5">
          <Text className="text-gray-900 dark:text-white text-2xl font-bold">
            Product Orders
          </Text>
        </View>

        {/* Loading */}
        {loading && <OrderLoading />}

        {/* Orders */}
        {!loading && orders.length > 0 && (
          <View className="gap-4">
            {orders.map((order) => {
              const isBuyer =
                Number(order.user_id) === Number(authUserId);

              const items = getOrderItems(order);
              const firstItem = items[0];

              const sellerId =
                firstItem?.seller_id || null;

              const totalQuantity = items.reduce(
                (total, item) =>
                  total + Number(item?.quantity || 1),
                0
              );

              const totalInUSD = items.reduce(
                (total, item) => {
                  const currency =
                    item?.product?.currency || "USD";

                  const price = Number(
                    item?.product?.price || 0
                  );

                  const quantity = Number(
                    item?.quantity || 1
                  );

                  const discount = Number(
                    item?.product?.discount || 0
                  );

                  const rate =
                    exchangeRatesToUSD[currency] ?? 1;

                  return (
                    total +
                    ((price * quantity - discount) * rate)
                  );
                },
                0
              );

              const subTotalUSD = items.reduce(
                (total, item) => {
                  const currency =
                    item?.product?.currency || "USD";

                  const price = Number(
                    item?.product?.price || 0
                  );

                  const quantity = Number(
                    item?.quantity || 1
                  );

                  const rate =
                    exchangeRatesToUSD[currency] ?? 1;

                  return total + price * quantity * rate;
                },
                0
              );

              const disCountUSD = items.reduce(
                (total, item) => {
                  const currency =
                    item?.product?.currency || "USD";

                  const discount = Number(
                    item?.product?.discount || 0
                  );

                  const rate =
                    exchangeRatesToUSD[currency] ?? 1;

                  return total + discount * rate;
                },
                0
              );

              const originalCurrency =
                firstItem?.currency || "USD";

              const chat = getChatByOrder(order.id);

              const imageUrl = getItemImage(firstItem);

              return (
                <View
                  key={order.id}
                  className="bg-white dark:bg-gray-900 border border-blue-400 rounded-2xl p-4 shadow-sm"
                >
                  {/* Product image and basic details */}
                  <View className="flex-row gap-3">
                    {imageUrl ? (
                      <Image
                        source={{ uri: imageUrl }}
                        className="w-20 h-20 rounded-xl bg-gray-100 dark:bg-gray-800"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="w-20 h-20 rounded-xl bg-gray-100 dark:bg-gray-800 items-center justify-center">
                        <Ionicons
                          name="image-outline"
                          size={30}
                          color="#9ca3af"
                        />
                      </View>
                    )}

                    <View className="flex-1">
                      <Text className="text-gray-900 dark:text-white font-bold text-base">
                        {firstItem?.title ||
                          firstItem?.product?.name ||
                          "No product"}
                      </Text>

                      {items.length > 1 && (
                        <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                          + {items.length - 1} more product
                          {items.length - 1 > 1 ? "s" : ""}
                        </Text>
                      )}

                      <View className="mt-2 self-start">
                        <Text
                          className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${getStatusStyle(order.status)}`}
                        >
                          {order.status || "Unknown"}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Order summary */}
                  <View className="border-t border-gray-200 dark:border-gray-700 mt-4 pt-3">
                    <InfoRow
                      label="Order Date"
                      value={formatDate(order.created_at)}
                    />

                    <InfoRow
                      label="Customer"
                      value={`${order.first_name || ""} ${order.last_name || ""}`}
                    />

                    <InfoRow
                      label="Products"
                      value={items.length}
                    />

                    <InfoRow
                      label="Quantity"
                      value={totalQuantity}
                    />

                    <InfoRow
                      label="Total Price"
                      value={`$${totalInUSD.toFixed(2)} USD`}
                      valueClass="text-green-600"
                    />

                    <InfoRow
                      label="Currency"
                      value={originalCurrency}
                    />

                    <InfoRow
                      label="Subtotal"
                      value={`$${subTotalUSD.toFixed(2)}`}
                    />

                    <InfoRow
                      label="Discount"
                      value={`-$${disCountUSD.toFixed(2)}`}
                      valueClass="text-red-500"
                    />

                    <InfoRow
                      label="USD Total"
                      value={`$${totalInUSD.toFixed(2)}`}
                      valueClass="text-green-600"
                    />
                  </View>

                  {/* Message */}
                  {order.message ? (
                    <View className="border-t border-gray-200 dark:border-gray-700 mt-3 pt-3">
                      <Text className="text-gray-500 dark:text-gray-400 text-xs">
                        Message
                      </Text>

                      <Text className="text-gray-900 dark:text-white text-sm mt-1">
                        {order.message}
                      </Text>
                    </View>
                  ) : null}

                  {/* Action buttons */}
                  <View className="border-t border-gray-200 dark:border-gray-700 mt-4 pt-4 gap-2">
                    {!isBuyer && sellerId && (
                      <>
                        {order.status === "cancelled" ? (
                          <View className="bg-red-100 rounded-lg py-3 items-center">
                            <Text className="text-red-700 font-bold">
                              Cancelled
                            </Text>
                          </View>
                        ) : chat ? (
                          <Pressable
                            onPress={() => openChat(chat)}
                            className="bg-green-600 rounded-lg py-3 flex-row justify-center items-center"
                          >
                            <Ionicons
                              name="chatbubble-outline"
                              size={18}
                              color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                              Active Chat
                            </Text>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => handleMessageUser(order)}
                            disabled={chatLoading === order.id}
                            className="bg-blue-800 rounded-lg py-3 flex-row justify-center items-center"
                          >
                            {chatLoading === order.id ? (
                              <ActivityIndicator
                                size="small"
                                color="#ffffff"
                              />
                            ) : (
                              <Ionicons
                                name="chatbubble-outline"
                                size={18}
                                color="#ffffff"
                              />
                            )}

                            <Text className="text-white font-bold ml-2">
                              {chatLoading === order.id
                                ? "Loading..."
                                : "Message"}
                            </Text>
                          </Pressable>
                        )}
                      </>
                    )}

                    {isBuyer &&
                      order.status === "pending" &&
                      !order.chat_created && (
                        <Pressable
                          onPress={() =>
                            openCancelConfirmation(order.id)
                          }
                          disabled={cancelingId === order.id}
                          className="bg-red-500 rounded-lg py-3 flex-row justify-center items-center"
                        >
                          {cancelingId === order.id ? (
                            <ActivityIndicator
                              color="#ffffff"
                              size="small"
                            />
                          ) : (
                            <Ionicons
                              name="close-circle-outline"
                              color="#ffffff"
                              size={19}
                            />
                          )}

                          <Text className="text-white font-bold ml-2">
                            {cancelingId === order.id
                              ? "Canceling..."
                              : "Cancel Order"}
                          </Text>
                        </Pressable>
                      )}

                    <Pressable
                      onPress={() =>
                        openDeleteConfirmation(order.id)
                      }
                      disabled={deletingId === order.id}
                      className="bg-red-700 rounded-lg py-3 flex-row justify-center items-center"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#ffffff"
                      />

                      <Text className="text-white font-bold ml-2">
                        Delete Order
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setSelectedOrder(order);
                        setShowModal(true);
                      }}
                      className="bg-gray-800 rounded-lg py-3 flex-row justify-center items-center"
                    >
                      <Ionicons
                        name="eye-outline"
                        size={19}
                        color="#ffffff"
                      />

                      <Text className="text-white font-bold ml-2">
                        View Details
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Empty orders */}
        {!loading && orders.length === 0 && (
          <View className="items-center justify-center py-20">
            <Ionicons
              name="receipt-outline"
              size={65}
              color="#9ca3af"
            />

            <Text className="text-gray-900 dark:text-white text-lg font-bold mt-4">
              No Order Available
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Delete confirmation */}
      <ConfirmModal
        visible={showDeleteModal}
        title="Delete Order"
        message="Are you sure you want to delete this order? This action cannot be undone."
        onClose={() => {
          if (deletingId) return;
          setShowDeleteModal(false);
          setSelectedOrderId(null);
        }}
        onConfirm={() => handleDelete(selectedOrderId)}
        loading={deletingId === selectedOrderId}
        confirmText="Delete"
      />

      {/* Cancel confirmation */}
      <ConfirmModal
        visible={showCancelModal}
        title="Cancel Order"
        message="Are you sure you want to cancel this order?"
        onClose={() => {
          if (cancelingId) return;
          setShowCancelModal(false);
          setSelectedOrderId(null);
        }}
        onConfirm={confirmCancel}
        loading={cancelingId === selectedOrderId}
        confirmText="Yes, Cancel"
      />

      {/* Order details */}
      <OrderDetailsModal
        visible={showModal}
        order={selectedOrder}
        onClose={() => {
          setShowModal(false);
          setSelectedOrder(null);
        }}
      />
    </View>
  );
};

export default Order;
