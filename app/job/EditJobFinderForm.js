
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
  Linking,
} from "react-native";

import * as DocumentPicker from "expo-document-picker";

import {
  MapPin,
  User,
  Award,
  FileText,
  Upload,
  ChevronDown,
  Search,
  X,
  Check,
  Plus,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../Api/axios";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

const countries = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola",
  "Argentina", "Australia", "Austria", "Bahrain", "Bangladesh",
  "Belgium", "Benin", "Botswana", "Brazil", "Cameroon",
  "Canada", "China", "Colombia", "Denmark", "Egypt",
  "Ethiopia", "Finland", "France", "Germany", "Ghana",
  "India", "Indonesia", "Ireland", "Italy", "Japan",
  "Kenya", "Malaysia", "Mexico", "Morocco", "Netherlands",
  "New Zealand", "Niger", "Nigeria", "Norway", "Pakistan",
  "Philippines", "Poland", "Portugal", "Qatar", "Rwanda",
  "Saudi Arabia", "Senegal", "Singapore", "South Africa",
  "South Korea", "Spain", "Sri Lanka", "Sweden", "Switzerland",
  "Tanzania", "Turkey", "Uganda", "Ukraine",
  "United Arab Emirates", "United Kingdom",
  "United States", "Vietnam", "Zambia", "Zimbabwe",
];

