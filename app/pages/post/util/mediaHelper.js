
import * as ImageManipulator from "expo-image-manipulator";

/**
 * Crop an image using Expo ImageManipulator.
 *
 * @param {string} imageUri - Local image URI.
 * @param {object} crop - Crop coordinates in displayed image pixels.
 * @param {object} imageSize - Original and displayed image dimensions.
 * @returns {Promise<object|null>} Cropped image result.
 */
export async function canvasPreview(imageUri, crop, imageSize) {

    try {

        if (!imageUri || !crop || !imageSize) {
            return null;
        }

        const scaleX =
            imageSize.originalWidth / imageSize.displayWidth;

        const scaleY =
            imageSize.originalHeight / imageSize.displayHeight;

        const originX = Math.max(
            0,
            Math.round(crop.x * scaleX)
        );

        const originY = Math.max(
            0,
            Math.round(crop.y * scaleY)
        );

        const width = Math.min(
            Math.round(crop.width * scaleX),
            imageSize.originalWidth - originX
        );

        const height = Math.min(
            Math.round(crop.height * scaleY),
            imageSize.originalHeight - originY
        );

        if (width <= 0 || height <= 0) {
            return null;
        }

        const result = await ImageManipulator.manipulateAsync(
            imageUri,
            [
                {
                    crop: {
                        originX,
                        originY,
                        width,
                        height,
                    },
                },
            ],
            {
                compress: 0.95,
                format: ImageManipulator.SaveFormat.JPEG,
            }
        );

        return result;

    } catch (error) {

        console.error("Image crop failed:", error);

        return null;
    }
}
