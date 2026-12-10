
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  useWindowDimensions,
} from "react-native";
import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";

export default function ImageCrop({
  url,
  onCropDone,
  selectedIndex,
  setSelectedIndex,
  croppedImages = [],
  setCurrentIndex,
}) {
  const { width: screenWidth } = useWindowDimensions();

  const [imageSize, setImageSize] = useState(null);
  const [crop, setCrop] = useState({
    x: 10,
    y: 10,
    width: 80,
    height: 80,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!url) return;

    setImageSize(null);
    setCrop({
      x: 10,
      y: 10,
      width: 80,
      height: 80,
    });

    Image.getSize(
      url,
      (imageWidth, imageHeight) => {
        setImageSize({
          width: imageWidth,
          height: imageHeight,
        });
      },
      (error) => {
        console.log("Unable to get image dimensions:", error);
        Alert.alert("Image Error", "Unable to load image dimensions.");
      }
    );
  }, [url]);

  const updateCrop = (key, value) => {
    setCrop((previous) => {
      const next = { ...previous };
      const number = Math.round(value);

      if (key === "x") {
        next.x = Math.min(number, 100 - previous.width);
      } else if (key === "y") {
        next.y = Math.min(number, 100 - previous.height);
      } else if (key === "width") {
        next.width = Math.max(
          5,
          Math.min(number, 100 - previous.x)
        );
      } else if (key === "height") {
        next.height = Math.max(
          5,
          Math.min(number, 100 - previous.y)
        );
      }

      return next;
    });
  };

  const handleDone = async () => {
    if (!url || !imageSize || loading) return;

    try {
      setLoading(true);

      const originX = Math.round(
        (crop.x / 100) * imageSize.width
      );

      const originY = Math.round(
        (crop.y / 100) * imageSize.height
      );

      const cropWidth = Math.max(
        1,
        Math.round((crop.width / 100) * imageSize.width)
      );

      const cropHeight = Math.max(
        1,
        Math.round((crop.height / 100) * imageSize.height)
      );

      const result = await ImageManipulator.manipulateAsync(
        url,
        [
          {
            crop: {
              originX,
              originY,
              width: Math.min(
                cropWidth,
                imageSize.width - originX
              ),
              height: Math.min(
                cropHeight,
                imageSize.height - originY
              ),
            },
          },
        ],
        {
          compress: 1,
          format: ImageManipulator.SaveFormat.PNG,
        }
      );

      if (!result?.uri) {
        Alert.alert("Crop Error", "Unable to crop this image.");
        return;
      }

      // React Native returns a local image URI, not a browser Blob.
      onCropDone({
        uri: result.uri,
        width: result.width,
        height: result.height,
        name: `cropped-image-${selectedIndex + 1}.png`,
        type: "image/png",
      });
    } catch (error) {
      console.log("Image cropping failed:", error);
      Alert.alert("Crop Error", "Something went wrong while cropping.");
    } finally {
      setLoading(false);
    }
  };

  const isCropped = Boolean(croppedImages?.[selectedIndex]);

  const cropControls = [
    {
      label: "Horizontal position",
      key: "x",
      value: crop.x,
      max: 100 - crop.width,
    },
    {
      label: "Vertical position",
      key: "y",
      value: crop.y,
      max: 100 - crop.height,
    },
    {
      label: "Crop width",
      key: "width",
      value: crop.width,
      max: 100 - crop.x,
    },
    {
      label: "Crop height",
      key: "height",
      value: crop.height,
      max: 100 - crop.y,
    },
  ];

  return (
    <View className="flex-1 w-full bg-white dark:bg-gray-950 px-4">
      {/* Image preview */}
      <View className="flex-1 min-h-0 items-center justify-center mt-5">
        {url ? (
          <Image
            source={{ uri: url }}
            resizeMode="contain"
            style={{
              width: screenWidth - 32,
              height: 340,
            }}
          />
        ) : (
          <Text className="text-gray-500">
            No image selected
          </Text>
        )}

        {!imageSize && url && (
          <View className="absolute inset-0 items-center justify-center">
            <ActivityIndicator size="large" color="#2563eb" />
            <Text className="mt-2 text-gray-500">
              Loading image...
            </Text>
          </View>
        )}
      </View>

      {/* Crop adjustment controls */}
      <View className="mt-3 rounded-xl bg-gray-100 dark:bg-gray-900 p-3">
        <Text className="font-bold text-base text-gray-900 dark:text-white mb-2">
          Adjust Crop Area
        </Text>

        {cropControls.map((control) => (
          <View key={control.key} className="mb-2">
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-gray-700 dark:text-gray-300">
                {control.label}
              </Text>

              <Text className="text-sm font-semibold text-blue-600">
                {control.value}%
              </Text>
            </View>

            <Slider
              minimumValue={control.key === "width" || control.key === "height" ? 5 : 0}
              maximumValue={Math.max(
                control.key === "width" || control.key === "height" ? 5 : 0,
                control.max
              )}
              step={1}
              value={control.value}
              minimumTrackTintColor="#2563eb"
              maximumTrackTintColor="#9ca3af"
              thumbTintColor="#2563eb"
              onValueChange={(value) =>
                updateCrop(control.key, value)
              }
            />
          </View>
        ))}

        <Pressable
          onPress={() =>
            setCrop({
              x: 10,
              y: 10,
              width: 80,
              height: 80,
            })
          }
          className="self-end mt-1"
        >
          <Text className="text-blue-600 font-semibold text-sm">
            Reset crop
          </Text>
        </Pressable>
      </View>

      {/* Done controls */}
      <View className="shrink-0 mt-4 mb-5 flex-row items-center justify-center gap-4">
        <Text className="flex-1 text-sm font-semibold text-gray-900 dark:text-white">
          {isCropped
            ? `Crop ${selectedIndex + 1} Done`
            : `Crop Image ${selectedIndex + 1}`}
        </Text>

        {isCropped ? (
          <>
            {/* Crop again */}
            <Pressable
              disabled={loading}
              onPress={() => {
                setSelectedIndex(selectedIndex);
                setCrop({
                  x: 10,
                  y: 10,
                  width: 80,
                  height: 80,
                });
              }}
              className="w-10 h-10 rounded-lg bg-blue-600 items-center justify-center"
            >
              <Text className="text-white text-lg">✂</Text>
            </Pressable>

            {/* Done */}
            <Pressable
              onPress={() => {
                setCurrentIndex(selectedIndex);
                setSelectedIndex(null);
              }}
              className="w-10 h-10 rounded-lg bg-green-600 items-center justify-center"
            >
              <Text className="text-white text-xl font-bold">
                ✓
              </Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            disabled={!imageSize || loading}
            onPress={handleDone}
            className={`w-10 h-10 rounded-lg items-center justify-center ${
              !imageSize || loading
                ? "bg-gray-400"
                : "bg-green-600"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text className="text-white text-lg">✂</Text>
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}
