
import React, { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Switch,
  Platform,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  X,
  Briefcase,
  PlusCircle,
  FileText,
  Building2,
  ClipboardList,
  MapPin,
  Calendar,
  Users,
  Award,
  CheckCircle2,
  Wallet,
  ToggleLeft,
  ToggleRight,
  Clock,
  Building,
  Laptop,
} from "lucide-react-native";

import api from "../Api/axios";
import Toast from "react-native-toast-message";

const initialForm = {
  job_category_id: "",
  new_category: "",
  title: "",
  description: "",
  about_us: "",
  what_you_do: "",
  location: "",
  job_type: "remote",
  currency: "NGN",
  payment: "",
  employee_needed: "1",
  additional_compensation: "",
  enable_qualification: false,
  qualification: "",
  enable_experience: false,
  experience: "",
  enable_year_experience: false,
  year_experience: "",
  payment_required: false,
  expire_date: "",
  application_website: "",
  apply_on_website: false,
};

const jobTypes = [
  {
    value: "remote",
    title: "Remote",
    icon: Laptop,
    description: "Employees work remotely",
  },
  {
    value: "on-site",
    title: "On-site",
    icon: Building,
    description: "Employees work from your office",
  },
  {
    value: "part-time",
    title: "Part Time",
    icon: Clock,
    description: "Flexible working hours",
  },
];

const currencies = ["NGN", "USD", "EUR"];

