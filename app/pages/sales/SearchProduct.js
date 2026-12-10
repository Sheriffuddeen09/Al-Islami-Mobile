
import React, { useState, useEffect, useRef } from "react";

import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Keyboard,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

export default function SearchProduct({
  onCategorySelect = () => {},
  onProductPress,
  searchOpen,
  setSearchOpen,
  query,
  setQuery,
}) {
  const [results, setResults] = useState({
    products: [],
    categories: [],
  });

  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef(null);

  const apiBaseURL =
    api?.defaults?.baseURL || "http://127.0.0.1:8000/api";

  const storageBaseURL = `${apiBaseURL
    .replace(/\/api\/?$/, "")
    .replace(/\/$/, "")}/storage/`;

  const getImageUrl = (path) => {
    if (!path) return null;

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${storageBaseURL}${path.replace(/^\/+/, "")}`;
  };

  // LOAD RECENT SEARCHES
  useEffect(() => {
    if (!searchOpen) return;

    let mounted = true;

    const loadRecentSearches = async () => {
      try {
        const saved = await AsyncStorage.getItem("recentSearches");

        if (mounted) {
          setRecentSearches(saved ? JSON.parse(saved) : []);
        }
      } catch (error) {
        console.error("Unable to load recent searches:", error);
      }
    };

    loadRecentSearches();

    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 300);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [searchOpen]);

  // SEARCH API WITH DEBOUNCE
  useEffect(() => {
    if (!searchOpen) return;

    const trimmedQuery = query?.trim();

    if (!trimmedQuery) {
      setResults({
        products: [],
        categories: [],
      });

      setLoading(false);
      return;
    }

    let mounted = true;

    const delay = setTimeout(async () => {
      try {
        setLoading(true);

        const response = await api.get("/api/product-search", {
          params: {
            q: trimmedQuery,
          },
        });

        if (mounted) {
          setResults({
            products: response.data.products || [],
            categories: response.data.categories || [],
          });
        }
      } catch (error) {
        console.error("Product search failed:", error);

        if (mounted) {
          setResults({
            products: [],
            categories: [],
          });
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }, 500);

    return () => {
      mounted = false;
      clearTimeout(delay);
    };
  }, [query, searchOpen]);

  // SAVE RECENT SEARCH
  const handleRecentSearch = async (item) => {
    try {
      const updated = [
        item,
        ...recentSearches.filter((recent) => recent.id !== item.id),
      ].slice(0, 10);

      setRecentSearches(updated);

      await AsyncStorage.setItem(
        "recentSearches",
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error("Unable to save recent search:", error);
    }
  };

  // REMOVE ONE RECENT SEARCH
  const removeRecent = async (id) => {
    try {
      const updated = recentSearches.filter(
        (item) => item.id !== id
      );

      setRecentSearches(updated);

      await AsyncStorage.setItem(
        "recentSearches",
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error("Unable to remove recent search:", error);
    }
  };

  // CLEAR ALL RECENT SEARCHES
  const clearAllRecent = async () => {
    try {
      setRecentSearches([]);

      await AsyncStorage.removeItem("recentSearches");
    } catch (error) {
      console.error("Unable to clear recent searches:", error);
    }
  };

  // CLOSE SEARCH
  const closeSearch = () => {
    Keyboard.dismiss();
    setSearchOpen(false);
  };

  // CATEGORY CLICK
  const handleCategoryClick = (category) => {
    onCategorySelect(category);

    Keyboard.dismiss();
    setSearchOpen(false);
    setQuery("");
  };

  // PRODUCT CLICK
  const handleProductClick = (product) => {
    handleRecentSearch({
      id: product.id,
      title: product.title,
      image: product.image || null,
    });

    Keyboard.dismiss();
    setSearchOpen(false);
    setQuery("");

    onProductPress?.(product);
  };

  // RECENT PRODUCT CLICK
  const handleRecentClick = (item) => {
    handleRecentSearch(item);

    Keyboard.dismiss();
    setSearchOpen(false);
    setQuery("");

    onProductPress?.(item);
  };

  return (
    <Modal
      visible={!!searchOpen}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={closeSearch}
    >
      <View className="flex-1 bg-white">
        {/* SEARCH HEADER */}
        <View className="flex-row items-center px-4 pt-12 pb-4 gap-3 border-b border-gray-200">
          <Pressable
            onPress={closeSearch}
            className="p-1"
          >
            <Ionicons
              name="arrow-back"
              size={26}
              color="#374151"
            />
          </Pressable>

          <View className="flex-1 flex-row items-center bg-gray-100 rounded-xl px-3">
            <Ionicons
              name="search"
              size={20}
              color="#6B7280"
            />

            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={setQuery}
              placeholder="Search products or categories"
              placeholderTextColor="#9CA3AF"
              autoFocus
              returnKeyType="search"
              className="flex-1 px-3 py-3 text-black"
            />

            {query?.length > 0 && (
              <Pressable onPress={() => setQuery("")}>
                <Ionicons
                  name="close-circle"
                  size={21}
                  color="#9CA3AF"
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* SEARCH CONTENT */}
        <ScrollView
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: 40,
          }}
        >
          {/* RECENT SEARCHES */}
          {!query?.trim() && recentSearches.length > 0 && (
            <View>
              <View className="flex-row items-center justify-between mb-3">
                <Text className="font-bold text-base text-gray-900">
                  Recent Searches
                </Text>

                <Pressable onPress={clearAllRecent}>
                  <Text className="text-sm font-semibold text-blue-600">
                    Clear All
                  </Text>
                </Pressable>
              </View>

              <View className="gap-2">
                {recentSearches.map((item) => {
                  const imageUrl = getImageUrl(item.image);

                  return (
                    <View
                      key={item.id}
                      className="flex-row items-center justify-between p-2 rounded-xl border border-gray-100"
                    >
                      <Pressable
                        onPress={() => handleRecentClick(item)}
                        className="flex-1 flex-row items-center gap-3"
                      >
                        {imageUrl ? (
                          <Image
                            source={{ uri: imageUrl }}
                            className="w-11 h-11 rounded-lg bg-gray-100"
                            resizeMode="cover"
                          />
                        ) : (
                          <View className="w-11 h-11 rounded-lg bg-gray-200 items-center justify-center">
                            <Text className="font-bold text-gray-600 text-lg">
                              {item.title?.charAt(0)?.toUpperCase() || "P"}
                            </Text>
                          </View>
                        )}

                        <Text
                          className="flex-1 font-medium text-gray-800"
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => removeRecent(item.id)}
                        className="p-2"
                      >
                        <Ionicons
                          name="close"
                          size={20}
                          color="#9CA3AF"
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* SEARCH RESULTS */}
          {!!query?.trim() && (
            <View>
              {/* LOADING */}
              {loading && (
                <View className="items-center mt-8">
                  <ActivityIndicator
                    size="large"
                    color="#2563EB"
                  />

                  <Text className="text-gray-500 mt-3">
                    Searching...
                  </Text>
                </View>
              )}

              {/* EMPTY RESULTS */}
              {!loading &&
                results.products.length === 0 &&
                results.categories.length === 0 && (
                  <View className="items-center mt-10">
                    <Ionicons
                      name="search-outline"
                      size={45}
                      color="#9CA3AF"
                    />

                    <Text className="text-gray-500 mt-3">
                      No results found
                    </Text>
                  </View>
                )}

              {/* CATEGORIES */}
              {results.categories.length > 0 && (
                <View className="mb-6">
                  <Text className="text-xs font-bold text-gray-500 uppercase mb-3">
                    Categories
                  </Text>

                  <View className="gap-2">
                    {results.categories.map((category) => (
                      <Pressable
                        key={category.id}
                        onPress={() =>
                          handleCategoryClick(category)
                        }
                        className="p-4 bg-gray-50 rounded-xl active:bg-gray-100"
                      >
                        <View className="flex-row items-center gap-3">
                          <View className="w-10 h-10 bg-blue-100 rounded-lg items-center justify-center">
                            <Ionicons
                              name="grid-outline"
                              size={21}
                              color="#2563EB"
                            />
                          </View>

                          <View className="flex-1">
                            <Text className="font-semibold text-gray-900">
                              {category.name}
                            </Text>

                            <Text className="text-xs text-gray-500 mt-1">
                              {category.type === "parent"
                                ? "Category"
                                : "Sub Category"}
                            </Text>
                          </View>

                          <Ionicons
                            name="chevron-forward"
                            size={19}
                            color="#9CA3AF"
                          />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {/* PRODUCTS */}
              {results.products.length > 0 && (
                <View>
                  <Text className="text-xs font-bold text-gray-500 uppercase mb-3">
                    Products
                  </Text>

                  <View className="gap-2">
                    {results.products.map((product) => {
                      const imageUrl = getImageUrl(product.image);

                      return (
                        <Pressable
                          key={product.id}
                          onPress={() =>
                            handleProductClick(product)
                          }
                          className="flex-row items-center gap-3 p-3 rounded-xl active:bg-gray-100"
                        >
                          {imageUrl ? (
                            <Image
                              source={{ uri: imageUrl }}
                              className="w-14 h-14 rounded-lg bg-gray-100"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="w-14 h-14 rounded-lg bg-gray-100 items-center justify-center">
                              <Ionicons
                                name="image-outline"
                                size={25}
                                color="#9CA3AF"
                              />
                            </View>
                          )}

                          <Text
                            className="flex-1 font-medium text-gray-900"
                            numberOfLines={2}
                          >
                            {product.title}
                          </Text>

                          <Ionicons
                            name="chevron-forward"
                            size={19}
                            color="#9CA3AF"
                          />
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
