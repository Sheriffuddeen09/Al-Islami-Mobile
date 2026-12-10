
import React, {
  useEffect,
  useState,
  useRef,
  useMemo,
  useCallback,
} from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  FlatList,
  Modal,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../../Api/axios";
import { useCart } from "./cart/CartContext";
import { useWishlist } from "./cart/WishlistContext";
import { useAuth } from "../../layout/AuthProvider";
import SearchProduct from "./SearchProduct";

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

const getSeed = () => {
  const now = new Date();
  const days = Math.floor(now.getTime() / (1000 * 60 * 60 * 24));
  return Math.floor(days / 5);
};

const shuffleWithSeed = (array, seed) => {
  const arr = [...array];

  for (let i = arr.length - 1; i > 0; i--) {
    const j = (seed + i) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
};

const getRandomProducts = (arr, count = 5) => {
  return shuffleWithSeed(arr, getSeed()).slice(0, count);
};

const collectChildIds = (category) => {
  let ids = [String(category.id)];

  if (category.children?.length) {
    category.children.forEach((child) => {
      ids = ids.concat(collectChildIds(child));
    });
  }

  return ids;
};

const getCategoryProducts = (products, category) => {
  if (!category) return products;

  const allowedIds = collectChildIds(category);

  return products.filter((product) =>
    allowedIds.includes(String(product.category_id))
  );
};

const getCategoryColor = (title = "") => {
  switch (title.toLowerCase()) {
    case "electronic":
      return "#3730a3";
    case "islamic-content":
      return "#9d174d";
    case "accessory":
      return "#166534";
    case "clothes":
      return "#92400e";
    case "house-accessory":
    case "frame":
      return "#991b1b";
    default:
      return "#1e40af";
  }
};

export default function ProductPage({
  products = [],
  setProducts,
  onOpenProduct,
}) {
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [productLocations, setProductLocations] = useState([]);
  const [userLocation, setUserLocation] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [locationHasProducts, setLocationHasProducts] = useState(true);

  const [locationLoading, setLocationLoading] = useState(false);
  const [showLocations, setShowLocations] = useState(false);
  const [showAllLocations, setShowAllLocations] = useState(false);

  const [currentSlide, setCurrentSlide] = useState(0);

  const [showFilter, setShowFilter] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const [isLargeScreen, setIsLargeScreen] = useState(false);

  const { addToCart, loadingId: cartLoadingId } = useCart();

  const {
    addToWishlist,
    loadingId: wishlistLoadingId,
  } = useWishlist();

  const authContext = useAuth();
  const authUser = authContext?.user ?? authContext ?? null;

  const authUserId = authUser?.id;

  const openSearchModal = () => {
    setQuery("");
    setShowFilter(false);
    setSearchOpen(true);
  };

  const fetchInitialData = useCallback(async (location = null) => {
    try {
      setLoading(true);

      const params = location ? { location } : {};

      const [productsResponse, categoriesResponse] = await Promise.all([
        api.get("/api/products", { params }),
        api.get("/api/categories"),
      ]);

      const data = productsResponse.data;

      setProducts(data.data || []);

      setUserLocation(data.user_location || "");

      setSelectedLocation(
        data.selected_location || ""
      );

      setLocationHasProducts(
        data.location_has_products ?? true
      );

      setProductLocations(data.locations || []);

      setCategories(categoriesResponse.data || []);
    } catch (error) {
      console.error("PRODUCT FETCH ERROR:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setProducts]);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchInitialData(selectedLocation || null);
  };

  const fetchProductsByLocation = async (location) => {
    try {
      setLocationLoading(true);

      const response = await api.get("/api/products", {
        params: { location },
      });

      setProducts(response.data.data || []);

      setSelectedLocation(
        response.data.selected_location || location
      );

      setLocationHasProducts(
        response.data.location_has_products ?? true
      );

      setShowLocations(false);
      setShowAllLocations(false);
    } catch (error) {
      console.error("LOCATION PRODUCT ERROR:", error);
    } finally {
      setLocationLoading(false);
    }
  };

  const sourceProducts = useMemo(
    () => getCategoryProducts(products, selectedCategory),
    [products, selectedCategory]
  );

  const flashSaleSource = useMemo(
    () => sourceProducts.filter((p) => Number(p.discount) > 0),
    [sourceProducts]
  );

  const topSellingSource = useMemo(
    () =>
      [...sourceProducts].sort(
        (a, b) =>
          (b.sales_count || 0) - (a.sales_count || 0)
      ),
    [sourceProducts]
  );

  const flashSales = useMemo(
    () =>
      flashSaleSource.length > 12
        ? getRandomProducts(flashSaleSource, 10)
        : [],
    [flashSaleSource]
  );

  const topSelling = useMemo(
    () =>
      topSellingSource.length > 12
        ? getRandomProducts(topSellingSource, 10)
        : [],
    [topSellingSource]
  );

  const bannerProducts = useMemo(
    () => getRandomProducts(sourceProducts, 5),
    [sourceProducts]
  );

  useEffect(() => {
    setCurrentSlide(0);
  }, [selectedCategory, products]);

  useEffect(() => {
    if (bannerProducts.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) =>
        prev >= bannerProducts.length - 1 ? 0 : prev + 1
      );
    }, 3000);

    return () => clearInterval(interval);
  }, [bannerProducts]);

  const handleCategorySelect = (category) => {
    setSelectedCategory(category || null);
    setSearchOpen(false);
    setShowFilter(false);
  };

  const handleBackToMyLocation = () => {
    setShowLocations(false);
    fetchInitialData(userLocation || null);
  };

  const handleOpenProduct = (product) => {
    onOpenProduct?.(product);
  };

  const locationLimit = isLargeScreen ? 4 : 2;

  return (
    <View className="flex-1 bg-white dark:bg-gray-950">
      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2563eb"]}
          />
        }
      >
        <View className="flex-1 px-3 pt-4 pb-10">

          {/* HEADER */}
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-gray-900 dark:text-white text-xl font-bold">
              Products
            </Text>

            <Pressable
              onPress={openSearchModal}
              className="flex-row items-center bg-gray-100 dark:bg-gray-800 px-4 py-2 rounded-xl"
            >
              <Ionicons
                name="search-outline"
                size={19}
                color="#2563eb"
              />
              <Text className="text-gray-700 dark:text-gray-200 ml-2 text-sm">
                Search
              </Text>
            </Pressable>
          </View>

          {/* CATEGORY FILTER BUTTON */}
          <Pressable
            onPress={() => setShowFilter(true)}
            className="flex-row items-center justify-between border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 mb-4"
          >
            <View className="flex-row items-center gap-2">
              <Ionicons
                name="options-outline"
                size={21}
                color="#2563eb"
              />

              <Text className="text-gray-800 dark:text-white font-semibold">
                {selectedCategory?.name || "All Categories"}
              </Text>
            </View>

            <Ionicons
              name="chevron-down"
              size={20}
              color="#6b7280"
            />
          </Pressable>

          {/* FILTER MODAL */}
          <Modal
            visible={showFilter}
            transparent
            animationType="slide"
            onRequestClose={() => setShowFilter(false)}
          >
            <View className="flex-1 bg-black/50 justify-end">
              <Pressable
                className="flex-1"
                onPress={() => setShowFilter(false)}
              />

              <View className="bg-white dark:bg-gray-900 rounded-t-3xl max-h-[80%] p-5">
                <View className="flex-row items-center justify-between mb-5">
                  <Text className="text-gray-900 dark:text-white font-bold text-xl">
                    Search & Filters
                  </Text>

                  <Pressable
                    onPress={() => setShowFilter(false)}
                    className="p-2"
                  >
                    <Ionicons
                      name="close"
                      size={25}
                      color="#6b7280"
                    />
                  </Pressable>
                </View>

                <Pressable
                  onPress={openSearchModal}
                  className="flex-row items-center bg-gray-100 dark:bg-gray-800 rounded-xl px-4 py-3 mb-4"
                >
                  <Ionicons
                    name="search-outline"
                    size={20}
                    color="#6b7280"
                  />

                  <Text className="text-gray-500 dark:text-gray-300 ml-3">
                    Search products
                  </Text>
                </Pressable>

                {loading ? (
                  <ActivityIndicator
                    size="large"
                    color="#2563eb"
                  />
                ) : (
                  <ScrollView>
                    <Pressable
                      onPress={() => handleCategorySelect(null)}
                      className={`p-3 rounded-xl mb-2 ${
                        !selectedCategory
                          ? "bg-gray-900"
                          : "bg-gray-100 dark:bg-gray-800"
                      }`}
                    >
                      <Text
                        className={`font-semibold ${
                          !selectedCategory
                            ? "text-white"
                            : "text-gray-800 dark:text-white"
                        }`}
                      >
                        All Categories
                      </Text>
                    </Pressable>

                    {categories.map((cat) => (
                      <View key={cat.id}>
                        <Pressable
                          onPress={() => handleCategorySelect(cat)}
                          className={`p-3 rounded-xl mb-1 ${
                            selectedCategory?.id === cat.id
                              ? "bg-gray-900"
                              : "bg-gray-50 dark:bg-gray-800"
                          }`}
                        >
                          <Text
                            className={`font-bold ${
                              selectedCategory?.id === cat.id
                                ? "text-white"
                                : "text-gray-900 dark:text-white"
                            }`}
                          >
                            {cat.name}
                          </Text>
                        </Pressable>

                        {cat.children?.map((child) => (
                          <Pressable
                            key={child.id}
                            onPress={() =>
                              handleCategorySelect(child)
                            }
                            className={`ml-5 p-3 rounded-lg mb-1 ${
                              selectedCategory?.id === child.id
                                ? "bg-blue-700"
                                : "bg-gray-50 dark:bg-gray-800"
                            }`}
                          >
                            <Text
                              className={`text-sm ${
                                selectedCategory?.id === child.id
                                  ? "text-white font-bold"
                                  : "text-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {child.name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ))}
                  </ScrollView>
                )}
              </View>
            </View>
          </Modal>

          {/* LOADING */}
          {loading ? (
            <View className="py-10">
              <ActivityIndicator
                size="large"
                color="#2563eb"
              />

              <Text className="text-gray-500 text-center mt-3">
                Loading products...
              </Text>

              {[1, 2, 3, 4].map((item) => (
                <View
                  key={item}
                  className="h-56 bg-gray-200 dark:bg-gray-800 rounded-2xl mt-5"
                />
              ))}
            </View>
          ) : sourceProducts.length === 0 && selectedCategory ? (
            <View className="p-6 rounded-2xl bg-gray-100 dark:bg-gray-800 items-center mt-5">
              <Ionicons
                name="cube-outline"
                size={45}
                color="#9ca3af"
              />

              <Text className="text-gray-700 dark:text-gray-300 text-center mt-3">
                No products found for "{selectedCategory.name}"
              </Text>
            </View>
          ) : (
            <>
              {/* CATEGORY SELECTED */}
              {selectedCategory ? (
                <ProductSection
                  title={selectedCategory.name}
                  products={sourceProducts}
                  onOpenProduct={handleOpenProduct}
                  authUserId={authUserId}
                  addToCart={addToCart}
                  cartLoadingId={cartLoadingId}
                  addToWishlist={addToWishlist}
                  wishlistLoadingId={wishlistLoadingId}
                />
              ) : (
                <>
                  {/* BANNER SLIDER */}
                  {bannerProducts.length > 0 && (
                    <View className="mb-6 mt-2">
                      <View className="relative rounded-2xl overflow-hidden bg-gray-900">
                        {bannerProducts[currentSlide] && (
                          <BannerCard
                            product={bannerProducts[currentSlide]}
                            authUserId={authUserId}
                            cartLoadingId={cartLoadingId}
                            addToCart={addToCart}
                            onOpenProduct={handleOpenProduct}
                          />
                        )}

                        {bannerProducts.length > 1 && (
                          <>
                            <Pressable
                              onPress={() =>
                                setCurrentSlide((prev) =>
                                  prev === 0
                                    ? bannerProducts.length - 1
                                    : prev - 1
                                )
                              }
                              className="absolute left-2 top-1/2 bg-black/60 p-2 rounded-full z-10"
                            >
                              <Ionicons
                                name="chevron-back"
                                size={23}
                                color="white"
                              />
                            </Pressable>

                            <Pressable
                              onPress={() =>
                                setCurrentSlide((prev) =>
                                  prev >= bannerProducts.length - 1
                                    ? 0
                                    : prev + 1
                                )
                              }
                              className="absolute right-2 top-1/2 bg-black/60 p-2 rounded-full z-10"
                            >
                              <Ionicons
                                name="chevron-forward"
                                size={23}
                                color="white"
                              />
                            </Pressable>
                          </>
                        )}
                      </View>

                      <View className="flex-row justify-center mt-3 gap-2">
                        {bannerProducts.map((item, index) => (
                          <Pressable
                            key={item.id}
                            onPress={() => setCurrentSlide(index)}
                            className={`h-2 rounded-full ${
                              currentSlide === index
                                ? "w-6 bg-blue-600"
                                : "w-2 bg-gray-300"
                            }`}
                          />
                        ))}
                      </View>
                    </View>
                  )}

                  {/* LOCATION SELECTOR */}
                  <View className="my-6">
                    <Text className="text-gray-500 dark:text-gray-400 text-sm">
                      Showing products from
                    </Text>

                    <Text className="text-gray-900 dark:text-white text-lg font-bold mt-1">
                      {selectedLocation || "All Locations"}
                    </Text>

                    <View className="flex-row flex-wrap gap-2 mt-4">
                      <Pressable
                        onPress={() =>
                          setShowLocations(!showLocations)
                        }
                        className="bg-blue-600 px-4 py-3 rounded-xl flex-row items-center"
                      >
                        <Ionicons
                          name="location-outline"
                          color="white"
                          size={17}
                        />

                        <Text className="text-white text-xs font-semibold ml-2">
                          View Another Location
                        </Text>
                      </Pressable>

                      {selectedLocation &&
                        selectedLocation !== userLocation && (
                          <Pressable
                            onPress={handleBackToMyLocation}
                            className="border border-blue-600 px-4 py-3 rounded-xl"
                          >
                            <Text className="text-blue-600 text-xs font-semibold">
                              Back to My Location
                            </Text>
                          </Pressable>
                        )}
                    </View>

                    {showLocations && (
                      <View className="mt-5 border border-blue-500 rounded-2xl p-4">
                        <Text className="text-gray-900 dark:text-white font-bold text-lg">
                          Select Location
                        </Text>

                        <Text className="text-gray-500 dark:text-gray-400 text-sm mt-1 mb-4">
                          Choose another location to view available products.
                        </Text>

                        <View className="flex-row flex-wrap gap-2">
                          {productLocations
                            .slice(
                              0,
                              showAllLocations
                                ? productLocations.length
                                : locationLimit
                            )
                            .map((location) => (
                              <Pressable
                                key={location}
                                disabled={locationLoading}
                                onPress={() =>
                                  fetchProductsByLocation(location)
                                }
                                className={`w-[48%] border rounded-xl p-3 ${
                                  selectedLocation === location
                                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                                    : "border-gray-300 dark:border-gray-700"
                                }`}
                              >
                                <Text
                                  numberOfLines={2}
                                  className="text-gray-800 dark:text-gray-200 text-sm"
                                >
                                  {location}
                                </Text>
                              </Pressable>
                            ))}
                        </View>

                        {productLocations.length > locationLimit && (
                          <Pressable
                            onPress={() =>
                              setShowAllLocations(!showAllLocations)
                            }
                            className="items-center mt-5"
                          >
                            <Text className="text-blue-600 font-semibold">
                              {showAllLocations
                                ? "See Less"
                                : "See More"}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    )}
                  </View>

                  {/* LOCATION EMPTY MESSAGE */}
                  {!locationHasProducts && (
                    <View className="border border-orange-300 rounded-2xl p-5 mb-6">
                      <Ionicons
                        name="location-outline"
                        size={30}
                        color="#ea580c"
                      />

                      <Text className="text-gray-900 dark:text-white font-bold text-lg mt-2">
                        No products available in your location
                      </Text>

                      <Text className="text-gray-600 dark:text-gray-300 text-sm mt-2">
                        We couldn't find products available in{" "}
                        <Text className="font-bold">
                          {userLocation}
                        </Text>
                        .
                      </Text>

                      <Pressable
                        onPress={() => setShowLocations(true)}
                        className="bg-orange-600 rounded-xl p-3 mt-4 self-start"
                      >
                        <Text className="text-white font-semibold text-sm">
                          View Another Location
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {/* LOCATION LOADING */}
                  {locationLoading ? (
                    <View className="flex-row justify-center items-center py-10">
                      <ActivityIndicator
                        size="large"
                        color="#2563eb"
                      />

                      <Text className="text-gray-700 dark:text-gray-300 ml-3 font-semibold">
                        Loading products...
                      </Text>
                    </View>
                  ) : (
                    <>
                      {/* FLASH SALES */}
                      {flashSales.length > 0 && (
                        <ProductSection
                          title="🔥 Flash Sales"
                          products={flashSales}
                          onOpenProduct={handleOpenProduct}
                          authUserId={authUserId}
                          addToCart={addToCart}
                          cartLoadingId={cartLoadingId}
                          addToWishlist={addToWishlist}
                          wishlistLoadingId={wishlistLoadingId}
                        />
                      )}

                      {/* TOP SELLING */}
                      {topSelling.length > 0 && (
                        <ProductSection
                          title="⭐ Top Selling"
                          products={topSelling}
                          onOpenProduct={handleOpenProduct}
                          authUserId={authUserId}
                          addToCart={addToCart}
                          cartLoadingId={cartLoadingId}
                          addToWishlist={addToWishlist}
                          wishlistLoadingId={wishlistLoadingId}
                        />
                      )}

                      {/* CATEGORIES */}
                      {categories.map((category) => {
                        const categoryProducts =
                          getCategoryProducts(products, category);

                        if (!categoryProducts.length) return null;

                        return (
                          <ProductSection
                            key={category.id}
                            title={category.name}
                            products={categoryProducts}
                            onOpenProduct={handleOpenProduct}
                            authUserId={authUserId}
                            addToCart={addToCart}
                            cartLoadingId={cartLoadingId}
                            addToWishlist={addToWishlist}
                            wishlistLoadingId={wishlistLoadingId}
                          />
                        );
                      })}
                    </>
                  )}
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* SEARCH PRODUCT */}
      {searchOpen && (
        <SearchProduct
          query={query}
          setQuery={setQuery}
          searchOpen={searchOpen}
          setSearchOpen={setSearchOpen}
          onCategorySelect={handleCategorySelect}
          onOpenProduct={handleOpenProduct}
        />
      )}
    </View>
  );
}

// =====================================================
// BANNER CARD
// =====================================================

function BannerCard({
  product,
  authUserId,
  cartLoadingId,
  addToCart,
  onOpenProduct,
}) {
  const isOwner = product.user_id === authUserId;
  const isLoading = cartLoadingId === product.id;

  const image = getImageUrl(product.images?.[0]?.image_path);

  const shortDescription =
    product.description?.split(" ").slice(0, 20).join(" ") || "";

  return (
    <View className="h-80 justify-end">
      {image ? (
        <Image
          source={{ uri: image }}
          className="absolute w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <View className="absolute w-full h-full bg-gray-800 items-center justify-center">
          <Ionicons
            name="image-outline"
            size={60}
            color="#9ca3af"
          />
        </View>
      )}

      <View className="absolute inset-0 bg-black/70" />

      <View className="p-6 pb-7">
        {Number(product.discount) > 0 && (
          <View className="self-start bg-red-600 px-3 py-1 rounded-full mb-3">
            <Text className="text-white text-xs font-bold">
              🔥 {product.discount}% OFF
            </Text>
          </View>
        )}

        <Text
          numberOfLines={2}
          className="text-white text-2xl font-bold mb-2"
        >
          {product.title}
        </Text>

        <Text
          numberOfLines={3}
          className="text-gray-200 text-sm mb-3"
        >
          {shortDescription}
        </Text>

        <Text
          className={`text-sm font-semibold mb-3 ${
            product.stock > 0 ? "text-green-400" : "text-red-400"
          }`}
        >
          {product.stock > 0
            ? `✓ In Stock (${product.stock})`
            : "✕ Out of Stock"}
        </Text>

        <View className="flex-row flex-wrap gap-2">
          <Pressable
            onPress={() => addToCart(product)}
            disabled={product.stock <= 0 || isLoading || isOwner}
            className="bg-white px-4 py-3 rounded-xl flex-row items-center"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#111827" />
            ) : (
              <Text className="text-gray-900 font-bold text-sm">
                {isOwner
                  ? "Your Product"
                  : "Order Now"}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => onOpenProduct?.(product)}
            className="border border-white px-4 py-3 rounded-xl"
          >
            <Text className="text-white font-semibold text-sm">
              View Details
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// =====================================================
// PRODUCT SECTION
// =====================================================

function ProductSection({
  title,
  products,
  authUserId,
  addToCart,
  cartLoadingId,
  addToWishlist,
  wishlistLoadingId,
  onOpenProduct,
}) {
  const [page, setPage] = useState(0);

  const ITEMS_PER_PAGE = 8;

  const totalPages = Math.ceil(
    products.length / ITEMS_PER_PAGE
  );

  const paginatedProducts = products.slice(
    page * ITEMS_PER_PAGE,
    (page + 1) * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setPage(0);
  }, [products]);

  return (
    <View className="mb-8">
      <View
        className="flex-row items-center justify-between rounded-xl p-3 mb-4"
        style={{
          backgroundColor: getCategoryColor(title),
        }}
      >
        <Text
          numberOfLines={1}
          className="text-white font-bold text-base flex-1"
        >
          {title}
        </Text>

        {totalPages > 1 && (
          <View className="flex-row items-center gap-2">
            <Pressable
              disabled={page === 0}
              onPress={() => setPage((prev) => Math.max(0, prev - 1))}
              className="bg-white rounded-lg p-2"
            >
              <Ionicons
                name="chevron-back"
                size={17}
                color="#111827"
              />
            </Pressable>

            <Text className="text-white text-xs">
              {page + 1}/{totalPages}
            </Text>

            <Pressable
              disabled={page >= totalPages - 1}
              onPress={() =>
                setPage((prev) =>
                  Math.min(totalPages - 1, prev + 1)
                )
              }
              className="bg-white rounded-lg p-2"
            >
              <Ionicons
                name="chevron-forward"
                size={17}
                color="#111827"
              />
            </Pressable>
          </View>
        )}
      </View>

      <View className="flex-row flex-wrap justify-between">
        {paginatedProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            authUserId={authUserId}
            addToCart={addToCart}
            cartLoadingId={cartLoadingId}
            addToWishlist={addToWishlist}
            wishlistLoadingId={wishlistLoadingId}
            onOpenProduct={onOpenProduct}
          />
        ))}
      </View>

      {totalPages > 1 && (
        <View className="flex-row justify-center items-center gap-5 mt-4">
          <Pressable
            disabled={page === 0}
            onPress={() => setPage((prev) => prev - 1)}
            className="p-2"
          >
            <Ionicons
              name="arrow-back-circle"
              size={30}
              color={page === 0 ? "#9ca3af" : "#2563eb"}
            />
          </Pressable>

          <Text className="text-gray-600 dark:text-gray-300 text-sm">
            Page {page + 1} of {totalPages}
          </Text>

          <Pressable
            disabled={page === totalPages - 1}
            onPress={() => setPage((prev) => prev + 1)}
            className="p-2"
          >
            <Ionicons
              name="arrow-forward-circle"
              size={30}
              color={
                page === totalPages - 1 ? "#9ca3af" : "#2563eb"
              }
            />
          </Pressable>
        </View>
      )}
    </View>
  );
}

// =====================================================
// PRODUCT CARD
// =====================================================

function ProductCard({
  product,
  authUserId,
  addToCart,
  cartLoadingId,
  addToWishlist,
  wishlistLoadingId,
  onOpenProduct,
}) {
  const isLoading = cartLoadingId === product.id;
  const isWishlistLoading = wishlistLoadingId === product.id;

  const isOwner = product.user_id === authUserId;

  const image = getImageUrl(product.images?.[0]?.image_path);

  const symbol = symbols[product.currency] || product.currency || "";

  const price = Number(product.price) || 0;
  const discount = Number(product.discount) || 0;

  const discountedPrice =
    price - (price * discount) / 100;

  const outOfStock = Number(product.stock) <= 0;

  return (
    <View className="w-[48.5%] mb-4 border border-blue-500 rounded-xl overflow-hidden bg-white dark:bg-gray-900">
      {/* PRODUCT IMAGE */}
      <Pressable
        onPress={() => onOpenProduct?.(product)}
        className="relative"
      >
        {image ? (
          <Image
            source={{ uri: image }}
            className="w-full h-44 bg-gray-200"
            resizeMode="cover"
          />
        ) : (
          <View className="w-full h-44 bg-gray-200 dark:bg-gray-800 items-center justify-center">
            <Ionicons
              name="image-outline"
              size={40}
              color="#9ca3af"
            />
          </View>
        )}

        {discount > 0 && (
          <View className="absolute top-2 left-2 bg-red-600 rounded-lg px-2 py-1">
            <Text className="text-white text-xs font-bold">
              -{discount}%
            </Text>
          </View>
        )}

        <Pressable
          onPress={() => {
            if (!isOwner && !outOfStock && !isWishlistLoading) {
              addToWishlist(product);
            }
          }}
          disabled={outOfStock || isWishlistLoading || isOwner}
          className="absolute top-2 right-2 bg-black/70 p-2 rounded-full"
        >
          {isWishlistLoading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons
              name="heart"
              size={19}
              color={isOwner ? "#9ca3af" : "#ffffff"}
            />
          )}
        </Pressable>
      </Pressable>

      {/* PRODUCT DETAILS */}
      <View className="p-3">
        <Pressable onPress={() => onOpenProduct?.(product)}>
          <Text
            numberOfLines={2}
            className="text-gray-900 dark:text-white text-sm font-medium min-h-[40px]"
          >
            {product.title}
          </Text>

          <View className="mt-2">
            {discount > 0 ? (
              <View>
                <Text className="text-gray-500 line-through text-xs">
                  {symbol}{price.toFixed(2)}
                </Text>

                <Text className="text-gray-900 dark:text-white font-bold text-sm mt-1">
                  {symbol}{discountedPrice.toFixed(2)}
                </Text>
              </View>
            ) : (
              <Text className="text-gray-900 dark:text-white font-bold text-sm">
                {symbol}{price.toFixed(2)}
              </Text>
            )}
          </View>
        </Pressable>

        {/* STOCK */}
        <Text
          className={`text-xs mt-2 ${
            outOfStock
              ? "text-red-500"
              : "text-green-600"
          }`}
        >
          {outOfStock ? "Out of Stock" : `Stock: ${product.stock}`}
        </Text>

        {/* CART */}
        <Pressable
          onPress={() => addToCart(product)}
          disabled={outOfStock || isLoading || isOwner}
          className={`mt-3 py-2.5 rounded-lg items-center justify-center ${
            outOfStock || isLoading || isOwner
              ? "bg-gray-400"
              : "bg-orange-600"
          }`}
        >
          {isLoading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text className="text-white text-xs font-bold">
              {isOwner
                ? "Your Product"
                : outOfStock
                ? "Out of Stock"
                : "Add to Cart"}
            </Text>
          )}
        </Pressable>

        {/* REVIEW COUNT */}
        <View className="flex-row items-center justify-center mt-3">
          <Ionicons
            name="star"
            size={14}
            color="#facc15"
          />

          <Text className="text-gray-600 dark:text-gray-300 text-xs ml-1">
            {product.reviews_count || 0} Reviews
          </Text>
        </View>
      </View>
    </View>
  );
}