export default function CreateJobModal({ open, onClose }) {
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...initialForm });
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    if (!open) return;

    fetchCategories();
  }, [open]);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);

      const res = await api.get("/api/job-categories");

      setCategories(res.data.categories || []);
    } catch (error) {
      console.log("Fetch categories error:", error);

      Toast.show({
        type: "error",
        text1: "Unable to load job categories",
      });
    } finally {
      setLoadingCategories(false);
    }
  };

  const resetForm = () => {
    setErrors({});
    setForm({ ...initialForm });
    setShowDatePicker(false);
  };

  const handleClose = () => {
    if (saving) return;

    resetForm();
    onClose?.();
  };

  const handleChange = (name, value) => {
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const handleToggle = (name) => {
    setForm((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      setErrors({});

      const data = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        data.append(
          key,
          typeof value === "boolean" ? (value ? "1" : "0") : value ?? ""
        );
      });

      const res = await api.post("/api/jobs", data);

      Toast.show({
        type: "success",
        text1: "Job created successfully",
        text2:
          res.data?.message ||
          "Your job post will be reviewed by the platform.",
      });

      resetForm();
      onClose?.();
    } catch (error) {
      console.error("Create job error:", error);

      if (error.response?.status === 422) {
        const backendErrors = error.response.data.errors || {};

        setErrors(backendErrors);

        Toast.show({
          type: "error",
          text1: "Please check your form",
          text2: error.response.data.message || "Some fields need attention.",
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Unable to create job",
          text2:
            error.response?.data?.message ||
            "Please try again.",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const getError = (name) => {
    const error = errors[name];

    return Array.isArray(error) ? error[0] : error;
  };

  const FieldError = ({ name }) => {
    const message = getError(name);

    if (!message) return null;

    return (
      <Text className="text-red-500 text-xs mt-1">
        {message}
      </Text>
    );
  };

  const Label = ({ children }) => (
    <Text className="font-semibold text-gray-800 mb-2">
      {children}
    </Text>
  );

  const Input = ({
    name,
    placeholder,
    icon: Icon,
    multiline = false,
    keyboardType = "default",
    maxLength,
  }) => (
    <View>
      <View className="relative justify-center">
        {Icon && (
          <View className="absolute left-4 top-3.5 z-10">
            <Icon size={18} color="#6b7280" />
          </View>
        )}

        <TextInput
          value={String(form[name] ?? "")}
          onChangeText={(value) => handleChange(name, value)}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          multiline={multiline}
          maxLength={maxLength}
          keyboardType={keyboardType}
          textAlignVertical={multiline ? "top" : "center"}
          className={`w-full border rounded-xl px-4 py-3 text-gray-900 ${
            Icon ? "pl-11" : ""
          } ${multiline ? "min-h-28" : ""} ${
            errors[name] ? "border-red-500" : "border-gray-300"
          }`}
        />
      </View>

      {multiline && (
        <Text
          className={`text-xs text-right mt-1 ${
            (form[name] || "").length > 5000
              ? "text-red-500"
              : "text-gray-400"
          }`}
        >
          {(form[name] || "").length}/5000
        </Text>
      )}

      <FieldError name={name} />
    </View>
  );

  const ToggleCard = ({
    title,
    description,
    checked,
    onChange,
    icon: Icon,
  }) => (
    <View className="border border-gray-200 rounded-2xl p-4 flex-row items-center justify-between">
      <View className="flex-row items-center flex-1 mr-3">
        <View className="bg-blue-50 rounded-xl p-3">
          <Icon size={23} color="#2563eb" />
        </View>

        <View className="flex-1 ml-3">
          <Text className="font-semibold text-gray-900">
            {title}
          </Text>

          <Text className="text-gray-500 text-sm mt-1">
            {description}
          </Text>
        </View>
      </View>

      <Pressable onPress={onChange} hitSlop={8}>
        {checked ? (
          <ToggleRight size={40} color="#16a34a" />
        ) : (
          <ToggleLeft size={40} color="#9ca3af" />
        )}
      </Pressable>
    </View>
  );

  const selectDate = (event, selectedDate) => {
    setShowDatePicker(false);

    if (event.type === "dismissed" || !selectedDate) return;

    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, "0");
    const day = String(selectedDate.getDate()).padStart(2, "0");

    handleChange("expire_date", `${year}-${month}-${day}`);
  };

  if (!open) return null;

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-black/60 justify-center px-2 py-4">
        <View className="bg-white rounded-3xl overflow-hidden flex-1 max-h-[95%]">

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-5 py-5 border-b border-gray-200">
            <View className="flex-row items-center flex-1">
              <View className="bg-blue-100 p-3 rounded-xl">
                <Briefcase size={24} color="#2563eb" />
              </View>

              <View className="ml-3 flex-1">
                <Text className="font-bold text-xl text-gray-900">
                  Create Job Post
                </Text>

                <Text className="text-sm text-gray-500">
                  Fill in your job details.
                </Text>
              </View>
            </View>

            <Pressable
              disabled={saving}
              onPress={handleClose}
              className="p-2"
            >
              <X size={23} color="#374151" />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, paddingBottom: 35 }}
          >
            <View className="gap-6">

              {/* CATEGORY */}
              <View>
                <Label>Job Category</Label>

                {loadingCategories ? (
                  <View className="h-12 rounded-xl bg-gray-100 items-center justify-center">
                    <ActivityIndicator color="#2563eb" />
                  </View>
                ) : (
                  <View className="border border-gray-300 rounded-xl overflow-hidden">
                    <View className="px-3">
                      <Text className="text-xs text-gray-400 mt-2">
                        Select a category
                      </Text>

                      {categories.map((category) => (
                        <Pressable
                          key={category.id}
                          onPress={() =>
                            handleChange(
                              "job_category_id",
                              String(category.id)
                            )
                          }
                          className="py-3 border-b border-gray-100 flex-row items-center justify-between"
                        >
                          <Text className="text-gray-800">
                            {category.name}
                          </Text>

                          {String(form.job_category_id) ===
                            String(category.id) && (
                            <CheckCircle2
                              size={18}
                              color="#2563eb"
                            />
                          )}
                        </Pressable>
                      ))}

                      <Pressable
                        onPress={() =>
                          handleChange("job_category_id", "other")
                        }
                        className="py-3 flex-row items-center justify-between"
                      >
                        <Text className="text-blue-600 font-semibold">
                          Other / Create New Category
                        </Text>

                        {form.job_category_id === "other" && (
                          <CheckCircle2
                            size={18}
                            color="#2563eb"
                          />
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}

                <FieldError name="job_category_id" />
              </View>

              {form.job_category_id === "other" && (
                <View>
                  <Label>New Category</Label>

                  <Input
                    name="new_category"
                    icon={PlusCircle}
                    placeholder="Example: Robotics Engineering"
                  />
                </View>
              )}

              {/* JOB TITLE */}
              <View>
                <Label>Job Title</Label>

                <Input
                  name="title"
                  icon={Briefcase}
                  placeholder="Laravel Backend Developer"
                />
              </View>

              {/* ABOUT US */}
              <View>
                <Label>About Us</Label>

                <Input
                  name="about_us"
                  icon={Building2}
                  multiline
                  placeholder="Tell applicants about your company"
                />
              </View>

              {/* DESCRIPTION */}
              <View>
                <Label>Job Description</Label>

                <Input
                  name="description"
                  icon={FileText}
                  multiline
                  placeholder="Describe the position"
                />
              </View>

              {/* WHAT YOU WILL DO */}
              <View>
                <Label>What You Will Do</Label>

                <Input
                  name="what_you_do"
                  icon={ClipboardList}
                  multiline
                  placeholder={"• Build APIs\n• Maintain Laravel backend\n• Collaborate with frontend developers\n• Write tests\n• Review pull requests"}
                />
              </View>

              {/* EMPLOYMENT DETAILS */}
              <View className="border border-gray-200 rounded-2xl p-4 gap-5">
                <Text className="text-xl font-bold text-gray-900">
                  Employment Details
                </Text>

                <View>
                  <Label>Job Type</Label>

                  <View className="gap-3">
                    {jobTypes.map((type) => {
                      const Icon = type.icon;
                      const selected = form.job_type === type.value;

                      return (
                        <Pressable
                          key={type.value}
                          onPress={() =>
                            handleChange("job_type", type.value)
                          }
                          className={`border rounded-xl p-4 flex-row items-center ${
                            selected
                              ? "border-blue-600 bg-blue-50"
                              : "border-gray-200"
                          }`}
                        >
                          <Icon size={27} color="#2563eb" />

                          <View className="flex-1 ml-3">
                            <Text className="font-semibold text-gray-900">
                              {type.title}
                            </Text>

                            <Text className="text-gray-500 text-sm mt-1">
                              {type.description}
                            </Text>
                          </View>

                          {selected && (
                            <CheckCircle2
                              size={20}
                              color="#2563eb"
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* LOCATION */}
                {form.job_type !== "remote" && (
                  <View>
                    <Label>Job Location</Label>

                    <Input
                      name="location"
                      icon={MapPin}
                      placeholder="Lagos, Nigeria"
                    />
                  </View>
                )}

                {/* CURRENCY */}
                <View>
                  <Label>Currency</Label>

                  <View className="flex-row gap-2">
                    {currencies.map((currency) => (
                      <Pressable
                        key={currency}
                        onPress={() =>
                          handleChange("currency", currency)
                        }
                        className={`flex-1 py-3 rounded-xl border items-center ${
                          form.currency === currency
                            ? "bg-blue-600 border-blue-600"
                            : "border-gray-300"
                        }`}
                      >
                        <Text
                          className={`font-semibold ${
                            form.currency === currency
                              ? "text-white"
                              : "text-gray-700"
                          }`}
                        >
                          {currency}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* SALARY */}
                <View>
                  <Label>Salary</Label>

                  <Input
                    name="payment"
                    placeholder="250000"
                    keyboardType="decimal-pad"
                  />
                </View>

                {/* EMPLOYEES */}
                <View>
                  <Label>Employees Needed</Label>

                  <Input
                    name="employee_needed"
                    icon={Users}
                    keyboardType="number-pad"
                    placeholder="1"
                  />
                </View>

                {/* ADDITIONAL COMPENSATION */}
                <View>
                  <Label>Additional Compensation</Label>

                  <Input
                    name="additional_compensation"
                    placeholder="Housing allowance, bonus, transport"
                  />
                </View>

                {/* EXPIRY DATE */}
                <View>
                  <Label>Job Expire Date</Label>

                  <Pressable
                    onPress={() => setShowDatePicker(true)}
                    className="border border-gray-300 rounded-xl px-4 py-4 flex-row items-center"
                  >
                    <Calendar size={19} color="#6b7280" />

                    <Text
                      className={`ml-3 ${
                        form.expire_date
                          ? "text-gray-900"
                          : "text-gray-400"
                      }`}
                    >
                      {form.expire_date || "Select expiry date"}
                    </Text>
                  </Pressable>

                  {showDatePicker && (
                    <DateTimePicker
                      value={
                        form.expire_date
                          ? new Date(`${form.expire_date}T12:00:00`)
                          : new Date()
                      }
                      mode="date"
                      display={
                        Platform.OS === "ios"
                          ? "spinner"
                          : "default"
                      }
                      minimumDate={new Date()}
                      onChange={selectDate}
                    />
                  )}

                  <FieldError name="expire_date" />
                </View>
              </View>

              {/* JOB REQUIREMENTS */}
              <View className="border border-gray-200 rounded-2xl p-4 gap-5">
                <Text className="text-xl font-bold text-gray-900">
                  Job Requirements
                </Text>

                <ToggleCard
                  icon={Award}
                  title="Qualification Required"
                  description="Enable qualification requirements."
                  checked={form.enable_qualification}
                  onChange={() =>
                    handleToggle("enable_qualification")
                  }
                />

                {form.enable_qualification && (
                  <Input
                    name="qualification"
                    multiline
                    placeholder={"Bachelor Degree\nHND\nProfessional Certification\nIslamic Studies"}
                  />
                )}

                <ToggleCard
                  icon={Briefcase}
                  title="Experience Required"
                  description="Require previous experience."
                  checked={form.enable_experience}
                  onChange={() =>
                    handleToggle("enable_experience")
                  }
                />

                {form.enable_experience && (
                  <Input
                    name="experience"
                    multiline
                    placeholder={"Experience working with Laravel\nExperience teaching\nCustomer service"}
                  />
                )}

                <ToggleCard
                  icon={CheckCircle2}
                  title="Specify Years of Experience"
                  description="Require minimum years."
                  checked={form.enable_year_experience}
                  onChange={() =>
                    handleToggle("enable_year_experience")
                  }
                />

                {form.enable_year_experience && (
                  <View>
                    <Label>Minimum Years</Label>

                    <Input
                      name="year_experience"
                      keyboardType="decimal-pad"
                      placeholder="e.g. 2"
                    />
                  </View>
                )}

                <ToggleCard
                  icon={Wallet}
                  title="Payment Required"
                  description="Show applicants that this position is paid."
                  checked={form.payment_required}
                  onChange={() =>
                    handleToggle("payment_required")
                  }
                />

                {form.payment_required && (
                  <View className="rounded-xl bg-green-50 border border-green-200 p-4">
                    <Text className="text-green-700">
                      Applicants will clearly see that this job offers financial compensation.
                    </Text>
                  </View>
                )}

                {/* EXTERNAL APPLICATION */}
                <View className="rounded-2xl border border-gray-200 p-4">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 mr-3">
                      <Text className="font-semibold text-gray-900">
                        External Application
                      </Text>

                      <Text className="text-sm text-gray-500 mt-1">
                        Allow applicants to apply through another website.
                      </Text>
                    </View>

                    <Switch
                      value={form.apply_on_website}
                      onValueChange={(value) => {
                        setForm((prev) => ({
                          ...prev,
                          apply_on_website: value,
                          application_website: value
                            ? prev.application_website
                            : "",
                        }));
                      }}
                      trackColor={{
                        false: "#d1d5db",
                        true: "#93c5fd",
                      }}
                      thumbColor={
                        form.apply_on_website
                          ? "#2563eb"
                          : "#f3f4f6"
                      }
                    />
                  </View>

                  {form.apply_on_website && (
                    <View className="mt-5">
                      <Label>Application Website *</Label>

                      <Input
                        name="application_website"
                        placeholder="https://example.com/apply"
                        keyboardType="url"
                      />

                      <Text className="text-xs text-gray-500 mt-2">
                        Applicants will be redirected to this website instead of applying directly on this platform.
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* REVIEW NOTICE */}
              <View className="p-4 border border-blue-500 rounded-xl">
                <Text className="text-xs text-gray-600">
                  <Text className="font-bold">Note: </Text>
                  After your job post has been created successfully, it will be reviewed and approved by the platform to ensure that it meets our standards for secure and Halal job postings. You will receive an email notification once your job post has been reviewed and approved.
                </Text>
              </View>

              {/* VALIDATION SUMMARY */}
              {Object.keys(errors).length > 0 && (
                <View className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <Text className="font-semibold text-red-700 mb-2">
                    Please review these fields:
                  </Text>

                  {Object.entries(errors).map(([field, messages]) => (
                    <Text key={field} className="text-red-600 text-sm">
                      • {field.replaceAll("_", " ")}:{" "}
                      {Array.isArray(messages)
                        ? messages[0]
                        : messages}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* FOOTER */}
          <View className="border-t border-gray-200 px-5 py-4 flex-row gap-3">
            <Pressable
              disabled={saving}
              onPress={handleClose}
              className="flex-1 border border-gray-300 rounded-xl py-4 items-center"
            >
              <Text className="font-semibold text-gray-700">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              disabled={saving || loadingCategories}
              onPress={handleSubmit}
              className={`flex-1 bg-blue-600 rounded-xl py-4 items-center justify-center ${
                saving || loadingCategories ? "opacity-60" : ""
              }`}
            >
              {saving ? (
                <View className="flex-row items-center">
                  <ActivityIndicator color="#ffffff" />

                  <Text className="text-white font-semibold ml-2">
                    Creating...
                  </Text>
                </View>
              ) : (
                <Text className="text-white font-semibold">
                  Create Job
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
