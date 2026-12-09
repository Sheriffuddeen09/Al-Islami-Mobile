
import React, { useEffect, useRef, useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Image,
    ActivityIndicator,
    Alert,
    Modal,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import CountryPicker from "react-native-country-picker-modal";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import {
    Home,
    Menu,
    X,
    ArrowLeft,
    ArrowRight,
    Eye,
    EyeOff,
    Check,
} from "lucide-react-native";

import api from "../Api/axios";

// Adjust these paths to match your mobile project's image folders.
const images = [
    require("./image/path_islam.png"),
    require("./image/dua_beneficial.png"),
    require("./image/dua.png"),
    require("./image/dua_success.png"),
];

const texts = [
    "O Allah benefit me with what you taught me, and teach me that which will benefit me, and grant me knowledge which will benefit me",
    "O Allah, I ask you for beneficiary knowledge, goodly provision and acceptable deeds",
    "My Lord, truly I am in need of whatever good you bestow upon me",
    "My Lord, Increase me in Knowledge",
];

const ErrorText = ({ children }) => {
    if (!children) return null;

    return (
        <Text className="text-red-600 text-xs mt-1">
            {children}
        </Text>
    );
};

const Field = ({
    label,
    value,
    onChangeText,
    error,
    placeholder,
    keyboardType = "default",
    secureTextEntry = false,
    rightElement,
    autoCapitalize = "none",
}) => (
    <View className="mb-5">
        <Text className="text-gray-800 font-semibold mb-2">
            {label}
        </Text>

        <View className="flex-row items-center border border-blue-200 rounded-xl bg-white px-3">
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder || label}
                placeholderTextColor="#9CA3AF"
                keyboardType={keyboardType}
                secureTextEntry={secureTextEntry}
                autoCapitalize={autoCapitalize}
                className="flex-1 py-3 text-black text-base"
            />

            {rightElement}
        </View>

        <ErrorText>{error}</ErrorText>
    </View>
);

const PrimaryButton = ({
    title,
    onPress,
    loading,
    disabled = false,
    color = "bg-blue-700",
}) => (
    <TouchableOpacity
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.8}
        className={`${color} rounded-xl px-5 py-3.5 flex-row items-center justify-center ${
            disabled || loading ? "opacity-60" : ""
        }`}
    >
        {loading ? (
            <ActivityIndicator color="#FFFFFF" />
        ) : (
            <Text className="text-white font-bold text-base">
                {title}
            </Text>
        )}
    </TouchableOpacity>
);

