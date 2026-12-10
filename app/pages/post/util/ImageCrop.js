
import React, {
    useState,
    useRef,
    useMemo,
} from "react";

import {
    View,
    Text,
    Image,
    TouchableOpacity,
    ActivityIndicator,
    Dimensions,
    PanResponder,
    Alert,
} from "react-native";

import * as ImageManipulator from "expo-image-manipulator";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function ImageCrop({
    url,
    onCropDone,
    selectedIndex,
    setSelectedIndex,
    croppedImages,
    setCurrentIndex,
}) {

    const imgRef = useRef(null);

    const [imageSize, setImageSize] = useState(null);
    const [cropPosition, setCropPosition] = useState({ x: 0, y: 0 });
    const [loading, setLoading] = useState(false);

    const cropPositionRef = useRef({ x: 0, y: 0 });
    const startPositionRef = useRef({ x: 0, y: 0 });
    const imageSizeRef = useRef(null);

    const maxImageWidth = SCREEN_WIDTH - 40;
    const maxImageHeight = SCREEN_HEIGHT * 0.55;

    const handleImageLoad = (event) => {

        const { width: originalWidth, height: originalHeight } =
            event.nativeEvent.source;

        if (!originalWidth || !originalHeight) return;

        const scale = Math.min(
            maxImageWidth / originalWidth,
            maxImageHeight / originalHeight
        );

        const displayWidth = originalWidth * scale;
        const displayHeight = originalHeight * scale;

        const cropWidth = displayWidth * 0.8;
        const cropHeight = displayHeight * 0.8;

        const initialPosition = {
            x: (displayWidth - cropWidth) / 2,
            y: (displayHeight - cropHeight) / 2,
        };

        const dimensions = {
            originalWidth,
            originalHeight,
            displayWidth,
            displayHeight,
            cropWidth,
            cropHeight,
        };

        imageSizeRef.current = dimensions;
        cropPositionRef.current = initialPosition;

        setImageSize(dimensions);
        setCropPosition(initialPosition);
    };

    // Allow the crop frame to be dragged around the image.
    const panResponder = useMemo(() => PanResponder.create({

        onStartShouldSetPanResponder: () => true,

        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: () => {
            startPositionRef.current = {
                ...cropPositionRef.current,
            };
        },

        onPanResponderMove: (_, gestureState) => {

            const dimensions = imageSizeRef.current;

            if (!dimensions) return;

            const {
                displayWidth,
                displayHeight,
                cropWidth,
                cropHeight,
            } = dimensions;

            const nextPosition = {
                x: Math.max(
                    0,
                    Math.min(
                        displayWidth - cropWidth,
                        startPositionRef.current.x + gestureState.dx
                    )
                ),

                y: Math.max(
                    0,
                    Math.min(
                        displayHeight - cropHeight,
                        startPositionRef.current.y + gestureState.dy
                    )
                ),
            };

            cropPositionRef.current = nextPosition;
            setCropPosition(nextPosition);
        },

        onPanResponderRelease: () => {
            startPositionRef.current = {
                ...cropPositionRef.current,
            };
        },

    }), []);

    const handleDone = async () => {

        if (!url || !imageSize || loading) return;

        setLoading(true);

        try {

            const {
                originalWidth,
                originalHeight,
                displayWidth,
                displayHeight,
                cropWidth,
                cropHeight,
            } = imageSize;

            const scaleX = originalWidth / displayWidth;
            const scaleY = originalHeight / displayHeight;

            const cropRect = {
                originX: Math.max(
                    0,
                    Math.round(cropPosition.x * scaleX)
                ),

                originY: Math.max(
                    0,
                    Math.round(cropPosition.y * scaleY)
                ),

                width: Math.round(cropWidth * scaleX),
                height: Math.round(cropHeight * scaleY),
            };

            // Ensure the crop rectangle stays inside the original image.
            cropRect.width = Math.min(
                cropRect.width,
                originalWidth - cropRect.originX
            );

            cropRect.height = Math.min(
                cropRect.height,
                originalHeight - cropRect.originY
            );

            const result = await ImageManipulator.manipulateAsync(
                url,
                [
                    {
                        crop: cropRect,
                    },
                ],
                {
                    compress: 0.9,
                    format: ImageManipulator.SaveFormat.JPEG,
                }
            );

            if (!result?.uri) {
                Alert.alert("Error", "Unable to crop this image.");
                return;
            }

            // Returns { uri, width, height } instead of a browser Blob.
            onCropDone?.(result);

        } catch (error) {

            console.error("Image crop error:", error);

            Alert.alert(
                "Crop failed",
                error.message || "Unable to crop this image."
            );

        } finally {
            setLoading(false);
        }
    };

    const isAlreadyCropped = Boolean(croppedImages?.[selectedIndex]);

    return (
        <View className="flex-1 w-full items-center justify-center">

            {/* IMAGE CROP AREA */}
            <View className="flex-1 w-full items-center justify-center mt-5">

                {!imageSize && (
                    <View className="items-center justify-center">

                        <ActivityIndicator
                            size="large"
                            color="#2563EB"
                        />

                        <Text className="text-gray-500 mt-3">
                            Loading image...
                        </Text>

                    </View>
                )}

                {imageSize && (
                    <View
                        className="relative overflow-hidden"
                        style={{
                            width: imageSize.displayWidth,
                            height: imageSize.displayHeight,
                        }}
                    >

                        <Image
                            ref={imgRef}
                            source={{ uri: url }}
                            onLoad={handleImageLoad}
                            resizeMode="stretch"
                            style={{
                                width: imageSize.displayWidth,
                                height: imageSize.displayHeight,
                            }}
                        />

                        {/* CROP FRAME */}
                        <View
                            {...panResponder.panHandlers}
                            className="absolute border-2 border-blue-500 bg-blue-500/10"
                            style={{
                                left: cropPosition.x,
                                top: cropPosition.y,
                                width: imageSize.cropWidth,
                                height: imageSize.cropHeight,
                            }}
                        >

                            {/* CORNER MARKERS */}
                            <View className="absolute -top-1 -left-1 w-3 h-3 bg-white border-2 border-blue-500 rounded-sm" />

                            <View className="absolute -top-1 -right-1 w-3 h-3 bg-white border-2 border-blue-500 rounded-sm" />

                            <View className="absolute -bottom-1 -left-1 w-3 h-3 bg-white border-2 border-blue-500 rounded-sm" />

                            <View className="absolute -bottom-1 -right-1 w-3 h-3 bg-white border-2 border-blue-500 rounded-sm" />

                            <View className="flex-1 items-center justify-center">

                                <Text className="text-white font-bold text-xs bg-black/50 px-2 py-1 rounded">
                                    Drag to adjust
                                </Text>

                            </View>

                        </View>

                    </View>
                )}

            </View>

            {/* CROP CONTROLS */}
            <View className="flex-row items-center justify-center gap-4 mt-4 mb-5">

                <Text className="text-sm font-semibold text-gray-800 dark:text-white">
                    {isAlreadyCropped
                        ? `Crop ${selectedIndex + 1} Done`
                        : `Crop Image ${selectedIndex + 1}`}
                </Text>

                {isAlreadyCropped ? (
                    <>

                        {/* CROP AGAIN */}
                        <TouchableOpacity
                            onPress={() => {
                                setSelectedIndex(selectedIndex);
                            }}
                            disabled={loading}
                            className="bg-blue-600 w-10 h-10 rounded-lg items-center justify-center"
                        >

                            <Text className="text-white text-xl">
                                ✂
                            </Text>

                        </TouchableOpacity>

                        {/* DONE */}
                        <TouchableOpacity
                            onPress={() => {
                                setCurrentIndex(selectedIndex);
                                setSelectedIndex(null);
                            }}
                            disabled={loading}
                            className="bg-green-600 w-10 h-10 rounded-lg items-center justify-center"
                        >

                            <Text className="text-white text-xl font-bold">
                                ✓
                            </Text>

                        </TouchableOpacity>

                    </>
                ) : (

                    /* FIRST CROP */
                    <TouchableOpacity
                        onPress={handleDone}
                        disabled={!imageSize || loading}
                        className={`w-10 h-10 rounded-lg items-center justify-center ${
                            !imageSize || loading
                                ? "bg-green-300"
                                : "bg-green-600"
                        }`}
                    >

                        {loading ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <Text className="text-white text-xl">
                                ✂
                            </Text>
                        )}

                    </TouchableOpacity>

                )}

            </View>

        </View>
    );
}
