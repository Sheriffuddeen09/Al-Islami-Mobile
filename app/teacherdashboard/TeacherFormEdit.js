
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  Image,
  Alert,
} from "react-native";

import { X, Plus, Trash2, ChevronDown, FileText, ImagePlus } from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";

import api from "../Api/axios";

// ---------------------------------------
// NATIVE ARRAY INPUT
// ---------------------------------------

function ArrayInput({
  label,
  values = [""],
  onChange,
  placeholder,
  error,
}) {
  const updateValue = (index, value) => {
    const updated = [...values];
    updated[index] = value;
    onChange(updated);
  };

  const addField = () => {
    onChange([...values, ""]);
  };

  const removeField = (index) => {
    if (values.length <= 1) {
      onChange([""]);
      return;
    }

    onChange(values.filter((_, i) => i !== index));
  };

  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold text-gray-800">
        {label}
      </Text>

      {values.map((value, index) => (
        <View key={index} className="mb-2">
          <View className="flex-row items-center">
            <TextInput
              value={value}
              onChangeText={(text) => updateValue(index, text)}
              placeholder={placeholder || `Enter ${label.toLowerCase()}`}
              placeholderTextColor="#9ca3af"
              multiline
              className="min-h-12 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-black"
              textAlignVertical="top"
            />

            <Pressable
              onPress={() => removeField(index)}
              className="ml-2 h-11 w-11 items-center justify-center rounded-lg bg-red-50"
            >
              <Trash2 size={18} color="#dc2626" />
            </Pressable>
          </View>

          {index === 0 && error ? (
            <Text className="mt-1 text-xs text-red-600">
              {error}
            </Text>
          ) : null}
        </View>
      ))}

      <Pressable
        onPress={addField}
        className="mt-1 flex-row items-center self-start rounded-lg bg-blue-50 px-3 py-2"
      >
        <Plus size={17} color="#2563eb" />

        <Text className="ml-2 text-sm font-semibold text-blue-600">
          Add {label}
        </Text>
      </Pressable>
    </View>
  );
}

// ---------------------------------------
// COURSE SELECTOR
// ---------------------------------------

