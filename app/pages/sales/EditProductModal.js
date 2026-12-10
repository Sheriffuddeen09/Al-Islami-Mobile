
import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Modal,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import api from "../../Api/axios";

// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getStorageUrl = (path) => {
  if (!path || typeof path !== "string") return null;

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const baseURL = api.defaults?.baseURL || "http://127.0.0.1:8000/api";
  const origin = baseURL.replace(/\/api\/?$/, "").replace(/\/$/, "");

  return `${origin}/storage/${path.replace(/^\/+/, "")}`;
};

const getFileObject = (asset, fallbackName, fallbackType) => {
  if (!asset?.uri) return null;

  return {
    uri: asset.uri,
    name: asset.name || asset.fileName || fallbackName,
    type: asset.type || asset.mimeType || fallbackType,
  };
};

// --------------------------------------------------
// Reusable select modal
// --------------------------------------------------

function NativeSelectModal({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/60">
        <View className="bg-white rounded-t-3xl max-h-[70%]">
          <View className="flex-row justify-between items-center p-4 border-b border-gray-200">
            <Text className="text-lg font-bold text-gray-900">{title}</Text>

            <Pressable onPress={onClose} className="p-2">
              <Ionicons name="close" size={24} color="#374151" />
            </Pressable>
          </View>

          <FlatList
            data={options}
            keyExtractor={(item) => String(item.value)}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
                className="px-5 py-4 border-b border-gray-100 flex-row justify-between items-center"
              >
                <Text className="text-gray-800">{item.label}</Text>

                {String(value) === String(item.value) && (
                  <Ionicons
                    name="checkmark-circle"
                    size={21}
                    color="#2563EB"
                  />
                )}
              </Pressable>
            )}
          />
        </View>
      </View>
    </Modal>
  );
}

// --------------------------------------------------
// Reusable form input
// --------------------------------------------------

function EditInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType = "default",
}) {
  return (
    <View className="mb-4">
      <Text className="font-semibold text-gray-800 mb-2">{label}</Text>

      <TextInput
        value={String(value ?? "")}
        onChangeText={onChangeText}
        placeholder={placeholder || `Enter ${label.toLowerCase()}`}
        placeholderTextColor="#9CA3AF"
        multiline={multiline}
        keyboardType={keyboardType}
        textAlignVertical={multiline ? "top" : "center"}
        className={`border border-gray-300 rounded-xl px-3 py-3 text-gray-900 bg-white ${
          multiline ? "min-h-[110px]" : "min-h-[48px]"
        }`}
      />
    </View>
  );
}

// --------------------------------------------------
// Main component
// --------------------------------------------------

