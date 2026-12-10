
import React, { useEffect, useMemo, useState } from "react";
import {
    View,
    Text,
    Image,
    Pressable,
    Modal,
    ActivityIndicator,
    useWindowDimensions,
    ScrollView,
} from "react-native";
import Slider from "@react-native-community/slider";
import { Ionicons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";

export default function ReelImageCrop({
    url,
    onCropDone,
    onBack,
    onCancel,
}) {
    const { width: screenWidth, height: screenHeight } =
        useWindowDimensions();

    const [imageSize, setImageSize] = useState({
        width: 0,
        height: 0,
    });

    const [crop, setCrop] = useState({
        x: 0,
        y: 0,
        width: 100,
        height: 100,
    });

    const [loading, setLoading] = useState(false);
    const [imageLoading, setImageLoading] = useState(true);
    const [error, setError] = useState("");

    const previewWidth = Math.min(screenWidth - 40, 360);
    const previewHeight = Math.min(
        screenHeight * 0.62,
        previewWidth * (16 / 9)
    );

    useEffect(() => {
        if (!url) {
            setError("No image selected.");
            setImageLoading(false);
            return;
        }

        setImageLoading(true);
        setError("");

        Image.getSize(
            url,
            (width, height) => {
                setImageSize({ width, height });

                setCrop({
                    x: 0,
                    y: 0,
                    width: 100,
                    height: 100,
                });

                setImageLoading(false);
            },
            () => {
                setError("Unable to load image.");
                setImageLoading(false);
            }
        );
    }, [url]);

    const cropPixels = useMemo(() => {
        if (!imageSize.width || !imageSize.height) {
            return null;
        }

        const imageRatio =
            imageSize.width / imageSize.height;

        // The crop area always follows a 9:16 ratio.
        let cropWidth;
        let cropHeight;

        if (imageRatio > 9 / 16) {
            cropHeight = imageSize.height;
            cropWidth = cropHeight * (9 / 16);
        } else {
            cropWidth = imageSize.width;
            cropHeight = cropWidth * (16 / 9);
        }

        const maxX = imageSize.width - cropWidth;
        const maxY = imageSize.height - cropHeight;

        const originX = Math.round(
            (crop.x / 100) * maxX
        );

        const originY = Math.round(
            (crop.y / 100) * maxY
        );

        return {
            originX,
            originY,
            width: Math.round(cropWidth),
            height: Math.round(cropHeight),
        };
    }, [imageSize, crop]);

    const handleDone = async () => {
        if (!url || !imageSize.width || !cropPixels) {
            setError("Please wait for the image to load.");
            return;
        }

        try {
            setLoading(true);
            setError("");

            const result =
                await ImageManipulator.manipulateAsync(
                    url,
                    [
                        {
                            crop: cropPixels,
                        },
                    ],
                    {
                        compress: 0.95,
                        format:
                            ImageManipulator.SaveFormat.JPEG,
                    }
                );

            const croppedImage = {
                uri: result.uri,
                width: result.width,
                height: result.height,
                name: `reel-cropped-${Date.now()}.jpg`,
                type: "image/jpeg",
            };

            onCropDone?.(croppedImage);

        } catch (err) {
            console.error("REEL IMAGE CROP ERROR:", err);
            setError("Unable to crop image. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const updateCrop = (key, value) => {
        setCrop((previous) => ({
            ...previous,
            [key]: value,
        }));
    };

    const resetCrop = () => {
        setCrop({
            x: 0,
            y: 0,
            width: 100,
            height: 100,
        });
    };

    return (
        <Modal
            visible
            animationType="slide"
            presentationStyle="fullScreen"
            statusBarTranslucent
            onRequestClose={() => {
                if (!loading) onCancel?.();
            }}
        >
            <View className="flex-1 bg-black">

                {/* HEADER */}
                <View className="h-16 flex-row items-center justify-between px-4 border-b border-white/10">
                    <Pressable
                        onPress={onBack}
                        disabled={loading}
                        className="w-10 h-10 rounded-full items-center justify-center"
                    >
                        <Ionicons
                            name="arrow-back"
                            size={25}
                            color="white"
                        />
                    </Pressable>

                    <Text className="text-white font-bold text-lg">
                        Crop image
                    </Text>

                    <Pressable
                        onPress={onCancel}
                        disabled={loading}
                        className="w-10 h-10 rounded-full items-center justify-center"
                    >
                        <Ionicons
                            name="close"
                            size={26}
                            color="white"
                        />
                    </Pressable>
                </View>

                {/* CROP AREA */}
                <View className="flex-1 items-center justify-center px-4">

                    {imageLoading ? (
                        <ActivityIndicator
                            size="large"
                            color="white"
                        />
                    ) : error && !imageSize.width ? (
                        <Text className="text-red-400 text-center">
                            {error}
                        </Text>
                    ) : (
                        <View
                            className="overflow-hidden rounded-lg border-2 border-white"
                            style={{
                                width: previewWidth,
                                height: previewHeight,
                            }}
                        >
                            <Image
                                source={{ uri: url }}
                                resizeMode="contain"
                                className="w-full h-full"
                            />

                            {/* 9:16 CROP GUIDE */}
                            <View className="absolute inset-0 border-2 border-white/80">
                                <View className="absolute top-1/3 left-0 right-0 border-t border-white/30" />
                                <View className="absolute top-2/3 left-0 right-0 border-t border-white/30" />
                                <View className="absolute left-1/3 top-0 bottom-0 border-l border-white/30" />
                                <View className="absolute left-2/3 top-0 bottom-0 border-l border-white/30" />
                            </View>
                        </View>
                    )}

                    <Text className="text-gray-400 text-xs mt-3 text-center">
                        Adjust the crop position below to frame your reel.
                    </Text>
                </View>

                {/* CROP CONTROLS */}
                <ScrollView
                    className="max-h-[190px] bg-[#202223]"
                    contentContainerStyle={{
                        padding: 16,
                    }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View className="flex-row items-center justify-between mb-2">
                        <Text className="text-white font-semibold">
                            Crop position
                        </Text>

                        <Pressable
                            onPress={resetCrop}
                            disabled={loading || imageLoading}
                        >
                            <Text className="text-blue-400 text-sm font-semibold">
                                Reset
                            </Text>
                        </Pressable>
                    </View>

                    <Text className="text-gray-300 text-xs mb-1">
                        Horizontal position
                    </Text>

                    <Slider
                        minimumValue={0}
                        maximumValue={100}
                        value={crop.x}
                        onValueChange={(value) =>
                            updateCrop("x", value)
                        }
                        minimumTrackTintColor="#2563EB"
                        maximumTrackTintColor="#4B5563"
                        thumbTintColor="#FFFFFF"
                        disabled={loading || imageLoading}
                    />

                    <Text className="text-gray-300 text-xs mb-1 mt-2">
                        Vertical position
                    </Text>

                    <Slider
                        minimumValue={0}
                        maximumValue={100}
                        value={crop.y}
                        onValueChange={(value) =>
                            updateCrop("y", value)
                        }
                        minimumTrackTintColor="#2563EB"
                        maximumTrackTintColor="#4B5563"
                        thumbTintColor="#FFFFFF"
                        disabled={loading || imageLoading}
                    />
                </ScrollView>

                {/* ERROR */}
                {error ? (
                    <View className="bg-red-950 px-4 py-2">
                        <Text className="text-red-300 text-sm text-center">
                            {error}
                        </Text>
                    </View>
                ) : null}

                {/* BOTTOM */}
                <View className="p-4 bg-[#202223]">
                    <Pressable
                        onPress={handleDone}
                        disabled={
                            loading ||
                            imageLoading ||
                            !imageSize.width
                        }
                        className={`w-full py-3 rounded-xl flex-row items-center justify-center ${
                            loading ||
                            imageLoading ||
                            !imageSize.width
                                ? "bg-blue-400"
                                : "bg-blue-600"
                        }`}
                    >
                        {loading ? (
                            <>
                                <ActivityIndicator
                                    color="white"
                                    size="small"
                                />
                                <Text className="text-white font-semibold ml-2">
                                    Cropping...
                                </Text>
                            </>
                        ) : (
                            <>
                                <Ionicons
                                    name="checkmark"
                                    size={21}
                                    color="white"
                                />
                                <Text className="text-white font-semibold ml-2">
                                    Done
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}
