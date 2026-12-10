
import React, { useEffect, useMemo, useRef, useState } from "react";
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
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import countryList from "react-select-country-list";
import api from "../../Api/axios";

// --------------------------------------------------
// Reusable native select modal
// --------------------------------------------------

function SelectModal({
  visible,
  title,
  options = [],
  selectedValue,
  onSelect,
  onClose,
  searchable = false,
}) {
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (visible) setSearch("");
  }, [visible]);

  const filteredOptions = useMemo(() => {
    if (!searchable || !search.trim()) return options;

    return options.filter((item) =>
      String(item.label || item.name || "")
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [options, search, searchable]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/60">
        <View className="bg-white rounded-t-3xl max-h-[80%]">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <Text className="text-lg font-bold text-gray-900">{title}</Text>

            <Pressable onPress={onClose} className="p-2">
              <Ionicons name="close" size={24} color="#374151" />
            </Pressable>
          </View>

          {searchable && (
            <View className="px-4 pt-3">
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search..."
                placeholderTextColor="#9CA3AF"
                className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900"
              />
            </View>
          )}

          <FlatList
            data={filteredOptions}
            keyExtractor={(item, index) =>
              String(item.id ?? item.value ?? index)
            }
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const value = item.id ?? item.value;
              const label = item.label ?? item.name;
              const selected = String(value) === String(selectedValue);

              return (
                <Pressable
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="px-5 py-4 border-b border-gray-100 flex-row items-center justify-between"
                >
                  <Text className="text-gray-800 flex-1">{label}</Text>

                  {selected && (
                    <Ionicons name="checkmark-circle" size={21} color="#2563EB" />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text className="text-center text-gray-500 py-8">
                No results found.
              </Text>
            }
          />
        </View>
      </View>
    </Modal>
  );
}

// --------------------------------------------------
// Reusable form components
// --------------------------------------------------

function FieldLabel({ children }) {
  return (
    <Text className="text-sm font-semibold text-gray-800 mb-2">
      {children}
    </Text>
  );
}

function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline = false,
  editable = true,
}) {
  return (
    <View className="mb-4">
      {label ? <FieldLabel>{label}</FieldLabel> : null}

      <TextInput
        value={String(value ?? "")}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType || "default"}
        multiline={multiline}
        editable={editable}
        textAlignVertical={multiline ? "top" : "center"}
        className={`border border-gray-300 rounded-xl px-4 py-3 text-gray-900 bg-white ${
          multiline ? "min-h-[110px]" : "min-h-[50px]"
        } ${!editable ? "bg-gray-100" : ""}`}
      />
    </View>
  );
}

function SelectField({ label, value, placeholder, onPress }) {
  return (
    <View className="mb-4">
      {label ? <FieldLabel>{label}</FieldLabel> : null}

      <Pressable
        onPress={onPress}
        className="border border-gray-300 rounded-xl px-4 py-3 min-h-[50px] bg-white flex-row items-center justify-between"
      >
        <Text className={value ? "text-gray-900" : "text-gray-400"}>
          {value || placeholder || "Select"}
        </Text>

        <Ionicons name="chevron-down" size={19} color="#6B7280" />
      </Pressable>
    </View>
  );
}

function ActionButton({
  title,
  onPress,
  color = "bg-blue-600",
  disabled = false,
  loading = false,
  icon,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`${color} rounded-xl py-3.5 px-4 flex-row items-center justify-center ${
        disabled || loading ? "opacity-60" : ""
      }`}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={19} color="#FFFFFF" />
          ) : null}
          <Text className="text-white font-bold text-base ml-2">
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

// --------------------------------------------------
// Main component
// --------------------------------------------------

