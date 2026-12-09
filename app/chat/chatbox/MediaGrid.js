
import { useMemo } from "react";
import {
  View,
  Text,
  Pressable,
  Linking,
  useWindowDimensions,
} from "react-native";
import MediaItem from "./MediaItem";
import api from "../../Api/axios";

export default function MediaGrid({
  msg,
  setPreview,
  uiMode,
  toggleSelect,
  onLongPress,
}) {
  const { width } = useWindowDimensions();

  const files = Array.isArray(msg?.files)
    ? msg.files
    : [msg];

  const total = files.length;
  const remaining = total - 3;

  const isFull = uiMode === "full";
  const isTablet = width >= 768;

  const singleWidth = isFull ? 256 : isTablet ? 384 : 224;
  const singleHeight = isFull ? 176 : isTablet ? 256 : 176;

  const storageBaseUrl = (
    api.defaults.baseURL ||
    process.env.EXPO_PUBLIC_API_URL ||
    "http://10.0.2.2:8000"
  ).replace(/\/api\/?$/, "");

  /*
  |--------------------------------------------------------------------------
  | GET MEDIA URL
  |--------------------------------------------------------------------------
  */

  const getUrl = (file) => {
    if (!file) return null;

    const fileUrl =
      typeof file.file_url === "string"
        ? file.file_url
        : null;

    const filePath =
      typeof file.file === "string"
        ? file.file
        : null;

    // Full HTTP URL
    if (fileUrl?.startsWith("http")) return fileUrl;
    if (filePath?.startsWith("http")) return filePath;

    // React Native cannot directly display browser blob URLs.
    if (fileUrl?.startsWith("blob:")) return null;
    if (filePath?.startsWith("blob:")) return null;

    // Relative storage path
    const path = fileUrl || filePath;

    if (!path) return null;

    const normalizedPath = path
      .replace(/^\/+/, "")
      .replace(/^storage\//, "");

    return `${storageBaseUrl}/storage/${normalizedPath}`;
  };

  /*
  |--------------------------------------------------------------------------
  | PREVIEW ITEMS
  |--------------------------------------------------------------------------
  */

  const previewItems = useMemo(() => {
    return files
      .map((file) => {
        const url = getUrl(file);

        if (!url) return null;

        return {
          id: file.id,
          type: file.type || msg?.type,
          url,
          file_name: file.file_name || "",
          description:
            typeof file.description === "string"
              ? file.description
              : "",
        };
      })
      .filter(Boolean);
  }, [files, msg?.type]);

  /*
  |--------------------------------------------------------------------------
  | OPEN PREVIEW
  |--------------------------------------------------------------------------
  */

  const openPreview = (index) => {
    if (!previewItems.length) return;

    const selectedItem = previewItems.findIndex(
      (item) => item.id === files[index]?.id
    );

    setPreview({
      items: previewItems,
      index: selectedItem >= 0 ? selectedItem : 0,
    });
  };

  /*
  |--------------------------------------------------------------------------
  | LONG PRESS
  |--------------------------------------------------------------------------
  */

  const handleLongPress = () => {
    if (onLongPress) {
      onLongPress(msg);
    } else if (toggleSelect) {
      toggleSelect(msg);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | MEDIA PROPS
  |--------------------------------------------------------------------------
  */

  const mediaProps = {
    msg,
    openPreview,
    onLongPress: handleLongPress,
    toggleSelect,
  };

  /*
  |--------------------------------------------------------------------------
  | DESCRIPTION WITH CLICKABLE LINKS
  |--------------------------------------------------------------------------
  */

  const renderDescription = (description) => {
    if (!description?.trim()) return null;

    const parts = description.split(
      /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
    );

    return (
      <Text className="text-gray-800 dark:text-gray-200 text-[13px] leading-5">
        {parts.map((part, index) => {
          const isUrl =
            /^https?:\/\//i.test(part) ||
            /^www\./i.test(part);

          if (!isUrl) {
            return (
              <Text key={index}>
                {part}
              </Text>
            );
          }

          const url = part.startsWith("www.")
            ? `https://${part}`
            : part;

          return (
            <Text
              key={index}
              className="text-blue-500"
              onPress={() =>
                Linking.openURL(url).catch((error) =>
                  console.error("Could not open link:", error)
                )
              }
            >
              {part}
            </Text>
          );
        })}
      </Text>
    );
  };

  /*
  |--------------------------------------------------------------------------
  | SINGLE MEDIA
  |--------------------------------------------------------------------------
  */

  if (total === 1) {
    const file = files[0];

    const description =
      typeof file?.description === "string"
        ? file.description.trim()
        : "";

    return (
      <View
        className="flex-col my-2"
        style={{
          width: singleWidth,
          maxWidth: "100%",
        }}
      >
        <View
          className="rounded-xl overflow-hidden"
          style={{
            width: "100%",
            height: singleHeight,
          }}
        >
          <MediaItem
            {...mediaProps}
            file={file}
            index={0}
            big
          />
        </View>

        {renderDescription(description)}
      </View>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | TWO MEDIA FILES
  |--------------------------------------------------------------------------
  */

  if (total === 2) {
    return (
      <View
        className="flex-row gap-1 rounded-xl overflow-hidden"
        style={{
          width: singleWidth,
          height: singleHeight,
        }}
      >
        {files.map((file, index) => (
          <View
            key={file?.id ?? index}
            className="flex-1 overflow-hidden"
          >
            <MediaItem
              {...mediaProps}
              file={file}
              index={index}
            />
          </View>
        ))}
      </View>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | THREE OR MORE MEDIA FILES
  |--------------------------------------------------------------------------
  */

  return (
    <View
      className="rounded-xl overflow-hidden gap-1"
      style={{ width: singleWidth }}
    >
      {/* FIRST MEDIA */}
      <View
        className="overflow-hidden"
        style={{
          width: "100%",
          height: isFull ? 128 : isTablet ? 128 : 176,
        }}
      >
        <MediaItem
          {...mediaProps}
          file={files[0]}
          index={0}
          big
        />
      </View>

      {/* SECOND + THIRD MEDIA */}
      <View
        className="flex-row gap-1"
        style={{
          width: "100%",
          height: isFull ? 96 : isTablet ? 144 : 96,
        }}
      >
        {files.slice(1, 3).map((file, index) => {
          const realIndex = index + 1;
          const isLast = realIndex === 2 && total > 3;

          return (
            <View
              key={file?.id ?? realIndex}
              className="flex-1 relative overflow-hidden"
            >
              <MediaItem
                {...mediaProps}
                file={file}
                index={realIndex}
              />

              {isLast && (
                <Pressable
                  onPress={() => openPreview(realIndex)}
                  onLongPress={handleLongPress}
                  delayLongPress={500}
                  className="absolute inset-0 bg-black/60 items-center justify-center"
                >
                  <Text className="text-white font-bold text-2xl">
                    +{remaining}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}