export default function EditProductModal({
  product,
  fetchProducts,
  setModal,
}) {
  const [selected, setSelected] = useState({});
  const [gallery, setGallery] = useState([]);
  const [keyFeatures, setKeyFeatures] = useState([]);
  const [specifications, setSpecifications] = useState([]);
  const [updating, setUpdating] = useState(false);

  const [selectModal, setSelectModal] = useState({
    visible: false,
    title: "",
    options: [],
    field: "",
  });

  const [notification, setNotification] = useState({
    message: "",
    type: "",
  });

  const [previewImage, setPreviewImage] = useState(null);

  // --------------------------------------------------
  // Initialize product
  // --------------------------------------------------

  useEffect(() => {
    if (!product) return;

    setSelected({
      ...product,
      front_image: product.front_image || null,
      back_image: product.back_image || null,
      side_image: product.side_image || null,
      pdf_file: product.pdf_file || null,
    });

    setGallery(
      product.images?.map((img) => ({
        image_path: img.image_path,
      })) || []
    );

    setKeyFeatures(product.key_features || []);
    setSpecifications(product.specifications || []);
  }, [product]);

  // --------------------------------------------------
  // Notification
  // --------------------------------------------------

  const showNotification = (message, type = "success") => {
    setNotification({ message, type });

    setTimeout(() => {
      setNotification({ message: "", type: "" });
    }, 3500);
  };

  // --------------------------------------------------
  // Form fields
  // --------------------------------------------------

  const fields = useMemo(
    () => [
      { key: "title", label: "Title", type: "text" },
      { key: "author", label: "Author", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "price", label: "Price", type: "number" },
      { key: "stock", label: "Stock", type: "number" },
      { key: "discount", label: "Discount", type: "number" },
      {
        key: "currency",
        label: "Currency",
        type: "select",
        options: [
          { label: "USD", value: "USD" },
          { label: "NGN", value: "NGN" },
          { label: "GBP", value: "GBP" },
          { label: "EUR", value: "EUR" },
        ],
      },
      { key: "location", label: "Location", type: "text" },
      {
        key: "delivery_method",
        label: "Delivery Method (Shipping, Courier, or Pickup Station)",
        type: "text",
      },
      {
        key: "downloadable",
        label: "Downloadable",
        type: "select",
        options: [
          { label: "Yes", value: "yes" },
          { label: "No", value: "no" },
        ],
      },
      {
        key: "sale_type",
        label: "Sale Type",
        type: "select",
        options: [
          { label: "Physical", value: "physical" },
          { label: "Download", value: "download" },
        ],
      },
      {
        key: "company_type",
        label: "Company Type",
        type: "select",
        options: [
          { label: "Manufacturer", value: "manufacturer" },
          { label: "Reseller", value: "reseller" },
        ],
      },
      {
        key: "company_available",
        label: "Availability",
        type: "select",
        options: [
          { label: "Available", value: "available" },
          { label: "Out of Stock", value: "out of stock" },
        ],
      },
      { key: "brand_name", label: "Brand Name", type: "text" },
    ],
    []
  );

  const updateSelected = (field, value) => {
    setSelected((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // --------------------------------------------------
  // Select fields
  // --------------------------------------------------

  const openSelect = (field) => {
    setSelectModal({
      visible: true,
      title: field.label,
      options: field.options,
      field: field.key,
    });
  };

  const closeSelect = () => {
    setSelectModal((previous) => ({
      ...previous,
      visible: false,
    }));
  };

  const chooseSelectValue = (value) => {
    updateSelected(selectModal.field, value);
  };

  // --------------------------------------------------
  // Features
  // --------------------------------------------------

  const addKeyFeature = () => {
    setKeyFeatures((previous) => [...previous, ""]);
  };

  const updateKeyFeature = (index, value) => {
    setKeyFeatures((previous) =>
      previous.map((item, i) => (i === index ? value : item))
    );
  };

  const removeKeyFeature = (index) => {
    setKeyFeatures((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // --------------------------------------------------
  // Specifications
  // --------------------------------------------------

  const addSpec = () => {
    setSpecifications((previous) => [
      ...previous,
      { key: "", value: "" },
    ]);
  };

  const updateSpec = (index, field, value) => {
    setSpecifications((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const removeSpec = (index) => {
    setSpecifications((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // --------------------------------------------------
  // Image selection
  // --------------------------------------------------

  const requestImagePermission = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      showNotification(
        "Please allow photo library access to select images.",
        "error"
      );
      return false;
    }

    return true;
  };

  const pickSingleImage = async (field) => {
    try {
      const permitted = await requestImagePermission();
      if (!permitted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      updateSelected(
        field,
        getFileObject(
          asset,
          `${field}-${Date.now()}.jpg`,
          "image/jpeg"
        )
      );
    } catch (error) {
      console.error("Image selection error:", error);
      showNotification("Unable to select image.", "error");
    }
  };

  const pickGalleryImages = async () => {
    try {
      const permitted = await requestImagePermission();
      if (!permitted) return;

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        quality: 0.85,
        selectionLimit: 10,
      });

      if (result.canceled || !result.assets?.length) return;

      const files = result.assets.map((asset, index) => ({
        file: getFileObject(
          asset,
          `gallery-${Date.now()}-${index}.jpg`,
          "image/jpeg"
        ),
        preview: asset.uri,
      }));

      // Matches the original web component:
      // selecting a new gallery replaces the existing gallery.
      setGallery(files);
    } catch (error) {
      console.error("Gallery selection error:", error);
      showNotification("Unable to select gallery images.", "error");
    }
  };

  const removeGalleryImage = (index) => {
    setGallery((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // --------------------------------------------------
  // PDF selection
  // --------------------------------------------------

  const pickPdf = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      updateSelected(
        "pdf_file",
        getFileObject(
          asset,
          asset.name || `product-${Date.now()}.pdf`,
          "application/pdf"
        )
      );
    } catch (error) {
      console.error("PDF selection error:", error);
      showNotification("Unable to select PDF.", "error");
    }
  };

  const openCurrentPdf = async () => {
    if (!selected.pdf_file || typeof selected.pdf_file !== "string") {
      return;
    }

    const url = getStorageUrl(selected.pdf_file);

    if (url) {
      try {
        await Linking.openURL(url);
      } catch (error) {
        console.error("Unable to open PDF:", error);
        showNotification("Unable to open PDF.", "error");
      }
    }
  };

  // --------------------------------------------------
  // Append native file to FormData
  // --------------------------------------------------

  const appendNativeFile = (formData, field, file) => {
    if (!file || typeof file === "string" || !file.uri) return;

    formData.append(field, {
      uri: file.uri,
      name: file.name || `${field}.jpg`,
      type: file.type || "application/octet-stream",
    });
  };

  // --------------------------------------------------
  // Update product
  // --------------------------------------------------

  const updateProduct = async () => {
    if (updating) return;

    if (!selected.id) {
      showNotification("Product ID is missing.", "error");
      return;
    }

    if (!String(selected.title || "").trim()) {
      showNotification("Product title is required.", "error");
      return;
    }

    try {
      setUpdating(true);

      const formData = new FormData();

      const normalFields = [
        "title",
        "author",
        "description",
        "price",
        "stock",
        "discount",
        "currency",
        "location",
        "delivery_time",
        "delivery_method",
        "delivery_price",
        "downloadable",
        "sale_type",
        "company_type",
        "company_available",
        "brand_name",
      ];

      normalFields.forEach((key) => {
        const value = selected[key];

        if (value !== null && value !== undefined) {
          formData.append(key, String(value));
        }
      });

      // JSON fields.
      if (keyFeatures.length > 0) {
        formData.append("key_features", JSON.stringify(keyFeatures));
      }

      if (specifications.length > 0) {
        formData.append(
          "specifications",
          JSON.stringify(specifications)
        );
      }

      // Single image uploads.
      ["front_image", "back_image", "side_image", "pdf_file"].forEach(
        (key) => {
          appendNativeFile(formData, key, selected[key]);
        }
      );

      // New gallery images only.
      const newImages = gallery.filter((item) => item.file?.uri);

      newImages.forEach((item, index) => {
        appendNativeFile(formData, `images[${index}]`, item.file);
      });

      // Laravel method spoofing for multipart update.
      await api.post(
        `/api/my-product/${selected.id}?_method=PUT`,
        formData,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      showNotification("Product updated successfully!", "success");

      await fetchProducts?.();
      setModal(false);
    } catch (error) {
      console.error(
        "Update product error:",
        error?.response?.data || error
      );

      showNotification(
        error?.response?.data?.message ||
          "Unable to update product.",
        "error"
      );
    } finally {
      setUpdating(false);
    }
  };

  // --------------------------------------------------
  // Render field
  // --------------------------------------------------

  const renderField = (field) => {
    const value = selected?.[field.key] ?? "";

    // Hide fields that were null on the original product.
    if (selected?.[field.key] === null) return null;

    if (
      selected?.downloadable === "no" &&
      ["downloadable", "sale_type"].includes(field.key)
    ) {
      return null;
    }

    if (
      selected?.downloadable === "yes" &&
      field.key === "delivery_method"
    ) {
      return null;
    }

    if (field.type === "select") {
      const selectedLabel =
        field.options.find(
          (option) => option.value === selected[field.key]
        )?.label || "";

      return (
        <View key={field.key} className="mb-4">
          <Text className="font-semibold text-gray-800 mb-2">
            {field.label}
          </Text>

          <Pressable
            onPress={() => openSelect(field)}
            className="border border-gray-300 bg-white rounded-xl px-3 py-3 min-h-[48px] flex-row items-center justify-between"
          >
            <Text className={selectedLabel ? "text-gray-900" : "text-gray-400"}>
              {selectedLabel || `Select ${field.label}`}
            </Text>

            <Ionicons
              name="chevron-down"
              size={19}
              color="#6B7280"
            />
          </Pressable>
        </View>
      );
    }

    return (
      <EditInput
        key={field.key}
        label={field.label}
        value={value}
        multiline={field.type === "textarea"}
        keyboardType={
          field.type === "number" ? "decimal-pad" : "default"
        }
        onChangeText={(text) => updateSelected(field.key, text)}
      />
    );
  };

  // --------------------------------------------------
  // Image editor
  // --------------------------------------------------

  const renderImageEditor = (field) => {
    const image = selected[field];
    const imageUri =
      image && typeof image === "object" && image.uri
        ? image.uri
        : typeof image === "string"
        ? getStorageUrl(image)
        : null;

    const label = field.replace(/_/g, " ");

    return (
      <View key={field} className="mb-6">
        <Text className="font-semibold text-gray-800 capitalize mb-2">
          {label}
        </Text>

        {imageUri ? (
          <Pressable onPress={() => setPreviewImage(imageUri)}>
            <Image
              source={{ uri: imageUri }}
              className="w-32 h-32 rounded-xl mb-3"
              resizeMode="cover"
            />
          </Pressable>
        ) : (
          <View className="w-32 h-32 bg-gray-100 rounded-xl items-center justify-center mb-3">
            <Ionicons name="image-outline" size={35} color="#9CA3AF" />
            <Text className="text-xs text-gray-500 mt-1">No image</Text>
          </View>
        )}

        <View className="flex-row items-center">
          <Pressable
            onPress={() => pickSingleImage(field)}
            className="border-2 border-dashed border-blue-500 rounded-xl px-4 py-3 flex-row items-center"
          >
            <Ionicons name="cloud-upload-outline" size={18} color="#2563EB" />
            <Text className="text-blue-700 font-semibold ml-2">
              Edit {label}
            </Text>
          </Pressable>

          {image ? (
            <Pressable
              onPress={() => updateSelected(field, null)}
              className="ml-3 p-3 bg-red-50 rounded-xl"
            >
              <Ionicons name="trash-outline" size={19} color="#DC2626" />
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  // --------------------------------------------------
  // Main UI
  // --------------------------------------------------

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!updating) setModal(false);
      }}
    >
      <View className="flex-1 bg-black/60 justify-center">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-center"
        >
          <View className="bg-white mx-3 my-8 rounded-2xl overflow-hidden flex-1">
            {/* Header */}
            <View className="px-5 py-4 border-b border-gray-200 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-gray-900">
                Edit Product
              </Text>

              <Pressable
                onPress={() => !updating && setModal(false)}
                disabled={updating}
                className="p-2"
              >
                <Ionicons name="close" size={25} color="#374151" />
              </Pressable>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerStyle={{ padding: 16, paddingBottom: 30 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {fields.map(renderField)}

              {/* Key features */}
              {keyFeatures.length > 0 && (
                <View className="mb-6 border border-gray-200 rounded-xl p-3">
                  <Text className="font-bold text-gray-900 text-lg mb-3">
                    Key Features
                  </Text>

                  {keyFeatures.map((feature, index) => (
                    <View key={`feature-${index}`} className="mb-3">
                      <TextInput
                        value={
                          typeof feature === "string"
                            ? feature
                            : String(feature?.value || "")
                        }
                        onChangeText={(value) =>
                          updateKeyFeature(index, value)
                        }
                        placeholder="Enter key feature"
                        placeholderTextColor="#9CA3AF"
                        className="border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
                      />

                      <Pressable
                        onPress={() => removeKeyFeature(index)}
                        className="self-end mt-2 bg-red-50 px-3 py-2 rounded-lg flex-row items-center"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#DC2626"
                        />
                        <Text className="text-red-600 font-semibold ml-1">
                          Remove
                        </Text>
                      </Pressable>
                    </View>
                  ))}

                  <Pressable
                    onPress={addKeyFeature}
                    className="flex-row items-center mt-1"
                  >
                    <Ionicons
                      name="add-circle"
                      size={20}
                      color="#2563EB"
                    />
                    <Text className="text-blue-600 font-semibold ml-2">
                      Add Key Feature
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Specifications */}
              {specifications.length > 0 && (
                <View className="mb-6 border border-gray-200 rounded-xl p-3">
                  <Text className="font-bold text-gray-900 text-lg mb-3">
                    Specifications
                  </Text>

                  {specifications.map((spec, index) => (
                    <View key={`spec-${index}`} className="mb-4">
                      <TextInput
                        value={spec.key || ""}
                        onChangeText={(value) =>
                          updateSpec(index, "key", value)
                        }
                        placeholder="Key"
                        placeholderTextColor="#9CA3AF"
                        className="border border-gray-300 rounded-lg px-3 py-3 text-gray-900 mb-2"
                      />

                      <TextInput
                        value={spec.value || ""}
                        onChangeText={(value) =>
                          updateSpec(index, "value", value)
                        }
                        placeholder="Value"
                        placeholderTextColor="#9CA3AF"
                        className="border border-gray-300 rounded-lg px-3 py-3 text-gray-900"
                      />

                      <Pressable
                        onPress={() => removeSpec(index)}
                        className="self-end mt-2 bg-red-50 px-3 py-2 rounded-lg flex-row items-center"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#DC2626"
                        />
                        <Text className="text-red-600 font-semibold ml-1">
                          Remove
                        </Text>
                      </Pressable>
                    </View>
                  ))}

                  <Pressable
                    onPress={addSpec}
                    className="flex-row items-center"
                  >
                    <Ionicons
                      name="add-circle"
                      size={20}
                      color="#2563EB"
                    />
                    <Text className="text-blue-600 font-semibold ml-2">
                      Add Specification
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Main images */}
              <Text className="font-bold text-gray-900 text-lg mb-4">
                Product Images
              </Text>

              {["front_image", "back_image", "side_image"].map(
                renderImageEditor
              )}

              {/* PDF */}
              {selected.pdf_file !== null &&
                selected.pdf_file !== undefined && (
                  <View className="mb-6">
                    <Text className="font-semibold text-gray-800 mb-3">
                      PDF File
                    </Text>

                    {typeof selected.pdf_file === "string" ? (
                      <Pressable
                        onPress={openCurrentPdf}
                        className="flex-row items-center bg-gray-100 rounded-xl p-3 mb-3"
                      >
                        <MaterialCommunityIcons
                          name="file-pdf-box"
                          size={35}
                          color="#DC2626"
                        />

                        <View className="flex-1 ml-3">
                          <Text className="font-semibold text-gray-800">
                            Current PDF
                          </Text>
                          <Text className="text-blue-600 text-sm">
                            Tap to open
                          </Text>
                        </View>

                        <Ionicons
                          name="open-outline"
                          size={20}
                          color="#2563EB"
                        />
                      </Pressable>
                    ) : (
                      <View className="flex-row items-center bg-gray-100 rounded-xl p-3 mb-3">
                        <MaterialCommunityIcons
                          name="file-pdf-box"
                          size={35}
                          color="#DC2626"
                        />
                        <Text className="text-gray-800 ml-3 flex-1">
                          {selected.pdf_file.name || "New PDF selected"}
                        </Text>
                      </View>
                    )}

                    <View className="flex-row items-center">
                      <Pressable
                        onPress={pickPdf}
                        className="border-2 border-dashed border-blue-500 rounded-xl px-4 py-3 flex-row items-center"
                      >
                        <Ionicons
                          name="document-attach-outline"
                          size={18}
                          color="#2563EB"
                        />
                        <Text className="text-blue-700 font-semibold ml-2">
                          Replace PDF
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => updateSelected("pdf_file", null)}
                        className="ml-3 p-3 bg-red-50 rounded-xl"
                      >
                        <Ionicons
                          name="trash-outline"
                          size={19}
                          color="#DC2626"
                        />
                      </Pressable>
                    </View>
                  </View>
                )}

              {/* Gallery */}
              <View className="mb-6">
                <Text className="font-bold text-gray-900 text-lg mb-3">
                  Product Gallery
                </Text>

                {gallery.length > 0 ? (
                  <View className="flex-row flex-wrap">
                    {gallery.map((item, index) => {
                      const uri = item.preview
                        ? item.preview
                        : getStorageUrl(item.image_path);

                      return (
                        <View
                          key={`${item.image_path || item.preview}-${index}`}
                          className="w-[31%] aspect-square mr-[2%] mb-3 relative"
                        >
                          {uri ? (
                            <Image
                              source={{ uri }}
                              className="w-full h-full rounded-xl"
                              resizeMode="cover"
                            />
                          ) : (
                            <View className="flex-1 bg-gray-100 rounded-xl items-center justify-center">
                              <Ionicons
                                name="image-outline"
                                size={25}
                                color="#9CA3AF"
                              />
                            </View>
                          )}

                          <Pressable
                            onPress={() => removeGalleryImage(index)}
                            className="absolute top-1 right-1 bg-red-600 rounded-full p-1.5"
                          >
                            <Ionicons
                              name="close"
                              size={15}
                              color="#FFFFFF"
                            />
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <Text className="text-gray-500 mb-3">
                    No gallery images selected.
                  </Text>
                )}

                <Pressable
                  onPress={pickGalleryImages}
                  className="border-2 border-dashed border-blue-500 rounded-xl p-4 flex-row items-center justify-center"
                >
                  <Ionicons
                    name="images-outline"
                    size={21}
                    color="#2563EB"
                  />
                  <Text className="text-blue-700 font-bold ml-2">
                    Edit Product Images
                  </Text>
                </Pressable>

                <Text className="text-gray-500 text-xs mt-2">
                  Selecting images replaces the current gallery selection.
                </Text>
              </View>

              {/* Update */}
              <Pressable
                onPress={updateProduct}
                disabled={updating}
                className={`rounded-xl p-4 flex-row justify-center items-center ${
                  updating ? "bg-blue-400" : "bg-blue-600"
                }`}
              >
                {updating ? (
                  <>
                    <ActivityIndicator color="#FFFFFF" />
                    <Text className="text-white font-bold ml-2">
                      Updating...
                    </Text>
                  </>
                ) : (
                  <>
                    <Ionicons
                      name="save-outline"
                      size={20}
                      color="#FFFFFF"
                    />
                    <Text className="text-white font-bold ml-2">
                      Update Product
                    </Text>
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={() => setModal(false)}
                disabled={updating}
                className="bg-gray-700 rounded-xl p-4 mt-3"
              >
                <Text className="text-white font-bold text-center">
                  Cancel
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>

      {/* Select field modal */}
      <NativeSelectModal
        visible={selectModal.visible}
        title={selectModal.title}
        options={selectModal.options}
        value={selected[selectModal.field]}
        onSelect={chooseSelectValue}
        onClose={closeSelect}
      />

      {/* Image preview */}
      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View className="flex-1 bg-black justify-center items-center p-4">
          <Pressable
            onPress={() => setPreviewImage(null)}
            className="absolute top-12 right-5 z-10 p-3"
          >
            <Ionicons name="close-circle" size={34} color="#FFFFFF" />
          </Pressable>

          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              className="w-full h-[75%]"
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      {/* Notification */}
      {notification.message ? (
        <View
          className={`absolute top-12 left-4 right-4 p-4 rounded-xl flex-row items-center shadow-lg ${
            notification.type === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          <Ionicons
            name={
              notification.type === "error"
                ? "alert-circle"
                : "checkmark-circle"
            }
            size={22}
            color="#FFFFFF"
          />

          <Text className="text-white font-semibold ml-3 flex-1">
            {notification.message}
          </Text>

          <Pressable
            onPress={() => setNotification({ message: "", type: "" })}
          >
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}
    </Modal>
  );
}
