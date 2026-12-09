
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  Briefcase,
  MapPin,
  Calendar,
  CreditCard,
  FileText,
  Save,
  ArrowLeft,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

const initialForm = {
  title: "",
  job_category_id: "",
  job_type: "",
  location: "",
  payment: "",
  currency: "NGN",
  expire_date: "",
  objective: "",
  description: "",
};

const currencies = ["NGN", "USD", "GBP", "EUR", "CAD", "AUD"];

const jobTypes = [
  { label: "Remote", value: "remote" },
  { label: "Onsite", value: "onsite" },
];

export default function EditJob() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const loadData = async () => {
      try {
        const [categoryResponse, jobResponse] = await Promise.all([
          api.get("/api/job-categories"),
          api.get(`/api/jobs/${id}`),
        ]);

        if (cancelled) return;

        const categoryData = categoryResponse.data;

        setCategories(
          Array.isArray(categoryData)
            ? categoryData
            : categoryData.categories || []
        );

        const job = jobResponse.data;

        setFormData({
          title: job.title || "",
          job_category_id: String(job.job_category_id || ""),
          job_type: job.job_type || "",
          location: job.location || "",
          payment: String(job.payment ?? ""),
          currency: job.currency || "NGN",
          expire_date: job.expire_date
            ? String(job.expire_date).slice(0, 10)
            : "",
          objective: job.objective || "",
          description: job.description || "",
        });
      } catch (error) {
        console.error("Fetch job error:", error);

        Toast.show({
          type: "error",
          text1: "Unable to load job details",
          text2:
            error.response?.data?.message ||
            "Please try again.",
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadData();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);

    if (event.type === "dismissed" || !selectedDate) return;

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const day = String(selectedDate.getDate()).padStart(2, "0");

    handleChange("expire_date", `${year}-${month}-${day}`);
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      Toast.show({
        type: "error",
        text1: "Job title is required",
      });
      return;
    }

    try {
      setSubmitLoading(true);

      await api.put(`/api/jobs/${id}`, formData);

      Toast.show({
        type: "success",
        text1: "Job updated successfully",
      });

      router.replace("/applicate/jobs");
    } catch (error) {
      console.error("Update job error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to update job",
        text2:
          error.response?.data?.message ||
          "Please try again.",
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const Label = ({ children }) => (
    <Text className="font-semibold text-gray-800 mb-2">
      {children}
    </Text>
  );

  const Input = ({
    name,
    placeholder,
    multiline = false,
    keyboardType = "default",
    icon: Icon,
  }) => (
    <View className="mb-5">
      <View className="relative justify-center">
        {Icon && (
          <View className="absolute left-4 top-3.5 z-10">
            <Icon size={19} color="#6b7280" />
          </View>
        )}

        <TextInput
          value={String(formData[name] ?? "")}
          onChangeText={(value) => handleChange(name, value)}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          multiline={multiline}
          keyboardType={keyboardType}
          textAlignVertical={multiline ? "top" : "center"}
          className={`w-full border border-gray-300 rounded-xl px-4 py-3 text-gray-900 ${
            Icon ? "pl-11" : ""
          } ${multiline ? "min-h-32" : ""}`}
        />
      </View>
    </View>
  );

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#2563eb" />

        <Text className="text-gray-500 mt-3">
          Loading job details...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* HEADER */}
      <View className="bg-white px-5 pt-5 pb-4 border-b border-gray-200">
        <Pressable
          onPress={() => router.back()}
          className="flex-row items-center mb-5"
        >
          <ArrowLeft size={21} color="#374151" />

          <Text className="text-gray-600 ml-2">
            Back
          </Text>
        </Pressable>

        <Text className="text-2xl font-bold text-gray-900">
          Edit Job
        </Text>

        <Text className="text-gray-500 text-sm mt-1">
          Update your job posting details.
        </Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 40,
        }}
      >
        {/* JOB TITLE */}
        <Label>Job Title</Label>

        <Input
          name="title"
          placeholder="Job Title"
          icon={Briefcase}
        />

        {/* CATEGORY */}
        <Label>Job Category</Label>

        <View className="border border-gray-300 rounded-xl mb-5 overflow-hidden">
          {categories.map((category) => {
            const selected =
              String(formData.job_category_id) ===
              String(category.id);

            return (
              <Pressable
                key={category.id}
                onPress={() =>
                  handleChange(
                    "job_category_id",
                    String(category.id)
                  )
                }
                className={`px-4 py-4 border-b border-gray-100 flex-row justify-between items-center ${
                  selected ? "bg-blue-50" : "bg-white"
                }`}
              >
                <Text
                  className={
                    selected
                      ? "text-blue-700 font-semibold"
                      : "text-gray-700"
                  }
                >
                  {category.name}
                </Text>

                {selected && (
                  <Text className="text-blue-600 font-bold">
                    ✓
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* JOB TYPE */}
        <Label>Job Type</Label>

        <View className="flex-row gap-3 mb-5">
          {jobTypes.map((type) => {
            const selected = formData.job_type === type.value;

            return (
              <Pressable
                key={type.value}
                onPress={() =>
                  handleChange("job_type", type.value)
                }
                className={`flex-1 p-4 rounded-xl border items-center ${
                  selected
                    ? "bg-blue-600 border-blue-600"
                    : "bg-white border-gray-300"
                }`}
              >
                <Text
                  className={`font-semibold ${
                    selected ? "text-white" : "text-gray-700"
                  }`}
                >
                  {type.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* LOCATION */}
        {formData.job_type === "onsite" && (
          <>
            <Label>Location</Label>

            <Input
              name="location"
              placeholder="Lagos, Nigeria"
              icon={MapPin}
            />
          </>
        )}

        {/* PAYMENT */}
        <Label>Payment</Label>

        <Input
          name="payment"
          placeholder="Payment"
          keyboardType="decimal-pad"
          icon={CreditCard}
        />

        {/* CURRENCY */}
        <Label>Currency</Label>

        <View className="flex-row flex-wrap gap-2 mb-5">
          {currencies.map((currency) => {
            const selected = formData.currency === currency;

            return (
              <Pressable
                key={currency}
                onPress={() => handleChange("currency", currency)}
                className={`px-5 py-3 rounded-xl border ${
                  selected
                    ? "bg-blue-600 border-blue-600"
                    : "bg-white border-gray-300"
                }`}
              >
                <Text
                  className={`font-semibold ${
                    selected ? "text-white" : "text-gray-700"
                  }`}
                >
                  {currency}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* EXPIRY DATE */}
        <Label>Expiry Date</Label>

        <Pressable
          onPress={() => setShowDatePicker(true)}
          className="border border-gray-300 bg-white rounded-xl px-4 py-4 flex-row items-center mb-5"
        >
          <Calendar size={19} color="#6b7280" />

          <Text
            className={`ml-3 ${
              formData.expire_date
                ? "text-gray-900"
                : "text-gray-400"
            }`}
          >
            {formData.expire_date || "Select expiry date"}
          </Text>
        </Pressable>

        {showDatePicker && (
          <DateTimePicker
            value={
              formData.expire_date
                ? new Date(`${formData.expire_date}T12:00:00`)
                : new Date()
            }
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            minimumDate={new Date()}
            onChange={handleDateChange}
          />
        )}

        {/* OBJECTIVE */}
        <Label>Job Objective</Label>

        <Input
          name="objective"
          placeholder="Job Objective"
          multiline
          icon={FileText}
        />

        {/* DESCRIPTION */}
        <Label>Job Description</Label>

        <Input
          name="description"
          placeholder="Job Description"
          multiline
          icon={FileText}
        />

        {/* SUBMIT */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitLoading}
          className={`bg-blue-600 rounded-xl py-4 items-center justify-center mt-3 ${
            submitLoading ? "opacity-60" : ""
          }`}
        >
          {submitLoading ? (
            <View className="flex-row items-center">
              <ActivityIndicator color="#ffffff" />

              <Text className="text-white font-semibold ml-2">
                Updating...
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center">
              <Save size={19} color="#ffffff" />

              <Text className="text-white font-semibold ml-2">
                Update Job
              </Text>
            </View>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
