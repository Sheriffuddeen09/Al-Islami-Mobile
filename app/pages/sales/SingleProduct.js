
import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
  Image,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

import ProductGallery from "./ProductGallery";
import RecentlyViewed from "./RecentlyViewed";
import RelatedProducts from "./RelatedProducts";
import ProductSkeleton from "./ProductSkeleton";

import { useCart } from "./cart/CartContext";
import { useWishlist } from "./cart/WishlistContext";
import { useAuth } from "../../layout/AuthProvider";


export default function SingleProduct({
  id,
  products = [],
  setProducts = () => {},
  navigation,
  onProductPress,
}) {
  const [product, setProduct] = useState(null);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const [reviews, setReviews] = useState([]);
  const [visibleCount, setVisibleCount] = useState(3);

  const [loadingProduct, setLoadingProduct] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);

  const { addToCart, loading } = useCart();
  const {
    addToWishlist,
    loading: wishlistLoading,
  } = useWishlist();

  const authUser = useAuth();

  const scrollRef = useRef(null);
  const specificationsY = useRef(0);
  const keyFeaturesY = useRef(0);

  const symbols = {
    USD: "$",
    NGN: "₦",
    EUR: "€",
    GBP: "£",
  };

  const apiBaseURL =
    api?.defaults?.baseURL || "http://127.0.0.1:8000/api";

  const storageBaseURL = `${apiBaseURL
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "")}/storage/`;

  const getImageUrl = (path) => {
    if (!path) return null;

    if (
      path.startsWith("http://") ||
      path.startsWith("https://")
    ) {
      return path;
    }

    return `${storageBaseURL}${path.replace(/^\/+/, "")}`;
  };

  const isOwner =
    product?.user_id === authUser?.user?.id;

  // ------------------------------------------------
  // FETCH PRODUCT
  // ------------------------------------------------

  const fetchProduct = useCallback(async () => {
    if (!id) return;

    try {
      setLoadingProduct(true);

      const response = await api.get(
        `/api/products/${id}`
      );

      setProduct(response.data);
    } catch (error) {
      console.error("Failed to fetch product:", error);
    } finally {
      setLoadingProduct(false);
    }
  }, [id]);

  // ------------------------------------------------
  // FETCH REVIEWS
  // ------------------------------------------------

  const fetchReviews = useCallback(async () => {
    if (!id) return;

    try {
      setLoadingReviews(true);

      const response = await api.get(
        `/api/products/${id}/reviews`
      );

      setReviews(
        Array.isArray(response.data)
          ? response.data
          : []
      );

      setVisibleCount(3);
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setLoadingReviews(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProduct();
    fetchReviews();
  }, [fetchProduct, fetchReviews]);

  // ------------------------------------------------
  // RECENTLY VIEWED STORAGE
  // ------------------------------------------------

  useEffect(() => {
    if (!product?.id) return;

    const saveRecentlyViewed = async () => {
      try {
        const saved = await AsyncStorage.getItem(
          "recent_products"
        );

        let viewed = saved ? JSON.parse(saved) : [];

        viewed = viewed.filter(
          (productId) =>
            String(productId) !== String(product.id)
        );

        viewed.unshift(product.id);

        viewed = viewed.slice(0, 6);

        await AsyncStorage.setItem(
          "recent_products",
          JSON.stringify(viewed)
        );
      } catch (error) {
        console.error(
          "Failed to save recently viewed product:",
          error
        );
      }
    };

    saveRecentlyViewed();
  }, [product?.id]);

  // ------------------------------------------------
  // GALLERY IMAGES
  // ------------------------------------------------

  const galleryImages = product
    ? [
        product.front_image,
        product.back_image,
        product.side_image,
        ...(product.images?.map(
          (image) => image.image_path
        ) || []),
      ]
        .filter(Boolean)
        .map((path, index) => ({
          id: index,
          image_path: path,
        }))
    : [];

  // ------------------------------------------------
  // CURRENCY
  // ------------------------------------------------

  const conversionRates = {
    NGN: 1,
    USD: 0.0013,
    EUR: 0.0012,
    GBP: 0.0010,
  };

  function formatCurrency(amount, currency) {
    const rate = conversionRates[currency] || 1;
    const convertedAmount = Number(amount || 0) * rate;

    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency || "NGN",
        minimumFractionDigits: 2,
      }).format(convertedAmount);
    } catch {
      return `${symbols[currency] || currency || ""} ${convertedAmount.toFixed(2)}`;
    }
  }

  const symbol =
    symbols[product?.currency] || product?.currency || "";

  // ------------------------------------------------
  // SUBMIT REVIEW
  // ------------------------------------------------

  const submitReview = async () => {
    if (!rating || !comment.trim()) {
      return;
    }

    try {
      setSubmitting(true);

      await api.post(
        `/api/products/${id}/reviews`,
        {
          rating,
          comment,
        }
      );

      setRating(0);
      setComment("");

      await fetchReviews();
    } catch (error) {
      console.error("Failed to submit review:", error);
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------------------------------------
  // LOAD MORE REVIEWS
  // ------------------------------------------------

  const handleLoadMoreReviews = () => {
    if (
      loadingMoreReviews ||
      visibleCount >= reviews.length
    ) {
      return;
    }

    setLoadingMoreReviews(true);

    setVisibleCount((previous) =>
      Math.min(previous + 3, reviews.length)
    );

    setLoadingMoreReviews(false);
  };

  // ------------------------------------------------
  // SCROLL TO SECTIONS
  // ------------------------------------------------

  const scrollToSpecifications = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(specificationsY.current - 20, 0),
      animated: true,
    });
  };

  const scrollToKeyFeatures = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(keyFeaturesY.current - 20, 0),
      animated: true,
    });
  };

  // ------------------------------------------------
  // REFRESH
  // ------------------------------------------------

  const handleRefresh = async () => {
    setRefreshing(true);

    await Promise.all([
      fetchProduct(),
      fetchReviews(),
    ]);

    setRefreshing(false);
  };

  // ------------------------------------------------
  // PRODUCT DETAILS COMPONENT
  // ------------------------------------------------

  const ProductDetails = () => (
    <View className="border border-blue-500 p-5 rounded-xl bg-white dark:bg-gray-900 shadow-sm">
      <Text className="text-2xl font-bold mb-5 pb-3 border-b border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white">
        Product Details
      </Text>

      <View className="gap-4">
        <DetailRow
          label="Location"
          value={product.location || "No Available"}
        />

        <DetailRow
          label="Brand"
          value={product.brand_name || "No Available"}
        />

        <View className="flex-row flex-wrap">
          <Text className="font-semibold text-gray-800 dark:text-gray-200">
            Availability:{" "}
          </Text>

          <Text
            className={
              product.stock > 0
                ? "text-green-600"
                : "text-red-500"
            }
          >
            {product.stock > 0
              ? "In Stock"
              : "Out of Stock"}
          </Text>
        </View>

        <DetailRow
          label="Stock"
          value={product.stock ?? 0}
        />

        {product.company_type && (
          <DetailRow
            label="Company Type"
            value={product.company_type}
          />
        )}

        {product.sale_type && (
          <DetailRow
            label="Sale Type"
            value={
              product.sale_type === "online"
                ? "Online Download"
                : product.sale_type.replaceAll("_", " ")
            }
          />
        )}

        {product.downloadable && (
          <DetailRow
            label="Downloadable"
            value={product.downloadable.replaceAll("_", " ")}
          />
        )}

        {product.delivery_method && (
          <DetailRow
            label="Delivery Method"
            value={product.delivery_method.replaceAll("_", " ")}
          />
        )}
      </View>

      <View className="mt-8 gap-3">
        {product.specifications?.length > 0 && (
          <Pressable
            onPress={scrollToSpecifications}
            className="border border-gray-400 rounded-lg px-4 py-3"
          >
            <Text className="font-medium text-gray-800 dark:text-white">
              Specifications Details
            </Text>
          </Pressable>
        )}

        {product.key_features?.length > 0 && (
          <Pressable
            onPress={scrollToKeyFeatures}
            className="border border-gray-400 rounded-lg px-4 py-3"
          >
            <Text className="font-medium text-gray-800 dark:text-white">
              Key Features Details
            </Text>
          </Pressable>
        )}
      </View>

      {/* WISHLIST BUTTON */}
      <Pressable
        disabled={
          product.stock <= 0 ||
          wishlistLoading ||
          isOwner
        }
        onPress={() => addToWishlist(product)}
        className={`mt-8 p-3 rounded-lg items-center justify-center ${
          product.stock <= 0 ||
          wishlistLoading ||
          isOwner
            ? "bg-gray-500 opacity-60"
            : "bg-gray-800"
        }`}
      >
        {wishlistLoading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text className="text-white font-semibold">
            {isOwner
              ? "Your Product"
              : "Add To Wishlist"}
          </Text>
        )}
      </Pressable>
    </View>
  );

  // ------------------------------------------------
  // LOADING
  // ------------------------------------------------

  if (loadingProduct) {
    return <ProductSkeleton />;
  }

  if (!product) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-950 p-6">
        <Ionicons
          name="alert-circle-outline"
          size={55}
          color="#9CA3AF"
        />

        <Text className="text-gray-600 dark:text-gray-300 mt-4 text-center">
          Unable to load this product.
        </Text>

        <Pressable
          onPress={fetchProduct}
          className="bg-orange-600 px-6 py-3 rounded-lg mt-5"
        >
          <Text className="text-white font-semibold">
            Try Again
          </Text>
        </Pressable>
      </View>
    );
  }

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1 bg-white dark:bg-gray-950"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
        />
      }
      onScroll={({ nativeEvent }) => {
        const {
          layoutMeasurement,
          contentOffset,
          contentSize,
        } = nativeEvent;

        const distanceFromBottom =
          contentSize.height -
          (layoutMeasurement.height + contentOffset.y);

        if (
          distanceFromBottom < 150 &&
          visibleCount < reviews.length &&
          !loadingReviews
        ) {
          handleLoadMoreReviews();
        }
      }}
      scrollEventThrottle={400}
    >
      <View className="w-full px-3 pt-5 pb-10">

        {/* TOP SECTION */}
        <View className="gap-6">

          {/* PRODUCT GALLERY */}
          <ProductGallery
            images={galleryImages}
            product={product}
            isOwner={isOwner}
          />

          {/* PRODUCT SUMMARY */}
          <View className="gap-3 px-1">

            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {product.title}
            </Text>

            {/* RATINGS */}
            <View className="flex-row items-center gap-2">
              <View className="flex-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name="star"
                    size={19}
                    color="#F59E0B"
                  />
                ))}
              </View>

              <Text className="text-sm text-gray-500 dark:text-gray-400">
                ({product.reviews_count || 0} reviews)
              </Text>
            </View>

            {/* PRICE */}
            <Text className="text-2xl font-bold text-gray-900 dark:text-white">
              {symbol} {product.price}
            </Text>

            {/* TRUST INFORMATION */}
            <View className="border-t border-gray-300 dark:border-gray-700 py-3 mt-2 gap-2">
              <TrustRow text="Track Product" />
              <TrustRow text="Secure checkout" />
              <TrustRow text="30-day return policy" />
            </View>

            {/* ADD TO CART */}
            <Pressable
              disabled={
                product.stock <= 0 ||
                loading ||
                isOwner
              }
              onPress={() => addToCart(product)}
              className={`rounded-lg py-3 items-center justify-center ${
                product.stock <= 0 ||
                loading ||
                isOwner
                  ? "bg-orange-400 opacity-60"
                  : "bg-orange-600"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-white font-bold text-base">
                  {isOwner
                    ? "Your Product"
                    : product.stock <= 0
                    ? "Out of Stock"
                    : "Add to Cart"}
                </Text>
              )}
            </Pressable>
          </View>

          {/* PRODUCT DESCRIPTION */}
          <View className="mt-3 px-1">
            <Text className="text-2xl font-bold mb-3 text-gray-900 dark:text-white">
              Product Description
            </Text>

            <Text className="text-base leading-7 text-gray-700 dark:text-gray-300">
              {product.description ||
                "No description available."}
            </Text>
          </View>

          {/* PRODUCT DETAILS */}
          <ProductDetails />

          {/* SPECIFICATIONS */}
          {product.specifications?.length > 0 && (
            <View
              onLayout={(event) => {
                specificationsY.current =
                  event.nativeEvent.layout.y;
              }}
              className="mt-3"
            >
              <Text className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
                Specifications
              </Text>

              <View className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                {product.specifications.map(
                  (specification, index) => (
                    <View
                      key={index}
                      className={`flex-row p-3 ${
                        index !== 0
                          ? "border-t border-gray-200 dark:border-gray-700"
                          : ""
                      }`}
                    >
                      <Text className="w-[40%] font-semibold text-gray-800 dark:text-gray-200">
                        {specification.key}
                      </Text>

                      <Text className="flex-1 text-gray-700 dark:text-gray-300">
                        {specification.value}
                      </Text>
                    </View>
                  )
                )}
              </View>
            </View>
          )}

          {/* KEY FEATURES */}
          {product.key_features?.length > 0 && (
            <View
              onLayout={(event) => {
                keyFeaturesY.current =
                  event.nativeEvent.layout.y;
              }}
              className="mt-3"
            >
              <Text className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
                Key Features
              </Text>

              <View className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                {product.key_features.map(
                  (feature, index) => (
                    <View
                      key={index}
                      className={`flex-row p-3 ${
                        index !== 0
                          ? "border-t border-gray-200 dark:border-gray-700"
                          : ""
                      }`}
                    >
                      <Text className="w-[40%] font-semibold text-gray-800 dark:text-gray-200">
                        {feature.key}
                      </Text>

                      <Text className="flex-1 text-gray-700 dark:text-gray-300">
                        {feature.value}
                      </Text>
                    </View>
                  )
                )}
              </View>
            </View>
          )}

          {/* CUSTOMER REVIEWS */}
          <View className="mt-6">

            <Text className="text-2xl font-bold mb-5 text-gray-900 dark:text-white">
              Customer Reviews
            </Text>

            {/* REVIEW FORM */}
            <View className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-7">

              <Text className="font-semibold text-gray-800 dark:text-white mb-3">
                Rate this product
              </Text>

              <View className="flex-row items-center gap-2 mb-5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Pressable
                    key={star}
                    onPress={() => setRating(star)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={
                        rating >= star
                          ? "star"
                          : "star-outline"
                      }
                      size={30}
                      color="#FBBF24"
                    />
                  </Pressable>
                ))}
              </View>

              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Write your review"
                placeholderTextColor="#9CA3AF"
                multiline
                textAlignVertical="top"
                className="border border-gray-300 dark:border-gray-700 rounded-lg p-3 min-h-[120px] text-gray-800 dark:text-white mb-4"
              />

              <Pressable
                onPress={submitReview}
                disabled={submitting}
                className={`bg-orange-500 rounded-lg py-3 items-center justify-center ${
                  submitting ? "opacity-60" : ""
                }`}
              >
                {submitting ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="#FFFFFF" />

                    <Text className="text-white font-semibold">
                      Submitting
                    </Text>
                  </View>
                ) : (
                  <Text className="text-white font-semibold">
                    Submit Review
                  </Text>
                )}
              </Pressable>
            </View>

            {/* REVIEW LIST */}
            <View className="gap-4">

              {loadingReviews ? (
                [1, 2, 3].map((item) => (
                  <View
                    key={item}
                    className="flex-row gap-3 border border-gray-200 dark:border-gray-700 rounded-xl p-4"
                  >
                    <View className="w-11 h-11 rounded-full bg-gray-200 dark:bg-gray-700" />

                    <View className="flex-1 gap-3">
                      <View className="h-3 w-1/3 rounded bg-gray-200 dark:bg-gray-700" />
                      <View className="h-3 w-1/2 rounded bg-gray-200 dark:bg-gray-700" />
                      <View className="h-3 w-full rounded bg-gray-200 dark:bg-gray-700" />
                    </View>
                  </View>
                ))
              ) : reviews.length > 0 ? (
                <>
                  {reviews
                    .slice(0, visibleCount)
                    .map((review) => {
                      const firstName =
                        review.user?.first_name || "U";

                      return (
                        <View
                          key={review.id}
                          className="flex-row gap-3 border border-gray-200 dark:border-gray-700 rounded-xl p-4"
                        >
                          {/* AVATAR */}
                          <View className="w-11 h-11 rounded-full bg-orange-500 items-center justify-center">
                            <Text className="text-white font-bold text-lg">
                              {firstName.charAt(0).toUpperCase()}
                            </Text>
                          </View>

                          {/* REVIEW CONTENT */}
                          <View className="flex-1">
                            <Text className="font-semibold text-gray-900 dark:text-white">
                              {firstName}{" "}
                              {review.user?.last_name
                                ? `${review.user.last_name.charAt(0)}.`
                                : ""}
                            </Text>

                            <View className="flex-row mt-2">
                              {[1, 2, 3, 4, 5].map(
                                (star) => (
                                  <Ionicons
                                    key={star}
                                    name={
                                      star <= review.rating
                                        ? "star"
                                        : "star-outline"
                                    }
                                    size={16}
                                    color="#FBBF24"
                                  />
                                )
                              )}
                            </View>

                            <Text className="mt-2 leading-6 text-gray-700 dark:text-gray-300">
                              {review.comment}
                            </Text>
                          </View>
                        </View>
                      );
                    })}

                  {/* LOAD MORE */}
                  {visibleCount < reviews.length && (
                    <Pressable
                      onPress={handleLoadMoreReviews}
                      disabled={loadingMoreReviews}
                      className="items-center py-4"
                    >
                      {loadingMoreReviews ? (
                        <ActivityIndicator color="#F97316" />
                      ) : (
                        <Text className="text-orange-600 font-semibold">
                          Load More Reviews
                        </Text>
                      )}
                    </Pressable>
                  )}

                  {visibleCount >= reviews.length && (
                    <Text className="text-center text-xs text-gray-500 py-3">
                      All reviews loaded.
                    </Text>
                  )}
                </>
              ) : (
                <Text className="italic text-gray-500 dark:text-gray-400">
                  No reviews yet. Be the first to review this product!
                </Text>
              )}
            </View>
          </View>

          {/* RELATED PRODUCTS */}
          <RelatedProducts
            products={products}
            onProductPress={(relatedProduct) => {
              if (onProductPress) {
                onProductPress(relatedProduct);
              } else if (navigation) {
                navigation.push("ProductDetails", {
                  id: relatedProduct.id,
                });
              }
            }}
          />

          {/* RECENTLY VIEWED */}
          <RecentlyViewed
            products={products}
            setProducts={setProducts}
            onProductPress={(recentProduct) => {
              if (onProductPress) {
                onProductPress(recentProduct);
              } else if (navigation) {
                navigation.push("ProductDetails", {
                  id: recentProduct.id,
                });
              }
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}


// ------------------------------------------------
// REUSABLE DETAIL ROW
// ------------------------------------------------

function DetailRow({ label, value }) {
  return (
    <View className="flex-row flex-wrap">
      <Text className="font-semibold text-gray-800 dark:text-gray-200">
        {label}:{" "}
      </Text>

      <Text className="flex-1 text-gray-700 dark:text-gray-300">
        {String(value ?? "No Available")}
      </Text>
    </View>
  );
}


// ------------------------------------------------
// REUSABLE TRUST ROW
// ------------------------------------------------

function TrustRow({ text }) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons
        name="checkmark-circle"
        size={17}
        color="#16A34A"
      />

      <Text className="text-sm text-gray-700 dark:text-gray-300">
        {text}
      </Text>
    </View>
  );
}