function CourseSelector({
  courses,
  value,
  onChange,
}) {
  const [visible, setVisible] = useState(false);

  const selectedCourse = courses.find(
    (course) => Number(course.id) === Number(value)
  );

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        className="min-h-12 flex-row items-center justify-between rounded-lg border border-gray-300 bg-white px-3"
      >
        <Text
          className={`flex-1 text-sm ${
            selectedCourse ? "text-black" : "text-gray-400"
          }`}
        >
          {selectedCourse?.name || "Select a course"}
        </Text>

        <ChevronDown size={19} color="#555555" />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[75%] rounded-t-3xl bg-white p-4">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-gray-900">
                Select Course
              </Text>

              <Pressable
                onPress={() => setVisible(false)}
                className="rounded-full bg-gray-100 p-2"
              >
                <X size={20} color="#333333" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {courses.map((course) => (
                <Pressable
                  key={course.id}
                  onPress={() => {
                    onChange(course.id);
                    setVisible(false);
                  }}
                  className={`mb-2 rounded-xl border p-4 ${
                    Number(value) === Number(course.id)
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      Number(value) === Number(course.id)
                        ? "text-blue-700"
                        : "text-gray-800"
                    }`}
                  >
                    {course.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

// ---------------------------------------
// MAIN COMPONENT
// ---------------------------------------

export default function TeacherFormEdit({
  onClose,
  teacher,
  onUpdate,
  setTeacher,
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    coursetitle_id: "",
    qualification: [""],
    experience: [""],
    specialization: [""],
    compliment: [""],
    course_payment: "",
    currency: "NGN",
    logo: null,
    cv: null,
  });

  const [courseTitles, setCourseTitles] = useState([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  // ---------------------------------------
  // FETCH PROFILE
  // ---------------------------------------

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get("/api/teacher-single");

      if (!res.data.status) {
        setError(res.data.message || "Failed to load profile.");
      } else if (setTeacher) {
        setTeacher(res.data.teacher);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Teacher profile not completed");
      } else {
        setError("Failed to load profile");
      }
    } finally {
      setLoading(false);
    }
  }, [setTeacher]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // ---------------------------------------
  // FETCH COURSES
  // ---------------------------------------

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoadingCourses(true);

        const res = await api.get("/api/coursetitles");

        setCourseTitles(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch courses error:", err);

        Alert.alert(
          "Error",
          "Failed to load course titles."
        );
      } finally {
        setLoadingCourses(false);
      }
    };

    fetchCourses();
  }, []);

  // ---------------------------------------
  // PARSE PROFILE ARRAYS
  // ---------------------------------------

  useEffect(() => {
    if (!teacher) return;

    const parseArray = (value) => {
      if (Array.isArray(value)) {
        return value.length ? value : [""];
      }

      if (typeof value === "string") {
        try {
          const parsed = JSON.parse(value);

          return Array.isArray(parsed)
            ? parsed
            : [value];
        } catch {
          return value ? [value] : [""];
        }
      }

      return [""];
    };

    setForm({
      coursetitle_id: teacher.coursetitle_id || "",

      qualification: parseArray(teacher.qualification),
      experience: parseArray(teacher.experience),
      specialization: parseArray(teacher.specialization),
      compliment: parseArray(teacher.compliment),

      course_payment: teacher.course_payment || "",
      currency: teacher.currency || "NGN",

      logo: teacher.logo || null,
      cv: teacher.cv || null,
    });

    setLoading(false);
  }, [teacher]);

  // ---------------------------------------
  // FIND OTHER COURSE
  // ---------------------------------------

  const otherCourseId = courseTitles.find(
    (course) =>
      course.name?.toLowerCase() === "other"
  )?.id;

  // ---------------------------------------
  // PICK LOGO
  // ---------------------------------------

  const pickLogo = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission required",
          "Please allow photo library access to upload your logo."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const asset = result.assets[0];

      setForm((previous) => ({
        ...previous,
        logo: {
          uri: asset.uri,
          name: asset.fileName || `teacher-logo-${Date.now()}.jpg`,
          type: asset.mimeType || "image/jpeg",
        },
      }));
    } catch (err) {
      console.error("Logo picker error:", err);

      Alert.alert("Error", "Unable to select logo.");
    }
  };

  // ---------------------------------------
  // PICK CV
  // ---------------------------------------

  const pickCV = async () => {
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

      if (result.canceled || !result.assets?.length) {
        return;
      }

      const file = result.assets[0];

      setForm((previous) => ({
        ...previous,
        cv: {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || "application/pdf",
        },
      }));
    } catch (err) {
      console.error("CV picker error:", err);

      Alert.alert("Error", "Unable to select CV.");
    }
  };

  // ---------------------------------------
  // COURSE SELECTION
  // ---------------------------------------

  const handleCourseChange = (selectedId) => {
    setForm((previous) => ({
      ...previous,
      coursetitle_id: selectedId,

      specialization:
        Number(selectedId) === Number(otherCourseId)
          ? previous.specialization.length
            ? previous.specialization
            : [""]
          : [],
    }));
  };

  // ---------------------------------------
  // FILE CHECK
  // ---------------------------------------

  const appendFile = (formData, key, file) => {
    if (
      file &&
      typeof file === "object" &&
      file.uri
    ) {
      formData.append(key, {
        uri: file.uri,
        name: file.name || `${key}-upload`,
        type: file.type || "application/octet-stream",
      });
    }
  };

  // ---------------------------------------
  // SUBMIT FORM
  // ---------------------------------------

  const submitForm = async () => {
    if (!form.coursetitle_id) {
      Alert.alert(
        "Required",
        "Please select a course title."
      );
      return;
    }

    if (
      Number(form.coursetitle_id) === Number(otherCourseId) &&
      (
        !form.specialization.length ||
        !form.specialization.some(
          (item) => item.trim() !== ""
        )
      )
    ) {
      Alert.alert(
        "Required",
        "Please enter your specialization."
      );
      return;
    }

    setSaving(true);
    setErrors({});
    setError("");

    const fd = new FormData();

    Object.keys(form).forEach((key) => {
      const value = form[key];

      // ARRAY FIELDS
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          fd.append(`${key}[${index}]`, item);
        });

        return;
      }

      // FILE FIELDS
      if (key === "logo" || key === "cv") {
        // Existing server URL: do not upload it again.
        if (typeof value === "string") {
          return;
        }

        appendFile(fd, key, value);
        return;
      }

      // NORMAL FIELDS
      if (value !== null && value !== "") {
        fd.append(key, String(value));
      }
    });

    try {
      const res = await api.post(
        "/api/teacher-form?_method=PUT",
        fd,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      Alert.alert(
        "Success",
        "Teacher profile updated successfully."
      );

      if (onUpdate) {
        onUpdate(res.data.data);
      }

      if (setTeacher && res.data.data) {
        setTeacher(res.data.data);
      }

      onClose?.();

      fetchProfile();
    } catch (err) {
      console.error("Update teacher profile error:", err);

      if (err.response?.status === 422) {
        const validationErrors =
          err.response.data.errors || {};

        setErrors(validationErrors);

        const firstError = Object.values(
          validationErrors
        )[0]?.[0];

        Alert.alert(
          "Validation Error",
          firstError || "Please fix the errors."
        );
      } else {
        Alert.alert(
          "Error",
          err.response?.data?.message ||
            "Something went wrong."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------
  // LOADING
  // ---------------------------------------

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-8">
        <ActivityIndicator size="large" color="#2563eb" />

        <Text className="mt-3 text-sm text-gray-500">
          Loading teacher profile...
        </Text>
      </View>
    );
  }

  // ---------------------------------------
  // PROFILE ERROR
  // ---------------------------------------

  if (error && !teacher) {
    return (
      <View className="flex-1 items-center justify-center bg-white p-6">
        <Text className="mb-4 text-center text-sm text-red-600">
          {error}
        </Text>

        <Pressable
          onPress={fetchProfile}
          className="rounded-lg bg-blue-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">
            Try Again
          </Text>
        </Pressable>
      </View>
    );
  }

  // ---------------------------------------
  // MAIN UI
  // ---------------------------------------

  return (
    <View className="flex-1 bg-white">

      {/* HEADER */}
      <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-4">
        <Text className="text-lg font-bold text-gray-900">
          Edit Teacher Profile
        </Text>

        <Pressable
          onPress={onClose}
          className="rounded-full bg-gray-100 p-2"
        >
          <X size={22} color="#333333" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 35,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* COURSE TITLE */}
        <View className="mb-5">
          <Text className="mb-2 text-sm font-semibold text-gray-800">
            Course Title
          </Text>

          {loadingCourses ? (
            <View className="h-12 flex-row items-center rounded-xl bg-gray-100 px-4">
              <ActivityIndicator
                size="small"
                color="#2563eb"
              />

              <Text className="ml-3 text-sm text-gray-500">
                Loading courses...
              </Text>
            </View>
          ) : (
            <CourseSelector
              courses={courseTitles}
              value={form.coursetitle_id}
              onChange={handleCourseChange}
            />
          )}
        </View>

        {/* SPECIALIZATION */}
        {Number(form.coursetitle_id) === Number(otherCourseId) && (
          <ArrayInput
            label="Specialization"
            values={form.specialization}
            onChange={(values) =>
              setForm((previous) => ({
                ...previous,
                specialization: values,
              }))
            }
            placeholder="e.g. Advanced Tajweed"
          />
        )}

        {/* EXPERIENCE */}
        <ArrayInput
          label="Course Title Optional"
          values={form.experience}
          onChange={(values) =>
            setForm((previous) => ({
              ...previous,
              experience: values,
            }))
          }
          placeholder="Enter experience"
          error={errors["experience.0"]?.[0]}
        />

        {/* QUALIFICATION */}
        <ArrayInput
          label="Qualification"
          values={form.qualification}
          onChange={(values) =>
            setForm((previous) => ({
              ...previous,
              qualification: values,
            }))
          }
          placeholder="e.g. BA Arabic Studies"
        />

        {/* COMPLIMENT */}
        <ArrayInput
          label="Compliment"
          values={form.compliment}
          onChange={(values) =>
            setForm((previous) => ({
              ...previous,
              compliment: values,
            }))
          }
          placeholder="Write a short message to students..."
        />

        {/* COURSE PAYMENT */}
        <View className="mb-5">
          <Text className="mb-2 text-sm font-semibold text-gray-800">
            Course Payment
          </Text>

          <TextInput
            value={String(form.course_payment)}
            onChangeText={(value) =>
              setForm((previous) => ({
                ...previous,
                course_payment: value,
              }))
            }
            keyboardType="decimal-pad"
            placeholder="Enter course payment"
            placeholderTextColor="#9ca3af"
            className="rounded-lg border border-gray-300 bg-white px-3 py-3 text-black"
          />

          {errors.course_payment?.[0] && (
            <Text className="mt-1 text-xs text-red-600">
              {errors.course_payment[0]}
            </Text>
          )}
        </View>

        {/* CURRENCY */}
        <View className="mb-5">
          <Text className="mb-2 text-sm font-semibold text-gray-800">
            Currency
          </Text>

          <View className="flex-row gap-2">
            {["NGN", "USD", "GBP", "EUR"].map((currency) => (
              <Pressable
                key={currency}
                onPress={() =>
                  setForm((previous) => ({
                    ...previous,
                    currency,
                  }))
                }
                className={`rounded-lg border px-4 py-3 ${
                  form.currency === currency
                    ? "border-blue-600 bg-blue-50"
                    : "border-gray-300 bg-white"
                }`}
              >
                <Text
                  className={`text-sm font-semibold ${
                    form.currency === currency
                      ? "text-blue-700"
                      : "text-gray-700"
                  }`}
                >
                  {currency}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* LOGO UPLOAD */}
        <View className="mb-6">
          <Text className="mb-3 text-sm font-semibold text-gray-800">
            Logo (Image)
          </Text>

          <Pressable
            onPress={pickLogo}
            className="flex-row items-center justify-center rounded-xl border border-blue-300 bg-blue-50 px-4 py-4"
          >
            <ImagePlus size={20} color="#2563eb" />

            <Text className="ml-2 font-semibold text-blue-700">
              Upload Logo
            </Text>
          </Pressable>

          {form.logo && (
            <View className="mt-3 flex-row items-center">
              <Image
                source={{
                  uri:
                    typeof form.logo === "string"
                      ? form.logo
                      : form.logo.uri,
                }}
                className="h-24 w-24 rounded-xl bg-gray-100"
                resizeMode="cover"
              />

              <Pressable
                onPress={() =>
                  setForm((previous) => ({
                    ...previous,
                    logo: null,
                  }))
                }
                className="ml-3 rounded-lg bg-red-50 p-3"
              >
                <Trash2 size={19} color="#dc2626" />
              </Pressable>
            </View>
          )}
        </View>

        {/* CV UPLOAD */}
        <View className="mb-7">
          <Text className="mb-3 text-sm font-semibold text-gray-800">
            CV (PDF / DOC)
          </Text>

          <Pressable
            onPress={pickCV}
            className="flex-row items-center justify-center rounded-xl border border-green-300 bg-green-50 px-4 py-4"
          >
            <FileText size={20} color="#15803d" />

            <Text className="ml-2 font-semibold text-green-700">
              Upload CV
            </Text>
          </Pressable>

          {form.cv && (
            <View className="mt-3 flex-row items-center rounded-lg bg-gray-100 p-3">
              <FileText size={22} color="#4b5563" />

              <Text
                numberOfLines={2}
                className="ml-3 flex-1 text-sm text-gray-700"
              >
                {typeof form.cv === "string"
                  ? form.cv.split("/").pop()
                  : form.cv.name}
              </Text>

              <Pressable
                onPress={() =>
                  setForm((previous) => ({
                    ...previous,
                    cv: null,
                  }))
                }
                className="ml-2 p-2"
              >
                <X size={19} color="#dc2626" />
              </Pressable>
            </View>
          )}
        </View>

        {/* SAVE */}
        <Pressable
          onPress={submitForm}
          disabled={saving || loadingCourses}
          className={`min-h-12 flex-row items-center justify-center rounded-xl px-4 py-3 ${
            saving || loadingCourses
              ? "bg-blue-300"
              : "bg-blue-600"
          }`}
        >
          {saving ? (
            <>
              <ActivityIndicator
                size="small"
                color="#ffffff"
              />

              <Text className="ml-2 font-bold text-white">
                Saving...
              </Text>
            </>
          ) : (
            <Text className="font-bold text-white">
              Save Changes
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}
