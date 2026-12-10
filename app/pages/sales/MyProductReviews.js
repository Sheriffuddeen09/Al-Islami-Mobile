
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import api from "../../Api/axios";

export default function MyProductReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const [summary, setSummary] = useState({
    total_reviews: 0,
    average_rating: 0,
    rating_breakdown: {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    },
  });

  const fetchMyProductReviews = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);

      const response = await api.get("/api/my-product-reviews");

      setReviews(response.data.reviews || []);

      setSummary({
        total_reviews: response.data.total_reviews || 0,
        average_rating: response.data.average_rating || 0,
        rating_breakdown: response.data.rating_breakdown || {
          5: 0,
          4: 0,
          3: 0,
          2: 0,
          1: 0,
        },
      });
    } catch (error) {
      console.error("MY PRODUCT REVIEWS ERROR:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMyProductReviews();
  }, [fetchMyProductReviews]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchMyProductReviews(false);
  };

  const Stars = ({ rating = 0, size = 18 }) => {
    const numericRating = Number(rating) || 0;

    return (
      <View className="flex-row items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Ionicons
            key={star}
            name={star <= numericRating ? "star" : "star-outline"}
            size={size}
            color={star <= numericRating ? "#facc15" : "#d1d5db"}
          />
        ))}
      </View>
    );
  };

  const productsReviewed = new Set(
    reviews.map((review) => review.product_id)
  ).size;

  // Loading screen
  if (loading) {
    return (
      <ScrollView
        className="flex-1 bg-white dark:bg-gray-950 px-4 pt-5"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View className="mb-8">
          <View className="h-10 w-64 bg-gray-200 dark:bg-gray-800 rounded-xl mb-3" />
          <View className="h-4 w-72 bg-gray-200 dark:bg-gray-800 rounded" />
        </View>

        <View className="flex-row flex-wrap gap-3 mb-8">
          {[1, 2, 3].map((item) => (
            <View
              key={item}
              className="h-28 flex-1 min-w-[45%] bg-gray-200 dark:bg-gray-800 rounded-3xl"
            />
          ))}
        </View>

        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="h-44 bg-gray-200 dark:bg-gray-800 rounded-3xl mb-5"
          />
        ))}

        <View className="items-center mt-5">
          <ActivityIndicator size="small" color="#2563eb" />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-white dark:bg-gray-950 px-3 pt-5"
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#2563eb"]}
        />
      }
    >
      {/* HEADER */}
      <View className="mb-8">
        <View className="flex-row items-center gap-3">
          <View className="p-3 rounded-2xl bg-blue-100">
            <Ionicons
              name="chatbubbles-outline"
              size={28}
              color="#2563eb"
            />
          </View>

          <View className="flex-1">
            <Text className="text-gray-900 dark:text-white text-2xl font-bold">
              My Product Reviews
            </Text>

            <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1">
              Reviews customers have left on your products.
            </Text>
          </View>
        </View>
      </View>

      {/* SUMMARY */}
      <View className="flex-row flex-wrap gap-3 mb-8">
        {/* TOTAL REVIEWS */}
        <View className="flex-1 min-w-[45%] rounded-3xl border border-gray-200 dark:border-gray-700 p-4">
          <View className="flex-row items-center gap-3">
            <View className="p-3 rounded-xl bg-blue-100">
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={22}
                color="#2563eb"
              />
            </View>

            <View className="flex-1">
              <Text className="text-gray-500 dark:text-gray-400 text-xs">
                Total Reviews
              </Text>

              <Text className="text-gray-900 dark:text-white text-2xl font-bold">
                {summary.total_reviews}
              </Text>
            </View>
          </View>
        </View>

        {/* AVERAGE RATING */}
        <View className="flex-1 min-w-[45%] rounded-3xl border border-gray-200 dark:border-gray-700 p-4">
          <View className="flex-row items-center gap-3">
            <View className="p-3 rounded-xl bg-yellow-100">
              <Ionicons
                name="star"
                size={22}
                color="#ca8a04"
              />
            </View>

            <View className="flex-1">
              <Text className="text-gray-500 dark:text-gray-400 text-xs">
                Average Rating
              </Text>

              <Text className="text-gray-900 dark:text-white text-2xl font-bold">
                {Number(summary.average_rating).toFixed(1)}
              </Text>
            </View>
          </View>

          <View className="mt-2">
            <Stars
              rating={Math.round(Number(summary.average_rating) || 0)}
              size={14}
            />
          </View>
        </View>

        {/* PRODUCTS REVIEWED */}
        <View className="flex-1 min-w-[45%] rounded-3xl border border-gray-200 dark:border-gray-700 p-4">
          <View className="flex-row items-center gap-3">
            <View className="p-3 rounded-xl bg-green-100">
              <Ionicons
                name="cube-outline"
                size={22}
                color="#16a34a"
              />
            </View>

            <View className="flex-1">
              <Text className="text-gray-500 dark:text-gray-400 text-xs">
                Products Reviewed
              </Text>

              <Text className="text-gray-900 dark:text-white text-2xl font-bold">
                {productsReviewed}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* RATING BREAKDOWN */}
      {summary.total_reviews > 0 && (
        <View className="border border-gray-200 dark:border-gray-700 rounded-3xl p-5 mb-8">
          <Text className="text-gray-900 dark:text-white font-bold text-lg mb-5">
            Rating Breakdown
          </Text>

          <View className="gap-4">
            {[5, 4, 3, 2, 1].map((rating) => {
              const count =
                summary.rating_breakdown[rating] || 0;

              const percentage = summary.total_reviews
                ? (count / summary.total_reviews) * 100
                : 0;

              return (
                <View
                  key={rating}
                  className="flex-row items-center gap-3"
                >
                  <View className="w-10 flex-row items-center">
                    <Text className="text-gray-700 dark:text-gray-300 text-sm font-semibold">
                      {rating} ★
                    </Text>
                  </View>

                  <View className="flex-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <View
                      className="h-full bg-yellow-400 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </View>

                  <Text className="w-8 text-gray-600 dark:text-gray-400 text-sm text-right">
                    {count}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* REVIEWS */}
      {reviews.length === 0 ? (
        <View className="border border-gray-200 dark:border-gray-700 rounded-3xl py-16 px-5 items-center">
          <Ionicons
            name="chatbubbles-outline"
            size={50}
            color="#9ca3af"
          />

          <Text className="text-gray-900 dark:text-white text-xl font-bold mt-4">
            No Reviews Yet
          </Text>

          <Text className="text-gray-500 dark:text-gray-400 text-center mt-2">
            Customers have not reviewed any of your products yet.
          </Text>
        </View>
      ) : (
        <View>
          {reviews.map((review) => {
            const isExpanded = expanded === review.id;
            const reviewer = review.user;
            const product = review.product;

            return (
              <View
                key={review.id}
                className="border border-gray-200 dark:border-gray-700 rounded-3xl p-4 mb-5 bg-white dark:bg-gray-900 shadow-sm"
              >
                {/* REVIEWER AND RATING */}
                <View className="flex-row flex-wrap items-center justify-between gap-3">
                  <View className="flex-row items-center gap-3 flex-1">
                    <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center">
                      <Ionicons
                        name="person-outline"
                        size={22}
                        color="#2563eb"
                      />
                    </View>

                    <View className="flex-1">
                      <Text
                        className="text-gray-900 dark:text-white font-bold"
                        numberOfLines={1}
                      >
                        {reviewer?.first_name} {reviewer?.last_name}
                      </Text>

                      <Text className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                        Customer
                      </Text>
                    </View>
                  </View>

                  <Stars rating={review.rating} size={17} />
                </View>

                {/* PRODUCT */}
                <View className="mt-4 rounded-2xl p-4 bg-gray-50 dark:bg-gray-800">
                  <View className="flex-row items-center gap-3">
                    <Ionicons
                      name="cube-outline"
                      size={20}
                      color="#2563eb"
                    />

                    <View className="flex-1">
                      <Text className="text-gray-500 dark:text-gray-400 text-xs">
                        Product
                      </Text>

                      <Text className="text-gray-900 dark:text-white font-semibold">
                        {product?.title || "Product"}
                      </Text>
                    </View>
                  </View>

                  {product?.location && (
                    <View className="flex-row items-center gap-2 mt-3">
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color="#6b7280"
                      />

                      <Text className="text-gray-500 dark:text-gray-400 text-xs flex-1">
                        {product.location}
                      </Text>
                    </View>
                  )}
                </View>

                {/* COMMENT */}
                <View className="mt-4">
                  <Text
                    className="text-gray-700 dark:text-gray-300 text-sm leading-6"
                    numberOfLines={isExpanded ? undefined : 3}
                  >
                    {review.comment || "No comment provided."}
                  </Text>

                  {(review.comment?.length || 0) > 180 && (
                    <Pressable
                      onPress={() =>
                        setExpanded(isExpanded ? null : review.id)
                      }
                      className="flex-row items-center gap-1 mt-3 self-start"
                    >
                      <Text className="text-blue-600 text-sm font-semibold">
                        {isExpanded ? "Show Less" : "Read More"}
                      </Text>

                      <Ionicons
                        name={
                          isExpanded
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={16}
                        color="#2563eb"
                      />
                    </Pressable>
                  )}
                </View>

                {/* DATE */}
                <View className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Text className="text-gray-500 dark:text-gray-400 text-xs">
                    {review.created_at
                      ? new Date(
                          review.created_at
                        ).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : ""}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}
