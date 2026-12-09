
import React, {
    useMemo,
    useState,
    useEffect,
} from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Keyboard,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";

import * as DocumentPicker from "expo-document-picker";

import api from "../Api/axios";


const COUNTRIES = [
    "Afghanistan", "Albania", "Algeria", "Andorra", "Angola",
    "Argentina", "Australia", "Austria", "Bangladesh", "Belgium",
    "Benin", "Botswana", "Brazil", "Cameroon", "Canada",
    "China", "Colombia", "Congo", "Denmark", "Egypt",
    "Ethiopia", "Finland", "France", "Germany", "Ghana",
    "India", "Indonesia", "Ireland", "Italy", "Japan",
    "Kenya", "Malaysia", "Mexico", "Morocco", "Netherlands",
    "New Zealand", "Niger", "Nigeria", "Norway", "Pakistan",
    "Philippines", "Poland", "Portugal", "Qatar", "Rwanda",
    "Saudi Arabia", "Senegal", "Singapore", "South Africa",
    "South Korea", "Spain", "Sri Lanka", "Sweden", "Switzerland",
    "Tanzania", "Thailand", "Turkey", "Uganda",
    "United Arab Emirates", "United Kingdom",
    "United States", "Vietnam", "Zambia", "Zimbabwe",
];


