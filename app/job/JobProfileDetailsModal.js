
import React from "react";

import {
    View,
    Text,
    Modal,
    ScrollView,
    TouchableOpacity,
    Image,
    Linking,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

const API_URL = "http://127.0.0.1:8000";

export default function JobProfileDetailsModal({
    profile,
    onClose,
}) {
    if (!profile) return null;

    const openLink = async (url) => {
        if (!url) return;

        const formattedUrl = /^https?:\/\//i.test(url)
            ? url
            : `https://${url}`;

        try {
            await Linking.openURL(formattedUrl);
        } catch (error) {
            console.error("Unable to open link:", error);
        }
    };

    const getImageUrl = (path) => {
        if (!path) return null;

        if (/^https?:\/\//i.test(path)) {
            return path;
        }

        return `${API_URL}/storage/${path.replace(/^\/?storage\//, "")}`;
    };

    const DetailItem = ({ title, value }) => (
        <View className="mb-5">
            <Text className="text-sm font-bold text-gray-800 mb-1">
                {title}
            </Text>

            <Text className="text-gray-600 text-base leading-6">
                {value || "Not provided"}
            </Text>
        </View>
    );

    const LinkItem = ({ title, url, label }) => (
        <View className="mb-5">
            <Text className="text-sm font-bold text-gray-800 mb-2">
                {title}
            </Text>

            {url ? (
                <TouchableOpacity
                    onPress={() => openLink(url)}
                    activeOpacity={0.7}
                    className="flex-row items-center self-start bg-blue-50 px-4 py-3 rounded-xl"
                >
                    <Ionicons
                        name="open-outline"
                        size={18}
                        color="#2563EB"
                    />

                    <Text className="text-blue-600 font-semibold ml-2">
                        {label}
                    </Text>
                </TouchableOpacity>
            ) : (
                <Text className="text-gray-400">
                    Not provided
                </Text>
            )}
        </View>
    );

    const logoUrl = getImageUrl(profile.company_logo);

    const skills = Array.isArray(profile.skills)
        ? profile.skills
        : [];

    return (
        <Modal
            visible={!!profile}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/60 justify-center p-3">
                <View className="bg-white rounded-3xl overflow-hidden max-h-[90%]">

                    {/* Header */}
                    <View className="flex-row justify-between items-center p-5 border-b border-gray-200">
                        <Text className="text-xl font-bold text-gray-900">
                            Profile Details
                        </Text>

                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.7}
                            className="w-10 h-10 bg-gray-100 rounded-full items-center justify-center"
                        >
                            <Ionicons
                                name="close"
                                size={24}
                                color="#374151"
                            />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 20,
                            paddingBottom: 35,
                        }}
                    >
                        {/* General information */}
                        <View className="bg-gray-50 rounded-2xl p-4 mb-6">
                            <DetailItem
                                title="Profile Type"
                                value={profile.type}
                            />

                            <View className="mb-1">
                                <Text className="text-sm font-bold text-gray-800 mb-2">
                                    Status
                                </Text>

                                <View
                                    className={`self-start px-4 py-2 rounded-full ${
                                        profile.status === "approved"
                                            ? "bg-green-100"
                                            : profile.status === "declined"
                                            ? "bg-red-100"
                                            : "bg-yellow-100"
                                    }`}
                                >
                                    <Text
                                        className={`font-bold text-sm capitalize ${
                                            profile.status === "approved"
                                                ? "text-green-700"
                                                : profile.status === "declined"
                                                ? "text-red-700"
                                                : "text-yellow-700"
                                        }`}
                                    >
                                        {profile.status || "pending"}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Creator profile */}
                        {profile.type === "creator" && (
                            <View>
                                <Text className="text-lg font-bold text-gray-900 mb-5">
                                    Company Information
                                </Text>

                                {logoUrl && (
                                    <View className="mb-6">
                                        <Image
                                            source={{ uri: logoUrl }}
                                            className="w-32 h-32 rounded-2xl bg-gray-100"
                                            resizeMode="cover"
                                        />
                                    </View>
                                )}

                                <DetailItem
                                    title="Company Name"
                                    value={profile.company_name}
                                />

                                <DetailItem
                                    title="Company Type"
                                    value={profile.company_type}
                                />

                                <DetailItem
                                    title="Organisation Size"
                                    value={profile.organisation_size}
                                />

                                <DetailItem
                                    title="Company Location"
                                    value={profile.company_location}
                                />

                                <DetailItem
                                    title="Company Address"
                                    value={profile.company_address}
                                />
                            </View>
                        )}

                        {/* Finder profile */}
                        {profile.type === "finder" && (
                            <View>
                                <Text className="text-lg font-bold text-gray-900 mb-5">
                                    Job Finder Information
                                </Text>

                                <DetailItem
                                    title="Full Name"
                                    value={profile.full_name}
                                />

                                <DetailItem
                                    title="Qualifications"
                                    value={profile.qualifications}
                                />

                                {/* Skills */}
                                <View className="mb-6">
                                    <Text className="text-sm font-bold text-gray-800 mb-3">
                                        Skills
                                    </Text>

                                    {skills.length > 0 ? (
                                        <View className="flex-row flex-wrap gap-2">
                                            {skills.map((skill, index) => (
                                                <View
                                                    key={`${skill}-${index}`}
                                                    className="px-4 py-2 rounded-full bg-blue-100"
                                                >
                                                    <Text className="text-blue-700 font-medium text-sm">
                                                        {skill}
                                                    </Text>
                                                </View>
                                            ))}
                                        </View>
                                    ) : (
                                        <Text className="text-gray-400">
                                            No skills provided
                                        </Text>
                                    )}
                                </View>

                                <LinkItem
                                    title="Portfolio"
                                    url={profile.portfolio}
                                    label="View Portfolio"
                                />

                                <LinkItem
                                    title="CV"
                                    url={getImageUrl(profile.cv)}
                                    label="View CV"
                                />

                                <DetailItem
                                    title="Location"
                                    value={profile.location}
                                />

                                <DetailItem
                                    title="Address"
                                    value={profile.address}
                                />
                            </View>
                        )}

                        {/* Decline reason */}
                        {profile.status === "declined" && (
                            <View className="bg-red-50 border border-red-200 rounded-2xl p-4 mt-3">
                                <View className="flex-row items-center mb-3">
                                    <Ionicons
                                        name="alert-circle"
                                        size={21}
                                        color="#DC2626"
                                    />

                                    <Text className="font-bold text-red-600 text-base ml-2">
                                        Decline Reason
                                    </Text>
                                </View>

                                <Text className="text-gray-700 leading-6">
                                    {profile.decline_reason ||
                                        "No decline reason provided."}
                                </Text>
                            </View>
                        )}

                        {/* Close button */}
                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.8}
                            className="bg-gray-900 rounded-xl py-4 items-center mt-6"
                        >
                            <Text className="text-white font-bold">
                                Close Details
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}
