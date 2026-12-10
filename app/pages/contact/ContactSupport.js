
import React, { useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
    Alert,
    Linking,
    KeyboardAvoidingView,
    Platform,
    StatusBar,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";

import api from "../../Api/axios";
import Accordion from "./Accordion";

export default function ContactSupport() {
    const [loading, setLoading] = useState(false);
    const [showSupportModal, setShowSupportModal] = useState(false);

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        issue: "",
        message: "",
    });

    const openSupportModal = (issue = "") => {
        setFormData((prev) => ({
            ...prev,
            issue,
        }));

        setShowSupportModal(true);
    };

    const closeSupportModal = () => {
        if (loading) return;
        setShowSupportModal(false);
    };

    const handleChange = (name, value) => {
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async () => {
        if (
            !formData.fullName.trim() ||
            !formData.email.trim() ||
            !formData.issue.trim() ||
            !formData.message.trim()
        ) {
            Alert.alert(
                "Incomplete Information",
                "Please complete all fields before submitting."
            );
            return;
        }

        setLoading(true);

        try {
            const response = await api.post(
                "/api/support/contact",
                formData
            );

            setFormData({
                fullName: "",
                email: "",
                issue: "",
                message: "",
            });

            setShowSupportModal(false);

            Alert.alert(
                "Request Submitted",
                response.data.message || "Your support request has been submitted successfully."
            );
        } catch (error) {
            const validationErrors = error.response?.data?.errors;

            if (validationErrors) {
                const firstError = Object.values(validationErrors)
                    .flat()
                    .find(Boolean);

                Alert.alert(
                    "Validation Error",
                    firstError || "Please check your submitted information."
                );
            } else {
                Alert.alert(
                    "Submission Failed",
                    error.response?.data?.message ||
                    "Unable to submit your request. Please try again."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    const openWhatsApp = async () => {
        const url = "https://wa.link/cjgjw0";

        try {
            await Linking.openURL(url);
        } catch {
            Alert.alert(
                "Unable to Open WhatsApp",
                "Please try again or install WhatsApp on your device."
            );
        }
    };

    const openPhone = async () => {
        try {
            await Linking.openURL("tel:+23409150965341");
        } catch {
            Alert.alert("Unable to Make Call", "Please try again.");
        }
    };

    const supportIssues = [
        "Login - Internal Server Error",
        "Login - Network Error",
        "Login - Incorrect Email or Password",
        "Registration - Email Already Exists",
        "Registration - Phone Number Already Exists",
        "Forgot Password Issues",
        "Reset Password Issues",
        "Advertisement Approval Issues",
        "Job Creator Profile Approval",
        "Job Finder Profile Approval",
        "Report a Bug",
        "Other Support Issues",
    ];

    const SupportCard = ({
        icon,
        iconFamily = "ionicons",
        color,
        title,
        description,
        subtitle,
        onPress,
    }) => (
        <TouchableOpacity
            onPress={onPress}
            activeOpacity={0.75}
            className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm mb-4"
        >
            <View className="mb-4">
                {iconFamily === "material" ? (
                    <MaterialCommunityIcons
                        name={icon}
                        size={38}
                        color={color}
                    />
                ) : (
                    <Ionicons
                        name={icon}
                        size={38}
                        color={color}
                    />
                )}
            </View>

            <Text className="text-xl font-bold text-gray-900 mb-2">
                {title}
            </Text>

            <Text className="text-sm text-gray-600 leading-5">
                {description}
            </Text>

            {subtitle ? (
                <Text className="text-xs text-gray-500 mt-3 leading-5">
                    {subtitle}
                </Text>
            ) : null}
        </TouchableOpacity>
    );

    const PolicyBullet = ({ children, color = "#059669" }) => (
        <View className="flex-row items-start mb-3">
            <Ionicons
                name="checkmark-circle"
                size={17}
                color={color}
                style={{ marginTop: 2, marginRight: 9 }}
            />

            <Text className="flex-1 text-sm text-gray-700 leading-6">
                {children}
            </Text>
        </View>
    );

    const PolicyCard = ({
        title,
        icon,
        color,
        children,
    }) => (
        <View className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
            <View className="flex-row items-center mb-4">
                <Ionicons
                    name={icon}
                    size={27}
                    color={color}
                />

                <Text className="font-bold text-lg text-gray-900 ml-3">
                    {title}
                </Text>
            </View>

            {children}
        </View>
    );

    return (
        <View className="flex-1 bg-gray-50">
            <StatusBar
                barStyle="dark-content"
                backgroundColor="#f9fafb"
            />

            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 20,
                    paddingBottom: 40,
                }}
            >
                {/* Commitment Section */}

                <View className="mb-8 mt-8 rounded-3xl overflow-hidden border border-emerald-200 bg-white">

                    <View className="p-5 border-b border-emerald-200">

                        <View className="flex-row items-center mb-4">

                            <View className="p-4 rounded-2xl bg-emerald-600 mr-4">
                                <Ionicons
                                    name="shield-checkmark"
                                    size={35}
                                    color="#ffffff"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-2xl font-bold text-emerald-700 mb-1">
                                    Our Commitment
                                </Text>

                                <Text className="text-xs text-gray-600 leading-5">
                                    Promoting Halal values, beneficial knowledge,
                                    ethical businesses, and the positive development
                                    of Islam and humanity.
                                </Text>
                            </View>

                        </View>

                        <Text className="text-sm text-gray-700 leading-6">
                            Our platform is committed to providing a safe,
                            trustworthy, and family-friendly environment for
                            students, teachers, businesses, communities, and
                            organizations. We encourage lawful (Halal),
                            beneficial, and ethical activities that contribute
                            positively to society and support the growth and
                            development of Islam through education, employment,
                            technology, and community engagement.
                        </Text>

                    </View>

                    <View className="p-3">

                        {/* What We Support */}

                        <PolicyCard
                            title="What We Support"
                            icon="heart"
                            color="#059669"
                        >
                            <PolicyBullet>
                                Halal products, businesses, and services.
                            </PolicyBullet>

                            <PolicyBullet>
                                Educational and beneficial content.
                            </PolicyBullet>

                            <PolicyBullet>
                                Ethical employment opportunities.
                            </PolicyBullet>

                            <PolicyBullet>
                                Sponsored advertisements that comply with our policies.
                            </PolicyBullet>

                            <PolicyBullet>
                                Family-friendly communities and channels.
                            </PolicyBullet>

                            <PolicyBullet>
                                Technology, innovation, and professional development.
                            </PolicyBullet>

                            <PolicyBullet>
                                Charitable and community initiatives.
                            </PolicyBullet>

                            <PolicyBullet>
                                Positive contributions towards the development of Islam and humanity.
                            </PolicyBullet>
                        </PolicyCard>

                        {/* Prohibited Activities */}

                        <PolicyCard
                            title="Prohibited Activities"
                            icon="alert-circle"
                            color="#dc2626"
                        >
                            <PolicyBullet color="#dc2626">
                                Gambling, betting, and unlawful financial schemes.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Adult or inappropriate materials.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Fraudulent activities and fake identities.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Fake employment opportunities and scams.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Illegal products or prohibited services.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Harassment, bullying, and abusive conduct.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Misleading advertisements or sponsored content.
                            </PolicyBullet>

                            <PolicyBullet color="#dc2626">
                                Content promoting Haram or prohibited activities.
                            </PolicyBullet>
                        </PolicyCard>

                    </View>

                    {/* Platform Policy */}

                    <View className="px-4 pb-4">

                        <View className="rounded-2xl p-3">

                            <View className="flex-row items-center mb-4">

                                <Ionicons
                                    name="scale"
                                    size={30}
                                    color="#dc2626"
                                />

                                <Text className="flex-1 font-bold text-xl text-red-600 ml-3">
                                    Platform Policy & User Ban Notice
                                </Text>

                            </View>

                            <Text className="text-sm text-gray-700 leading-6">
                                Every advertisement, product, channel,
                                community, post, video, reel, sponsored
                                content, job profile, and user account may be
                                reviewed by our moderation team. Users found
                                violating our Community Guidelines or Platform
                                Policies may be subject to disciplinary actions.
                            </Text>

                            <View className="mt-3">
                                <PolicyBullet color="#dc2626">
                                    Removal of prohibited content.
                                </PolicyBullet>

                                <PolicyBullet color="#dc2626">
                                    Advertisement or product rejection.
                                </PolicyBullet>

                                <PolicyBullet color="#dc2626">
                                    Suspension of account privileges.
                                </PolicyBullet>

                                <PolicyBullet color="#dc2626">
                                    Temporary account restrictions.
                                </PolicyBullet>

                                <PolicyBullet color="#dc2626">
                                    Permanent account termination (ban).
                                </PolicyBullet>

                                <PolicyBullet color="#dc2626">
                                    Reporting unlawful activities to the appropriate authorities where required by law.
                                </PolicyBullet>
                            </View>

                            <View className="mt-4 rounded-2xl bg-white border border-red-200 p-4">

                                <Text className="font-bold text-red-600 leading-7">
                                    IMPORTANT NOTICE:
                                </Text>

                                <Text className="mt-2 text-sm text-gray-700 leading-6">
                                    Any user found promoting fraud, fake
                                    identities, prohibited (Haram) activities,
                                    illegal services, misleading advertisements,
                                    or attempting to harm other members of our
                                    community may be permanently banned from the
                                    platform without prior notice.
                                </Text>

                            </View>

                        </View>

                    </View>

                </View>

                {/* Support Center Heading */}

                <View className="mt-2 rounded-2xl bg-white shadow-sm p-5 mb-8 border border-gray-100">

                    <Text className="text-2xl font-bold text-gray-900 text-center">
                        Contact & Support Center
                    </Text>

                    <Text className="text-gray-600 text-sm mt-3 text-center leading-6">
                        Need help? We're here to assist you. Please
                        select your issue category and provide a detailed
                        description so we can resolve it quickly.
                    </Text>

                </View>

                {/* Accordion */}

                <Accordion />

                {/* Contact Cards */}

                <View className="mt-10">

                    <Text className="text-xl font-bold text-gray-900 mb-5">
                        Get In Touch
                    </Text>

                    <SupportCard
                        icon="mail"
                        color="#2563eb"
                        title="Email Support"
                        description="Email us for more Information"
                        subtitle="Available 24/7 for all support requests."
                        onPress={() => openSupportModal("Email Support")}
                    />

                    <SupportCard
                        icon="logo-whatsapp"
                        color="#16a34a"
                        title="WhatsApp Support"
                        description="Click to Start Chatting"
                        subtitle="Chat with our support team directly."
                        onPress={openWhatsApp}
                    />

                    <SupportCard
                        icon="call"
                        color="#9333ea"
                        title="Support Hours"
                        description="+23409150965341"
                        subtitle="Monday - Saturday, 8:00 AM - 6:00 PM"
                        onPress={openPhone}
                    />

                </View>

                {/* Footer */}

                <View className="mt-4 rounded-2xl bg-white shadow-sm border border-gray-100 p-5 items-center">

                    <Ionicons
                        name="help-circle-outline"
                        size={50}
                        color="#059669"
                    />

                    <Text className="text-xl font-bold text-gray-900 mt-3 text-center">
                        We're Here To Help
                    </Text>

                    <Text className="mt-3 text-sm text-gray-600 text-center leading-6">
                        Kindly provide accurate information and
                        screenshots whenever possible. This helps our
                        support team resolve your issue faster and keeps
                        our platform safe for everyone.
                    </Text>

                </View>

            </ScrollView>

            {/* Support Request Modal */}

            <Modal
                visible={showSupportModal}
                transparent
                animationType="slide"
                onRequestClose={closeSupportModal}
                statusBarTranslucent
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    className="flex-1 justify-center bg-black/60 px-4 py-6"
                >

                    <View className="bg-white rounded-3xl overflow-hidden max-h-[90%]">

                        {/* Modal Header */}

                        <View className="flex-row items-center justify-between p-5 border-b border-gray-100">

                            <View className="flex-1 pr-3">
                                <Text className="text-xl font-bold text-gray-900">
                                    Submit a Support Request
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Tell us how we can help you.
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={closeSupportModal}
                                disabled={loading}
                                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#6b7280"
                                />
                            </TouchableOpacity>

                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 20,
                                paddingBottom: 30,
                            }}
                        >

                            {/* Full Name */}

                            <View className="mb-5">

                                <Text className="font-semibold text-gray-800 mb-2">
                                    Full Name
                                </Text>

                                <TextInput
                                    value={formData.fullName}
                                    onChangeText={(value) =>
                                        handleChange("fullName", value)
                                    }
                                    placeholder="Enter your name"
                                    placeholderTextColor="#9ca3af"
                                    editable={!loading}
                                    className="border border-gray-200 rounded-xl px-4 py-3 text-gray-900 bg-gray-50"
                                />

                            </View>

                            {/* Email */}

                            <View className="mb-5">

                                <Text className="font-semibold text-gray-800 mb-2">
                                    Email Address
                                </Text>

                                <TextInput
                                    value={formData.email}
                                    onChangeText={(value) =>
                                        handleChange("email", value)
                                    }
                                    placeholder="Enter your email"
                                    placeholderTextColor="#9ca3af"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    editable={!loading}
                                    className="border border-gray-200 rounded-xl px-4 py-3 text-gray-900 bg-gray-50"
                                />

                            </View>

                            {/* Issue Selection */}

                            <View className="mb-5">

                                <Text className="font-semibold text-gray-800 mb-2">
                                    Select Issue
                                </Text>

                                <View className="border border-gray-200 rounded-xl bg-gray-50 overflow-hidden">

                                    <ScrollView
                                        nestedScrollEnabled
                                        showsVerticalScrollIndicator
                                        className="max-h-52"
                                    >
                                        {supportIssues.map((issue, index) => (
                                            <TouchableOpacity
                                                key={index}
                                                disabled={loading}
                                                onPress={() =>
                                                    handleChange("issue", issue)
                                                }
                                                className={`px-4 py-3 border-b border-gray-100 flex-row items-center justify-between ${
                                                    formData.issue === issue
                                                        ? "bg-blue-50"
                                                        : ""
                                                }`}
                                            >
                                                <Text
                                                    className={`flex-1 text-sm ${
                                                        formData.issue === issue
                                                            ? "text-blue-700 font-semibold"
                                                            : "text-gray-700"
                                                    }`}
                                                >
                                                    {issue}
                                                </Text>

                                                {formData.issue === issue && (
                                                    <Ionicons
                                                        name="checkmark-circle"
                                                        size={19}
                                                        color="#2563eb"
                                                    />
                                                )}
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>

                                </View>

                                {!formData.issue ? (
                                    <Text className="text-xs text-gray-400 mt-2">
                                        Tap to select an issue.
                                    </Text>
                                ) : (
                                    <Text className="text-xs text-blue-600 mt-2">
                                        Selected: {formData.issue}
                                    </Text>
                                )}

                            </View>

                            {/* Message */}

                            <View className="mb-6">

                                <Text className="font-semibold text-gray-800 mb-2">
                                    Describe Your Issue
                                </Text>

                                <TextInput
                                    value={formData.message}
                                    onChangeText={(value) =>
                                        handleChange("message", value)
                                    }
                                    placeholder="Please describe your issue."
                                    placeholderTextColor="#9ca3af"
                                    multiline
                                    numberOfLines={6}
                                    textAlignVertical="top"
                                    editable={!loading}
                                    className="border border-gray-200 rounded-xl px-4 py-3 text-gray-900 bg-gray-50 min-h-[140px]"
                                />

                            </View>

                            {/* Submit */}

                            <TouchableOpacity
                                onPress={handleSubmit}
                                disabled={loading}
                                activeOpacity={0.8}
                                className={`w-full flex-row justify-center items-center py-4 rounded-xl ${
                                    loading ? "bg-blue-400" : "bg-blue-600"
                                }`}
                            >

                                {loading ? (
                                    <>
                                        <ActivityIndicator
                                            color="#ffffff"
                                            size="small"
                                        />

                                        <Text className="text-white font-bold ml-2">
                                            Submitting...
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <Ionicons
                                            name="send"
                                            size={18}
                                            color="#ffffff"
                                        />

                                        <Text className="text-white font-bold ml-2">
                                            Submit Request
                                        </Text>
                                    </>
                                )}

                            </TouchableOpacity>

                        </ScrollView>

                    </View>

                </KeyboardAvoidingView>
            </Modal>

        </View>
    );
}