export default function CreateProduct({ onProductCreated }) {
  const initialForm = {
    type: "",
    category_id: "",
    title: "",
    author: "",
    description: "",
    price: "",
    currency: "",
    stock: "",
    discount: 0,
    charges: 5,

    company_type: "",
    brand_name: "",
    location: "",
    delivery_time: "",
    delivery_method: "",
    company_available: "",

    sale_type: "",
    downloadable: "",
    is_digital: false,
    delivery_price: "",
    category_slug: "",
    address: "",
    quantity: "1",
    total_price: "0.00",
  };

  const [form, setForm] = useState(initialForm);

  const countries = useMemo(() => countryList().getData(), []);

  const [step, setStep] = useState(1);

  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [side, setSide] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [pdf, setPdf] = useState(null);

  const [loading, setLoading] = useState(false);
  const [notify, setNotify] = useState({ message: "", type: "" });

  const [categories, setCategories] = useState([]);
  const [selectedParent, setSelectedParent] = useState(null);
  const [selectedChild, setSelectedChild] = useState(null);
  const [newParent, setNewParent] = useState("");
  const [newSubcategory, setNewSubcategory] = useState("");

  const [keyFeatures, setKeyFeatures] = useState([
    { key: "", value: "" },
  ]);

  const [specifications, setSpecifications] = useState([
    { key: "", value: "" },
  ]);

  const [selectState, setSelectState] = useState({
    visible: false,
    title: "",
    options: [],
    selectedValue: "",
    onSelect: null,
    searchable: false,
  });

  const notificationTimer = useRef(null);

  // --------------------------------------------------
  // Notification
  // --------------------------------------------------

  const showNotification = (message, type = "success") => {
    if (notificationTimer.current) {
      clearTimeout(notificationTimer.current);
    }

    setNotify({ message, type });

    notificationTimer.current = setTimeout(() => {
      setNotify({ message: "", type: "" });
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (notificationTimer.current) {
        clearTimeout(notificationTimer.current);
      }
    };
  }, []);

  // --------------------------------------------------
  // Price calculation
  // --------------------------------------------------

  useEffect(() => {
    const price = Number(form.price) || 0;

    // The original web form calculates using quantity.
    // Stock is kept separately as the available inventory.
    const quantity = Number(form.quantity) || 1;
    const discount = Number(form.discount) || 0;
    const chargePercent = Number(form.charges) || 0;

    const subtotal = price * quantity;
    const discountAmount = subtotal * (discount / 100);
    const afterDiscount = subtotal - discountAmount;
    const chargeAmount = afterDiscount * (chargePercent / 100);
    const total = afterDiscount + chargeAmount;

    setForm((previous) => ({
      ...previous,
      total_price: total.toFixed(2),
    }));
  }, [form.price, form.quantity, form.discount, form.charges]);

  // --------------------------------------------------
  // Categories
  // --------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchCategories = async () => {
      try {
        const response = await api.get("/api/categories");

        if (mounted) {
          setCategories(Array.isArray(response.data) ? response.data : []);
        }
      } catch (error) {
        console.error("Unable to fetch categories:", error);
        showNotification("Unable to load categories.", "error");
      }
    };

    fetchCategories();

    return () => {
      mounted = false;
    };
  }, []);

  const openSelect = ({
    title,
    options,
    selectedValue,
    onSelect,
    searchable = false,
  }) => {
    setSelectState({
      visible: true,
      title,
      options,
      selectedValue,
      onSelect,
      searchable,
    });
  };

  const closeSelect = () => {
    setSelectState((previous) => ({
      ...previous,
      visible: false,
    }));
  };

  const selectOption = (item) => {
    selectState.onSelect?.(item);
  };

  const selectParent = (parent) => {
    if (parent.value === "new") {
      setSelectedParent(null);
      setSelectedChild(null);
      setNewParent("");
      setNewSubcategory("");

      setForm((previous) => ({
        ...previous,
        category_id: "",
        category_slug: "",
      }));

      return;
    }

    setSelectedParent(parent);
    setSelectedChild(null);
    setNewParent("");
    setNewSubcategory("");

    setForm((previous) => ({
      ...previous,
      category_id: "",
      category_slug: parent.slug || "",
    }));
  };

  const selectChild = (child) => {
    if (child.value === "new") {
      setSelectedChild(null);
      setNewSubcategory("");

      setForm((previous) => ({
        ...previous,
        category_id: "",
      }));

      return;
    }

    setSelectedChild(child);

    setForm((previous) => ({
      ...previous,
      category_id: child.id,
      category_slug: child.slug || "",
    }));
  };

  const parentOptions = [
    ...categories.map((category) => ({
      ...category,
      label: category.name,
      value: category.id,
    })),
    { label: "+ Add New Parent", value: "new" },
  ];

  const childOptions = [
    ...(selectedParent?.children || []).map((child) => ({
      ...child,
      label: child.name,
      value: child.id,
    })),
    { label: "+ Add New Subcategory", value: "new" },
  ];

  const parentSlug = selectedParent?.slug || "";
  const slugSort = parentSlug;

  // --------------------------------------------------
  // Features and specifications
  // --------------------------------------------------

  const addField = (type) => {
    if (type === "features") {
      setKeyFeatures((previous) => [
        ...previous,
        { key: "", value: "" },
      ]);
    } else {
      setSpecifications((previous) => [
        ...previous,
        { key: "", value: "" },
      ]);
    }
  };

  const removeField = (index, type) => {
    if (type === "features") {
      setKeyFeatures((previous) =>
        previous.filter((_, i) => i !== index)
      );
    } else {
      setSpecifications((previous) =>
        previous.filter((_, i) => i !== index)
      );
    }
  };

  const updateField = (index, field, value, type) => {
    if (type === "features") {
      setKeyFeatures((previous) =>
        previous.map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        )
      );
    } else {
      setSpecifications((previous) =>
        previous.map((item, i) =>
          i === index ? { ...item, [field]: value } : item
        )
      );
    }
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

  const pickSingleImage = async (setter) => {
    const permitted = await requestImagePermission();
    if (!permitted) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      setter({
        uri: asset.uri,
        name: asset.fileName || `product-${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      });
    } catch (error) {
      console.error(error);
      showNotification("Unable to select image.", "error");
    }
  };

  const pickGalleryImages = async () => {
    const permitted = await requestImagePermission();
    if (!permitted) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        quality: 0.85,
        selectionLimit: 10,
      });

      if (result.canceled || !result.assets?.length) return;

      const selectedImages = result.assets.map((asset, index) => ({
        uri: asset.uri,
        name:
          asset.fileName ||
          `gallery-${Date.now()}-${index}.jpg`,
        type: asset.mimeType || "image/jpeg",
      }));

      setGallery((previous) => [...previous, ...selectedImages]);
    } catch (error) {
      console.error(error);
      showNotification("Unable to select gallery images.", "error");
    }
  };

  const removeImage = (index) => {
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

      setPdf({
        uri: asset.uri,
        name: asset.name || `book-${Date.now()}.pdf`,
        type: asset.mimeType || "application/pdf",
        size: asset.size || 0,
      });
    } catch (error) {
      console.error(error);
      showNotification("Unable to select PDF.", "error");
    }
  };

  // --------------------------------------------------
  // Form helpers
  // --------------------------------------------------

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const appendFile = (data, fieldName, file) => {
    if (!file?.uri) return;

    data.append(fieldName, {
      uri: file.uri,
      name: file.name || `${fieldName}.jpg`,
      type: file.type || "application/octet-stream",
    });
  };

  // --------------------------------------------------
  // Submit
  // --------------------------------------------------

  const submit = async () => {
    if (loading) return;

    if (!form.title.trim()) {
      showNotification("Please enter a product title.", "error");
      return;
    }

    if (!form.currency) {
      showNotification("Please select a currency.", "error");
      return;
    }

    if (!form.price || Number(form.price) <= 0) {
      showNotification("Please enter a valid product price.", "error");
      return;
    }

    if (!form.category_id && !newSubcategory.trim()) {
      showNotification("Please select or create a subcategory.", "error");
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();

      // Append ordinary form fields.
      Object.keys(form).forEach((key) => {
        const value = form[key];

        if (value !== null && value !== undefined) {
          data.append(
            key,
            typeof value === "boolean" ? (value ? "1" : "0") : String(value)
          );
        }
      });

      data.append("currency", String(form.currency));
      data.append("quantity", String(parseInt(form.quantity || "1", 10)));
      data.append("total_price", String(parseFloat(form.total_price || "0")));

      // Features.
      keyFeatures.forEach((item, index) => {
        if (item.key.trim() && item.value.trim()) {
          data.append(`key_features[${index}][key]`, item.key);
          data.append(`key_features[${index}][value]`, item.value);
        }
      });

      // Specifications.
      specifications.forEach((item, index) => {
        if (item.key.trim() && item.value.trim()) {
          data.append(`specifications[${index}][key]`, item.key);
          data.append(`specifications[${index}][value]`, item.value);
        }
      });

      // Product images.
      appendFile(data, "front_image", front);
      appendFile(data, "back_image", back);
      appendFile(data, "side_image", side);

      // New categories.
      if (newParent.trim()) {
        data.append("new_parent", newParent.trim());
      }

      if (newSubcategory.trim()) {
        data.append("new_subcategory", newSubcategory.trim());
      }

      if (selectedParent?.id) {
        data.append("parent_id", String(selectedParent.id));
      }

      if (selectedChild?.id) {
        data.append("category_id", String(selectedChild.id));
      }

      if (form.category_id) {
        data.append("category_id", String(form.category_id));
      }

      // PDF and digital product flag.
      if (pdf?.uri) {
        appendFile(data, "pdf_file", pdf);
      }

      data.append("is_digital", pdf && form.is_digital ? "1" : "0");

      // Gallery.
      gallery.forEach((image) => {
        appendFile(data, "images[]", image);
      });

      // Preserve the original Sanctum request flow.
      await api.get("/sanctum/csrf-cookie", {
        withCredentials: true,
      });

      await api.post("/api/products", data, {
        withCredentials: true,
        headers: {
          Accept: "application/json",
        },
      });

      showNotification("Product created successfully!", "success");

      setForm(initialForm);
      setFront(null);
      setBack(null);
      setSide(null);
      setGallery([]);
      setPdf(null);
      setSelectedParent(null);
      setSelectedChild(null);
      setNewParent("");
      setNewSubcategory("");
      setKeyFeatures([{ key: "", value: "" }]);
      setSpecifications([{ key: "", value: "" }]);
      setStep(1);

      onProductCreated?.();
    } catch (error) {
      console.error(
        "Create product error:",
        error?.response?.data || error
      );

      const message =
        error?.response?.data?.message ||
        "Error creating product!";

      showNotification(message, "error");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // Dynamic feature/specification section
  // --------------------------------------------------

  const renderDynamicFields = (type) => {
    const isFeatures = type === "features";
    const items = isFeatures ? keyFeatures : specifications;
    const heading = isFeatures ? "Key Features" : "Specifications";

    return (
      <View className="border border-gray-200 rounded-2xl p-4 mb-5">
        <Text className="text-lg font-bold text-gray-900 mb-4">
          {heading}
        </Text>

        {items.map((item, index) => (
          <View key={`${type}-${index}`} className="mb-4">
            <FormInput
              placeholder={isFeatures ? "Key (e.g Model)" : "Key (e.g SKU)"}
              value={item.key}
              onChangeText={(value) =>
                updateField(index, "key", value, type)
              }
            />

            <FormInput
              placeholder={isFeatures ? "Value (e.g LP Smart TV)" : "Value"}
              value={item.value}
              onChangeText={(value) =>
                updateField(index, "value", value, type)
              }
            />

            <Pressable
              onPress={() => removeField(index, type)}
              className="self-end bg-red-50 px-4 py-2 rounded-lg flex-row items-center"
            >
              <Ionicons name="trash-outline" size={17} color="#DC2626" />
              <Text className="text-red-600 font-semibold ml-2">Remove</Text>
            </Pressable>
          </View>
        ))}

        <Pressable
          onPress={() => addField(type)}
          className="bg-gray-900 rounded-xl py-3 flex-row justify-center items-center"
        >
          <Ionicons name="add-circle-outline" size={19} color="#FFFFFF" />
          <Text className="text-white font-semibold ml-2">
            Add More {heading}
          </Text>
        </Pressable>
      </View>
    );
  };

  // --------------------------------------------------
  // Screen
  // --------------------------------------------------

  return (
    <View className="flex-1 bg-gray-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, paddingBottom: 45 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="bg-white rounded-2xl border border-gray-200 p-4">
            <Text className="text-2xl font-bold text-gray-900 mb-2">
              Create New Product
            </Text>

            <Text className="text-gray-500 mb-5">
              Complete the product information below.
            </Text>

            {/* Step indicator */}
            <View className="flex-row items-center mb-6">
              <View
                className={`flex-1 h-2 rounded-full ${
                  step >= 1 ? "bg-blue-600" : "bg-gray-200"
                }`}
              />
              <View className="w-3" />
              <View
                className={`flex-1 h-2 rounded-full ${
                  step >= 2 ? "bg-blue-600" : "bg-gray-200"
                }`}
              />
            </View>

            {step === 1 && (
              <View>
                <Text className="text-lg font-bold text-gray-900 mb-4">
                  Product Information
                </Text>

                {/* Parent category */}
                <SelectField
                  label="Product Category"
                  value={
                    selectedParent?.name ||
                    (newParent ? "New parent category" : "")
                  }
                  placeholder="Select Category"
                  onPress={() =>
                    openSelect({
                      title: "Select Parent Category",
                      options: parentOptions,
                      selectedValue: selectedParent?.id || "",
                      onSelect: selectParent,
                    })
                  }
                />

                {!selectedParent && (
                  <FormInput
                    placeholder="Add new parent category (e.g Electronics)"
                    value={newParent}
                    onChangeText={setNewParent}
                  />
                )}

                {(selectedParent || newParent.trim()) && (
                  <>
                    <SelectField
                      label="Subcategory"
                      value={
                        selectedChild?.name ||
                        (newSubcategory ? "New subcategory" : "")
                      }
                      placeholder="Select Subcategory"
                      onPress={() =>
                        openSelect({
                          title: "Select Subcategory",
                          options: childOptions,
                          selectedValue: selectedChild?.id || "",
                          onSelect: selectChild,
                        })
                      }
                    />

                    {!selectedChild && (
                      <FormInput
                        placeholder="Add new subcategory (e.g Smart TV)"
                        value={newSubcategory}
                        onChangeText={setNewSubcategory}
                      />
                    )}
                  </>
                )}

                <FormInput
                  label="Product Title"
                  placeholder="Enter product title"
                  value={form.title}
                  onChangeText={(value) => updateForm("title", value)}
                />

                <FormInput
                  label="Stock"
                  placeholder="Available stock"
                  value={form.stock}
                  keyboardType="numeric"
                  onChangeText={(value) => updateForm("stock", value)}
                />

                <SelectField
                  label="Currency"
                  value={form.currency}
                  placeholder="Select Currency"
                  onPress={() =>
                    openSelect({
                      title: "Select Currency",
                      options: [
                        { label: "USD", value: "USD" },
                        { label: "EUR", value: "EUR" },
                        { label: "NGN", value: "NGN" },
                      ],
                      selectedValue: form.currency,
                      onSelect: (item) => updateForm("currency", item.value),
                    })
                  }
                />

                <FormInput
                  label="Price"
                  placeholder="Product price"
                  keyboardType="decimal-pad"
                  value={form.price}
                  onChangeText={(value) => updateForm("price", value)}
                />

                <FormInput
                  label="Quantity used for price calculation"
                  placeholder="1"
                  keyboardType="numeric"
                  value={form.quantity}
                  onChangeText={(value) => updateForm("quantity", value)}
                />

                <FormInput
                  label="Discount (%)"
                  placeholder="Discount percentage"
                  keyboardType="decimal-pad"
                  value={String(form.discount)}
                  onChangeText={(value) => updateForm("discount", value)}
                />

                <FormInput
                  label="Platform Charge (%)"
                  value={String(form.charges)}
                  editable={false}
                />

                <View className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-5">
                  <Text className="text-gray-600 text-sm">
                    Calculated Total
                  </Text>
                  <Text className="text-2xl font-bold text-blue-700 mt-1">
                    {form.currency || ""} {form.total_price}
                  </Text>
                </View>

                <FormInput
                  label="Product Description"
                  placeholder="Write product description"
                  value={form.description}
                  multiline
                  onChangeText={(value) =>
                    updateForm("description", value)
                  }
                />

                {/* Islamic content / books */}
                {slugSort === "islamic-content" && (
                  <View className="mb-5">
                    <FormInput
                      label="Author"
                      placeholder="Enter author name"
                      value={form.author}
                      onChangeText={(value) =>
                        updateForm("author", value)
                      }
                    />

                    <Text className="font-semibold text-gray-800 mb-2">
                      Upload PDF
                    </Text>

                    <Pressable
                      onPress={pickPdf}
                      className="border-2 border-dashed border-red-300 rounded-xl p-5 items-center"
                    >
                      <MaterialCommunityIcons
                        name="file-pdf-box"
                        size={42}
                        color="#DC2626"
                      />

                      <Text className="text-gray-800 font-semibold mt-2">
                        {pdf ? pdf.name : "Select PDF book"}
                      </Text>

                      <Text className="text-gray-500 text-sm mt-1">
                        Tap to browse your files
                      </Text>
                    </Pressable>

                    {pdf && (
                      <View className="flex-row justify-between items-center mt-3 bg-gray-50 p-3 rounded-lg">
                        <Text className="text-gray-600 flex-1">
                          {pdf.size
                            ? `${(pdf.size / 1024).toFixed(2)} KB`
                            : "PDF selected"}
                        </Text>

                        <Pressable onPress={() => setPdf(null)}>
                          <Ionicons
                            name="trash-outline"
                            size={21}
                            color="#DC2626"
                          />
                        </Pressable>
                      </View>
                    )}

                    {pdf && (
                      <Pressable
                        onPress={() =>
                          updateForm("is_digital", !form.is_digital)
                        }
                        className="flex-row items-center mt-4"
                      >
                        <Ionicons
                          name={
                            form.is_digital
                              ? "checkbox"
                              : "square-outline"
                          }
                          size={23}
                          color="#2563EB"
                        />
                        <Text className="text-gray-800 ml-2">
                          This is a digital downloadable product
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}

                {/* Front / back / side images */}
                <Text className="font-bold text-gray-900 mb-3">
                  Product Images
                </Text>

                {[
                  {
                    label: "Front Image",
                    file: front,
                    setter: setFront,
                  },
                  {
                    label: "Back Image",
                    file: back,
                    setter: setBack,
                  },
                  {
                    label: "Side Image",
                    file: side,
                    setter: setSide,
                  },
                ].map((item) => (
                  <View key={item.label} className="mb-4">
                    <Text className="font-semibold text-gray-700 mb-2">
                      {item.label}
                    </Text>

                    <Pressable
                      onPress={() => pickSingleImage(item.setter)}
                      className="border-2 border-dashed border-blue-300 rounded-xl p-3 items-center"
                    >
                      {item.file?.uri ? (
                        <Image
                          source={{ uri: item.file.uri }}
                          className="w-full h-40 rounded-lg"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="items-center py-5">
                          <Ionicons
                            name="cloud-upload-outline"
                            size={34}
                            color="#2563EB"
                          />
                          <Text className="text-blue-700 font-semibold mt-2">
                            Upload {item.label}
                          </Text>
                        </View>
                      )}
                    </Pressable>

                    {item.file && (
                      <Pressable
                        onPress={() => item.setter(null)}
                        className="self-end mt-2"
                      >
                        <Text className="text-red-600 font-semibold">
                          Remove image
                        </Text>
                      </Pressable>
                    )}
                  </View>
                ))}

                {/* Gallery */}
                <View className="mt-2 mb-5">
                  <Text className="font-bold text-gray-900 mb-3">
                    Product Gallery
                  </Text>

                  <Pressable
                    onPress={pickGalleryImages}
                    className="border-2 border-dashed border-gray-300 rounded-xl p-6 items-center"
                  >
                    <Ionicons
                      name="images-outline"
                      size={35}
                      color="#2563EB"
                    />
                    <Text className="text-gray-700 font-semibold mt-2">
                      Select Gallery Images
                    </Text>
                    <Text className="text-gray-500 text-sm mt-1">
                      You can select multiple images
                    </Text>
                  </Pressable>

                  {gallery.length > 0 && (
                    <View className="flex-row flex-wrap mt-3">
                      {gallery.map((item, index) => (
                        <View
                          key={`${item.uri}-${index}`}
                          className="w-[31%] aspect-square mr-[2%] mb-3 relative"
                        >
                          <Image
                            source={{ uri: item.uri }}
                            className="w-full h-full rounded-xl"
                            resizeMode="cover"
                          />

                          <Pressable
                            onPress={() => removeImage(index)}
                            className="absolute top-1 right-1 bg-red-600 rounded-full p-1.5"
                          >
                            <Ionicons
                              name="close"
                              size={15}
                              color="#FFFFFF"
                            />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                <ActionButton
                  title="Next"
                  onPress={() => {
                    if (!selectedParent && !newParent.trim()) {
                      showNotification(
                        "Please select or enter a parent category.",
                        "error"
                      );
                      return;
                    }

                    if (!selectedChild && !newSubcategory.trim()) {
                      showNotification(
                        "Please select or enter a subcategory.",
                        "error"
                      );
                      return;
                    }

                    setStep(2);
                  }}
                  icon="arrow-forward"
                />
              </View>
            )}

            {/* --------------------------------------------------
                STEP 2
            -------------------------------------------------- */}

            {step === 2 && (
              <View>
                <Text className="text-lg font-bold text-gray-900 mb-4">
                  Company / Delivery Information
                </Text>

                <FormInput
                  label="Brand Name"
                  placeholder="Enter brand name"
                  value={form.brand_name}
                  onChangeText={(value) =>
                    updateForm("brand_name", value)
                  }
                />

                <SelectField
                  label="Location / Country"
                  value={form.location}
                  placeholder="Select Location"
                  onPress={() =>
                    openSelect({
                      title: "Select Country",
                      options: countries,
                      selectedValue:
                        countries.find(
                          (item) => item.label === form.location
                        )?.value || "",
                      searchable: true,
                      onSelect: (item) =>
                        updateForm("location", item.label),
                    })
                  }
                />

                <FormInput
                  label="Full Address"
                  placeholder="Enter your full address"
                  value={form.address}
                  onChangeText={(value) => updateForm("address", value)}
                />

                <SelectField
                  label="Product Availability"
                  value={
                    form.company_available === "available"
                      ? "Available"
                      : form.company_available === "out_of_stock"
                      ? "Out of Stock"
                      : ""
                  }
                  placeholder="Select Availability"
                  onPress={() =>
                    openSelect({
                      title: "Product Availability",
                      options: [
                        { label: "Available", value: "available" },
                        {
                          label: "Out of Stock",
                          value: "out_of_stock",
                        },
                      ],
                      selectedValue: form.company_available,
                      onSelect: (item) =>
                        updateForm("company_available", item.value),
                    })
                  }
                />

                {/* Electronics */}
                {slugSort === "electronic" && (
                  <>
                    <SelectField
                      label="Company Type"
                      value={form.company_type}
                      placeholder="Select Company Type"
                      onPress={() =>
                        openSelect({
                          title: "Company Type",
                          options: [
                            {
                              label: "Manufacturer",
                              value: "manufacturer",
                            },
                            {
                              label: "Reseller",
                              value: "reseller",
                            },
                          ],
                          selectedValue: form.company_type,
                          onSelect: (item) =>
                            updateForm("company_type", item.value),
                        })
                      }
                    />

                    <FormInput
                      label="Delivery Method"
                      placeholder="Shipping, Courier, or Pickup Station"
                      value={form.delivery_method}
                      onChangeText={(value) =>
                        updateForm("delivery_method", value)
                      }
                    />

                    {renderDynamicFields("features")}
                    {renderDynamicFields("specs")}
                  </>
                )}

                {/* Clothes / shoes / other non-book categories */}
                {slugSort !== "electronic" &&
                  slugSort !== "islamic-content" && (
                    <>
                      <SelectField
                        label="Company Type"
                        value={form.company_type}
                        placeholder="Select Company Type"
                        onPress={() =>
                          openSelect({
                            title: "Company Type",
                            options: [
                              {
                                label: "Manufacturer",
                                value: "manufacturer",
                              },
                              {
                                label: "Reseller",
                                value: "reseller",
                              },
                            ],
                            selectedValue: form.company_type,
                            onSelect: (item) =>
                              updateForm("company_type", item.value),
                          })
                        }
                      />

                      <FormInput
                        label="Delivery Method"
                        placeholder="Shipping, Courier, or Pickup Station"
                        value={form.delivery_method}
                        onChangeText={(value) =>
                          updateForm("delivery_method", value)
                        }
                      />

                      {renderDynamicFields("specs")}
                    </>
                  )}

                {/* Islamic books */}
                {slugSort === "islamic-content" && (
                  <>
                    <SelectField
                      label="Sales Type"
                      value={
                        form.sale_type === "online"
                          ? "Online Download"
                          : form.sale_type === "physical"
                          ? "Physical Book"
                          : ""
                      }
                      placeholder="Select Sales Type"
                      onPress={() =>
                        openSelect({
                          title: "Sales Type",
                          options: [
                            {
                              label: "Online Download",
                              value: "online",
                            },
                            {
                              label: "Physical Book",
                              value: "physical",
                            },
                          ],
                          selectedValue: form.sale_type,
                          onSelect: (item) => {
                            setForm((previous) => ({
                              ...previous,
                              sale_type: item.value,
                              delivery_method:
                                item.value === "online" &&
                                previous.downloadable === "yes"
                                  ? "Downloadable Book"
                                  : previous.delivery_method,
                            }));
                          },
                        })
                      }
                    />

                    <SelectField
                      label="Downloadable"
                      value={
                        form.downloadable === "yes"
                          ? "Yes"
                          : form.downloadable === "no"
                          ? "No"
                          : ""
                      }
                      placeholder="Is this book downloadable?"
                      onPress={() =>
                        openSelect({
                          title: "Downloadable",
                          options: [
                            { label: "Yes", value: "yes" },
                            { label: "No", value: "no" },
                          ],
                          selectedValue: form.downloadable,
                          onSelect: (item) => {
                            setForm((previous) => ({
                              ...previous,
                              downloadable: item.value,
                              ...(item.value === "yes"
                                ? { delivery_method: "" }
                                : {}),
                            }));
                          },
                        })
                      }
                    />

                    {form.downloadable !== "yes" && (
                      <FormInput
                        label="Delivery Method"
                        placeholder="Shipping, Courier, or Pickup Station"
                        value={form.delivery_method}
                        onChangeText={(value) =>
                          updateForm("delivery_method", value)
                        }
                      />
                    )}

                    {renderDynamicFields("specs")}
                  </>
                )}

                {/* Navigation */}
                <View className="flex-row mt-3">
                  <View className="flex-1 mr-2">
                    <ActionButton
                      title="Back"
                      color="bg-gray-500"
                      onPress={() => setStep(1)}
                      icon="arrow-back"
                    />
                  </View>

                  <View className="flex-1 ml-2">
                    <ActionButton
                      title="Create Product"
                      color="bg-green-600"
                      onPress={submit}
                      loading={loading}
                      disabled={loading}
                      icon="checkmark-circle-outline"
                    />
                  </View>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Searchable selection modal */}
      <SelectModal
        visible={selectState.visible}
        title={selectState.title}
        options={selectState.options}
        selectedValue={selectState.selectedValue}
        searchable={selectState.searchable}
        onSelect={selectOption}
        onClose={closeSelect}
      />

      {/* Notification */}
      {notify.message ? (
        <View
          className={`absolute top-12 left-4 right-4 rounded-xl p-4 flex-row items-center shadow-lg ${
            notify.type === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          <Ionicons
            name={
              notify.type === "error"
                ? "alert-circle"
                : "checkmark-circle"
            }
            size={22}
            color="#FFFFFF"
          />

          <Text className="text-white font-semibold ml-3 flex-1">
            {notify.message}
          </Text>

          <Pressable onPress={() => setNotify({ message: "", type: "" })}>
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