export default function RegisterPage() {
    const router = useRouter();

    const [menuOpen, setMenuOpen] = useState(false);
    const [steps, setSteps] = useState(1);

    // Step 1
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [dob, setDob] = useState("");
    const [gender, setGender] = useState("");

    // Step 2
    const [role, setRole] = useState("");

    // Step 3
    const [email, setEmail] = useState("");
    const [countryCode, setCountryCode] = useState("234");
    const [phonenumber, setPhonenumber] = useState("");
    const [location, setLocation] = useState("");
    const [phoneCountry, setPhoneCountry] = useState("NG");

    // OTP
    const [otpSent, setOtpSent] = useState(false);
    const [otpBoxes, setOtpBoxes] = useState(["", "", "", "", "", ""]);
    const inputsRef = useRef([]);

    // Step 5
    const [password, setPassword] = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

    // Step 6
    const [privacy, setPrivacy] = useState(false);

    // General
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [resendTimer, setResendTimer] = useState(0);

    // Country pickers
    const [locationPickerVisible, setLocationPickerVisible] = useState(false);
    const [phonePickerVisible, setPhonePickerVisible] = useState(false);
    const [datePickerVisible, setDatePickerVisible] = useState(false);

    // Text and image slider
    const [textIndex, setTextIndex] = useState(0);
    const [imageIndex, setImageIndex] = useState(0);

    useEffect(() => {
        if (resendTimer <= 0) return;

        const timer = setTimeout(() => {
            setResendTimer((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => clearTimeout(timer);
    }, [resendTimer]);

    useEffect(() => {
        const timer = setInterval(() => {
            setTextIndex((previous) => (previous + 1) % texts.length);
            setImageIndex((previous) => (previous + 1) % images.length);
        }, 5000);

        return () => clearInterval(timer);
    }, []);

    const clearError = (field) => {
        setErrors((previous) => ({
            ...previous,
            [field]: "",
        }));
    };

    const previousStep = () => {
        setErrors({});
        setSteps((previous) => Math.max(1, previous - 1));
    };

    const getCountryName = (country) => {
        return country?.name || "";
    };

    // -------------------------------------------------
    // STEP 1: PERSONAL INFORMATION
    // -------------------------------------------------

    const validateError = () => {
        const newErrors = {};

        if (!firstName.trim()) {
            newErrors.firstName = "First name is required";
        }

        if (!lastName.trim()) {
            newErrors.lastName = "Last name is required";
        }

        if (!dob) {
            newErrors.dob = "Date of birth is required";
        }

        if (!gender) {
            newErrors.gender = "Gender is required";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleNext = () => {
        if (!validateError()) return;

        setErrors({});
        setSteps(2);
    };

    // -------------------------------------------------
    // STEP 2: ACCOUNT TYPE
    // -------------------------------------------------

    const handleNextRole = () => {
        if (!role) {
            setErrors({
                role: "Please select an account type",
            });
            return;
        }

        setErrors({});
        setSteps(3);
    };

    // -------------------------------------------------
    // STEP 3: CONTACT INFORMATION
    // -------------------------------------------------

    const sendOtp = async () => {
        try {
            await api.post("/api/send-otp", { email });
            setOtpSent(true);
            return true;
        } catch (error) {
            setErrors({
                general: "Failed to send OTP. Please try again.",
            });
            return false;
        }
    };

    const handleContactNext = async () => {
        const newErrors = {};

        if (!email.trim()) {
            newErrors.email = "Email is required";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            newErrors.email = "Enter a valid email address";
        }

        if (!location) {
            newErrors.location = "Please select your country";
        }

        const fullPhone = `+${phonenumber}`;

        const parsedPhone = parsePhoneNumberFromString(fullPhone);

        if (!phonenumber || !parsedPhone || !parsedPhone.isValid()) {
            newErrors.phonenumber = "Please enter a valid phone number";
        } else if (
            phoneCountry &&
            parsedPhone.country &&
            parsedPhone.country !== phoneCountry
        ) {
            newErrors.phonenumber = "Phone number does not match its selected country";
        }

        if (
            location &&
            phoneCountry &&
            parsedPhone?.country &&
            parsedPhone.country !== phoneCountry
        ) {
            newErrors.location =
                "Phone number does not match the selected country";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setLoading(true);
        setErrors({});

        try {
            const emailCheck = await api.post("/api/check-email", {
                email: email.trim(),
            });

            if (emailCheck.data.exists) {
                setErrors({
                    email: "Email already exists. Please login.",
                });
                return;
            }

            const phoneWithoutCode = phonenumber.startsWith(countryCode)
                ? phonenumber.slice(countryCode.length)
                : phonenumber;

            const phoneCheck = await api.post("/api/check-phone", {
                phone: phoneWithoutCode,
                phone_country_code: `+${countryCode}`,
            });

            if (phoneCheck.data.exists) {
                setErrors({
                    phonenumber: "Phone number already exists.",
                });
                return;
            }

            const sent = await sendOtp();

            if (sent) {
                setSteps(4);
            }
        } catch (error) {
            console.log(
                "Contact validation error:",
                error.response?.data || error
            );

            const apiErrors = error.response?.data?.errors;

            if (apiErrors?.email) {
                setErrors((previous) => ({
                    ...previous,
                    email: apiErrors.email[0],
                }));
            }

            if (apiErrors?.phone) {
                setErrors((previous) => ({
                    ...previous,
                    phonenumber: apiErrors.phone[0],
                }));
            }

            if (!apiErrors) {
                setErrors({
                    general:
                        error.response?.data?.message ||
                        "Unable to verify your contact information.",
                });
            }
        } finally {
            setLoading(false);
        }
    };

    // -------------------------------------------------
    // STEP 4: OTP VERIFICATION
    // -------------------------------------------------

    const handleOtpChange = (value, index) => {
        if (!/^\d*$/.test(value)) return;

        const updated = [...otpBoxes];

        // Support entering or pasting multiple digits into a box.
        const digits = value.replace(/\D/g, "").slice(0, 6);

        if (digits.length > 1) {
            digits.split("").forEach((digit, position) => {
                if (index + position < 6) {
                    updated[index + position] = digit;
                }
            });

            setOtpBoxes(updated);

            const nextIndex = Math.min(index + digits.length, 5);
            inputsRef.current[nextIndex]?.focus();
            clearError("otp");
            return;
        }

        updated[index] = digits;
        setOtpBoxes(updated);

        if (digits && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }

        clearError("otp");
    };

    const handleOtpKeyPress = (event, index) => {
        if (
            event.nativeEvent.key === "Backspace" &&
            !otpBoxes[index] &&
            index > 0
        ) {
            inputsRef.current[index - 1]?.focus();
        }
    };

    const verifyOtp = async () => {
        const otp = otpBoxes.join("");

        if (otp.length !== 6) {
            setErrors({
                otp: "Enter the full 6-digit code",
            });
            return;
        }

        setLoading(true);
        setErrors({});

        try {
            await api.post("/api/verify-otp", {
                email,
                otp,
            });

            setSteps(5);
        } catch (error) {
            setErrors({
                otp:
                    error.response?.data?.message ||
                    "Invalid code. Try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    const resendOtp = async () => {
        if (resendTimer > 0) return;

        setLoading(true);

        try {
            await api.post("/api/send-otp", { email });

            setOtpSent(true);
            setOtpBoxes(["", "", "", "", "", ""]);
            setResendTimer(30);

            Alert.alert("OTP sent", "A new verification code has been sent.");
        } catch (error) {
            setErrors({
                general: "Failed to send OTP. Try again.",
            });
        } finally {
            setLoading(false);
        }
    };

    // -------------------------------------------------
    // STEP 5: PASSWORD
    // -------------------------------------------------

    const handleNextPassword = () => {
        const newErrors = {};

        if (!password) {
            newErrors.password = "Password is required";
        }

        if (!passwordConfirm) {
            newErrors.passwordConfirm = "Confirm password is required";
        }

        const strongPassword =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        if (password && !strongPassword.test(password)) {
            newErrors.password =
                "At least 8 characters, with uppercase, lowercase, number and special character";
        }

        if (
            password &&
            passwordConfirm &&
            password !== passwordConfirm
        ) {
            newErrors.passwordConfirm = "Passwords do not match";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            return;
        }

        setErrors({});
        setSteps(6);
    };

    // -------------------------------------------------
    // STEP 6: REGISTER
    // -------------------------------------------------

    const handleRegister = async () => {
        if (!privacy) {
            setErrors({
                privacy: "You must agree to the terms before registering.",
            });
            return;
        }

        setLoading(true);
        setErrors({});

        const phoneWithoutCode = phonenumber.startsWith(countryCode)
            ? phonenumber.slice(countryCode.length)
            : phonenumber;

        const payload = {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            dob,
            gender,
            phone: phoneWithoutCode,
            phone_country_code: `+${countryCode}`,
            location,
            email: email.trim(),
            password,
            password_confirmation: passwordConfirm,
            privacy,
            role,
        };

        try {
            await api.post("/api/register", payload);

            await AsyncStorage.clear();

            if (api.defaults?.headers?.common) {
                delete api.defaults.headers.common.Authorization;
            }

            Alert.alert(
                "Registration successful",
                "Your account has been created. Please login.",
                [
                    {
                        text: "Continue",
                        onPress: () => router.replace("/login"),
                    },
                ]
            );
        } catch (error) {
            console.log(
                "Registration error:",
                error.response?.data || error
            );

            if (error.response?.status === 422) {
                const validationErrors = error.response.data.errors || {};
                const firstError = Object.values(validationErrors)[0]?.[0];

                Alert.alert(
                    "Registration error",
                    firstError || "Please check your information."
                );
            } else {
                Alert.alert(
                    "Registration failed",
                    error.response?.data?.message ||
                        "Something went wrong. Please try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    // -------------------------------------------------
    // REUSABLE UI
    // -------------------------------------------------

    const BackButton = () => (
        <TouchableOpacity
            onPress={previousStep}
            className="self-start p-2 mb-3"
        >
            <ArrowLeft size={25} color="#374151" />
        </TouchableOpacity>
    );

    const StepHeading = ({ children }) => (
        <Text className="text-2xl font-bold text-gray-800 text-center mb-7">
            {children}
        </Text>
    );

    const CountrySelector = ({
        visible,
        onClose,
        onSelect,
        selectedCountry,
    }) => (
        <CountryPicker
            visible={visible}
            onClose={onClose}
            onSelect={onSelect}
            countryCode={selectedCountry || "NG"}
            withFilter
            withFlag
            withCountryNameButton={false}
            withCallingCode
            withEmoji
            withAlphaFilter
            containerButtonStyle={{ display: "none" }}
        />
    );

    return (
        <KeyboardAvoidingView
            className="flex-1 bg-gray-50"
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <View className="flex-1 bg-gray-50">
                {/* HEADER */}
                <View className="flex-row items-center justify-between px-5 py-4 bg-white border-b border-gray-200">
                    <TouchableOpacity
                        onPress={() => router.replace("/")}
                        className="flex-row items-center"
                    >
                        <Home size={21} color="#1D4ED8" />
                        <Text className="font-bold text-gray-800 ml-2">
                            Al-Islami
                        </Text>
                    </TouchableOpacity>

                    <Text className="text-lg font-bold text-blue-900">
                        Register
                    </Text>

                    <TouchableOpacity
                        onPress={() => setMenuOpen(true)}
                        className="p-2"
                    >
                        <Menu size={25} color="#374151" />
                    </TouchableOpacity>
                </View>

                {/* MOBILE MENU */}
                <Modal
                    visible={menuOpen}
                    transparent
                    animationType="fade"
                    onRequestClose={() => setMenuOpen(false)}
                >
                    <View className="flex-1 bg-black/50 justify-center items-center px-8">
                        <View className="w-full bg-white rounded-2xl p-6">
                            <TouchableOpacity
                                onPress={() => setMenuOpen(false)}
                                className="self-end mb-5"
                            >
                                <X size={25} color="#374151" />
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    setMenuOpen(false);
                                    router.replace("/");
                                }}
                                className="border border-blue-700 rounded-xl p-4 mb-4"
                            >
                                <Text className="text-center font-bold text-blue-900">
                                    Homepage
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => {
                                    setMenuOpen(false);
                                    router.push("/about");
                                }}
                                className="bg-blue-900 rounded-xl p-4"
                            >
                                <Text className="text-center font-bold text-white">
                                    About Us
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>

                <ScrollView
                    className="flex-1"
                    contentContainerStyle={{ paddingBottom: 40 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* QUOTE SLIDER */}
                    <View className="mx-5 mt-5 p-5 rounded-2xl bg-blue-900 shadow-lg">
                        <Text className="text-center text-white text-base leading-7 font-medium">
                            {texts[textIndex]}
                        </Text>

                        <View className="flex-row justify-center mt-4 gap-2">
                            {texts.map((_, index) => (
                                <View
                                    key={index}
                                    className={`h-2 rounded-full ${
                                        textIndex === index
                                            ? "w-6 bg-white"
                                            : "w-2 bg-blue-300"
                                    }`}
                                />
                            ))}
                        </View>
                    </View>

                    {/* REGISTRATION FORM */}
                    <View className="mx-5 mt-6 p-5 bg-white border border-blue-100 rounded-2xl shadow-lg">
                        <View className="flex-row justify-between items-center mb-5">
                            <Text className="text-gray-500 text-sm">
                                Step {steps} of 6
                            </Text>

                            <Text className="text-blue-700 font-bold text-sm">
                                {Math.round((steps / 6) * 100)}%
                            </Text>
                        </View>

                        <View className="h-2 bg-gray-200 rounded-full mb-7 overflow-hidden">
                            <View
                                className="h-2 bg-blue-700 rounded-full"
                                style={{ width: `${(steps / 6) * 100}%` }}
                            />
                        </View>

                        {/* STEP 1 */}
                        {steps === 1 && (
                            <>
                                <TouchableOpacity
                                    onPress={() => router.replace("/login")}
                                    className="self-start mb-4"
                                >
                                    <ArrowLeft size={25} color="#374151" />
                                </TouchableOpacity>

                                <StepHeading>
                                    Tell us about yourself
                                </StepHeading>

                                <Field
                                    label="First Name"
                                    value={firstName}
                                    onChangeText={(value) => {
                                        setFirstName(value);
                                        clearError("firstName");
                                    }}
                                    error={errors.firstName}
                                    autoCapitalize="words"
                                />

                                <Field
                                    label="Last Name"
                                    value={lastName}
                                    onChangeText={(value) => {
                                        setLastName(value);
                                        clearError("lastName");
                                    }}
                                    error={errors.lastName}
                                    autoCapitalize="words"
                                />

                                <View className="mb-5">
                                    <Text className="text-gray-800 font-semibold mb-2">
                                        Date of Birth
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() => setDatePickerVisible(true)}
                                        className="border border-blue-200 rounded-xl p-4"
                                    >
                                        <Text className={dob ? "text-black" : "text-gray-400"}>
                                            {dob || "Select your date of birth"}
                                        </Text>
                                    </TouchableOpacity>

                                    <ErrorText>{errors.dob}</ErrorText>

                                    {datePickerVisible && (
                                        <DateTimePicker
                                            value={
                                                dob
                                                    ? new Date(`${dob}T00:00:00`)
                                                    : new Date(2000, 0, 1)
                                            }
                                            mode="date"
                                            display={
                                                Platform.OS === "ios"
                                                    ? "spinner"
                                                    : "default"
                                            }
                                            maximumDate={new Date()}
                                            onChange={(event, selectedDate) => {
                                                if (Platform.OS !== "ios") {
                                                    setDatePickerVisible(false);
                                                }

                                                if (selectedDate) {
                                                    const year = selectedDate.getFullYear();
                                                    const month = String(
                                                        selectedDate.getMonth() + 1
                                                    ).padStart(2, "0");
                                                    const day = String(
                                                        selectedDate.getDate()
                                                    ).padStart(2, "0");

                                                    setDob(`${year}-${month}-${day}`);
                                                    clearError("dob");
                                                }
                                            }}
                                        />
                                    )}

                                    {Platform.OS === "ios" && datePickerVisible && (
                                        <TouchableOpacity
                                            onPress={() => setDatePickerVisible(false)}
                                            className="mt-2 bg-blue-700 rounded-lg p-3"
                                        >
                                            <Text className="text-white text-center font-bold">
                                                Done
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>

                                <View className="mb-5">
                                    <Text className="text-gray-800 font-semibold mb-2">
                                        Gender
                                    </Text>

                                    <View className="flex-row gap-3">
                                        {["male", "female"].map((item) => (
                                            <TouchableOpacity
                                                key={item}
                                                onPress={() => {
                                                    setGender(item);
                                                    clearError("gender");
                                                }}
                                                className={`flex-1 p-4 rounded-xl border ${
                                                    gender === item
                                                        ? "bg-blue-700 border-blue-700"
                                                        : "bg-white border-blue-200"
                                                }`}
                                            >
                                                <Text
                                                    className={`text-center font-semibold capitalize ${
                                                        gender === item
                                                            ? "text-white"
                                                            : "text-gray-700"
                                                    }`}
                                                >
                                                    {item}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>

                                    <ErrorText>{errors.gender}</ErrorText>
                                </View>

                                <ErrorText>{errors.general}</ErrorText>

                                <PrimaryButton
                                    title="Continue"
                                    onPress={handleNext}
                                    color="bg-blue-700"
                                />
                            </>
                        )}

                        {/* STEP 2 */}
                        {steps === 2 && (
                            <>
                                <BackButton />

                                <StepHeading>
                                    Choose Account Type
                                </StepHeading>

                                <Text className="text-center text-gray-500 mb-6">
                                    Select how you want to use the platform
                                </Text>

                                {[
                                    {
                                        value: "student",
                                        title: "User",
                                        description:
                                            "Access Online Arabic Teachers, Order Halal products, Explore Educational Resources, and Connect with Muslim Friends.",
                                    },
                                    {
                                        value: "admin",
                                        title: "Admin",
                                        description:
                                            "Teach Arabic Online, Sell Online Products of any Categories, Manage Platform Activities, and Help Grow Islamic Learning.",
                                    },
                                ].map((item) => (
                                    <TouchableOpacity
                                        key={item.value}
                                        onPress={() => {
                                            setRole(item.value);
                                            clearError("role");
                                        }}
                                        className={`border rounded-xl p-4 mb-4 ${
                                            role === item.value
                                                ? "border-blue-700 bg-blue-700"
                                                : "border-gray-300 bg-white"
                                        }`}
                                    >
                                        <View className="flex-row items-center gap-3 mb-2">
                                            <View
                                                className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                                                    role === item.value
                                                        ? "border-white"
                                                        : "border-gray-500"
                                                }`}
                                            >
                                                {role === item.value && (
                                                    <View className="w-2.5 h-2.5 rounded-full bg-white" />
                                                )}
                                            </View>

                                            <Text
                                                className={`font-bold text-base ${
                                                    role === item.value
                                                        ? "text-white"
                                                        : "text-gray-800"
                                                }`}
                                            >
                                                {item.title}
                                            </Text>
                                        </View>

                                        <Text
                                            className={`ml-8 leading-6 ${
                                                role === item.value
                                                    ? "text-white"
                                                    : "text-gray-600"
                                            }`}
                                        >
                                            {item.description}
                                        </Text>
                                    </TouchableOpacity>
                                ))}

                                <ErrorText>{errors.role}</ErrorText>

                                <View className="mt-5">
                                    <PrimaryButton
                                        title="Continue"
                                        onPress={handleNextRole}
                                    />
                                </View>
                            </>
                        )}

                        {/* STEP 3 */}
                        {steps === 3 && (
                            <>
                                <BackButton />

                                <StepHeading>
                                    What's your contact info?
                                </StepHeading>

                                <Field
                                    label="Email Address"
                                    value={email}
                                    onChangeText={(value) => {
                                        setEmail(value);
                                        clearError("email");
                                    }}
                                    error={errors.email}
                                    keyboardType="email-address"
                                />

                                {/* LOCATION COUNTRY */}
                                <View className="mb-5">
                                    <Text className="text-gray-800 font-semibold mb-2">
                                        Location
                                    </Text>

                                    <TouchableOpacity
                                        onPress={() => setLocationPickerVisible(true)}
                                        className="border border-blue-200 rounded-xl p-4 flex-row items-center justify-between"
                                    >
                                        <Text className={location ? "text-black" : "text-gray-400"}>
                                            {location || "Select your country"}
                                        </Text>

                                        <Text className="text-blue-700">
                                            Choose
                                        </Text>
                                    </TouchableOpacity>

                                    <ErrorText>{errors.location}</ErrorText>

                                    <CountrySelector
                                        visible={locationPickerVisible}
                                        selectedCountry={phoneCountry}
                                        onClose={() => setLocationPickerVisible(false)}
                                        onSelect={(country) => {
                                            setLocation(getCountryName(country));
                                            setLocationPickerVisible(false);
                                            clearError("location");
                                        }}
                                    />
                                </View>

                                {/* PHONE NUMBER */}
                                <View className="mb-5">
                                    <Text className="text-gray-800 font-semibold mb-2">
                                        Phone Number
                                    </Text>

                                    <View className="flex-row items-center border border-blue-200 rounded-xl bg-white px-3">
                                        <TouchableOpacity
                                            onPress={() => setPhonePickerVisible(true)}
                                            className="flex-row items-center border-r border-gray-200 pr-3 mr-3 py-3"
                                        >
                                            <CountryPicker
                                                countryCode={phoneCountry}
                                                withFlag
                                                withCallingCode
                                                withFilter
                                                withEmoji
                                                withCountryNameButton={false}
                                                onSelect={(country) => {
                                                    setPhoneCountry(country.cca2);
                                                    setCountryCode(country.callingCode?.[0] || "");
                                                    setPhonenumber(
                                                        country.callingCode?.[0] || ""
                                                    );
                                                    clearError("phonenumber");
                                                }}
                                            />
                                            <Text className="text-gray-700 ml-1">
                                                +{countryCode}
                                            </Text>
                                        </TouchableOpacity>

                                        <TextInput
                                            value={
                                                phonenumber.startsWith(countryCode)
                                                    ? phonenumber.slice(countryCode.length)
                                                    : phonenumber
                                            }
                                            onChangeText={(value) => {
                                                const digits = value.replace(/\D/g, "");
                                                setPhonenumber(countryCode + digits);
                                                clearError("phonenumber");
                                            }}
                                            placeholder="Phone number"
                                            placeholderTextColor="#9CA3AF"
                                            keyboardType="phone-pad"
                                            className="flex-1 py-3 text-black"
                                        />
                                    </View>

                                    <ErrorText>{errors.phonenumber}</ErrorText>
                                </View>

                                <ErrorText>{errors.general}</ErrorText>

                                <PrimaryButton
                                    title="Continue"
                                    onPress={handleContactNext}
                                    loading={loading}
                                />
                            </>
                        )}

                        {/* STEP 4 */}
                        {steps === 4 && (
                            <>
                                <BackButton />

                                <StepHeading>
                                    Verify your email
                                </StepHeading>

                                <Text className="text-center text-gray-600 mb-7">
                                    Enter the 6-digit code sent to {email}
                                </Text>

                                <View className="flex-row justify-center gap-2 mb-5">
                                    {otpBoxes.map((value, index) => (
                                        <TextInput
                                            key={index}
                                            ref={(element) => {
                                                inputsRef.current[index] = element;
                                            }}
                                            value={value}
                                            onChangeText={(text) =>
                                                handleOtpChange(text, index)
                                            }
                                            onKeyPress={(event) =>
                                                handleOtpKeyPress(event, index)
                                            }
                                            keyboardType="number-pad"
                                            maxLength={6}
                                            selectTextOnFocus
                                            className="w-11 h-14 border border-blue-300 rounded-xl text-center text-black text-xl font-bold"
                                        />
                                    ))}
                                </View>

                                <ErrorText>{errors.otp}</ErrorText>
                                <ErrorText>{errors.general}</ErrorText>

                                <TouchableOpacity
                                    onPress={resendOtp}
                                    disabled={resendTimer > 0 || loading}
                                    className="items-center my-5"
                                >
                                    <Text
                                        className={`font-bold ${
                                            resendTimer > 0
                                                ? "text-gray-400"
                                                : "text-blue-800"
                                        }`}
                                    >
                                        {resendTimer > 0
                                            ? `Resend OTP in ${resendTimer}s`
                                            : "Resend OTP"}
                                    </Text>
                                </TouchableOpacity>

                                <PrimaryButton
                                    title="Verify OTP"
                                    onPress={verifyOtp}
                                    loading={loading}
                                />
                            </>
                        )}

                        {/* STEP 5 */}
                        {steps === 5 && (
                            <>
                                <BackButton />

                                <StepHeading>
                                    Create a password
                                </StepHeading>

                                <Field
                                    label="Password"
                                    value={password}
                                    onChangeText={(value) => {
                                        setPassword(value);
                                        clearError("password");
                                    }}
                                    error={errors.password}
                                    secureTextEntry={!showPassword}
                                    rightElement={
                                        <TouchableOpacity
                                            onPress={() =>
                                                setShowPassword(!showPassword)
                                            }
                                            className="p-2"
                                        >
                                            {showPassword ? (
                                                <EyeOff size={21} color="#6B7280" />
                                            ) : (
                                                <Eye size={21} color="#6B7280" />
                                            )}
                                        </TouchableOpacity>
                                    }
                                />

                                <Field
                                    label="Confirm Password"
                                    value={passwordConfirm}
                                    onChangeText={(value) => {
                                        setPasswordConfirm(value);
                                        clearError("passwordConfirm");
                                    }}
                                    error={errors.passwordConfirm}
                                    secureTextEntry={!showPasswordConfirm}
                                    rightElement={
                                        <TouchableOpacity
                                            onPress={() =>
                                                setShowPasswordConfirm(
                                                    !showPasswordConfirm
                                                )
                                            }
                                            className="p-2"
                                        >
                                            {showPasswordConfirm ? (
                                                <EyeOff size={21} color="#6B7280" />
                                            ) : (
                                                <Eye size={21} color="#6B7280" />
                                            )}
                                        </TouchableOpacity>
                                    }
                                />

                                <PrimaryButton
                                    title="Continue"
                                    onPress={handleNextPassword}
                                />
                            </>
                        )}

                        {/* STEP 6 */}
                        {steps === 6 && (
                            <>
                                <BackButton />

                                <Text className="text-xl font-bold text-gray-800 text-center mb-5">
                                    ⚠️ Terms and Conditions
                                </Text>

                                <View className="bg-blue-50 p-4 rounded-xl mb-5">
                                    <Text className="text-gray-700 leading-7">
                                        I have read and agree to the{" "}
                                        <Text className="font-bold text-blue-700">
                                            Terms and Islamic Privacy Policy
                                        </Text>
                                        , which ensures that this platform —
                                        <Text className="font-bold text-blue-700">
                                            {" "}Al-Islami
                                        </Text>
                                        {" "}— operates according to Islamic values and
                                        principles. By continuing, I acknowledge that:
                                    </Text>

                                    {[
                                        "All shared content must be respectful and within the bounds of Islamic teachings.",
                                        "Publishing or promoting haram, inappropriate, or misleading material is strictly prohibited.",
                                        "There must be no involvement in exam malpractice, dishonesty, or any unethical activity.",
                                        "Knowledge shared should benefit others sincerely for the sake of Allah.",
                                        "Privacy, modesty, and integrity of all users will be respected.",
                                    ].map((item, index) => (
                                        <View
                                            key={index}
                                            className="flex-row mt-3"
                                        >
                                            <Text className="text-blue-700 mr-2">
                                                •
                                            </Text>

                                            <Text className="flex-1 text-gray-700 leading-6">
                                                {item}
                                            </Text>
                                        </View>
                                    ))}
                                </View>

                                <TouchableOpacity
                                    onPress={() => {
                                        setPrivacy(!privacy);
                                        clearError("privacy");
                                    }}
                                    className="flex-row items-start mb-4"
                                >
                                    <View
                                        className={`w-6 h-6 rounded border-2 mr-3 items-center justify-center ${
                                            privacy
                                                ? "bg-blue-700 border-blue-700"
                                                : "border-gray-400"
                                        }`}
                                    >
                                        {privacy && (
                                            <Check size={17} color="#FFFFFF" />
                                        )}
                                    </View>

                                    <Text className="flex-1 text-gray-700 leading-6">
                                        I agree to the Terms and Islamic Privacy Policy.
                                    </Text>
                                </TouchableOpacity>

                                <ErrorText>{errors.privacy}</ErrorText>

                                <PrimaryButton
                                    title="Register"
                                    onPress={handleRegister}
                                    loading={loading}
                                    disabled={loading}
                                    color="bg-green-600"
                                />
                            </>
                        )}
                    </View>

                    {/* IMAGE SLIDER */}
                    <View className="mx-5 mt-7 rounded-2xl overflow-hidden">
                        <Image
                            source={images[imageIndex]}
                            resizeMode="cover"
                            className="w-full h-52 rounded-2xl"
                        />

                        <View className="flex-row justify-center gap-2 mt-3">
                            {images.map((_, index) => (
                                <View
                                    key={index}
                                    className={`h-2 rounded-full ${
                                        imageIndex === index
                                            ? "w-6 bg-blue-700"
                                            : "w-2 bg-blue-200"
                                    }`}
                                />
                            ))}
                        </View>
                    </View>

                    <TouchableOpacity
                        onPress={() => router.replace("/login")}
                        className="mt-7 mb-4"
                    >
                        <Text className="text-center text-gray-600">
                            Already have an account?{" "}
                            <Text className="font-bold text-blue-700">
                                Login
                            </Text>
                        </Text>
                    </TouchableOpacity>
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
}
