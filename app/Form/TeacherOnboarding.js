
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Modal,
    Image,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Alert,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";

import {
    X,
    ChevronDown,
    Check,
    Upload,
    FileText,
    Image as ImageIcon,
    ArrowRight,
} from "lucide-react-native";

import { useRouter } from "expo-router";
import api from "../Api/axios";

export default function TeacherOnboarding({
    onProfileCompleted,
    onClose,
    setNotification,
}) {
    const router = useRouter();

    const [specialization, setSpecialization] = useState("");
    const [payment, setPayment] = useState("");
    const [currency, setCurrency] = useState("");

    const [loading, setLoading] = useState(false);
    const [loadingCourses, setLoadingCourses] = useState(true);

    const [compliment, setCompliment] = useState("");
    const [qualification, setQualification] = useState("");
    const [experience, setExperience] = useState("");

    const [logo, setLogo] = useState(null);
    const [cv, setCv] = useState(null);

    const [coursetitles, setCoursetitles] = useState([]);
    const [coursetitle_id, setCoursetitleId] = useState("");

    const [showCoursePicker, setShowCoursePicker] = useState(false);
    const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);

    // ---------------------------------------
    // NOTIFICATION
    // ---------------------------------------

    const notify = (message, type = "error") => {
        if (setNotification) {
            setNotification({ message, type });
        } else {
            Alert.alert(
                type === "success" ? "Success" : "Notice",
                message
            );
        }
    };

    // ---------------------------------------
    // FETCH COURSES
    // ---------------------------------------

    useEffect(() => {
        const fetchCoursetitles = async () => {
            try {
                setLoadingCourses(true);

                const res = await api.get("/api/coursetitles");

                setCoursetitles(res.data);
            } catch (err) {
                console.log(
                    "Failed to fetch courses:",
                    err.response?.data || err
                );

                notify("Unable to load courses. Please try again.");
            } finally {
                setLoadingCourses(false);
            }
        };

        fetchCoursetitles();
    }, []);

    // ---------------------------------------
    // SELECTED COURSE
    // ---------------------------------------

    const selectedCourse = coursetitles.find(
        (c) => String(c.id) === String(coursetitle_id)
    );

    const isOtherCourse =
        selectedCourse?.name?.toLowerCase() === "other";

    // ---------------------------------------
    // SELECT ACADEMY LOGO
    // ---------------------------------------

    const handleFileChangeLogo = async () => {
        try {
            const permission =
                await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                notify("Please allow access to your photo library.");
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                quality: 0.8,
            });

            if (result.canceled) return;

            const asset = result.assets[0];

            setLogo({
                uri: asset.uri,
                name: asset.fileName || `academy-logo-${Date.now()}.jpg`,
                type: asset.mimeType || "image/jpeg",
            });
        } catch (err) {
            console.log("Logo picker error:", err);
            notify("Unable to select academy logo.");
        }
    };

    // ---------------------------------------
    // SELECT CV
    // ---------------------------------------

    const handleFileChangeCv = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: [
                    "application/pdf",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "text/plain",
                ],
                copyToCacheDirectory: true,
                multiple: false,
            });

            if (result.canceled) return;

            const asset = result.assets[0];

            setCv({
                uri: asset.uri,
                name: asset.name,
                type: asset.mimeType || "application/octet-stream",
                size: asset.size || 0,
            });
        } catch (err) {
            console.log("CV picker error:", err);
            notify("Unable to select CV.");
        }
    };

    // ---------------------------------------
    // SUBMIT FORM
    // ---------------------------------------

    const handleSubmit = async () => {
        if (loading) return;

        setLoading(true);

        if (!coursetitle_id) {
            notify("Please select a course.");
            setLoading(false);
            return;
        }

        if (isOtherCourse && !specialization.trim()) {
            notify("Please specify your Teaching Course.");
            setLoading(false);
            return;
        }

        const form = new FormData();

        form.append("coursetitle_id", String(coursetitle_id));
        form.append("specialization", specialization);
        form.append("course_payment", payment);
        form.append("currency", currency);
        form.append("compliment", compliment);
        form.append("experience", experience);
        form.append("qualification", qualification);

        if (logo) {
            form.append("logo", {
                uri: logo.uri,
                name: logo.name,
                type: logo.type,
            });
        }

        if (cv) {
            form.append("cv", {
                uri: cv.uri,
                name: cv.name,
                type: cv.type,
            });
        }

        try {
            const res = await api.post(
                "/api/admin/teacher/save",
                form,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            // Update dashboard immediately
            if (onProfileCompleted) {
                onProfileCompleted((prev) => ({
                    ...prev,
                    teacher_profile_completed: true,
                }));
            }

            notify(
                res.data.message || "Saved successfully!",
                "success"
            );

            // Close modal
            if (onClose) {
                onClose();
            }

            // Navigate to dashboard
            setTimeout(() => {
                router.replace("/admin/dashboard");
            }, 1000);

        } catch (err) {
            console.log(
                "Teacher onboarding error:",
                err.response?.data || err
            );

            const messages = err.response?.data?.errors
                ? Object.values(err.response.data.errors)
                    .flat()
                    .join("\n")
                : err.response?.data?.message ||
                  "Something went wrong!";

            notify(messages, "error");

        } finally {
            setLoading(false);
        }
    };

    // ---------------------------------------
    // REUSABLE INPUT STYLE
    // ---------------------------------------

    const inputClass =
        "w-full border border-blue-400 rounded-xl px-3 py-3 text-gray-800 bg-white";

    // ---------------------------------------
    // MAIN UI
    // ---------------------------------------

    return (
        <Modal
            visible={true}
            transparent={true}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                className="flex-1 bg-black/60 justify-center px-3"
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View className="bg-white rounded-2xl max-h-[85%] overflow-hidden shadow-2xl">

                    {/* HEADER */}
                    <View className="flex-row items-center justify-between px-4 py-4 border-b border-gray-200">
                        <Text className="text-xl font-bold text-gray-800 flex-1">
                            Become an Arabic Teacher
                        </Text>

                        <TouchableOpacity
                            onPress={onClose}
                            className="p-2 rounded-full bg-gray-100"
                        >
                            <X size={23} color="#374151" />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        className="px-4"
                        contentContainerStyle={{ paddingBottom: 25 }}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={true}
                    >

                        {/* COURSE SELECTION */}
                        <Text className="text-gray-700 font-semibold mt-5 mb-2">
                            Select Teaching Course
                        </Text>

                        {loadingCourses ? (
                            <View className="flex-row items-center justify-center border border-gray-200 rounded-xl p-4">
                                <ActivityIndicator
                                    size="small"
                                    color="#3B82F6"
                                />

                                <Text className="text-gray-500 ml-3">
                                    Loading courses...
                                </Text>
                            </View>
                        ) : (
                            <TouchableOpacity
                                onPress={() => setShowCoursePicker(true)}
                                className="flex-row items-center justify-between border border-blue-400 rounded-xl p-3"
                            >
                                <Text
                                    className={`flex-1 ${
                                        selectedCourse
                                            ? "text-gray-800"
                                            : "text-gray-400"
                                    }`}
                                >
                                    {selectedCourse?.name || "Select Course"}
                                </Text>

                                <ChevronDown
                                    size={21}
                                    color="#6B7280"
                                />
                            </TouchableOpacity>
                        )}

                        {/* COURSE PICKER MODAL */}
                        <Modal
                            visible={showCoursePicker}
                            transparent
                            animationType="slide"
                            onRequestClose={() =>
                                setShowCoursePicker(false)
                            }
                        >
                            <View className="flex-1 justify-end bg-black/50">
                                <View className="bg-white rounded-t-3xl max-h-[70%] p-5">

                                    <View className="flex-row justify-between items-center mb-4">
                                        <Text className="text-lg font-bold text-gray-800">
                                            Select Course
                                        </Text>

                                        <TouchableOpacity
                                            onPress={() =>
                                                setShowCoursePicker(false)
                                            }
                                        >
                                            <X
                                                size={24}
                                                color="#374151"
                                            />
                                        </TouchableOpacity>
                                    </View>

                                    <ScrollView>
                                        {coursetitles.map((course) => (
                                            <TouchableOpacity
                                                key={course.id}
                                                onPress={() => {
                                                    setCoursetitleId(
                                                        String(course.id)
                                                    );

                                                    setSpecialization("");

                                                    setShowCoursePicker(false);
                                                }}
                                                className="flex-row items-center justify-between py-4 border-b border-gray-100"
                                            >
                                                <Text className="text-gray-800 text-base">
                                                    {course.name}
                                                </Text>

                                                {String(course.id) ===
                                                    String(coursetitle_id) && (
                                                    <Check
                                                        size={20}
                                                        color="#16A34A"
                                                    />
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>
                            </View>
                        </Modal>

                        {/* OTHER COURSE */}
                        <TextInput
                            value={specialization}
                            onChangeText={setSpecialization}
                            placeholder="Other Course (Specify)"
                            placeholderTextColor="#9CA3AF"
                            editable={isOtherCourse}
                            className={`mt-4 ${inputClass} ${
                                !isOtherCourse
                                    ? "bg-gray-100 border-gray-300"
                                    : ""
                            }`}
                        />

                        {/* EXPERIENCE / COURSE TITLE */}
                        <TextInput
                            value={experience}
                            onChangeText={setExperience}
                            placeholder="Course Title (Optional)"
                            placeholderTextColor="#9CA3AF"
                            className={`mt-4 ${inputClass}`}
                        />

                        <Text className="text-xs text-gray-500 mt-2 mb-4">
                            You can indicate if you wish to take more than one course.
                        </Text>

                        {/* CURRENCY AND PAYMENT */}
                        <Text className="text-gray-700 font-semibold mb-2">
                            Course Payment
                        </Text>

                        <View className="flex-row gap-2 mb-5">

                            <TouchableOpacity
                                onPress={() =>
                                    setShowCurrencyPicker(true)
                                }
                                className="w-28 border border-blue-400 rounded-xl px-3 py-3 flex-row items-center justify-between"
                            >
                                <Text className="text-gray-800">
                                    {currency || "Currency"}
                                </Text>

                                <ChevronDown
                                    size={16}
                                    color="#6B7280"
                                />
                            </TouchableOpacity>

                            <TextInput
                                value={payment}
                                onChangeText={setPayment}
                                placeholder="Enter price"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="decimal-pad"
                                className={`flex-1 ${inputClass}`}
                            />
                        </View>

                        {/* CURRENCY PICKER */}
                        <Modal
                            visible={showCurrencyPicker}
                            transparent
                            animationType="fade"
                            onRequestClose={() =>
                                setShowCurrencyPicker(false)
                            }
                        >
                            <TouchableOpacity
                                activeOpacity={1}
                                onPress={() =>
                                    setShowCurrencyPicker(false)
                                }
                                className="flex-1 justify-center items-center bg-black/50 px-8"
                            >
                                <View className="bg-white rounded-2xl w-full p-5">
                                    <Text className="text-lg font-bold text-gray-800 mb-4">
                                        Select Currency
                                    </Text>

                                    {[
                                        { label: "USD ($)", value: "$" },
                                        { label: "NGN (₦)", value: "₦" },
                                        { label: "EUR (€)", value: "€" },
                                    ].map((item) => (
                                        <TouchableOpacity
                                            key={item.value}
                                            onPress={() => {
                                                setCurrency(item.value);
                                                setShowCurrencyPicker(false);
                                            }}
                                            className="py-4 border-b border-gray-100 flex-row justify-between"
                                        >
                                            <Text className="text-gray-800">
                                                {item.label}
                                            </Text>

                                            {currency === item.value && (
                                                <Check
                                                    size={20}
                                                    color="#16A34A"
                                                />
                                            )}
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </TouchableOpacity>
                        </Modal>

                        {/* COMPLIMENT */}
                        <Text className="text-gray-700 font-semibold mb-2">
                            Compliment
                        </Text>

                        <TextInput
                            value={compliment}
                            onChangeText={setCompliment}
                            placeholder="Write something about your teaching..."
                            placeholderTextColor="#9CA3AF"
                            multiline
                            textAlignVertical="top"
                            className={`${inputClass} min-h-28 mb-5`}
                        />

                        {/* ACADEMY LOGO */}
                        <Text className="text-gray-700 font-bold mb-3">
                            Academy Logo
                        </Text>

                        <View className="flex-row items-center gap-4 mb-6">

                            <TouchableOpacity
                                onPress={handleFileChangeLogo}
                                className="bg-blue-600 rounded-xl px-4 py-3 flex-row items-center gap-2"
                            >
                                <ImageIcon
                                    size={18}
                                    color="#FFFFFF"
                                />

                                <Text className="text-white font-bold">
                                    Upload Logo
                                </Text>
                            </TouchableOpacity>

                            {logo && (
                                <Image
                                    source={{ uri: logo.uri }}
                                    className="w-16 h-16 rounded-xl border border-gray-300"
                                    resizeMode="cover"
                                />
                            )}
                        </View>

                        {logo && (
                            <Text
                                className="text-xs text-gray-500 mb-4"
                                numberOfLines={1}
                            >
                                {logo.name}
                            </Text>
                        )}

                        {/* QUALIFICATION */}
                        <Text className="text-gray-700 font-semibold mb-2">
                            Qualification
                        </Text>

                        <TextInput
                            value={qualification}
                            onChangeText={setQualification}
                            placeholder="Enter your qualifications..."
                            placeholderTextColor="#9CA3AF"
                            multiline
                            textAlignVertical="top"
                            className={`${inputClass} min-h-28 mb-5`}
                        />

                        {/* CV */}
                        <Text className="text-gray-700 font-bold mb-3">
                            CV (Optional)
                        </Text>

                        <TouchableOpacity
                            onPress={handleFileChangeCv}
                            className="bg-blue-600 rounded-xl px-4 py-3 flex-row items-center justify-center gap-2 self-start"
                        >
                            <Upload
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-white font-bold">
                                Upload CV
                            </Text>
                        </TouchableOpacity>

                        {cv && (
                            <View className="flex-row items-center mt-3 p-3 bg-gray-100 rounded-xl">
                                <FileText
                                    size={22}
                                    color="#2563EB"
                                />

                                <View className="flex-1 ml-3">
                                    <Text
                                        className="text-gray-700 text-sm font-semibold"
                                        numberOfLines={1}
                                    >
                                        {cv.name}
                                    </Text>

                                    <Text className="text-gray-500 text-xs">
                                        {(cv.size / 1024).toFixed(2)} KB
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setCv(null)}
                                >
                                    <X
                                        size={20}
                                        color="#DC2626"
                                    />
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* SUBMIT */}
                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={loading || loadingCourses}
                            activeOpacity={0.8}
                            className={`mt-8 flex-row items-center justify-center rounded-xl py-4 ${
                                loading || loadingCourses
                                    ? "bg-green-600/60"
                                    : "bg-green-600"
                            }`}
                        >
                            {loading ? (
                                <>
                                    <ActivityIndicator
                                        color="#FFFFFF"
                                        size="small"
                                    />

                                    <Text className="text-white font-bold ml-2">
                                        Saving...
                                    </Text>
                                </>
                            ) : (
                                <>
                                    <Text className="text-white font-bold mr-2">
                                        Submit
                                    </Text>

                                    <ArrowRight
                                        size={21}
                                        color="#FFFFFF"
                                    />
                                </>
                            )}
                        </TouchableOpacity>

                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
