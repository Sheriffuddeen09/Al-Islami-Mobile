
import * as ImageManipulator from "expo-image-manipulator";

export async function canvasPreview(imageUri, crop) {
  try {
    if (!imageUri || !crop) return null;

    const result = await ImageManipulator.manipulateAsync(
      imageUri,
      [
        {
          crop: {
            originX: Math.round(crop.x),
            originY: Math.round(crop.y),
            width: Math.round(crop.width),
            height: Math.round(crop.height),
          },
        },
      ],
      {
        compress: 0.95,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    return {
      uri: result.uri,
      width: result.width,
      height: result.height,
      name: "cropped-image.jpg",
      type: "image/jpeg",
    };
  } catch (error) {
    console.error("Canvas preview replacement failed:", error);
    return null;
  }
}
