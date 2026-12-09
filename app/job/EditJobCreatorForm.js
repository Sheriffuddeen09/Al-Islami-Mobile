
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";

import * as ImagePicker from "expo-image-picker";

import {
  Upload,
  ChevronDown,
  Search,
  X,
  Check,
  Building2,
  MapPin,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import countryList from "react-native-country-picker-modal/lib/countryCodes";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

const organisationSizes = [
  "1 - 5",
  "6 - 20",
  "21 - 50",
  "51 - 100",
  "101 - 500",
  "500+",
];

const countries = countryList
  .map((country) => ({
    label: country[0],
    value: country[1],
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

export default function EditJobCreatorForm({
  profile,
  loading,
  onSubmit,
  buttonText,
}) {
  const [companyName, setCompanyName] = useState("");
  const [companyType, setCompanyType] = useState("");
  const [organisationSize, setOrganisationSize] = useState("");
  const [companyLocation, setCompanyLocation] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");

  const [companyLogo, setCompanyLogo] = useState(null);
  const [oldLogo, setOldLogo] = useState("");

  const [countryModal, setCountryModal] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  const [companyTypeModal, setCompanyTypeModal] = useState(false);
  const [sizeModal, setSizeModal] = useState(false);

  useEffect(() => {
    if (!profile) return;

    setOldLogo(profile.company_logo || "");
    setCompanyName(profile.company_name || "");
    setCompanyType(profile.company_type || "");
    setOrganisationSize(profile.organisation_size || "");
    setCompanyLocation(profile.company_location || "");
    setCompanyAddress(profile.company_address || "");
    setCompanyLogo(null);
  }, [profile]);

  const filteredCountries = countries.filter((country) =>
    country.label.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const handleLogoPick = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Gallery permission required",
          text2: "Allow access to choose your company logo.",
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      const extension =
        asset.uri.split(".").pop()?.toLowerCase() || "jpg";

      const mimeType =
        extension === "png"
          ? "image/png"
          : extension === "webp"
          ? "image/webp"
          : "image/jpeg";

      if (!["jpg", "jpeg", "png", "webp"].includes(extension)) {
        Toast.show({
          type: "error",
          text1: "Invalid image",
          text2: "Please select a JPG, PNG, or WEBP image.",
        });
        return;
      }

      setCompanyLogo({
        uri: asset.uri,
        name: asset.fileName || `company-logo.${extension}`,
        type: asset.mimeType || mimeType,
      });
    } catch (error) {
      console.error("Logo picker error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to select logo",
      });
    }
  };

  const handleSubmit = () => {
    if (!companyName.trim()) {
      Toast.show({
        type: "error",
        text1: "Company name is required",
      });
      return;
    }

    if (!companyType) {
      Toast.show({
        type: "error",
        text1: "Select a company type",
      });
      return;
    }

    if (companyType === "organisation" && !organisationSize) {
      Toast.show({
        type: "error",
        text1: "Select organisation size",
      });
      return;
    }

    if (!companyLocation) {
      Toast.show({
        type: "error",
        text1: "Select company location",
      });
      return;
    }

    const formData = new FormData();

    formData.append("type", "creator");
    formData.append("company_name", companyName || "");
    formData.append("company_type", companyType || "");
    formData.append("organisation_size", organisationSize || "");
    formData.append("company_location", companyLocation || "");
    formData.append("company_address", companyAddress || "");

    if (companyLogo?.uri) {
      formData.append("company_logo", {
        uri: companyLogo.uri,
        name: companyLogo.name,
        type: companyLogo.type,
      });
    }

    onSubmit(formData);
  };

  const SelectField = ({
    label,
    value,
    placeholder,
    onPress,
    icon: Icon,
  }) => (
    <View className="mb-5">
      <Text className="font-semibold text-gray-800 mb-2">
        {label}
      </Text>

      <Pressable
        onPress={onPress}
        className="border border-gray-300 rounded-xl px-4 py-4 flex-row items-center justify-between bg-white"
      >
        <View className="flex-row items-center flex-1">
          {Icon && (
            <Icon size={19} color="#6b7280" />
          )}

          <Text
            className={`ml-3 flex-1 ${
              value ? "text-gray-900" : "text-gray-400"
            }`}
          >
            {value || placeholder}
          </Text>
        </View>

        <ChevronDown size={19} color="#6b7280" />
      </Pressable>
    </View>
  );

  const PickerModal = ({
    visible,
    onClose,
    title,
    children,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          className="flex-1"
          onPress={onClose}
        />

        <View className="bg-white rounded-t-3xl max-h-[75%] p-5">
          <View className="flex-row items-center justify-between mb-5">
            <Text className="text-lg font-bold text-gray-900">
              {title}
            </Text>

            <Pressable onPress={onClose} className="p-2">
              <X size={22} color="#374151" />
            </Pressable>
          </View>

          {children}
        </View>
      </View>
    </Modal>
  );

  const logoUri = companyLogo?.uri
    ? companyLogo.uri
    : oldLogo
    ? oldLogo.startsWith("http")
      ? oldLogo
      : `${API_URL}/storage/${oldLogo}`
    : null;

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 25 }}
      >
        {/* COMPANY NAME */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Company Name
          </Text>

          <TextInput
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="Enter Company Name"
            placeholderTextColor="#9ca3af"
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* COMPANY TYPE */}
        <SelectField
          label="Company Type"
          value={
            companyType === "individual"
              ? "Individual"
              : companyType === "organisation"
              ? "Organisation"
              : ""
          }
          placeholder="Select Company Type"
          icon={Building2}
          onPress={() => setCompanyTypeModal(true)}
        />

        {/* ORGANISATION SIZE */}
        {companyType === "organisation" && (
          <SelectField
            label="Organisation Size"
            value={organisationSize}
            placeholder="Select Size"
            onPress={() => setSizeModal(true)}
          />
        )}

        {/* COUNTRY */}
        <SelectField
          label="Company Location"
          value={companyLocation}
          placeholder="Select Company Location"
          icon={MapPin}
          onPress={() => {
            setCountrySearch("");
            setCountryModal(true);
          }}
        />

        {/* ADDRESS */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Company Address
          </Text>

          <TextInput
            value={companyAddress}
            onChangeText={setCompanyAddress}
            placeholder="Enter Company Address"
            placeholderTextColor="#9ca3af"
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* COMPANY LOGO */}
        <View className="mb-6">
          <Text className="font-semibold text-gray-800 mb-3">
            Upload Company Logo
          </Text>

          <Pressable
            onPress={handleLogoPick}
            className="border-2 border-dashed border-gray-300 rounded-2xl p-5 flex-row items-center justify-between"
          >
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-gray-800 text-sm">
                {companyLogo
                  ? companyLogo.name
                  : oldLogo
                  ? "Current Logo Uploaded"
                  : "Choose Company Logo"}
              </Text>

              <Text className="text-gray-500 text-sm mt-1">
                JPG, PNG or WEBP files only.
              </Text>

              {logoUri && (
                <Image
                  source={{ uri: logoUri }}
                  className="w-24 h-24 rounded-xl mt-3 border border-gray-200"
                  resizeMode="cover"
                />
              )}
            </View>

            <Upload size={28} color="#2563eb" />
          </Pressable>
        </View>

        {/* SUBMIT */}
        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          className={`w-full bg-blue-600 py-4 rounded-xl items-center justify-center ${
            loading ? "opacity-50" : ""
          }`}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white font-bold text-base">
              {buttonText}
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* COMPANY TYPE PICKER */}
      <PickerModal
        visible={companyTypeModal}
        onClose={() => setCompanyTypeModal(false)}
        title="Select Company Type"
      >
        {[
          { label: "Individual", value: "individual" },
          { label: "Organisation", value: "organisation" },
        ].map((item) => (
          <Pressable
            key={item.value}
            onPress={() => {
              setCompanyType(item.value);

              if (item.value === "individual") {
                setOrganisationSize("");
              }

              setCompanyTypeModal(false);
            }}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
          >
            <Text className="text-gray-800">
              {item.label}
            </Text>

            {companyType === item.value && (
              <Check size={20} color="#2563eb" />
            )}
          </Pressable>
        ))}
      </PickerModal>

      {/* ORGANISATION SIZE PICKER */}
      <PickerModal
        visible={sizeModal}
        onClose={() => setSizeModal(false)}
        title="Organisation Size"
      >
        {organisationSizes.map((size) => (
          <Pressable
            key={size}
            onPress={() => {
              setOrganisationSize(size);
              setSizeModal(false);
            }}
            className="flex-row items-center justify-between py-4 border-b border-gray-100"
          >
            <Text className="text-gray-800">
              {size}
            </Text>

            {organisationSize === size && (
              <Check size={20} color="#2563eb" />
            )}
          </Pressable>
        ))}
      </PickerModal>

      {/* COUNTRY PICKER */}
      <PickerModal
        visible={countryModal}
        onClose={() => setCountryModal(false)}
        title="Select Company Location"
      >
        <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-4">
          <Search size={19} color="#6b7280" />

          <TextInput
            value={countrySearch}
            onChangeText={setCountrySearch}
            placeholder="Search countries..."
            placeholderTextColor="#9ca3af"
            className="flex-1 p-3 text-gray-900"
          />
        </View>

        <FlatList
          data={filteredCountries}
          keyExtractor={(item) => item.value}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                setCompanyLocation(item.label);
                setCountryModal(false);
              }}
              className="flex-row items-center justify-between py-4 border-b border-gray-100"
            >
              <Text className="text-gray-800">
                {item.label}
              </Text>

              {companyLocation === item.label && (
                <Check size={20} color="#2563eb" />
              )}
            </Pressable>
          )}
          ListEmptyComponent={
            <Text className="text-center text-gray-500 py-6">
              No countries found.
            </Text>
          }
        />
      </PickerModal>
    </View>
  );
}
