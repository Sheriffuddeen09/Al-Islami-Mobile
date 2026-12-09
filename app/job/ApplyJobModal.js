
import React, { useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  X,
  Upload,
  FileText,
  GraduationCap,
  BriefcaseBusiness,
  Clock3,
  CreditCard,
  Send,
  CheckCircle2,
  AlertCircle,
} from "lucide-react-native";

import * as DocumentPicker from "expo-document-picker";
import api from "../Api/axios";
import Toast from "react-native-toast-message";

const initialForm = {
  cv: null,
  additional_text: "",
  qualification: "",
  experience: "",
  year_experience: "",
  payment: "",
};

const allowedMimeTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export default function ApplyJobModal({
  job,
  isOpen,
  onClose,
  onSuccess,
}) {
  const [applying, setApplying] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [applied, setApplied] = useState(false);

  const [applicationError, setApplicationError] = useState("");
  const [applicationSuccess, setApplicationSuccess] = useState("");
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!isOpen || !job?.id) return;

    let cancelled = false;

    const checkApplicationStatus = async () => {
      try {
        setLoadingStatus(true);

        const response = await api.get(
          `/api/jobs/${job.id}/application-status`
        );

        if (!cancelled) {
          setApplied(!!response.data.applied);
        }
      } catch (error) {
        console.error("Application status error:", error);
      } finally {
        if (!cancelled) {
          setLoadingStatus(false);
        }
      }
    };

    checkApplicationStatus();

    return () => {
      cancelled = true;
    };
  }, [isOpen, job?.id]);

  const resetForm = () => {
    setForm({ ...initialForm });
    setErrors({});
    setApplicationError("");
    setApplicationSuccess("");
    setApplied(false);
  };

  const handleClose = () => {
    if (applying) return;

    resetForm();
    onClose?.();
  };

  const handleChange = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const handleCvChange = async () => {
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

      const extension = file.name?.split(".").pop()?.toLowerCase();

      const validExtension = ["pdf", "doc", "docx"].includes(extension);

      if (
        !validExtension ||
        (file.mimeType && !allowedMimeTypes.includes(file.mimeType))
      ) {
        setApplicationError(
          "Please upload a PDF, DOC, or DOCX file."
        );
        return;
      }

      if (file.size != null && file.size > 5 * 1024 * 1024) {
        setApplicationError("Your CV must not exceed 5MB.");
        return;
      }

      setApplicationError("");

      setForm((previous) => ({
        ...previous,
        cv: {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || (
            extension === "pdf"
              ? "application/pdf"
              : extension === "doc"
              ? "application/msword"
              : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          ),
          size: file.size || 0,
        },
      }));
    } catch (error) {
      console.error("CV picker error:", error);
      setApplicationError("Unable to select your CV.");
    }
  };

  const getFieldError = (field) => {
    const error = errors[field];

    if (!error) return null;

    return Array.isArray(error) ? error[0] : error;
  };

  const handleSubmit = async () => {
    setApplicationError("");
    setApplicationSuccess("");

    try {
      setApplying(true);

      const formData = new FormData();

      if (form.cv) {
        formData.append("cv", {
          uri: form.cv.uri,
          name: form.cv.name,
          type: form.cv.type,
        });
      }

      formData.append("additional_text", form.additional_text);

      if (job.enable_qualification) {
        formData.append("qualification", form.qualification);
      }

      if (job.enable_experience) {
        formData.append("experience", form.experience);
      }

      if (job.enable_year_experience) {
        formData.append("year_experience", form.year_experience);
      }

      if (job.payment_required) {
        formData.append("payment", form.payment);
      }

      const response = await api.post(
        `/api/jobs/${job.id}/apply`,
        formData
      );

      setApplied(true);

      setApplicationSuccess(
        response.data.message ||
          "Your application has been submitted successfully."
      );

      onSuccess?.(response.data);

    } catch (error) {
      console.error("Apply error:", error);

      if (error.response?.status === 422) {
        const backendErrors = error.response?.data?.errors || {};

        setErrors(backendErrors);

        setApplicationError(
          error.response?.data?.message ||
            "Please correct the errors and try again."
        );
      } else {
        setApplicationError(
          error.response?.data?.message ||
            "Unable to submit your application."
        );
      }
    } finally {
      setApplying(false);
    }
  };

  const FieldError = ({ name }) => {
    const message = getFieldError(name);

    if (!message) return null;

    return (
      <Text className="text-red-600 text-xs mt-1">
        {message}
      </Text>
    );
  };

  const FieldLabel = ({ children, required = false }) => (
    <Text className="font-semibold text-gray-800 mb-2">
      {children}
      {required && (
        <Text className="text-red-500"> *</Text>
      )}
    </Text>
  );

  const InputField = ({
    name,
    placeholder,
    multiline = false,
    keyboardType = "default",
    icon: Icon,
  }) => (
    <View>
      <FieldLabel required>
        {name === "qualification"
          ? "Qualification"
          : name === "experience"
          ? "Experience"
          : name === "year_experience"
          ? "Years of Experience"
          : "Expected Payment"}
      </FieldLabel>

      <View className="relative justify-center">
        {Icon && (
          <View className="absolute left-3 z-10">
            <Icon size={19} color="#6b7280" />
          </View>
        )}

        <TextInput
          value={form[name]}
          onChangeText={(value) => handleChange(name, value)}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          multiline={multiline}
          keyboardType={keyboardType}
          textAlignVertical={multiline ? "top" : "center"}
          className={`border rounded-xl text-gray-900 px-4 py-3 ${
            Icon ? "pl-11" : ""
          } ${
            multiline ? "min-h-28" : ""
          } ${
            errors[name] ? "border-red-400" : "border-gray-300"
          }`}
        />
      </View>

      <FieldError name={name} />
    </View>
  );

  if (!isOpen) return null;

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/60 px-3 py-6"
      >
        <View className="bg-white rounded-3xl overflow-hidden w-full max-h-[94%]">

          {/* HEADER */}
          <View className="px-5 py-5 border-b border-gray-200 flex-row items-center justify-between">
            <View className="flex-1 mr-3">
              <Text className="text-xl font-bold text-gray-900">
                Apply for this Job
              </Text>

              <Text className="text-sm text-gray-500 mt-1" numberOfLines={1}>
                {job?.title}
              </Text>
            </View>

            <Pressable
              disabled={applying}
              onPress={handleClose}
              className="w-10 h-10 rounded-xl bg-gray-100 items-center justify-center"
            >
              <X size={21} color="#374151" />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: 20, paddingBottom: 30 }}
          >
            {/* JOB INFO */}
            <View className="border border-blue-100 rounded-2xl p-4 mb-6 flex-row items-center">
              <View className="w-12 h-12 rounded-xl bg-blue-600 items-center justify-center">
                <BriefcaseBusiness size={21} color="#ffffff" />
              </View>

              <View className="flex-1 ml-3">
                <Text className="font-semibold text-gray-900" numberOfLines={1}>
                  {job?.title}
                </Text>

                <Text className="text-sm text-gray-500" numberOfLines={1}>
                  {job?.user?.job_profile?.company_name ||
                    `${job?.user?.first_name || ""} ${job?.user?.last_name || ""}`}
                </Text>
              </View>
            </View>

            {/* STATUS LOADING */}
            {loadingStatus && (
              <View className="flex-row items-center mb-5">
                <ActivityIndicator color="#2563eb" />
                <Text className="text-gray-500 ml-2 text-sm">
                  Checking application status...
                </Text>
              </View>
            )}

            {/* ALREADY APPLIED */}
            {applied && (
              <View className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5">
                <View className="flex-row items-center">
                  <CheckCircle2 size={23} color="#16a34a" />

                  <Text className="font-semibold text-green-800 ml-3">
                    Already Applied
                  </Text>
                </View>

                <Text className="text-sm text-green-700 mt-2">
                  You have already submitted an application for this job.
                </Text>
              </View>
            )}

            {/* SUCCESS */}
            {!!applicationSuccess && (
              <View className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-5">
                <View className="flex-row items-center">
                  <CheckCircle2 size={22} color="#16a34a" />

                  <Text className="font-semibold text-green-800 ml-3">
                    Application Submitted
                  </Text>
                </View>

                <Text className="text-sm text-green-700 mt-2">
                  {applicationSuccess}
                </Text>

                <Text className="text-sm text-green-700 font-bold mt-4">
                  You will receive email notification if you are selected for this job.
                </Text>
              </View>
            )}

            {/* ERROR */}
            {!!applicationError && (
              <View className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 flex-row">
                <AlertCircle size={20} color="#dc2626" />

                <Text className="text-red-700 text-sm flex-1 ml-3">
                  {applicationError}
                </Text>
              </View>
            )}

            {/* APPLICATION FORM */}
            {!applied && !applicationSuccess && (
              <View className="gap-6">

                {/* CV */}
                <View>
                  <View className="flex-row items-center mb-2">
                    <Text className="font-semibold text-gray-800">
                      CV / Resume
                    </Text>

                    <Text className="text-gray-500 ml-2 text-sm">
                      Optional
                    </Text>
                  </View>

                  <Pressable
                    onPress={handleCvChange}
                    className="border-2 border-dashed border-gray-300 rounded-2xl p-5 flex-row items-center"
                  >
                    <View className="w-12 h-12 rounded-xl bg-blue-50 items-center justify-center">
                      {form.cv ? (
                        <FileText size={21} color="#2563eb" />
                      ) : (
                        <Upload size={21} color="#2563eb" />
                      )}
                    </View>

                    <View className="flex-1 ml-4">
                      {form.cv ? (
                        <>
                          <Text className="font-semibold text-gray-900" numberOfLines={1}>
                            {form.cv.name}
                          </Text>

                          <Text className="text-sm text-gray-500">
                            {(form.cv.size / 1024 / 1024).toFixed(2)} MB
                          </Text>
                        </>
                      ) : (
                        <>
                          <Text className="font-semibold text-sm text-gray-900">
                            Upload your CV
                          </Text>

                          <Text className="text-xs text-gray-500 mt-1">
                            PDF, DOC or DOCX · Maximum 5MB
                          </Text>
                        </>
                      )}
                    </View>

                    {form.cv && (
                      <Pressable
                        onPress={() =>
                          setForm((prev) => ({ ...prev, cv: null }))
                        }
                        className="p-2"
                      >
                        <X size={19} color="#dc2626" />
                      </Pressable>
                    )}
                  </Pressable>
                </View>

                {/* QUALIFICATION */}
                {job?.enable_qualification && (
                  <InputField
                    name="qualification"
                    placeholder="e.g. B.Sc. Computer Science"
                    icon={GraduationCap}
                  />
                )}

                {/* EXPERIENCE */}
                {job?.enable_experience && (
                  <InputField
                    name="experience"
                    placeholder="Describe your relevant experience..."
                    multiline
                  />
                )}

                {/* YEARS */}
                {job?.enable_year_experience && (
                  <InputField
                    name="year_experience"
                    placeholder="e.g. 3"
                    keyboardType="decimal-pad"
                    icon={Clock3}
                  />
                )}

                {/* PAYMENT */}
                {job?.payment_required && (
                  <View>
                    <InputField
                      name="payment"
                      placeholder={`Enter amount in ${job?.currency || "your currency"}`}
                      keyboardType="decimal-pad"
                      icon={CreditCard}
                    />

                    <Text className="text-xs text-gray-500 mt-2">
                      Currency: {job?.currency || "Not specified"}
                    </Text>
                  </View>
                )}

                {/* ADDITIONAL MESSAGE */}
                <View>
                  <FieldLabel>
                    Additional Message
                  </FieldLabel>

                  <TextInput
                    value={form.additional_text}
                    onChangeText={(value) =>
                      handleChange("additional_text", value)
                    }
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                    placeholder="Tell the employer anything else you would like them to know"
                    placeholderTextColor="#9ca3af"
                    className="border border-gray-300 rounded-xl px-4 py-3 min-h-28 text-gray-900"
                  />
                </View>

                {/* ACTIONS */}
                <View className="gap-3 pt-2">
                  <Pressable
                    disabled={applying || loadingStatus}
                    onPress={handleSubmit}
                    className={`bg-blue-600 rounded-xl px-6 py-4 flex-row items-center justify-center ${
                      applying || loadingStatus ? "opacity-60" : ""
                    }`}
                  >
                    {applying ? (
                      <>
                        <ActivityIndicator color="#ffffff" />

                        <Text className="text-white font-semibold ml-2">
                          Submitting...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Send size={18} color="#ffffff" />

                        <Text className="text-white font-semibold ml-2">
                          Submit Application
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <Pressable
                    disabled={applying}
                    onPress={handleClose}
                    className="border border-gray-300 rounded-xl px-6 py-4 items-center"
                  >
                    <Text className="font-semibold text-gray-700">
                      Cancel
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* SUCCESS CLOSE */}
            {!!applicationSuccess && (
              <Pressable
                onPress={handleClose}
                className="bg-blue-600 rounded-xl py-4 items-center mt-4"
              >
                <Text className="text-white font-semibold">
                  Done
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
