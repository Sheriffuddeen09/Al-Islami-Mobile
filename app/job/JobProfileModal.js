
import { useState } from "react";

import {
    ActivityIndicator,
    Modal,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import Toast from "react-native-toast-message";
import api from "../Api/axios";
import JobCreatorForm from "./JobCreatorForm";
import JobFinderForm from "./JobFinderForm";

export default function JobProfileModal({
    show,
    onClose,
    fetchJobProfile,
    setShowSuccessModal,
}) {
    const [step, setStep] = useState(1);
    const [profileType, setProfileType] = useState("");
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    const resetModal = () => {
        setStep(1);
        setProfileType("");
        setErrors({});
        onClose();
    };

    const showSuccess = (message) => {
        Toast.show({
          type: "success",
          text1: message,
        });
      };
      
    const onSubmit = async (formData) => {
        try {
            setLoading(true);
            setErrors({});

            await api.post(
                "/api/job-profile",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            showSuccess.success("Profile created successfully.");

            await fetchJobProfile();

            setStep(1);
            setProfileType("");
            onClose();

            setShowSuccessModal(true);
        } catch (error) {
            console.error("Create job profile error:", error);

            if (error.response?.status === 422) {
                setErrors(error.response.data.errors || {});
                showSuccess.error("Please correct the highlighted fields.");
            } else {
                showSuccess.error("Something went wrong.");
            }
        } finally {
            setLoading(false);
        }
    };

    if (!show) return null;

    return (
        <Modal
            visible={show}
            transparent
            animationType="slide"
            onRequestClose={resetModal}
        >
            <View className="flex-1 bg-black/60 justify-center p-3">
                <View className="bg-white rounded-3xl overflow-hidden max-h-[94%]">

                    {/* Header */}
                    <View className="flex-row items-center justify-between px-5 py-5 border-b border-gray-200">
                        <View className="flex-1 pr-3">
                            <Text className="text-xl font-bold text-gray-900">
                                Create Job Profile
                            </Text>

                            <Text className="text-sm text-gray-500 mt-1">
                                Choose how you want to use the Jobs platform.
                            </Text>
                        </View>

                        <TouchableOpacity
                            onPress={resetModal}
                            disabled={loading}
                            className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={23}
                                color="#374151"
                            />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            paddingBottom: 30,
                        }}
                    >
                        {/* Progress */}
                        <View className="px-6 pt-6">
                            <View className="flex-row items-center">

                                <View
                                    className={`w-10 h-10 rounded-full items-center justify-center ${
                                        step >= 1
                                            ? "bg-blue-600"
                                            : "bg-gray-200"
                                    }`}
                                >
                                    <Text className="text-white font-bold">
                                        1
                                    </Text>
                                </View>

                                <View className="flex-1 h-1 bg-gray-200 mx-3 rounded-full overflow-hidden">
                                    <View
                                        className={`h-full rounded-full ${
                                            step === 2
                                                ? "w-full bg-blue-600"
                                                : "w-0"
                                        }`}
                                    />
                                </View>

                                <View
                                    className={`w-10 h-10 rounded-full items-center justify-center ${
                                        step >= 2
                                            ? "bg-blue-600"
                                            : "bg-gray-200"
                                    }`}
                                >
                                    <Text
                                        className={`font-bold ${
                                            step >= 2
                                                ? "text-white"
                                                : "text-gray-500"
                                        }`}
                                    >
                                        2
                                    </Text>
                                </View>
                            </View>

                            <View className="flex-row justify-between mt-2">
                                <Text className="text-xs text-gray-500">
                                    Profile type
                                </Text>

                                <Text className="text-xs text-gray-500">
                                    Profile details
                                </Text>
                            </View>
                        </View>

                        {/* Step 1 */}
                        {step === 1 && (
                            <View className="p-5">
                                <Text className="text-xl font-bold text-gray-900 text-center">
                                    Select Your Profile
                                </Text>

                                <Text className="text-sm text-gray-500 text-center mt-2 leading-6">
                                    You can create either a company profile or a personal job seeker profile.
                                </Text>

                                <View className="gap-5 mt-6">

                                    {/* Job Creator */}
                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        onPress={() =>
                                            setProfileType("creator")
                                        }
                                        className={`rounded-2xl border-2 p-5 ${
                                            profileType === "creator"
                                                ? "border-blue-600 bg-blue-50"
                                                : "border-gray-200 bg-white"
                                        }`}
                                    >
                                        <View className="flex-row items-center justify-between">
                                            <View className="w-16 h-16 rounded-2xl bg-blue-100 items-center justify-center">
                                                <MaterialCommunityIcons
                                                    name="briefcase"
                                                    size={32}
                                                    color="#2563EB"
                                                />
                                            </View>

                                            {profileType === "creator" && (
                                                <Ionicons
                                                    name="checkmark-circle"
                                                    size={25}
                                                    color="#2563EB"
                                                />
                                            )}
                                        </View>

                                        <Text className="text-xl font-bold text-gray-900 mt-5">
                                            Job Creator
                                        </Text>

                                        <Text className="text-sm text-gray-600 mt-2 leading-6">
                                            Create a company profile and post jobs to hire talented candidates.
                                        </Text>

                                        <View className="mt-5 gap-3">
                                            {[
                                                "Post unlimited jobs",
                                                "Manage applicants",
                                                "Company branding",
                                                "Shortlist candidates",
                                            ].map((item, index) => (
                                                <View
                                                    key={index}
                                                    className="flex-row items-center"
                                                >
                                                    <Ionicons
                                                        name="checkmark-circle"
                                                        size={18}
                                                        color="#2563EB"
                                                    />

                                                    <Text className="text-sm text-gray-700 ml-2">
                                                        {item}
                                                    </Text>
                                                </View>
                                            ))}
                                        </View>
                                    </TouchableOpacity>

                                    {/* Job Finder */}
                                    <TouchableOpacity
                                        activeOpacity={0.85}
                                        onPress={() =>
                                            setProfileType("finder")
                                        }
                                        className={`rounded-2xl border-2 p-5 ${
                                            profileType === "finder"
                                                ? "border-green-600 bg-green-50"
                                                : "border-gray-200 bg-white"
                                        }`}
                                    >
                                        <View className="flex-row items-center justify-between">
                                            <View className="w-16 h-16 rounded-2xl bg-green-100 items-center justify-center">
                                                <Ionicons
                                                    name="person"
                                                    size={32}
                                                    color="#16A34A"
                                                />
                                            </View>

                                            {profileType === "finder" && (
                                                <Ionicons
                                                    name="checkmark-circle"
                                                    size={25}
                                                    color="#16A34A"
                                                />
                                            )}
                                        </View>

                                        <Text className="text-xl font-bold text-gray-900 mt-5">
                                            Job Finder
                                        </Text>

                                        <Text className="text-sm text-gray-600 mt-2 leading-6">
                                            Build your professional profile and apply for jobs.
                                        </Text>

                                        <View className="mt-5 gap-3">
                                            {[
                                                "Upload CV",
                                                "Showcase portfolio",
                                                "Add skills",
                                                "Receive job offers",
                                            ].map((item, index) => (
                                                <View
                                                    key={index}
                                                    className="flex-row items-center"
                                                >
                                                    <Ionicons
                                                        name="checkmark-circle"
                                                        size={18}
                                                        color="#16A34A"
                                                    />

                                                    <Text className="text-sm text-gray-700 ml-2">
                                                        {item}
                                                    </Text>
                                                </View>
                                            ))}
                                        </View>
                                    </TouchableOpacity>
                                </View>

                                {/* Continue */}
                                <TouchableOpacity
                                    disabled={!profileType}
                                    onPress={() => setStep(2)}
                                    activeOpacity={0.8}
                                    className={`flex-row items-center justify-center rounded-xl py-4 mt-7 ${
                                        profileType
                                            ? "bg-blue-600"
                                            : "bg-gray-300"
                                    }`}
                                >
                                    <Text className="text-white font-bold text-base mr-2">
                                        Continue
                                    </Text>

                                    <Ionicons
                                        name="chevron-forward"
                                        size={21}
                                        color="#FFFFFF"
                                    />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Step 2 */}
                        {step === 2 && (
                            <View className="p-5">

                                {/* Back */}
                                <TouchableOpacity
                                    onPress={() => setStep(1)}
                                    disabled={loading}
                                    className="flex-row items-center self-start border border-gray-300 rounded-xl px-5 py-3 mb-6"
                                >
                                    <Ionicons
                                        name="chevron-back"
                                        size={20}
                                        color="#374151"
                                    />

                                    <Text className="text-gray-700 font-semibold ml-1">
                                        Back
                                    </Text>
                                </TouchableOpacity>

                                {profileType === "creator" && (
                                    <View>
                                        <Text className="text-2xl font-bold text-gray-900 text-center mb-5">
                                            Create Job Creator Profile
                                        </Text>

                                        <JobCreatorForm
                                            onSubmit={onSubmit}
                                            loading={loading}
                                            errors={errors}
                                        />
                                    </View>
                                )}

                                {profileType === "finder" && (
                                    <View>
                                        <Text className="text-2xl font-bold text-gray-900 text-center mb-5">
                                            Create Job Finder Profile
                                        </Text>

                                        <JobFinderForm
                                            onSubmit={onSubmit}
                                            loading={loading}
                                            errors={errors}
                                        />
                                    </View>
                                )}

                                {loading && (
                                    <View className="flex-row items-center justify-center mt-4">
                                        <ActivityIndicator
                                            color="#2563EB"
                                        />

                                        <Text className="text-gray-600 ml-2">
                                            Creating your profile...
                                        </Text>
                                    </View>
                                )}
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}