export default function JobFinderForm({
    onSubmit,
    loading,
}) {

    const [fullName, setFullName] = useState("");
    const [qualification, setQualification] = useState("");
    const [portfolio, setPortfolio] = useState("");
    const [certification, setCertification] = useState("");

    const [cv, setCv] = useState(null);

    const [skill, setSkill] = useState("");
    const [skills, setSkills] = useState([]);

    const [location, setLocation] = useState("");
    const [address, setAddress] = useState("");

    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [jobCategoryId, setJobCategoryId] = useState("");

    const [countrySearch, setCountrySearch] = useState("");
    const [showCountries, setShowCountries] = useState(false);

    // --------------------------------------------------
    // COUNTRY OPTIONS
    // --------------------------------------------------

    const filteredCountries = useMemo(() => {
        if (!countrySearch.trim()) {
            return COUNTRIES;
        }

        return COUNTRIES.filter(country =>
            country.toLowerCase().includes(
                countrySearch.toLowerCase()
            )
        );
    }, [countrySearch]);

    // --------------------------------------------------
    // FETCH JOB CATEGORIES
    // --------------------------------------------------

    const fetchCategories = async () => {
        try {
            setLoadingCategories(true);

            const res = await api.get("/api/job-categories");

            setCategories(res.data.categories || []);

        } catch (error) {
            console.log(
                "Fetch job categories error:",
                error.response?.data || error.message
            );
        } finally {
            setLoadingCategories(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    // --------------------------------------------------
    // ADD SKILL
    // --------------------------------------------------

    const addSkill = () => {
        const value = skill.trim();

        if (
            value &&
            !skills.some(
                item => item.toLowerCase() === value.toLowerCase()
            )
        ) {
            setSkills(prev => [...prev, value]);
            setSkill("");
            Keyboard.dismiss();
        }
    };

    // --------------------------------------------------
    // REMOVE SKILL
    // --------------------------------------------------

    const removeSkill = (index) => {
        setSkills(prev =>
            prev.filter((_, i) => i !== index)
        );
    };

    // --------------------------------------------------
    // PICK CV
    // --------------------------------------------------

    const handleCV = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: [
                    "application/pdf",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ],
                copyToCacheDirectory: true,
                multiple: false,
            });

            if (result.canceled) return;

            const file = result.assets?.[0];

            if (file) {
                setCv({
                    uri: file.uri,
                    name: file.name,
                    type: file.mimeType || "application/octet-stream",
                });
            }

        } catch (error) {
            console.log("CV upload error:", error);
        }
    };

    // --------------------------------------------------
    // SUBMIT
    // --------------------------------------------------

    const submit = () => {
        const form = new FormData();

        form.append("type", "finder");
        form.append("full_name", fullName);

        form.append(
            "job_category_id",
            jobCategoryId
        );

        form.append("location", location);
        form.append("address", address);

        form.append(
            "qualifications",
            qualification
        );

        form.append("portfolio", portfolio);

        form.append(
            "certification",
            certification
        );

        if (cv) {
            form.append("cv", {
                uri: cv.uri,
                name: cv.name,
                type: cv.type,
            });
        }

        skills.forEach(item => {
            form.append("skills[]", item);
        });

        Keyboard.dismiss();

        onSubmit(form);
    };

    // --------------------------------------------------
    // REUSABLE INPUT
    // --------------------------------------------------

    const FormInput = ({
        label,
        icon,
        value,
        onChangeText,
        placeholder,
        multiline = false,
        keyboardType = "default",
        autoCapitalize = "sentences",
    }) => (
        <View className="mb-6">

            <Text className="text-gray-800 font-semibold mb-2">
                {label}
            </Text>

            <View
                className={`flex-row items-start border border-gray-200 rounded-xl bg-white px-4 ${
                    multiline ? "py-3" : "h-14 items-center"
                }`}
            >

                <View className={multiline ? "pt-1 mr-3" : "mr-3"}>
                    <Ionicons
                        name={icon}
                        size={20}
                        color="#9ca3af"
                    />
                </View>

                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor="#9ca3af"
                    multiline={multiline}
                    keyboardType={keyboardType}
                    autoCapitalize={autoCapitalize}
                    textAlignVertical={multiline ? "top" : "center"}
                    className={`flex-1 text-gray-900 text-sm ${
                        multiline ? "min-h-24" : "h-full"
                    }`}
                />

            </View>

        </View>
    );

    // --------------------------------------------------
    // MAIN
    // --------------------------------------------------

    return (
        <ScrollView
            className="flex-1 bg-white"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 20,
                paddingBottom: 40,
            }}
        >

            {/* INTRO */}
            <View className="mb-7">

                <View className="items-center mb-3">

                    <View className="w-16 h-16 rounded-2xl bg-blue-50 items-center justify-center">
                        <MaterialCommunityIcons
                            name="account-tie"
                            size={34}
                            color="#2563eb"
                        />
                    </View>

                </View>

                <Text className="text-gray-900 text-center text-lg font-bold">
                    Build Your Professional Profile
                </Text>

                <Text className="text-gray-500 text-center text-sm mt-2 leading-5">
                    Add your professional information to help employers discover your skills and experience.
                </Text>

            </View>


            {/* FULL NAME */}
            <FormInput
                label="Full Name"
                icon="person-outline"
                value={fullName}
                onChangeText={setFullName}
                placeholder="John Doe"
            />


            {/* JOB CATEGORY */}
            <View className="mb-6">

                <Text className="text-gray-800 font-semibold mb-2">
                    Job Category
                </Text>

                {loadingCategories ? (

                    <View className="h-14 border border-gray-200 rounded-xl bg-gray-50 flex-row items-center px-4">

                        <ActivityIndicator
                            size="small"
                            color="#2563eb"
                        />

                        <Text className="text-gray-500 text-sm ml-3">
                            Loading categories...
                        </Text>

                    </View>

                ) : (

                    <View className="border border-gray-200 rounded-xl overflow-hidden bg-white">

                        <TouchableOpacity
                            onPress={() => setShowCountries(false)}
                            activeOpacity={1}
                            className="hidden"
                        />

                        <View className="px-4">

                            <View className="flex-row items-center">

                                <Ionicons
                                    name="briefcase-outline"
                                    size={20}
                                    color="#9ca3af"
                                />

                                <View className="flex-1 ml-3">

                                    <Text className="text-gray-900 text-sm py-4">
                                        {categories.find(
                                            item => String(item.id) === String(jobCategoryId)
                                        )?.name || "Select Job Category"}
                                    </Text>

                                </View>

                                <Ionicons
                                    name="chevron-down"
                                    size={18}
                                    color="#9ca3af"
                                />

                            </View>

                            <View className="border-t border-gray-100">

                                {categories.map(category => (

                                    <TouchableOpacity
                                        key={category.id}
                                        onPress={() => setJobCategoryId(String(category.id))}
                                        className="py-3 flex-row items-center justify-between"
                                    >

                                        <Text className={`text-sm ${
                                            String(jobCategoryId) === String(category.id)
                                                ? "text-blue-600 font-bold"
                                                : "text-gray-700"
                                        }`}>
                                            {category.name}
                                        </Text>

                                        {String(jobCategoryId) === String(category.id) && (
                                            <Ionicons
                                                name="checkmark-circle"
                                                size={19}
                                                color="#2563eb"
                                            />
                                        )}

                                    </TouchableOpacity>

                                ))}

                                {categories.length === 0 && (
                                    <Text className="text-gray-400 text-sm py-3">
                                        No job categories available.
                                    </Text>
                                )}

                            </View>

                        </View>

                    </View>

                )}

            </View>


            {/* CV UPLOAD */}
            <View className="mb-6">

                <Text className="text-gray-800 font-semibold mb-2">
                    Upload CV
                </Text>

                <TouchableOpacity
                    onPress={handleCV}
                    activeOpacity={0.8}
                    className="border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-2xl py-8 px-4 items-center"
                >

                    <View className="w-14 h-14 rounded-full bg-blue-100 items-center justify-center">

                        <Ionicons
                            name="cloud-upload-outline"
                            size={30}
                            color="#2563eb"
                        />

                    </View>

                    <Text className="text-gray-900 font-semibold mt-4 text-center">
                        {cv ? cv.name : "Choose your CV"}
                    </Text>

                    <Text className="text-gray-400 text-xs mt-2">
                        PDF, DOC or DOCX
                    </Text>

                    <View className="bg-blue-600 px-5 py-2.5 rounded-lg mt-4">

                        <Text className="text-white font-semibold text-xs">
                            Browse Files
                        </Text>

                    </View>

                </TouchableOpacity>

                {cv && (
                    <View className="flex-row items-center justify-between bg-green-50 rounded-xl p-3 mt-3">

                        <View className="flex-row items-center flex-1">

                            <Ionicons
                                name="document-text-outline"
                                size={20}
                                color="#16a34a"
                            />

                            <Text
                                className="text-green-700 text-xs ml-2 flex-1"
                                numberOfLines={1}
                            >
                                {cv.name}
                            </Text>

                        </View>

                        <TouchableOpacity
                            onPress={() => setCv(null)}
                        >
                            <Ionicons
                                name="close-circle"
                                size={21}
                                color="#dc2626"
                            />
                        </TouchableOpacity>

                    </View>
                )}

            </View>


            {/* QUALIFICATIONS */}
            <FormInput
                label="Qualifications"
                icon="school-outline"
                value={qualification}
                onChangeText={setQualification}
                placeholder="B.Sc Computer Science..."
                multiline
            />


            {/* LOCATION */}
            <View className="mb-6">

                <Text className="text-gray-800 font-semibold mb-2">
                    Location
                </Text>

                <TouchableOpacity
                    onPress={() => setShowCountries(!showCountries)}
                    className="h-14 border border-gray-200 rounded-xl bg-white px-4 flex-row items-center"
                >

                    <Ionicons
                        name="location-outline"
                        size={20}
                        color="#9ca3af"
                    />

                    <Text className={`flex-1 ml-3 text-sm ${
                        location ? "text-gray-900" : "text-gray-400"
                    }`}>
                        {location || "Select Location"}
                    </Text>

                    <Ionicons
                        name={showCountries ? "chevron-up" : "chevron-down"}
                        size={18}
                        color="#9ca3af"
                    />

                </TouchableOpacity>


                {showCountries && (

                    <View className="border border-gray-200 rounded-xl mt-2 bg-white overflow-hidden">

                        <View className="flex-row items-center px-3 border-b border-gray-100">

                            <Ionicons
                                name="search-outline"
                                size={18}
                                color="#9ca3af"
                            />

                            <TextInput
                                value={countrySearch}
                                onChangeText={setCountrySearch}
                                placeholder="Search country..."
                                placeholderTextColor="#9ca3af"
                                className="flex-1 h-12 ml-2 text-gray-900 text-sm"
                            />

                            <TouchableOpacity
                                onPress={() => setCountrySearch("")}
                            >
                                <Ionicons
                                    name="close-circle"
                                    size={18}
                                    color="#9ca3af"
                                />
                            </TouchableOpacity>

                        </View>

                        <ScrollView
                            nestedScrollEnabled
                            className="max-h-52"
                            keyboardShouldPersistTaps="handled"
                        >

                            {filteredCountries.map(country => (

                                <TouchableOpacity
                                    key={country}
                                    onPress={() => {
                                        setLocation(country);
                                        setShowCountries(false);
                                        setCountrySearch("");
                                    }}
                                    className="px-4 py-3 border-b border-gray-50 flex-row items-center justify-between"
                                >

                                    <Text className={`text-sm ${
                                        location === country
                                            ? "text-blue-600 font-bold"
                                            : "text-gray-700"
                                    }`}>
                                        {country}
                                    </Text>

                                    {location === country && (
                                        <Ionicons
                                            name="checkmark"
                                            size={19}
                                            color="#2563eb"
                                        />
                                    )}

                                </TouchableOpacity>

                            ))}

                            {filteredCountries.length === 0 && (
                                <Text className="text-gray-400 text-center py-5 text-sm">
                                    No country found.
                                </Text>
                            )}

                        </ScrollView>

                    </View>

                )}

            </View>


            {/* ADDRESS */}
            <FormInput
                label="Address"
                icon="navigate-outline"
                value={address}
                onChangeText={setAddress}
                placeholder="Lagos, Nigeria"
            />


            {/* PORTFOLIO */}
            <FormInput
                label="Portfolio"
                icon="briefcase-outline"
                value={portfolio}
                onChangeText={setPortfolio}
                placeholder="https://portfolio.com"
                keyboardType="url"
                autoCapitalize="none"
            />


            {/* SKILLS */}
            <View className="mb-6">

                <Text className="text-gray-800 font-semibold mb-2">
                    Skills
                </Text>

                <View className="flex-row items-center">

                    <View className="flex-1 h-14 border border-gray-200 rounded-xl bg-white px-4 flex-row items-center">

                        <Ionicons
                            name="star-outline"
                            size={20}
                            color="#9ca3af"
                        />

                        <TextInput
                            value={skill}
                            onChangeText={setSkill}
                            placeholder="Enter a skill, e.g. React"
                            placeholderTextColor="#9ca3af"
                            onSubmitEditing={addSkill}
                            returnKeyType="done"
                            className="flex-1 ml-3 text-gray-900 text-sm h-full"
                        />

                    </View>

                    <TouchableOpacity
                        onPress={addSkill}
                        activeOpacity={0.8}
                        className="w-14 h-14 bg-blue-600 rounded-xl items-center justify-center ml-2"
                    >

                        <Ionicons
                            name="add"
                            size={27}
                            color="#ffffff"
                        />

                    </TouchableOpacity>

                </View>


                {/* SKILL TAGS */}
                <View className="flex-row flex-wrap mt-4">

                    {skills.map((item, index) => (

                        <View
                            key={`${item}-${index}`}
                            className="bg-blue-50 border border-blue-100 rounded-full px-3 py-2 flex-row items-center mr-2 mb-2"
                        >

                            <Text className="text-blue-700 text-xs font-semibold">
                                {item}
                            </Text>

                            <TouchableOpacity
                                onPress={() => removeSkill(index)}
                                className="ml-2"
                            >

                                <Ionicons
                                    name="close-circle"
                                    size={17}
                                    color="#2563eb"
                                />

                            </TouchableOpacity>

                        </View>

                    ))}

                </View>

            </View>


            {/* CERTIFICATIONS */}
            <FormInput
                label="Certifications"
                icon="ribbon-outline"
                value={certification}
                onChangeText={setCertification}
                placeholder="AWS, Cisco..."
                multiline
            />


            {/* SUBMIT */}
            <View className="items-end mt-2">

                <TouchableOpacity
                    onPress={submit}
                    disabled={loading}
                    activeOpacity={0.85}
                    className={`px-8 py-4 rounded-xl flex-row items-center justify-center ${
                        loading ? "bg-green-400" : "bg-green-600"
                    }`}
                >

                    {loading ? (
                        <>
                            <ActivityIndicator
                                size="small"
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                Submitting...
                            </Text>
                        </>
                    ) : (
                        <>
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={19}
                                color="#ffffff"
                            />

                            <Text className="text-white font-bold ml-2">
                                Submit Profile
                            </Text>
                        </>
                    )}

                </TouchableOpacity>

            </View>

        </ScrollView>
    );
}
