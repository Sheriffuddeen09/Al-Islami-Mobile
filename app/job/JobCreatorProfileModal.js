
import React from "react";

import {
    View,
    Text,
    Image,
    Modal,
    ScrollView,
    TouchableOpacity,
    StatusBar,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";


const API_URL = "http://127.0.0.1:8000";


export default function JobCreatorProfileModal({
    show,
    profile,
    onClose,
    setShowEdit,
}) {

    if (!profile) return null;


    // Company logo
    const logo = profile?.company_logo
        ? `${API_URL}/storage/${profile.company_logo}`
        : null;


    // Edit profile
    const handleEdit = () => {
        onClose();
        setShowEdit(true);
    };


    // Reusable information card
    const InfoCard = ({
        icon,
        title,
        value,
        iconColor = "#2563eb",
        iconBackground = "bg-blue-50",
    }) => (
        <View className="bg-white border border-gray-100 rounded-2xl p-4 flex-row items-center mb-3">

            <View
                className={`w-12 h-12 rounded-xl items-center justify-center mr-3 ${iconBackground}`}
            >
                <MaterialCommunityIcons
                    name={icon}
                    size={23}
                    color={iconColor}
                />
            </View>

            <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">
                    {title}
                </Text>

                <Text className="text-gray-900 font-semibold text-sm">
                    {value || "Not provided"}
                </Text>
            </View>

        </View>
    );


    return (
        <Modal
            visible={show}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={onClose}
        >

            <StatusBar
                backgroundColor="rgba(0,0,0,0.5)"
                barStyle="light-content"
            />

            <View className="flex-1 bg-black/50 justify-end">

                {/* MODAL CONTENT */}
                <View className="bg-gray-50 rounded-t-3xl overflow-hidden flex-1 mt-12">

                    {/* HEADER */}
                    <View className="bg-blue-600 px-5 pt-5 pb-8">

                        <View className="flex-row justify-between items-center mb-6">

                            <View>
                                <Text className="text-white text-lg font-bold">
                                    Company Profile
                                </Text>

                                <Text className="text-blue-100 text-xs mt-1">
                                    Company information and details
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={onClose}
                                className="w-10 h-10 bg-white/20 rounded-full items-center justify-center"
                                activeOpacity={0.7}
                            >
                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#ffffff"
                                />
                            </TouchableOpacity>

                        </View>


                        {/* COMPANY IDENTITY */}
                        <View className="items-center">

                            <View className="w-24 h-24 rounded-2xl bg-white items-center justify-center overflow-hidden border-4 border-white/30">

                                {logo ? (
                                    <Image
                                        source={{ uri: logo }}
                                        className="w-full h-full"
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <Text className="text-blue-600 text-4xl font-bold">
                                        {profile?.company_name
                                            ?.charAt(0)
                                            ?.toUpperCase() || "C"}
                                    </Text>
                                )}

                            </View>


                            <Text className="text-white text-xl font-bold mt-4 text-center">
                                {profile?.company_name || "Company Name"}
                            </Text>


                            <View className="bg-white/20 px-4 py-1.5 rounded-full mt-2">

                                <Text className="text-white text-xs font-semibold">
                                    {profile?.company_type || "Company"}
                                </Text>

                            </View>

                        </View>

                    </View>


                    {/* BODY */}
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 20,
                            paddingBottom: 40,
                        }}
                    >

                        {/* EDIT PROFILE BUTTON */}
                        <TouchableOpacity
                            onPress={handleEdit}
                            activeOpacity={0.85}
                            className="bg-blue-600 rounded-xl py-4 flex-row items-center justify-center mb-6"
                        >

                            <Ionicons
                                name="create-outline"
                                size={20}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                Edit Company Profile
                            </Text>

                        </TouchableOpacity>


                        {/* COMPANY INFORMATION */}
                        <View className="mb-4">

                            <Text className="text-gray-900 text-lg font-bold mb-4">
                                Company Information
                            </Text>


                            <InfoCard
                                icon="office-building"
                                title="Company Type"
                                value={profile?.company_type}
                                iconColor="#2563eb"
                                iconBackground="bg-blue-50"
                            />


                            <InfoCard
                                icon="account-group"
                                title="Number of Workers"
                                value={profile?.organisation_size}
                                iconColor="#16a34a"
                                iconBackground="bg-green-50"
                            />


                            <InfoCard
                                icon="map-marker"
                                title="Company Location"
                                value={profile?.company_location}
                                iconColor="#d97706"
                                iconBackground="bg-amber-50"
                            />


                            <InfoCard
                                icon="map"
                                title="Company Address"
                                value={profile?.company_address}
                                iconColor="#9333ea"
                                iconBackground="bg-purple-50"
                            />

                        </View>


                        {/* FOOTER */}
                        <View className="bg-blue-50 rounded-2xl p-4 flex-row items-start">

                            <Ionicons
                                name="information-circle-outline"
                                size={22}
                                color="#2563eb"
                            />

                            <View className="flex-1 ml-3">

                                <Text className="text-blue-900 font-semibold text-sm">
                                    Keep your company profile updated
                                </Text>

                                <Text className="text-blue-700 text-xs leading-5 mt-1">
                                    Make sure your company information is accurate so job seekers can learn more about your organisation.
                                </Text>

                            </View>

                        </View>

                    </ScrollView>

                </View>

            </View>

        </Modal>
    );
}
