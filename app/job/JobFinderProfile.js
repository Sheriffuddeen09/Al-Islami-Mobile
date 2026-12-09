
import React, { useEffect, useState, useCallback } from "react";

import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    ScrollView,
    RefreshControl,
} from "react-native";

import {
    Ionicons,
} from "@expo/vector-icons";

import api from "../Api/axios";

import EditJobFinderModal from "./EditJobFinderModal";
import JobFinderProfileModal from "./JobFinderProfileModal";
import FinderJobApplications from "./FinderJobApplications";


export default function JobFinderProfile() {

    const [profile, setProfile] = useState(null);

    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);

    const [showEdit, setShowEdit] = useState(false);

    const [showProfile, setShowProfile] = useState(false);


    // --------------------------------------------------
    // FETCH PROFILE
    // --------------------------------------------------

    const fetchProfile = useCallback(async (isRefresh = false) => {

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const res = await api.get("/api/job-profile");

            setProfile(res.data);

        } catch (error) {

            console.log(
                "Fetch job finder profile error:",
                error.response?.data || error.message
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    // --------------------------------------------------
    // INITIAL FETCH
    // --------------------------------------------------

    useEffect(() => {

        fetchProfile();

    }, [fetchProfile]);


    // --------------------------------------------------
    // LOADING SKELETON
    // --------------------------------------------------

    if (loading) {

        return (

            <ScrollView
                className="flex-1 bg-gray-50"
                contentContainerStyle={{
                    paddingHorizontal: 12,
                    paddingTop: 60,
                    paddingBottom: 30,
                }}
            >

                {[1, 2, 3, 4, 5, 6].map((item) => (

                    <View
                        key={item}
                        className="bg-white border border-gray-100 rounded-2xl p-6 mb-3"
                    >

                        <View className="w-10 h-6 bg-gray-200 rounded mb-4" />

                        <View className="w-40 h-5 bg-gray-200 rounded mb-3" />

                        <View className="w-full h-4 bg-gray-200 rounded mb-2" />

                        <View className="w-3/4 h-4 bg-gray-200 rounded" />

                    </View>

                ))}

                <View className="items-center mt-4">

                    <ActivityIndicator
                        size="small"
                        color="#16a34a"
                    />

                    <Text className="text-gray-400 text-xs mt-2">
                        Loading your profile...
                    </Text>

                </View>

            </ScrollView>

        );

    }


    // --------------------------------------------------
    // PROFILE NOT FOUND
    // --------------------------------------------------

    if (!profile) {

        return (

            <View className="flex-1 bg-gray-50 items-center justify-center px-6">

                <View className="w-20 h-20 rounded-full bg-green-50 items-center justify-center mb-4">

                    <Ionicons
                        name="person-outline"
                        size={38}
                        color="#16a34a"
                    />

                </View>

                <Text className="text-gray-900 text-xl font-bold mb-2">
                    Profile Not Found
                </Text>

                <Text className="text-gray-500 text-sm text-center mb-6">
                    We could not load your job finder profile. Please try again.
                </Text>

                <TouchableOpacity
                    onPress={fetchProfile}
                    activeOpacity={0.8}
                    className="bg-green-600 px-7 py-3 rounded-xl flex-row items-center"
                >

                    <Ionicons
                        name="refresh"
                        size={18}
                        color="#ffffff"
                    />

                    <Text className="text-white font-bold ml-2">
                        Try Again
                    </Text>

                </TouchableOpacity>

            </View>

        );

    }


    // --------------------------------------------------
    // MAIN
    // --------------------------------------------------

    return (

        <View className="flex-1 bg-gray-50">

            <ScrollView
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => fetchProfile(true)}
                        colors={["#16a34a"]}
                    />
                }
                contentContainerStyle={{
                    paddingHorizontal: 12,
                    paddingTop: 20,
                    paddingBottom: 35,
                }}
            >

                {/* PROFILE CARD */}
                <View className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 mt-6">

                    <View className="flex-col">

                        {/* PROFILE INFORMATION */}
                        <View className="flex-row items-center">

                            {/* AVATAR */}
                            <View className="w-20 h-20 rounded-full bg-green-600 items-center justify-center mr-4">

                                <Text className="text-white text-3xl font-bold">
                                    {profile?.full_name
                                        ?.charAt(0)
                                        ?.toUpperCase() || "U"}
                                </Text>

                            </View>


                            {/* NAME AND DETAILS */}
                            <View className="flex-1">

                                <Text className="text-gray-900 text-lg font-bold">
                                    Assalamu Alaykum,
                                </Text>

                                <Text
                                    className="text-gray-800 text-base font-semibold mt-1"
                                    numberOfLines={2}
                                >
                                    {profile?.full_name}
                                </Text>


                                {/* BADGES */}
                                <View className="flex-row flex-wrap mt-3">

                                    <View className="bg-green-100 px-3 py-1.5 rounded-full mr-2 mb-2">

                                        <Text className="text-green-700 text-xs font-semibold">
                                            Job {profile?.type}
                                        </Text>

                                    </View>


                                    {profile?.category?.name && (

                                        <View className="bg-blue-100 px-3 py-1.5 rounded-full mb-2">

                                            <Text className="text-blue-700 text-xs font-semibold">
                                                {profile.category.name}
                                            </Text>

                                        </View>

                                    )}

                                </View>

                            </View>

                        </View>


                        {/* VIEW PROFILE BUTTON */}
                        <TouchableOpacity
                            onPress={() => setShowProfile(true)}
                            activeOpacity={0.85}
                            className="bg-green-600 py-4 rounded-xl flex-row items-center justify-center mt-6"
                        >

                            <Ionicons
                                name="eye-outline"
                                size={20}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                View Profile
                            </Text>

                        </TouchableOpacity>

                    </View>

                </View>


                {/* JOB APPLICATIONS */}
                <View className="mt-5">

                    <FinderJobApplications />

                </View>

            </ScrollView>


            {/* VIEW PROFILE MODAL */}
            <JobFinderProfileModal
                show={showProfile}
                profile={profile}
                onClose={() => setShowProfile(false)}
                setShowEdit={setShowEdit}
            />


            {/* EDIT PROFILE MODAL */}
            <EditJobFinderModal
                show={showEdit}
                profile={profile}
                refresh={fetchProfile}
                onClose={() => setShowEdit(false)}
            />

        </View>

    );

}
