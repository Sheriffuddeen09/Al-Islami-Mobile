
import React from "react";

import {
    View,
    Text,
    Modal,
    ScrollView,
    TouchableOpacity,
    Linking,
    StatusBar,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";


const API_URL = "http://127.0.0.1:8000";


export default function JobFinderProfileModal({
    show,
    profile,
    onClose,
    setShowEdit,
}) {

    if (!profile) return null;


    // CV URL
    const cv = profile?.cv
        ? `${API_URL}/storage/${profile.cv}`
        : null;


    // Open CV
    const handleViewCV = async () => {

        if (!cv) return;

        try {
            await Linking.openURL(cv);
        } catch (error) {
            console.log("Unable to open CV:", error);
        }

    };


    // Open portfolio
    const handlePortfolio = async () => {

        if (!profile?.portfolio) return;

        const url = profile.portfolio.startsWith("http")
            ? profile.portfolio
            : `https://${profile.portfolio}`;

        try {
            await Linking.openURL(url);
        } catch (error) {
            console.log("Unable to open portfolio:", error);
        }

    };


    // Edit profile
    const handleEdit = () => {
        onClose();
        setShowEdit(true);
    };


    // Reusable information card
    const InfoCard = ({
        icon,
        title,
        children,
    }) => (

        <View className="border border-gray-200 rounded-2xl p-5 bg-white mb-4">

            <View className="w-11 h-11 bg-blue-50 rounded-xl items-center justify-center">

                <MaterialCommunityIcons
                    name={icon}
                    size={23}
                    color="#2563eb"
                />

            </View>

            <Text className="text-gray-800 font-bold text-sm mt-4 mb-2">
                {title}
            </Text>

            {children}

        </View>

    );


    return (

        <Modal
            visible={show}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >

            <StatusBar
                backgroundColor="rgba(0,0,0,0.6)"
                barStyle="light-content"
            />

            <View className="flex-1 bg-black/60 justify-center px-3 py-8">

                {/* MODAL CONTAINER */}
                <View className="bg-white rounded-3xl overflow-hidden flex-1 max-h-full">

                    {/* HEADER */}
                    <View className="bg-blue-600 px-5 pt-5 pb-7">

                        <View className="flex-row items-center justify-between">

                            <View>

                                <Text className="text-white text-lg font-bold">
                                    Job Finder Profile
                                </Text>

                                <Text className="text-blue-100 text-xs mt-1">
                                    Professional information
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={onClose}
                                activeOpacity={0.7}
                                className="w-10 h-10 rounded-full bg-white/20 items-center justify-center"
                            >

                                <Ionicons
                                    name="close"
                                    size={23}
                                    color="#ffffff"
                                />

                            </TouchableOpacity>

                        </View>

                    </View>


                    {/* CONTENT */}
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 18,
                            paddingTop: 20,
                            paddingBottom: 35,
                        }}
                    >

                        {/* PROFILE IDENTITY */}
                        <View className="flex-row items-center flex-wrap">

                            {/* AVATAR */}
                            <View className="w-20 h-20 rounded-full bg-green-600 items-center justify-center mr-4">

                                <Text className="text-white text-3xl font-bold">
                                    {profile?.full_name
                                        ?.charAt(0)
                                        ?.toUpperCase() || "U"}
                                </Text>

                            </View>


                            {/* NAME */}
                            <View className="flex-1 min-w-0 mt-2">

                                <Text className="text-gray-900 text-xl font-bold">
                                    {profile?.full_name || "User"}
                                </Text>

                                <Text className="text-gray-500 text-sm mt-1 mb-3">
                                    Job Finder Profile
                                </Text>

                                <TouchableOpacity
                                    onPress={handleEdit}
                                    activeOpacity={0.8}
                                    className="bg-blue-600 px-4 py-3 rounded-xl flex-row items-center self-start"
                                >

                                    <Ionicons
                                        name="create-outline"
                                        size={18}
                                        color="#ffffff"
                                    />

                                    <Text className="text-white font-bold text-xs ml-2">
                                        Edit Profile
                                    </Text>

                                </TouchableOpacity>

                            </View>

                        </View>


                        {/* INFORMATION CARDS */}
                        <View className="mt-8">

                            {/* JOB CATEGORY */}
                            <InfoCard
                                icon="briefcase"
                                title="Job Category"
                            >

                                <Text className="text-gray-700 font-medium text-sm">
                                    {profile?.category?.name || "Not specified"}
                                </Text>

                            </InfoCard>


                            {/* CV PREVIEW */}
                            <InfoCard
                                icon="file-pdf-box"
                                title="CV Preview"
                            >

                                {cv ? (

                                    <TouchableOpacity
                                        onPress={handleViewCV}
                                        activeOpacity={0.8}
                                        className="bg-blue-600 rounded-xl py-3 px-4 flex-row items-center justify-center self-start"
                                    >

                                        <Ionicons
                                            name="document-text-outline"
                                            size={19}
                                            color="#ffffff"
                                        />

                                        <Text className="text-white text-sm font-bold ml-2">
                                            View CV
                                        </Text>

                                        <Ionicons
                                            name="open-outline"
                                            size={16}
                                            color="#ffffff"
                                            style={{ marginLeft: 8 }}
                                        />

                                    </TouchableOpacity>

                                ) : (

                                    <Text className="text-gray-400 text-sm">
                                        No CV uploaded
                                    </Text>

                                )}

                            </InfoCard>


                            {/* QUALIFICATIONS */}
                            <InfoCard
                                icon="school"
                                title="Qualifications"
                            >

                                <Text className="text-gray-600 text-sm leading-6">
                                    {profile?.qualifications || "Not specified"}
                                </Text>

                            </InfoCard>


                            {/* PORTFOLIO */}
                            <InfoCard
                                icon="briefcase-outline"
                                title="Portfolio"
                            >

                                {profile?.portfolio ? (

                                    <TouchableOpacity
                                        onPress={handlePortfolio}
                                        activeOpacity={0.7}
                                        className="flex-row items-center"
                                    >

                                        <Text className="text-blue-600 text-sm flex-1">
                                            {profile.portfolio}
                                        </Text>

                                        <Ionicons
                                            name="open-outline"
                                            size={17}
                                            color="#2563eb"
                                        />

                                    </TouchableOpacity>

                                ) : (

                                    <Text className="text-gray-400 text-sm">
                                        No portfolio provided
                                    </Text>

                                )}

                            </InfoCard>


                            {/* CERTIFICATIONS */}
                            <InfoCard
                                icon="certificate"
                                title="Certifications"
                            >

                                <Text className="text-gray-600 text-sm leading-6">
                                    {profile?.certification || "Not specified"}
                                </Text>

                            </InfoCard>


                            {/* SKILLS */}
                            <InfoCard
                                icon="star-circle"
                                title="Skills"
                            >

                                {profile?.skills?.length > 0 ? (

                                    <View className="flex-row flex-wrap mt-2">

                                        {profile.skills.map((skill, index) => (

                                            <View
                                                key={`${skill}-${index}`}
                                                className="bg-blue-100 rounded-full px-4 py-2 mr-2 mb-2"
                                            >

                                                <Text className="text-blue-700 text-xs font-semibold">
                                                    {skill}
                                                </Text>

                                            </View>

                                        ))}

                                    </View>

                                ) : (

                                    <Text className="text-gray-400 text-sm">
                                        No skills added
                                    </Text>

                                )}

                            </InfoCard>

                        </View>


                        {/* FOOTER */}
                        <View className="bg-blue-50 rounded-2xl p-4 flex-row items-start">

                            <Ionicons
                                name="information-circle-outline"
                                size={22}
                                color="#2563eb"
                            />

                            <View className="flex-1 ml-3">

                                <Text className="text-blue-900 font-bold text-sm">
                                    Professional Profile
                                </Text>

                                <Text className="text-blue-700 text-xs leading-5 mt-1">
                                    Keep your qualifications, skills and portfolio updated to help employers discover your professional experience.
                                </Text>

                            </View>

                        </View>

                    </ScrollView>

                </View>

            </View>

        </Modal>

    );

}
