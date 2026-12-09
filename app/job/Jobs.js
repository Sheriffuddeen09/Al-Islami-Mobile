
import React, { useState } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Keyboard,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import JobCard from "./JobCard";

export default function Jobs({
    loading,
    jobs = [],
    categories = [],
    fetchJobs,
}) {
    const [search, setSearch] = useState("");
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState(null);

    const handleSearch = () => {
        Keyboard.dismiss();
        fetchJobs("", search);
    };

    const handleCategorySearch = () => {
        Keyboard.dismiss();
        handleSearch();
        setShowCategoryModal(false);
    };

    const selectCategory = (id) => {
        setSelectedCategory(id);
        fetchJobs(id);
    };

    const selectAllCategories = () => {
        setSelectedCategory(null);
        setSearch("");
        fetchJobs();
    };

    const renderSkeleton = () => (
        <View className="gap-5">
            {[1, 2, 3].map((item) => (
                <View
                    key={item}
                    className="bg-white border border-gray-200 rounded-3xl p-4"
                >
                    <View className="flex-row items-center gap-3">
                        <View className="w-16 h-16 rounded-2xl bg-gray-200" />

                        <View className="flex-1 gap-2">
                            <View className="h-5 w-40 bg-gray-200 rounded" />
                            <View className="h-4 w-28 bg-gray-100 rounded" />
                        </View>
                    </View>

                    <View className="mt-5 gap-3">
                        <View className="h-5 w-3/4 bg-gray-200 rounded" />
                        <View className="h-4 w-full bg-gray-100 rounded" />
                        <View className="h-4 w-4/5 bg-gray-100 rounded" />
                    </View>

                    <View className="flex-row justify-between mt-5">
                        <View className="h-5 w-32 bg-gray-100 rounded" />
                        <View className="h-5 w-24 bg-gray-100 rounded" />
                    </View>

                    <View className="flex-row justify-between mt-4">
                        <View className="h-9 w-36 bg-green-100 rounded-full" />
                        <View className="h-4 w-28 bg-gray-100 rounded" />
                    </View>
                </View>
            ))}
        </View>
    );

    const renderCategory = (category, isMobile = false) => {
        const isSelected = selectedCategory === category.id;

        return (
            <TouchableOpacity
                key={category.id}
                activeOpacity={0.75}
                onPress={() => {
                    selectCategory(category.id);

                    if (isMobile) {
                        setShowCategoryModal(false);
                    }
                }}
                className={`rounded-xl ${
                    isMobile
                        ? "px-4 py-4"
                        : "px-4 py-3 mb-1"
                } ${
                    isSelected
                        ? "bg-blue-600"
                        : "bg-transparent"
                }`}
            >
                <Text
                    className={`font-medium ${
                        isSelected
                            ? "text-white"
                            : "text-gray-700"
                    }`}
                >
                    {category.name}
                </Text>
            </TouchableOpacity>
        );
    };

    return (
        <View className="flex-1 bg-gray-50">
            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingHorizontal: 12,
                    paddingTop: 12,
                    paddingBottom: 35,
                }}
            >
                {/* Mobile category search */}
                <View className="mt-3 mb-5">
                    <TouchableOpacity
                        onPress={() => setShowCategoryModal(true)}
                        activeOpacity={0.8}
                        className="lg:hidden flex-row items-center justify-between bg-white border border-gray-200 rounded-2xl px-4 py-4 shadow-sm"
                    >
                        <View className="flex-row items-center gap-3">
                            <Ionicons
                                name="search-outline"
                                size={21}
                                color="#4B5563"
                            />

                            <Text className="text-gray-700 font-medium">
                                Search category
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-forward"
                            size={20}
                            color="#6B7280"
                        />
                    </TouchableOpacity>
                </View>

                {/* Main layout */}
                <View className="flex-1">

                    {/* Desktop sidebar equivalent */}
                    <View className="hidden">
                        <Text>Categories</Text>
                    </View>

                    {/* Jobs section */}
                    <View className="flex-1">

                        {/* Job count */}
                        <View className="flex-row justify-end items-center border-b border-green-300 pb-3 mb-4">
                            <Text className="font-bold text-gray-800">
                                {jobs.length} Jobs Available
                            </Text>
                        </View>

                        {loading ? (
                            renderSkeleton()
                        ) : jobs.length > 0 ? (
                            <View className="gap-5">
                                {jobs.map((job) => (
                                    <JobCard
                                        key={job.id}
                                        job={job}
                                    />
                                ))}
                            </View>
                        ) : (
                            <View className="bg-white rounded-3xl border border-gray-200 p-10 items-center">
                                <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center">
                                    <Ionicons
                                        name="briefcase-outline"
                                        size={30}
                                        color="#9CA3AF"
                                    />
                                </View>

                                <Text className="text-lg font-bold text-gray-700 mt-4">
                                    No Jobs Found
                                </Text>

                                <Text className="text-sm text-gray-500 text-center mt-2">
                                    No jobs match your current search or category.
                                </Text>

                                <TouchableOpacity
                                    onPress={selectAllCategories}
                                    className="bg-blue-600 rounded-xl px-5 py-3 mt-5"
                                >
                                    <Text className="text-white font-semibold">
                                        View All Jobs
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Mobile category modal */}
            <Modal
                visible={showCategoryModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCategoryModal(false)}
            >
                <View className="flex-1 justify-end bg-black/40">
                    <View className="bg-white rounded-t-3xl max-h-[85%] overflow-hidden">

                        {/* Modal header */}
                        <View className="p-5 border-b border-gray-200">
                            <View className="flex-row justify-between items-center">
                                <Text className="text-xl font-bold text-gray-900">
                                    Categories
                                </Text>

                                <TouchableOpacity
                                    onPress={() => setShowCategoryModal(false)}
                                    className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                                >
                                    <Ionicons
                                        name="close"
                                        size={24}
                                        color="#111827"
                                    />
                                </TouchableOpacity>
                            </View>

                            {/* Search */}
                            <View className="flex-row items-center mt-4 border border-gray-200 rounded-xl overflow-hidden">
                                <TextInput
                                    value={search}
                                    onChangeText={setSearch}
                                    placeholder="Search category or jobs..."
                                    placeholderTextColor="#9CA3AF"
                                    returnKeyType="search"
                                    onSubmitEditing={handleCategorySearch}
                                    className="flex-1 px-4 py-3 text-gray-900"
                                />

                                <TouchableOpacity
                                    onPress={handleCategorySearch}
                                    className="bg-blue-600 px-4 py-3 mr-1 rounded-lg"
                                >
                                    <Ionicons
                                        name="search"
                                        size={19}
                                        color="#FFFFFF"
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* Categories */}
                        <ScrollView
                            className="p-5"
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >
                            <TouchableOpacity
                                onPress={() => {
                                    selectAllCategories();
                                    setShowCategoryModal(false);
                                }}
                                className={`px-4 py-4 rounded-xl mb-2 ${
                                    selectedCategory === null
                                        ? "bg-blue-600"
                                        : "bg-gray-100"
                                }`}
                            >
                                <Text
                                    className={`font-semibold ${
                                        selectedCategory === null
                                            ? "text-white"
                                            : "text-gray-800"
                                    }`}
                                >
                                    All Categories
                                </Text>
                            </TouchableOpacity>

                            {categories.map((category) =>
                                renderCategory(category, true)
                            )}

                            {categories.length === 0 && (
                                <Text className="text-center text-gray-500 py-8">
                                    No categories available.
                                </Text>
                            )}
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
