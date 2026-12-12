
import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Building2,
  ChevronDown,
  Compass,
  MapPin,
  Search,
  Upload,
  Users,
  X,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";
import Toast from "react-native-toast-message";
import countryList from "react-select-country-list";


export default function JobCreatorForm({
  onSubmit,
  loading,
}) {
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState("");

  const [companyName, setCompanyName] = useState("");
  const [companyType, setCompanyType] = useState("");
  const [organisationSize, setOrganisationSize] = useState("");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");

  const [showCountries, setShowCountries] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [showSizes, setShowSizes] = useState(false);

  const countries = countryList
    .map((country) => ({
      label: country[0],
      value: country[1],
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const filteredCountries = useMemo(() => {
    const query = countrySearch.toLowerCase().trim();

    if (!query) return countries;

    return countries.filter((country) =>
      country.toLowerCase().includes(query)
    );
  }, [countries, countrySearch]);

  const organisationSizes = [
    "1 - 5",
    "6 - 20",
    "21 - 50",
    "51 - 100",
    "101 - 500",
    "500+",
  ];

  const handleLogo = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Toast.show({
          type: "error",
          text1: "Permission required",
          text2: "Allow photo library access to select a logo.",
        });
        return;
      }

      const result =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.85,
        });

      if (result.canceled || !result.assets?.length) return;

      const asset = result.assets[0];

      const file = {
        uri: asset.uri,
        name:
          asset.fileName ||
          `company-logo-${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      };

      setLogo(file);
      setPreview(asset.uri);
    } catch (error) {
      console.error("Logo picker error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to select company logo.",
      });
    }
  };

  const submit = () => {
    if (!companyName.trim()) {
      Toast.show({
        type: "error",
        text1: "Company name is required.",
      });
      return;
    }

    if (!companyType) {
      Toast.show({
        type: "error",
        text1: "Please select a company type.",
      });
      return;
    }

    if (
      companyType === "organisation" &&
      !organisationSize
    ) {
      Toast.show({
        type: "error",
        text1: "Please select the number of employees.",
      });
      return;
    }

    if (!location) {
      Toast.show({
        type: "error",
        text1: "Please select your company location.",
      });
      return;
    }

    if (!address.trim()) {
      Toast.show({
        type: "error",
        text1: "Company address is required.",
      });
      return;
    }

    const formData = new FormData();

    formData.append("type", "creator");
    formData.append("company_name", companyName.trim());
    formData.append("company_type", companyType);
    formData.append("organisation_size", organisationSize);
    formData.append("company_location", location);
    formData.append("company_address", address.trim());

    if (logo) {
      formData.append("company_logo", logo);
    }

    onSubmit(formData);
  };

  return (
    <View className="bg-white dark:bg-gray-950">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-7">
          <Text className="text-center text-sm text-gray-600 dark:text-gray-300">
            Tell applicants about your company.
          </Text>

          {/* COMPANY LOGO */}
          <View>
            <Text className="font-semibold text-gray-900 dark:text-white">
              Company Logo
            </Text>

            <Pressable
              onPress={handleLogo}
              className="mt-3 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-8 items-center justify-center"
            >
              {preview ? (
                <View className="items-center">
                  <Image
                    source={{ uri: preview }}
                    className="w-32 h-32 rounded-full"
                    resizeMode="cover"
                  />

                  <Text className="text-blue-600 font-semibold mt-3">
                    Change logo
                  </Text>
                </View>
              ) : (
                <>
                  <Upload size={45} color="#2563eb" />

                  <Text className="mt-4 text-gray-700 dark:text-gray-300">
                    Tap to upload logo
                  </Text>

                  <Text className="text-xs text-gray-400 mt-1">
                    Select a square company image
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          {/* COMPANY NAME */}
          <View>
            <Text className="font-semibold text-gray-900 dark:text-white">
              Company Name
            </Text>

            <View className="flex-row items-center border border-gray-300 dark:border-gray-700 rounded-xl mt-2 px-4">
              <Building2 size={20} color="#9ca3af" />

              <TextInput
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="OpenAI"
                placeholderTextColor="#9ca3af"
                className="flex-1 py-3 px-3 text-gray-900 dark:text-white"
              />
            </View>
          </View>

          {/* COMPANY TYPE */}
          <View>
            <Text className="font-semibold text-gray-900 dark:text-white">
              Company Type
            </Text>

            <View className="flex-row gap-3 mt-3">
              <Pressable
                onPress={() => {
                  setCompanyType("individual");
                  setOrganisationSize("");
                }}
                className={`flex-1 border rounded-xl p-4 ${
                  companyType === "individual"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              >
                <Text className="font-bold text-gray-900 dark:text-white">
                  Individual
                </Text>

                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-5">
                  Freelancers and private employers.
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setCompanyType("organisation")}
                className={`flex-1 border rounded-xl p-4 ${
                  companyType === "organisation"
                    ? "border-blue-600 bg-blue-50 dark:bg-blue-950"
                    : "border-gray-300 dark:border-gray-700"
                }`}
              >
                <Text className="font-bold text-gray-900 dark:text-white">
                  Organisation
                </Text>

                <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-5">
                  Registered businesses and companies.
                </Text>
              </Pressable>
            </View>
          </View>

          {/* ORGANISATION SIZE */}
          {companyType === "organisation" && (
            <View>
              <Text className="font-semibold text-gray-900 dark:text-white">
                Number of Employees
              </Text>

              <Pressable
                onPress={() => setShowSizes(true)}
                className="flex-row items-center justify-between border border-gray-300 dark:border-gray-700 rounded-xl mt-2 px-4 py-4"
              >
                <View className="flex-row items-center gap-3">
                  <Users size={20} color="#9ca3af" />

                  <Text
                    className={
                      organisationSize
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-400"
                    }
                  >
                    {organisationSize || "Select"}
                  </Text>
                </View>

                <ChevronDown size={19} color="#9ca3af" />
              </Pressable>
            </View>
          )}

          {/* COMPANY LOCATION */}
          <View>
            <Text className="font-semibold text-gray-900 dark:text-white">
              Company Location
            </Text>

            <Pressable
              onPress={() => setShowCountries(true)}
              className="flex-row items-center justify-between border border-gray-300 dark:border-gray-700 rounded-xl mt-2 px-4 py-4"
            >
              <View className="flex-row items-center gap-3 flex-1">
                <MapPin size={20} color="#9ca3af" />

                <Text
                  className={`flex-1 ${
                    location
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-400"
                  }`}
                >
                  {location || "Select Location"}
                </Text>
              </View>

              <ChevronDown size={19} color="#9ca3af" />
            </Pressable>
          </View>

          {/* COMPANY ADDRESS */}
          <View>
            <Text className="font-semibold text-gray-900 dark:text-white">
              Company Address
            </Text>

            <View className="flex-row items-center border border-gray-300 dark:border-gray-700 rounded-xl mt-2 px-4">
              <Compass size={20} color="#9ca3af" />

              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Lagos, Nigeria"
                placeholderTextColor="#9ca3af"
                className="flex-1 py-3 px-3 text-gray-900 dark:text-white"
              />
            </View>
          </View>

          {/* SUBMIT */}
          <Pressable
            onPress={submit}
            disabled={loading}
            className={`flex-row items-center justify-center gap-2 bg-blue-600 py-4 px-8 rounded-xl ${
              loading ? "opacity-60" : ""
            }`}
          >
            {loading && (
              <ActivityIndicator size="small" color="#ffffff" />
            )}

            <Text className="text-white font-bold">
              {loading ? "Submitting..." : "Submit Profile"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* COUNTRY PICKER */}
      <Modal
        visible={showCountries}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCountries(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white dark:bg-gray-900 rounded-t-3xl h-[80%] p-5">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-lg font-bold text-gray-900 dark:text-white">
                Select Company Location
              </Text>

              <Pressable onPress={() => setShowCountries(false)}>
                <X size={24} color="#9ca3af" />
              </Pressable>
            </View>

            <View className="flex-row items-center border border-gray-300 dark:border-gray-700 rounded-xl px-3 mb-4">
              <Search size={19} color="#9ca3af" />

              <TextInput
                value={countrySearch}
                onChangeText={setCountrySearch}
                placeholder="Search countries..."
                placeholderTextColor="#9ca3af"
                className="flex-1 py-3 px-3 text-gray-900 dark:text-white"
              />
            </View>

            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    setLocation(item);
                    setShowCountries(false);
                    setCountrySearch("");
                  }}
                  className={`py-4 border-b border-gray-100 dark:border-gray-800 ${
                    location === item ? "bg-blue-50 dark:bg-blue-950" : ""
                  }`}
                >
                  <Text
                    className={`text-base ${
                      location === item
                        ? "text-blue-600 font-bold"
                        : "text-gray-800 dark:text-gray-200"
                    }`}
                  >
                    {item}
                  </Text>
                </Pressable>
              )}
              ListEmptyComponent={
                <Text className="text-center text-gray-500 py-8">
                  No countries found.
                </Text>
              }
            />
          </View>
        </View>
      </Modal>

      {/* ORGANISATION SIZE PICKER */}
      <Modal
        visible={showSizes}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSizes(false)}
      >
        <Pressable
          onPress={() => setShowSizes(false)}
          className="flex-1 bg-black/50 justify-center px-6"
        >
          <Pressable className="bg-white dark:bg-gray-900 rounded-2xl p-5">
            <Text className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Number of Employees
            </Text>

            {organisationSizes.map((size) => (
              <Pressable
                key={size}
                onPress={() => {
                  setOrganisationSize(size);
                  setShowSizes(false);
                }}
                className="py-4 border-b border-gray-100 dark:border-gray-800"
              >
                <Text
                  className={`text-base ${
                    organisationSize === size
                      ? "text-blue-600 font-bold"
                      : "text-gray-800 dark:text-gray-200"
                  }`}
                >
                  {size}
                </Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
