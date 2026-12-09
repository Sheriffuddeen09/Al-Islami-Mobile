
import React, { useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Linking,
  useWindowDimensions,
} from "react-native";

import {
  FileText,
  FileSpreadsheet,
  FileArchive,
  Presentation,
  BookOpen,
  Download,
  ExternalLink,
} from "lucide-react-native";

import api from "../../Api/axios";

export default function DocumentMessage({
  msg,
  uiMode,
  toggleSelect,
}) {
  const longPressTriggered = useRef(false);
  const { width } = useWindowDimensions();

  const isLargeScreen = width >= 768;

  // Resolve the storage base URL from your API configuration.
  const storageBaseUrl = (
    api.defaults.baseURL ||
    process.env.EXPO_PUBLIC_API_URL ||
    "http://10.0.2.2:8000"
  ).replace(/\/api\/?$/, "");

  const files = msg.files?.length
    ? msg.files
    : [
        {
          file_name: msg.file_name,
          file: msg.file,
          file_url: msg.file_url,
          type: msg.type,
        },
      ];

  const getFileInfo = (name = "") => {
    const ext = name.split(".").pop()?.toLowerCase() || "";

    switch (ext) {
      case "pdf":
        return {
          Icon: FileText,
          label: "PDF Document",
          badge: "PDF",
          color: "#EF4444",
          background: "#FEF2F2",
          border: "#FEE2E2",
        };

      case "doc":
      case "docx":
        return {
          Icon: BookOpen,
          label: "Word Document",
          badge: "DOC",
          color: "#3B82F6",
          background: "#EFF6FF",
          border: "#DBEAFE",
        };

      case "xls":
      case "xlsx":
        return {
          Icon: FileSpreadsheet,
          label: "Excel Spreadsheet",
          badge: "XLS",
          color: "#16A34A",
          background: "#F0FDF4",
          border: "#DCFCE7",
        };

      case "ppt":
      case "pptx":
        return {
          Icon: Presentation,
          label: "PowerPoint",
          badge: "PPT",
          color: "#F97316",
          background: "#FFF7ED",
          border: "#FFEDD5",
        };

      case "zip":
      case "rar":
      case "7z":
        return {
          Icon: FileArchive,
          label: "Archive",
          badge: "ZIP",
          color: "#A855F7",
          background: "#FAF5FF",
          border: "#F3E8FF",
        };

      case "txt":
        return {
          Icon: FileText,
          label: "Text Document",
          badge: "TXT",
          color: "#6B7280",
          background: "#F3F4F6",
          border: "#E5E7EB",
        };

      default:
        return {
          Icon: FileText,
          label: "Document",
          badge: ext ? ext.toUpperCase().slice(0, 4) : "FILE",
          color: "#6B7280",
          background: "#F3F4F6",
          border: "#E5E7EB",
        };
    }
  };

  const formatFileName = (name = "") => {
    if (!name) return "Document";

    const lastDot = name.lastIndexOf(".");

    if (lastDot === -1) return name;

    return name.substring(0, lastDot);
  };

  const getFileUrl = (file) => {
    const filePath =
      file.file ||
      file.file_url ||
      null;

    if (!filePath) return null;

    if (
      filePath.startsWith("http://") ||
      filePath.startsWith("https://")
    ) {
      return filePath;
    }

    const normalizedPath = filePath.replace(/^\/+/, "");

    return `${storageBaseUrl}/storage/${normalizedPath}`;
  };

  // Long press to select message.
  const handleLongPress = (event) => {
    event?.stopPropagation?.();

    longPressTriggered.current = true;

    if (toggleSelect && msg) {
      toggleSelect(msg);
    }
  };

  // Open document.
  const openFile = async (event, fileUrl) => {
    event?.stopPropagation?.();

    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }

    if (!fileUrl) return;

    try {
      const supported = await Linking.canOpenURL(fileUrl);

      if (supported) {
        await Linking.openURL(fileUrl);
      } else {
        console.warn("Cannot open document:", fileUrl);
      }
    } catch (error) {
      console.error("Open document error:", error);
    }
  };

  return (
    <View>
      {files.map((file, index) => {
        const fileName =
          file.file_name ||
          file.file?.split("/").pop() ||
          file.file_url?.split("/").pop() ||
          "Document";

        const fileUrl = getFileUrl(file);
        const fileInfo = getFileInfo(fileName);
        const Icon = fileInfo.Icon;

        const cardWidth =
          uiMode === "full"
            ? 256
            : isLargeScreen
              ? 384
              : 224;

        return (
          <Pressable
            key={`${fileName}-${index}`}
            onPress={(event) => openFile(event, fileUrl)}
            onLongPress={handleLongPress}
            delayLongPress={500}
            onPressIn={() => {
              longPressTriggered.current = false;
            }}
            onPressOut={() => {
              // Keep the flag until onPress has had a chance
              // to detect the completed long press.
            }}
            style={{ width: cardWidth }}
            className="my-0.5 overflow-hidden rounded-2xl border border-gray-200 bg-white"
          >
            {/* TOP ACCENT */}
            <View className="h-1.5 bg-green-500" />

            <View className="flex-row items-center gap-3 p-3">
              {/* FILE ICON */}
              <View
                style={{
                  backgroundColor: fileInfo.background,
                  borderColor: fileInfo.border,
                }}
                className="relative w-11 h-11 rounded-xl items-center justify-center border shrink-0"
              >
                <Icon
                  size={23}
                  color={fileInfo.color}
                  strokeWidth={1.8}
                />

                <View className="absolute -bottom-1 -right-1 px-1 rounded-md bg-white border border-gray-200">
                  <Text className="text-[7px] font-extrabold text-gray-600">
                    {fileInfo.badge}
                  </Text>
                </View>
              </View>

              {/* FILE INFORMATION */}
              <View className="flex-1 min-w-0">
                <Text
                  numberOfLines={1}
                  className="text-xs font-bold text-gray-900"
                >
                  {formatFileName(fileName)}
                </Text>

                <View className="flex-row items-center gap-1.5 mt-1">
                  <Text
                    numberOfLines={1}
                    className="text-[9px] font-semibold text-gray-500 flex-shrink"
                  >
                    {fileInfo.label}
                  </Text>

                  <View className="w-1 h-1 rounded-full bg-gray-300" />

                  <Text className="text-[9px] font-semibold text-green-600">
                    Tap to open
                  </Text>
                </View>
              </View>

              {/* OPEN ICON */}
              <View className="w-7 h-7 rounded-full bg-gray-50 border border-gray-200 items-center justify-center">
                <ExternalLink
                  size={14}
                  color="#374151"
                />
              </View>
            </View>

            {/* BOTTOM AREA */}
            <View className="flex-row items-center justify-between px-3 py-2 bg-gray-50 border-t border-gray-100">
              <Text className="text-[9px] font-bold uppercase tracking-wide text-gray-400">
                Attachment
              </Text>

              <View className="flex-row items-center gap-1">
                <Text className="text-[9px] font-bold text-green-600">
                  Open
                </Text>

                <Download
                  size={13}
                  color="#16A34A"
                />
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