export default function EditJobFinderForm({
  profile,
  loading,
  onSubmit,
  buttonText,
}) {
  const [fullName, setFullName] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [certification, setCertification] = useState("");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");

  const [skills, setSkills] = useState([]);
  const [skill, setSkill] = useState("");

  const [cv, setCv] = useState(null);
  const [oldCv, setOldCv] = useState("");

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [jobCategoryId, setJobCategoryId] = useState("");

  const [countryModal, setCountryModal] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  const [categoryModal, setCategoryModal] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  useEffect(() => {
    if (!profile) return;

    setOldCv(profile.cv || "");
    setJobCategoryId(
      profile.job_category_id
        ? String(profile.job_category_id)
        : ""
    );

    setFullName(profile.full_name || "");
    setQualifications(profile.qualifications || "");
    setPortfolio(profile.portfolio || "");
    setCertification(profile.certification || "");
    setLocation(profile.location || "");
    setAddress(profile.address || "");

    setSkills(
      Array.isArray(profile.skills)
        ? profile.skills
        : []
    );

    setCv(null);
  }, [profile]);

  useEffect(() => {
    let cancelled = false;

    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);

        const res = await api.get("/api/job-categories");

        if (!cancelled) {
          const data = res.data;

          setCategories(
            Array.isArray(data)
              ? data
              : data.categories || []
          );
        }
      } catch (error) {
        console.error("Failed to load job categories:", error);

        if (!cancelled) {
          Toast.show({
            type: "error",
            text1: "Unable to load job categories",
          });
        }
      } finally {
        if (!cancelled) {
          setLoadingCategories(false);
        }
      }
    };

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  const addSkill = () => {
    const trimmedSkill = skill.trim();

    if (!trimmedSkill) return;

    const alreadyExists = skills.some(
      (item) =>
        item.toLowerCase() === trimmedSkill.toLowerCase()
    );

    if (alreadyExists) {
      Toast.show({
        type: "info",
        text1: "Skill already added",
      });
      return;
    }

    setSkills((prev) => [...prev, trimmedSkill]);
    setSkill("");
  };

  const removeSkill = (index) => {
    setSkills((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  const handleCV = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          "application/pdf",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets?.length) return;

      const file = result.assets[0];

      const extension =
        file.name?.split(".").pop()?.toLowerCase();

      if (!["pdf", "doc", "docx"].includes(extension)) {
        Toast.show({
          type: "error",
          text1: "Invalid CV file",
          text2: "Select a PDF, DOC, or DOCX file.",
        });
        return;
      }

      setCv({
        uri: file.uri,
        name: file.name,
        type:
          file.mimeType ||
          (extension === "pdf"
            ? "application/pdf"
            : extension === "doc"
            ? "application/msword"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
      });
    } catch (error) {
      console.error("CV picker error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to select CV",
      });
    }
  };

  const handleSubmit = () => {
    if (!fullName.trim()) {
      Toast.show({
        type: "error",
        text1: "Full name is required",
      });
      return;
    }

    if (!jobCategoryId) {
      Toast.show({
        type: "error",
        text1: "Please select a job category",
      });
      return;
    }

    if (!location) {
      Toast.show({
        type: "error",
        text1: "Please select your location",
      });
      return;
    }

    const formData = new FormData();

    formData.append("type", "finder");
    formData.append("full_name", fullName || "");
    formData.append("job_category_id", jobCategoryId || "");
    formData.append("qualifications", qualifications || "");
    formData.append("portfolio", portfolio || "");
    formData.append("certification", certification || "");
    formData.append("location", location || "");
    formData.append("address", address || "");

    skills.forEach((item) => {
      formData.append("skills[]", item);
    });

    if (cv?.uri) {
      formData.append("cv", {
        uri: cv.uri,
        name: cv.name,
        type: cv.type,
      });
    }

    onSubmit(formData);
  };

  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const filteredCategories = categories.filter((category) =>
    category.name
      ?.toLowerCase()
      .includes(categorySearch.toLowerCase())
  );

  const SelectField = ({
    label,
    value,
    placeholder,
    icon: Icon,
    onPress,
    loading: isLoading,
  }) => (
    <View className="mb-5">
      <Text className="font-semibold text-gray-800 mb-2">
        {label}
      </Text>

      <Pressable
        onPress={onPress}
        disabled={isLoading}
        className="flex-row items-center justify-between border border-gray-300 rounded-xl p-4 bg-white"
      >
        <View className="flex-row items-center flex-1">
          {Icon && <Icon size={19} color="#6b7280" />}

          {isLoading ? (
            <ActivityIndicator
              size="small"
              color="#2563eb"
              className="ml-3"
            />
          ) : (
            <Text
              className={`ml-3 flex-1 ${
                value ? "text-gray-900" : "text-gray-400"
              }`}
            >
              {value || placeholder}
            </Text>
          )}
        </View>

        <ChevronDown size={19} color="#6b7280" />
      </Pressable>
    </View>
  );

  const SearchModal = ({
    visible,
    title,
    search,
    setSearch,
    data,
    onSelect,
    onClose,
    getLabel,
    getKey,
    selectedValue,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable className="flex-1" onPress={onClose} />

        <View className="bg-white rounded-t-3xl p-5 max-h-[80%]">
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-lg font-bold text-gray-900">
              {title}
            </Text>

            <Pressable onPress={onClose} className="p-2">
              <X size={22} color="#374151" />
            </Pressable>
          </View>

          <View className="flex-row items-center border border-gray-300 rounded-xl px-3 mb-4">
            <Search size={19} color="#6b7280" />

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search..."
              placeholderTextColor="#9ca3af"
              className="flex-1 p-3 text-gray-900"
            />
          </View>

          <FlatList
            data={data}
            keyExtractor={(item) => String(getKey(item))}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => {
              const label = getLabel(item);
              const selected = String(selectedValue) === String(getKey(item));

              return (
                <Pressable
                  onPress={() => onSelect(item)}
                  className="flex-row items-center justify-between py-4 border-b border-gray-100"
                >
                  <Text className="text-gray-800 flex-1">
                    {label}
                  </Text>

                  {selected && (
                    <Check size={20} color="#2563eb" />
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text className="text-gray-500 text-center py-6">
                No results found.
              </Text>
            }
          />
        </View>
      </View>
    </Modal>
  );

  return (
    <View className="flex-1 bg-white">
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        {/* FULL NAME */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Full Name
          </Text>

          <View className="flex-row items-center border border-gray-300 rounded-xl px-4">
            <User size={19} color="#6b7280" />

            <TextInput
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter Full Name"
              placeholderTextColor="#9ca3af"
              className="flex-1 p-3 text-gray-900"
            />
          </View>
        </View>

        {/* JOB CATEGORY */}
        <SelectField
          label="Job Category"
          value={
            categories.find(
              (item) => String(item.id) === jobCategoryId
            )?.name || ""
          }
          placeholder="Select Job Category"
          loading={loadingCategories}
          onPress={() => {
            setCategorySearch("");
            setCategoryModal(true);
          }}
        />

        {/* QUALIFICATIONS */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Qualifications
          </Text>

          <TextInput
            value={qualifications}
            onChangeText={setQualifications}
            placeholder="Enter your qualifications"
            placeholderTextColor="#9ca3af"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="w-full min-h-28 border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* PORTFOLIO */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Portfolio Link
          </Text>

          <TextInput
            value={portfolio}
            onChangeText={setPortfolio}
            placeholder="Enter Portfolio Link"
            placeholderTextColor="#9ca3af"
            autoCapitalize="none"
            keyboardType="url"
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* CERTIFICATION */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Certification
          </Text>

          <TextInput
            value={certification}
            onChangeText={setCertification}
            placeholder="Enter Certification"
            placeholderTextColor="#9ca3af"
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* LOCATION */}
        <SelectField
          label="Location"
          value={location}
          placeholder="Select Location"
          icon={MapPin}
          onPress={() => {
            setCountrySearch("");
            setCountryModal(true);
          }}
        />

        {/* ADDRESS */}
        <View className="mb-5">
          <Text className="font-semibold text-gray-800 mb-2">
            Address
          </Text>

          <TextInput
            value={address}
            onChangeText={setAddress}
            placeholder="Enter Address"
            placeholderTextColor="#9ca3af"
            className="w-full border border-gray-300 rounded-xl p-4 text-gray-900"
          />
        </View>

        {/* SKILLS */}
        <View className="mb-3">
          <Text className="font-semibold text-gray-800 mb-2">
            Skills
          </Text>

          <View className="flex-row items-center gap-2">
            <TextInput
              value={skill}
              onChangeText={setSkill}
              placeholder="Add Skill"
              placeholderTextColor="#9ca3af"
              onSubmitEditing={addSkill}
              className="flex-1 border border-gray-300 rounded-xl p-4 text-gray-900"
            />

            <Pressable
              onPress={addSkill}
              className="bg-blue-600 px-5 py-4 rounded-xl flex-row items-center"
            >
              <Plus size={18} color="#ffffff" />

              <Text className="text-white font-semibold ml-1">
                Add
              </Text>
            </Pressable>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2 mb-6">
          {skills.map((item, index) => (
            <Pressable
              key={`${item}-${index}`}
              onPress={() => removeSkill(index)}
              className="px-4 py-2 rounded-full bg-blue-100 flex-row items-center"
            >
              <Text className="text-blue-700 font-medium">
                {item}
              </Text>

              <X
                size={15}
                color="#1d4ed8"
                style={{ marginLeft: 6 }}
              />
            </Pressable>
          ))}
        </View>

        {/* CV UPLOAD */}
        <View className="mb-6">
          <Text className="font-semibold text-gray-800 mb-3">
            Upload CV
          </Text>

          <Pressable
            onPress={handleCV}
            className="border-2 border-dashed border-gray-300 rounded-2xl p-5 flex-row items-center justify-between"
          >
            <View className="flex-1 pr-3">
              <Text className="font-semibold text-sm text-gray-800">
                {cv
                  ? cv.name
                  : oldCv
                  ? "Current CV Uploaded"
                  : "Choose your CV"}
              </Text>

              <Text className="text-sm text-gray-500 mt-1">
                PDF, DOC or DOCX files only.
              </Text>

              {oldCv ? (
                <Pressable
                  onPress={() => {
                    const url = oldCv.startsWith("http")
                      ? oldCv
                      : `${API_URL}/storage/${oldCv}`;

                    Linking.openURL(url).catch(() => {
                      Toast.show({
                        type: "error",
                        text1: "Unable to open CV",
                      });
                    });
                  }}
                  className="mt-3"
                >
                  <Text className="text-blue-600 font-semibold text-sm">
                    View Current CV
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <Upload size={28} color="#2563eb" />
          </Pressable>
        </View>

        {/* SUBMIT */}
        <Pressable
          onPress={handleSubmit}
          disabled={loading}
          className={`w-full py-4 rounded-xl bg-blue-600 items-center justify-center ${
            loading ? "opacity-50" : ""
          }`}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white font-bold">
              {buttonText || "Update Profile"}
            </Text>
          )}
        </Pressable>
      </ScrollView>

      {/* COUNTRY SEARCH */}
      <SearchModal
        visible={countryModal}
        title="Select Location"
        search={countrySearch}
        setSearch={setCountrySearch}
        data={filteredCountries}
        getLabel={(item) => item}
        getKey={(item) => item}
        selectedValue={location}
        onSelect={(item) => {
          setLocation(item);
          setCountryModal(false);
        }}
        onClose={() => setCountryModal(false)}
      />

      {/* CATEGORY SEARCH */}
      <SearchModal
        visible={categoryModal}
        title="Select Job Category"
        search={categorySearch}
        setSearch={setCategorySearch}
        data={filteredCategories}
        getLabel={(item) => item.name}
        getKey={(item) => item.id}
        selectedValue={jobCategoryId}
        onSelect={(item) => {
          setJobCategoryId(String(item.id));
          setCategoryModal(false);
        }}
        onClose={() => setCategoryModal(false)}
      />
    </View>
  );
}
