
import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  FlatList,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../../Api/axios";

const FALLBACK_IMAGE = require("../post/image/product.png");

const CURRENCY_SYMBOLS = {
  USD: "$",
  NGN: "₦",
  EUR: "€",
};

const getProductPrice = (product) => {
  const price = Number(product?.price || 0);
  const discount = Number(product?.discount || 0);

  return Math.max(0, price - discount);
};

const getProductImage = (product, baseURL) => {
  const image = product?.images?.[0]?.url;

  if (!image) return null;

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return { uri: image };
  }

  const base = String(baseURL || "").replace(/\/api\/?$/, "");

  return {
    uri: `${base}/${image.replace(/^\/+/, "")}`,
  };
};

function ProductCard({
  product,
  onOpenProduct,
  onViewed,
  cardWidth,
}) {
  const price = Number(product?.price || 0);
  const discount = Number(product?.discount || 0);
  const finalPrice = getProductPrice(product);

  const symbol =
    CURRENCY_SYMBOLS[product?.currency] ||
    product?.currency ||
    "";

  const hasDiscount = discount > 0 && price > 0;

  const [imageError, setImageError] = useState(false);

  const image = getProductImage(
    product,
    api.defaults.baseURL
  );

  return (
    <View
      className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm"
      style={{ width: cardWidth }}
    >
      {/* PRODUCT IMAGE */}
      <Pressable
        onPress={() => onOpenProduct(product)}
        className="w-full h-48 bg-gray-900 overflow-hidden"
      >
        <Image
          source={
            image && !imageError
              ? image
              : FALLBACK_IMAGE
          }
          className="w-full h-full"
          resizeMode="cover"
          onError={() => setImageError(true)}
        />
      </Pressable>

      {/* PRODUCT DETAILS */}
      <View className="p-3">
        <Pressable
          onPress={() => onOpenProduct(product)}
        >
          <Text
            className="font-bold text-base text-gray-900 dark:text-white"
            numberOfLines={1}
          >
            {product?.title || "Unnamed Product"}
          </Text>
        </Pressable>

        {/* REVIEWS */}
        <View className="flex-row items-center gap-1.5 mt-2">
          <Ionicons
            name="star"
            size={15}
            color="#EAB308"
          />

          <Text className="text-sm text-gray-600 dark:text-gray-300">
            {product?.reviews_count || 0} reviews
          </Text>
        </View>

        {/* PRICE */}
        <View className="mt-3">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              {symbol}
              {finalPrice.toLocaleString()}
            </Text>

            {hasDiscount && (
              <Text className="text-sm text-gray-400 line-through">
                {symbol}
                {price.toLocaleString()}
              </Text>
            )}
          </View>

          {hasDiscount && (
            <Text className="text-xs text-green-600 mt-1">
              Discount {symbol}
              {discount.toLocaleString()}
            </Text>
          )}
        </View>

        {/* ORDER BUTTON */}
        <Pressable
          onPress={() => onOpenProduct(product)}
          className="mt-4 w-full flex-row items-center justify-center gap-2 rounded-xl bg-green-600 py-3 active:bg-green-700"
        >
          <Ionicons
            name="cart-outline"
            size={19}
            color="white"
          />

          <Text className="text-white font-semibold">
            Order Now
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ProductFeedBlock({
  products = [],
  onOpenProduct,
}) {
  const { width: screenWidth } = useWindowDimensions();

  const [visibleProducts, setVisibleProducts] = useState(
    Array.isArray(products) ? products : []
  );

  const [currentIndex, setCurrentIndex] = useState(0);

  const currentIndexRef = useRef(0);

  const viewedProductsRef = useRef(new Set());

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 500,
  }).current;

  const productIdsKey = Array.isArray(products)
    ? products.map((product) => product.id).join(",")
    : "";

  useEffect(() => {
    setVisibleProducts(
      Array.isArray(products) ? products : []
    );

    setCurrentIndex(0);
    currentIndexRef.current = 0;
    viewedProductsRef.current.clear();
  }, [productIdsKey]);

  const markProductViewed = useCallback(async (productId) => {
    const id = Number(productId);

    if (!id || viewedProductsRef.current.has(id)) {
      return;
    }

    viewedProductsRef.current.add(id);

    try {
      await api.post(`/api/products/${id}/view`);
    } catch (error) {
      viewedProductsRef.current.delete(id);

      console.error(
        `Failed to mark product ${id} as viewed:`,
        error
      );
    }
  }, []);

  const handleViewableItemsChanged = useRef(
    ({ viewableItems }) => {
      viewableItems.forEach(({ item, isViewable }) => {
        if (isViewable && item?.id) {
          markProductViewed(item.id);
        }
      });
    }
  ).current;

  const openProduct = useCallback(
    (product) => {
      if (onOpenProduct) {
        onOpenProduct(product);
      }
    },
    [onOpenProduct]
  );

  const nextSlide = () => {
    const nextIndex = Math.min(
      currentIndexRef.current + 2,
      Math.max(0, visibleProducts.length - 1)
    );

    if (nextIndex >= visibleProducts.length) return;

    currentIndexRef.current = nextIndex;
    setCurrentIndex(nextIndex);
  };

  const previousSlide = () => {
    const previousIndex = Math.max(
      0,
      currentIndexRef.current - 2
    );

    currentIndexRef.current = previousIndex;
    setCurrentIndex(previousIndex);
  };

  if (!visibleProducts.length) {
    return null;
  }

  const isCarousel = visibleProducts.length > 2;

  // The card width is calculated to show two cards per slide.
  const containerWidth = Math.min(screenWidth - 32, 650);
  const cardWidth = isCarousel
    ? (containerWidth - 12) / 2
    : containerWidth;

  const totalSlides = Math.ceil(
    visibleProducts.length / 2
  );

  const slideNumber = Math.floor(currentIndex / 2) + 1;

  const renderProduct = ({ item }) => (
    <ProductCard
      product={item}
      onOpenProduct={openProduct}
      cardWidth={cardWidth}
    />
  );

  // ONE OR TWO PRODUCTS
  if (!isCarousel) {
    return (
      <View className="w-full max-w-[650px] self-center gap-3 mb-5">
        <FlatList
          data={visibleProducts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderProduct}
          scrollEnabled={false}
          ItemSeparatorComponent={() => (
            <View className="h-3" />
          )}
          onViewableItemsChanged={
            handleViewableItemsChanged
          }
          viewabilityConfig={viewabilityConfig}
          extraData={visibleProducts}
        />
      </View>
    );
  }

  // PRODUCT CAROUSEL
  return (
    <View className="w-full max-w-[650px] self-center py-3 px-2 border border-gray-900 rounded-lg bg-white dark:bg-gray-950">
      {/* HEADER */}
      <View className="flex-row items-center justify-between mb-3 gap-2">
        <View className="flex-1">
          <Text className="font-bold text-lg text-gray-900 dark:text-white">
            Products
          </Text>

          <Text className="text-xs text-gray-600 dark:text-gray-300">
            Products available from sellers
          </Text>

          <Text className="text-xs text-gray-500 mt-1">
            Slide {slideNumber} of {totalSlides}
          </Text>
        </View>

        {/* NAVIGATION */}
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={previousSlide}
            disabled={currentIndex === 0}
            className={`w-9 h-9 rounded-full border border-gray-300 dark:border-gray-700 items-center justify-center ${
              currentIndex === 0 ? "opacity-30" : ""
            }`}
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color="#888"
            />
          </Pressable>

          <Pressable
            onPress={nextSlide}
            disabled={
              currentIndex + 2 >= visibleProducts.length
            }
            className={`w-9 h-9 rounded-full border border-gray-300 dark:border-gray-700 items-center justify-center ${
              currentIndex + 2 >= visibleProducts.length
                ? "opacity-30"
                : ""
            }`}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color="#888"
            />
          </Pressable>
        </View>
      </View>

      {/* PRODUCTS */}
      <FlatList
        data={visibleProducts}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View className="mr-3">
            <ProductCard
              product={item}
              onOpenProduct={openProduct}
              cardWidth={cardWidth}
            />
          </View>
        )}
        onViewableItemsChanged={
          handleViewableItemsChanged
        }
        viewabilityConfig={viewabilityConfig}
        initialNumToRender={4}
        windowSize={5}
        getItemLayout={(_, index) => ({
          length: cardWidth + 12,
          offset: (cardWidth + 12) * index,
          index,
        })}
        onScrollToIndexFailed={() => {}}
        ref={(ref) => {
          if (ref) {
            ref.scrollToOffset({
              offset: currentIndex * (cardWidth + 12),
              animated: true,
            });
          }
        }}
      />
    </View>
  );
}
