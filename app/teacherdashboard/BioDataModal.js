
import React, { useCallback, useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  X,
  Trash2,
  User,
  GraduationCap,
  BriefcaseBusiness,
  Plus,
} from "lucide-react-native";

import api from "../Api/axios";

export default function BiodataModal({ onClose, userId }) {
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bio, setBio] = useState(null);

  const [biodataList, setBiodataList] = useState([
    {
      marital_status: "",
      address: "",
      state: "",
      bio: "",
    },
  ]);

  // EDUCATION
  const [education, setEducation] = useState({
    school: "",
    course: "",
    year: "",
  });

  const [educationList, setEducationList] = useState([]);

  // CAREER
  const [career, setCareer] = useState({
    company: "",
    role: "",
    duration: "",
  });

  const [careerList, setCareerList] = useState([]);

  // FETCH BIODATA
  const fetchBio = useCallback(async () => {
    try {
      setFetching(true);

      const url = userId
        ? `/api/biodata/${userId}`
        : "/api/biodata/me";

      const res = await api.get(url);
      const data = res.data;

      setBio(data || null);

      if (!userId && data) {
        setBiodataList(
          data.biodata?.length
            ? data.biodata
            : [
                {
                  marital_status: data.marital_status || "",
                  address: data.address || "",
                  state: data.state || "",
                  bio: data.bio || "",
                },
              ]
        );

        setEducationList(data.educations || []);
        setCareerList(data.careers || []);
      } else if (userId && data) {
        setBiodataList(
          data.biodata?.length
            ? data.biodata
            : [
                {
                  marital_status: data.marital_status || "",
                  address: data.address || "",
                  state: data.state || "",
                  bio: data.bio || "",
                },
              ]
        );

        setEducationList(data.educations || []);
        setCareerList(data.careers || []);
      }
    } catch (err) {
      console.log("Biodata fetch error:", err);
      Alert.alert("Error", "Failed to load biodata.");
    } finally {
      setFetching(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchBio();
  }, [fetchBio]);

  // UPDATE BIODATA
  const updateBiodata = (index, field, value) => {
    setBiodataList((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  // ADD EDUCATION
  const addEducation = () => {
    if (
      !education.school.trim() &&
      !education.course.trim() &&
      !education.year.trim()
    ) {
      Alert.alert("Missing information", "Enter education details first.");
      return;
    }

    setEducationList((prev) => [
      ...prev,
      { ...education, id: `new-education-${Date.now()}` },
    ]);

    setEducation({
      school: "",
      course: "",
      year: "",
    });
  };

  // REMOVE EDUCATION
  const removeEducation = (index) => {
    setEducationList((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // ADD CAREER
  const addCareer = () => {
    if (
      !career.company.trim() &&
      !career.role.trim() &&
      !career.duration.trim()
    ) {
      Alert.alert("Missing information", "Enter career details first.");
      return;
    }

    setCareerList((prev) => [
      ...prev,
      { ...career, id: `new-career-${Date.now()}` },
    ]);

    setCareer({
      company: "",
      role: "",
      duration: "",
    });
  };

  // REMOVE CAREER
  const removeCareer = (index) => {
    setCareerList((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  // SAVE BIODATA
  const saveBio = async () => {
    try {
      setSaving(true);

      await api.post("/api/biodata", {
        biodata: biodataList,
        education: educationList,
        career: careerList,
      });

      Alert.alert(
        "Success",
        bio ? "Biodata updated successfully." : "Biodata saved successfully.",
        [
          {
            text: "OK",
            onPress: async () => {
              await fetchBio();
              onClose?.();
            },
          },
        ]
      );
    } catch (err) {
      console.log("Biodata save error:", err);

      Alert.alert("Error", "Save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        className="flex-1 bg-black/60 justify-center"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="flex-1 justify-center px-3 py-6">
          <View className="flex-1 bg-[var(--bg-color)] border border-white/20 rounded-3xl overflow-hidden">
            
            {/* HEADER */}
            <View className="flex-row items-center justify-between px-5 py-4 border-b border-white/10">
              <Text className="text-xl font-bold text-[var(--text-color)]">
                {userId ? "Edit Biodata" : "User Biodata"}
              </Text>

              <Pressable
                onPress={onClose}
                className="p-2 rounded-full bg-white/10"
                hitSlop={8}
              >
                <X size={22} color="#FFFFFF" />
              </Pressable>
            </View>

            {fetching ? (
              <View className="flex-1 items-center justify-center">
                <ActivityIndicator size="large" color="#8B5CF6" />
                <Text className="text-[var(--text-color)] mt-3 opacity-70">
                  Loading biodata...
                </Text>
              </View>
            ) : (
              <ScrollView
                className="flex-1"
                contentContainerStyle={{
                  padding: 18,
                  paddingBottom: 35,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* BIODATA */}
                <View className="mb-7">
                  <View className="flex-row items-center gap-2 mb-4">
                    <User size={22} color="#60A5FA" />
                    <Text className="text-lg font-bold text-[var(--text-color)]">
                      Biodata
                    </Text>
                  </View>

                  {biodataList.map((item, index) => (
                    <View
                      key={index}
                      className="bg-white/5 border border-white/10 p-4 rounded-2xl mb-3"
                    >
                      <TextInput
                        placeholder="State"
                        placeholderTextColor="#999999"
                        value={item.state || ""}
                        onChangeText={(value) =>
                          updateBiodata(index, "state", value)
                        }
                        className="w-full p-3 mb-3 bg-white text-black rounded-xl"
                      />

                      <TextInput
                        placeholder="Address"
                        placeholderTextColor="#999999"
                        value={item.address || ""}
                        onChangeText={(value) =>
                          updateBiodata(index, "address", value)
                        }
                        multiline
                        className="w-full p-3 mb-3 bg-white text-black rounded-xl min-h-14"
                      />

                      <TextInput
                        placeholder="Marital Status"
                        placeholderTextColor="#999999"
                        value={item.marital_status || ""}
                        onChangeText={(value) =>
                          updateBiodata(index, "marital_status", value)
                        }
                        className="w-full p-3 mb-3 bg-white text-black rounded-xl"
                      />

                      <TextInput
                        placeholder="Bio"
                        placeholderTextColor="#999999"
                        value={item.bio || ""}
                        onChangeText={(value) =>
                          updateBiodata(index, "bio", value)
                        }
                        multiline
                        textAlignVertical="top"
                        className="w-full p-3 bg-white text-black rounded-xl min-h-28"
                      />
                    </View>
                  ))}
                </View>

                {/* EDUCATION */}
                <View className="mb-7">
                  <View className="flex-row items-center gap-2 mb-4">
                    <GraduationCap size={23} color="#60A5FA" />

                    <Text className="text-lg font-bold text-[var(--text-color)]">
                      Education
                    </Text>
                  </View>

                  <View className="bg-white p-4 rounded-2xl">
                    <TextInput
                      placeholder="School"
                      placeholderTextColor="#888888"
                      value={education.school}
                      onChangeText={(value) =>
                        setEducation((prev) => ({
                          ...prev,
                          school: value,
                        }))
                      }
                      className="w-full p-3 mb-3 rounded-xl bg-gray-100 text-black"
                    />

                    <TextInput
                      placeholder="Course"
                      placeholderTextColor="#888888"
                      value={education.course}
                      onChangeText={(value) =>
                        setEducation((prev) => ({
                          ...prev,
                          course: value,
                        }))
                      }
                      className="w-full p-3 mb-3 rounded-xl bg-gray-100 text-black"
                    />

                    <TextInput
                      placeholder="Year"
                      placeholderTextColor="#888888"
                      value={education.year}
                      onChangeText={(value) =>
                        setEducation((prev) => ({
                          ...prev,
                          year: value,
                        }))
                      }
                      keyboardType="numeric"
                      className="w-full p-3 rounded-xl bg-gray-100 text-black"
                    />

                    <Pressable
                      onPress={addEducation}
                      className="flex-row items-center justify-center gap-2 bg-blue-600 p-3 rounded-xl mt-3"
                    >
                      <Plus size={19} color="#FFFFFF" />
                      <Text className="text-white font-semibold">
                        Add Education
                      </Text>
                    </Pressable>
                  </View>

                  {educationList.map((item, index) => (
                    <View
                      key={item.id || index}
                      className="bg-white text-black p-4 rounded-xl mt-3 flex-row items-center justify-between"
                    >
                      <View className="flex-1">
                        <Text className="font-semibold text-black">
                          {item.school}
                        </Text>

                        <Text className="text-sm text-gray-600 mt-1">
                          {item.course}
                        </Text>

                        {!!item.year && (
                          <Text className="text-xs text-gray-500 mt-1">
                            {item.year}
                          </Text>
                        )}
                      </View>

                      <Pressable
                        onPress={() => removeEducation(index)}
                        className="p-2"
                      >
                        <Trash2 size={19} color="#EF4444" />
                      </Pressable>
                    </View>
                  ))}
                </View>

                {/* CAREER */}
                <View className="mb-7">
                  <View className="flex-row items-center gap-2 mb-4">
                    <BriefcaseBusiness size={22} color="#60A5FA" />

                    <Text className="text-lg font-bold text-[var(--text-color)]">
                      Career
                    </Text>
                  </View>

                  <View className="bg-white p-4 rounded-2xl">
                    <TextInput
                      placeholder="Company"
                      placeholderTextColor="#888888"
                      value={career.company}
                      onChangeText={(value) =>
                        setCareer((prev) => ({
                          ...prev,
                          company: value,
                        }))
                      }
                      className="w-full p-3 mb-3 rounded-xl bg-gray-100 text-black"
                    />

                    <TextInput
                      placeholder="Role"
                      placeholderTextColor="#888888"
                      value={career.role}
                      onChangeText={(value) =>
                        setCareer((prev) => ({
                          ...prev,
                          role: value,
                        }))
                      }
                      className="w-full p-3 mb-3 rounded-xl bg-gray-100 text-black"
                    />

                    <TextInput
                      placeholder="Duration"
                      placeholderTextColor="#888888"
                      value={career.duration}
                      onChangeText={(value) =>
                        setCareer((prev) => ({
                          ...prev,
                          duration: value,
                        }))
                      }
                      className="w-full p-3 rounded-xl bg-gray-100 text-black"
                    />

                    <Pressable
                      onPress={addCareer}
                      className="flex-row items-center justify-center gap-2 bg-blue-600 p-3 rounded-xl mt-3"
                    >
                      <Plus size={19} color="#FFFFFF" />
                      <Text className="text-white font-semibold">
                        Add Career
                      </Text>
                    </Pressable>
                  </View>

                  {careerList.map((item, index) => (
                    <View
                      key={item.id || index}
                      className="bg-white p-4 rounded-xl mt-3 flex-row items-center justify-between"
                    >
                      <View className="flex-1">
                        <Text className="font-semibold text-black">
                          {item.company}
                        </Text>

                        <Text className="text-sm text-gray-600 mt-1">
                          {item.role}
                        </Text>

                        {!!item.duration && (
                          <Text className="text-xs text-gray-500 mt-1">
                            {item.duration}
                          </Text>
                        )}
                      </View>

                      <Pressable
                        onPress={() => removeCareer(index)}
                        className="p-2"
                      >
                        <Trash2 size={19} color="#EF4444" />
                      </Pressable>
                    </View>
                  ))}
                </View>

                {/* SAVE */}
                <Pressable
                  onPress={saveBio}
                  disabled={saving}
                  className={`w-full mt-2 p-4 rounded-2xl flex-row justify-center items-center gap-2 ${
                    saving ? "bg-purple-400" : "bg-purple-600"
                  }`}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text className="text-white font-bold text-base">
                      Save Biodata
                    </Text>
                  )}
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
