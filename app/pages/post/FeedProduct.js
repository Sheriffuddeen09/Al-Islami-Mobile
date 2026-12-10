
import React from "react";

import {
    View,
    Text,
    Image,
    TouchableOpacity,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";


export default function FeedProduct({ product }) {

    const navigation = useNavigation();

    if (!product) {
        return null;
    }


    // =========================================
    // PRODUCT DATA
    // =========================================

    const image =
        product.images?.[0]?.url ||
        product.front_image ||
        null;


    const price = Number(product.price || 0);

    const discount = Number(product.discount || 0);

    const finalPrice = Math.max(
        0,
        price - discount
    );


    const currency = product.currency || "USD";

    const reviewsCount = Number(
        product.reviews_count || 0
    );


    // =========================================
    // NAVIGATION
    // =========================================

    const openProduct = () => {

        navigation.navigate("ProductDetails", {
            productId: product.id,
        });

    };


    // =========================================
    // UI
    // =========================================

    return (

        <View className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm overflow-hidden mb-4">

            {/* PRODUCT IMAGE */}

            <TouchableOpacity
                activeOpacity={0.9}
                onPress={openProduct}
            >

                <View className="w-full h-64 bg-gray-200 dark:bg-gray-800 items-center justify-center">

                    {image ? (

                        <Image
                            source={{ uri: image }}
                            className="w-full h-full"
                            resizeMode="cover"
                        />

                    ) : (

                        <View className="items-center justify-center">

                            <Ionicons
                                name="image-outline"
                                size={40}
                                color="#9CA3AF"
                            />

                            <Text className="text-gray-400 mt-2">
                                No image
                            </Text>

                        </View>

                    )}

                </View>

            </TouchableOpacity>


            {/* CONTENT */}

            <View className="p-4">

                {/* PRODUCT TITLE */}

                <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={openProduct}
                >

                    <Text
                        numberOfLines={2}
                        className="font-bold text-base text-gray-900 dark:text-white"
                    >
                        {product.title}
                    </Text>

                </TouchableOpacity>


                {/* REVIEWS */}

                <View className="flex-row items-center mt-2">

                    <Ionicons
                        name="star"
                        size={15}
                        color="#EAB308"
                    />

                    <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                        {reviewsCount}
                    </Text>

                    <Text className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                        review{reviewsCount === 1 ? "" : "s"}
                    </Text>

                </View>


                {/* PRICE */}

                <View className="mt-3">

                    {discount > 0 && (

                        <Text className="text-xs text-gray-500 line-through">
                            {currency} {price.toLocaleString()}
                        </Text>

                    )}


                    <Text className="font-bold text-lg text-gray-900 dark:text-white">
                        {currency} {finalPrice.toLocaleString()}
                    </Text>


                    {discount > 0 && (

                        <Text className="text-xs text-green-600 font-semibold mt-1">
                            Save {currency} {discount.toLocaleString()}
                        </Text>

                    )}

                </View>


                {/* ORDER BUTTON */}

                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={openProduct}
                    className="mt-4 w-full flex-row items-center justify-center gap-2 rounded-lg py-3 px-4 bg-green-600"
                >

                    <Ionicons
                        name="cart-outline"
                        size={20}
                        color="#FFFFFF"
                    />

                    <Text className="text-white font-semibold">
                        Order Now
                    </Text>

                </TouchableOpacity>

            </View>

        </View>
    );
}
