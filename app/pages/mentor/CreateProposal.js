
import React, { useState, useMemo } from "react";

import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Modal,
    FlatList,
    Alert,
    Platform,
} from "react-native";

import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";

import countryList from "react-native-country-list";

import api from "../../Api/axios";


export default function CreateProposal() {

    const countries = useMemo(() => {
        try {
            const data = countryList.getAllCountries?.() || [];
            return data.map((country) => ({
                label: country.name,
                value: country.name,
            }));
        } catch {
            return [];
        }
    }, []);

    const currencyOptions = ["NGN", "USD", "EUR"];

    const teacherTypeOptions = [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "any", label: "Any" },
    ];

    const teachingModeOptions = [
        { value: "online", label: "Online" },
        { value: "physical", label: "Physical (Personal Teaching)" },
    ];

    const expirationOptions = [
        { value: "20_minutes", label: "20 Minutes" },
        { value: "7_days", label: "7 Days" },
        { value: "14_days", label: "14 Days" },
        { value: "30_days", label: "30 Days" },
    ];

    const [title, setTitle] = useState("");
    const [subject, setSubject] = useState("");
    const [price, setPrice] = useState("");
    const [currency, setCurrency] = useState("NGN");
    const [teacherType, setTeacherType] = useState("any");
    const [teachingMode, setTeachingMode] = useState("online");
    const [location, setLocation] = useState("");
    const [qualification, setQualification] = useState("");
    const [hours, setHours] = useState("");
    const [description, setDescription] = useState("");
    const [fromTime, setFromTime] = useState("");
    const [toTime, setToTime] = useState("");
    const [expiresIn, setExpiresIn] = useState("");

    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);

    const [showCountryModal, setShowCountryModal] = useState(false);
    const [countrySearch, setCountrySearch] = useState("");

    const [showFromPicker, setShowFromPicker] = useState(false);
    const [showToPicker, setShowToPicker] = useState(false);

    const clearError = (field) => {
        setErrors((prev) => ({
            ...prev,
            [field]: "",
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!fromTime) {
            newErrors.fromTime = "Select a starting time.";
        }

        if (!toTime) {
            newErrors.toTime = "Select an ending time.";
        }

        if (fromTime && toTime && fromTime >= toTime) {
            newErrors.toTime =
                "Ending time must be later than starting time.";
        }

        if (!title.trim()) {
            newErrors.title = "Subject title is required.";
        }

        if (!price || Number(price) <= 0) {
            newErrors.price = "Enter a valid price.";
        }

        if (!currency) {
            newErrors.currency = "Select currency.";
        }

        if (!teacherType) {
            newErrors.teacherType = "Select preferred teacher.";
        }

        if (!teachingMode) {
            newErrors.teachingMode = "Select teaching mode.";
        }

        if (teachingMode === "physical" && !location) {
            newErrors.location = "Select preferred location.";
        }

        if (!hours || Number(hours) < 1) {
            newErrors.hours = "Enter teaching hours.";
        }

        if (!expiresIn) {
            newErrors.expiresIn =
                "Select when this proposal should expire.";
        }

        if (!description.trim()) {
            newErrors.description = "Description is required.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);

        const payload = {
            title,
            subject,
            price,
            currency,
            teacher_type: teacherType,
            teaching_mode: teachingMode,
            preferred_location: location,
            qualification,
            teaching_hours: parseInt(hours, 10),
            from_time: fromTime,
            to_time: toTime,
            description,
            expires_in: expiresIn,
        };

        try {
            const response = await api.post(
                "/api/proposals",
                payload
            );

            Alert.alert(
                "Success",
                response.data.message ||
                    "Proposal submitted successfully!"
            );

            setTitle("");
            setSubject("");
            setPrice("");
            setCurrency("NGN");
            setTeacherType("any");
            setTeachingMode("online");
            setLocation("");
            setQualification("");
            setHours("");
            setFromTime("");
            setToTime("");
            setDescription("");
            setExpiresIn("");
            setErrors({});

        } catch (error) {
            Alert.alert(
                "Submission Failed",
                error.response?.data?.message ||
                    "Failed to submit proposal. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const filteredCountries = countries.filter((country) =>
        country.label
            ?.toLowerCase()
            .includes(countrySearch.toLowerCase())
    );

    const formatTime = (time) => {
        if (!time) return "Select time";

        const [hours, minutes] = time.split(":");
        const date = new Date();

        date.setHours(Number(hours), Number(minutes));

        return date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const handleTimeChange = (event, selectedDate, type) => {
        if (Platform.OS === "android") {
            setShowFromPicker(false);
            setShowToPicker(false);
        }

        if (event.type === "dismissed" || !selectedDate) return;

        const hoursValue = String(selectedDate.getHours()).padStart(2, "0");
        const minutesValue = String(selectedDate.getMinutes()).padStart(2, "0");

        const time = `${hoursValue}:${minutesValue}`;

        if (type === "from") {
            setFromTime(time);
            clearError("fromTime");
        } else {
            setToTime(time);
            clearError("toTime");
        }
    };

    const FieldLabel = ({ children }) => (
        <Text className="font-semibold text-gray-800 dark:text-gray-100 mb-2">
            {children}
        </Text>
    );

    const ErrorText = ({ message }) => {
        if (!message) return null;

        return (
            <Text className="text-red-500 text-xs mt-1">
                {message}
            </Text>
        );
    };

    const inputClass =
        "bg-white border border-gray-300 rounded-xl px-4 py-3 text-gray-900";

    const PickerContainer = ({ children }) => (
        <View className="bg-white border border-gray-300 rounded-xl overflow-hidden">
            {children}
        </View>
    );

    return (
        <View className="flex-1 bg-gray-50 dark:bg-black">

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                <View className="bg-white dark:bg-gray-950 rounded-2xl p-4 border border-green-500">

                    <Text className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
                        Create Teacher Proposal
                    </Text>

                    {/* TITLE */}
                    <View className="mb-5">
                        <FieldLabel>Subject Title</FieldLabel>

                        <TextInput
                            value={title}
                            onChangeText={(value) => {
                                setTitle(value);
                                clearError("title");
                            }}
                            placeholder="Need an experienced Tutor"
                            placeholderTextColor="#9ca3af"
                            className={inputClass}
                        />

                        <ErrorText message={errors.title} />
                    </View>

                    {/* SUBJECT */}
                    <View className="mb-5">
                        <FieldLabel>Optional Subject</FieldLabel>

                        <TextInput
                            value={subject}
                            onChangeText={setSubject}
                            placeholder="Enter optional subject"
                            placeholderTextColor="#9ca3af"
                            className={inputClass}
                        />
                    </View>

                    {/* PRICE */}
                    <View className="mb-5">
                        <FieldLabel>Payment Amount</FieldLabel>

                        <TextInput
                            value={price}
                            onChangeText={(value) => {
                                setPrice(value);
                                clearError("price");
                            }}
                            placeholder="5000"
                            placeholderTextColor="#9ca3af"
                            keyboardType="decimal-pad"
                            className={inputClass}
                        />

                        <ErrorText message={errors.price} />
                    </View>

                    {/* CURRENCY */}
                    <View className="mb-5">
                        <FieldLabel>Currency</FieldLabel>

                        <PickerContainer>
                            <Picker
                                selectedValue={currency}
                                onValueChange={(value) => {
                                    setCurrency(value);
                                    clearError("currency");
                                }}
                            >
                                {currencyOptions.map((item) => (
                                    <Picker.Item
                                        key={item}
                                        label={item}
                                        value={item}
                                    />
                                ))}
                            </Picker>
                        </PickerContainer>

                        <ErrorText message={errors.currency} />
                    </View>

                    {/* TEACHER TYPE */}
                    <View className="mb-5">
                        <FieldLabel>Preferred Teacher</FieldLabel>

                        <PickerContainer>
                            <Picker
                                selectedValue={teacherType}
                                onValueChange={(value) => {
                                    setTeacherType(value);
                                    clearError("teacherType");
                                }}
                            >
                                {teacherTypeOptions.map((item) => (
                                    <Picker.Item
                                        key={item.value}
                                        label={item.label}
                                        value={item.value}
                                    />
                                ))}
                            </Picker>
                        </PickerContainer>

                        <ErrorText message={errors.teacherType} />
                    </View>

                    {/* TEACHING MODE */}
                    <View className="mb-5">
                        <FieldLabel>Teaching Mode</FieldLabel>

                        <PickerContainer>
                            <Picker
                                selectedValue={teachingMode}
                                onValueChange={(value) => {
                                    setTeachingMode(value);
                                    clearError("teachingMode");

                                    if (value === "online") {
                                        setLocation("");
                                        clearError("location");
                                    }
                                }}
                            >
                                {teachingModeOptions.map((item) => (
                                    <Picker.Item
                                        key={item.value}
                                        label={item.label}
                                        value={item.value}
                                    />
                                ))}
                            </Picker>
                        </PickerContainer>

                        <ErrorText message={errors.teachingMode} />
                    </View>

                    {/* TEACHING HOURS */}
                    <View className="mb-5">
                        <FieldLabel>Teaching minutes/Hours</FieldLabel>

                        <TextInput
                            value={hours}
                            onChangeText={(value) => {
                                setHours(value);
                                clearError("hours");
                            }}
                            placeholder="30, 60, 90, and 120"
                            placeholderTextColor="#9ca3af"
                            keyboardType="numeric"
                            className={inputClass}
                        />

                        <ErrorText message={errors.hours} />
                    </View>

                    {/* PHYSICAL LOCATION */}
                    {teachingMode === "physical" && (
                        <View className="mb-5">
                            <FieldLabel>Preferred Location</FieldLabel>

                            <TouchableOpacity
                                onPress={() => setShowCountryModal(true)}
                                className={`${inputClass} flex-row items-center justify-between`}
                            >
                                <Text className={location ? "text-gray-900" : "text-gray-400"}>
                                    {location || "Select Location"}
                                </Text>

                                <Text className="text-gray-500">
                                    ▼
                                </Text>
                            </TouchableOpacity>

                            <ErrorText message={errors.location} />
                        </View>
                    )}

                    {/* FROM TIME */}
                    <View className="mb-5">
                        <FieldLabel>From Time</FieldLabel>

                        <TouchableOpacity
                            onPress={() => setShowFromPicker(true)}
                            className={inputClass}
                        >
                            <Text className={fromTime ? "text-gray-900" : "text-gray-400"}>
                                {formatTime(fromTime)}
                            </Text>
                        </TouchableOpacity>

                        <ErrorText message={errors.fromTime} />
                    </View>

                    {/* TO TIME */}
                    <View className="mb-5">
                        <FieldLabel>To Time</FieldLabel>

                        <TouchableOpacity
                            onPress={() => setShowToPicker(true)}
                            className={inputClass}
                        >
                            <Text className={toTime ? "text-gray-900" : "text-gray-400"}>
                                {formatTime(toTime)}
                            </Text>
                        </TouchableOpacity>

                        <ErrorText message={errors.toTime} />
                    </View>

                    {/* EXPIRATION */}
                    <View className="mb-5">
                        <FieldLabel>Proposal Expiration</FieldLabel>

                        <PickerContainer>
                            <Picker
                                selectedValue={expiresIn}
                                onValueChange={(value) => {
                                    setExpiresIn(value);
                                    clearError("expiresIn");
                                }}
                            >
                                <Picker.Item
                                    label="Select expiration"
                                    value=""
                                />

                                {expirationOptions.map((item) => (
                                    <Picker.Item
                                        key={item.value}
                                        label={item.label}
                                        value={item.value}
                                    />
                                ))}
                            </Picker>
                        </PickerContainer>

                        <ErrorText message={errors.expiresIn} />

                        <Text className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                            After this time, your proposal and all related requests will be deleted automatically.
                        </Text>
                    </View>

                    {/* QUALIFICATION */}
                    <View className="mb-5">
                        <FieldLabel>Preferred Qualification</FieldLabel>

                        <TextInput
                            value={qualification}
                            onChangeText={setQualification}
                            placeholder="B.Sc Mathematics, M.Ed, PhD..."
                            placeholderTextColor="#9ca3af"
                            className={inputClass}
                        />
                    </View>

                    {/* DESCRIPTION */}
                    <View className="mb-5">
                        <FieldLabel>Description</FieldLabel>

                        <TextInput
                            value={description}
                            onChangeText={(value) => {
                                setDescription(value);
                                clearError("description");
                            }}
                            placeholder="Describe what you need from the teacher"
                            placeholderTextColor="#9ca3af"
                            multiline
                            textAlignVertical="top"
                            numberOfLines={6}
                            className={`${inputClass} min-h-36`}
                        />

                        <ErrorText message={errors.description} />
                    </View>

                    {/* SUBMIT */}
                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={loading}
                        activeOpacity={0.8}
                        className={`rounded-xl py-4 items-center justify-center ${
                            loading ? "bg-gray-400" : "bg-blue-600"
                        }`}
                    >
                        {loading ? (
                            <View className="flex-row items-center gap-2">
                                <ActivityIndicator color="#ffffff" />

                                <Text className="text-white font-bold">
                                    Creating Proposal
                                </Text>
                            </View>
                        ) : (
                            <Text className="text-white font-bold">
                                Create Proposal
                            </Text>
                        )}
                    </TouchableOpacity>

                </View>
            </ScrollView>

            {/* COUNTRY SELECTOR */}
            <Modal
                visible={showCountryModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowCountryModal(false)}
            >
                <View className="flex-1 bg-black/50 justify-end">
                    <View className="bg-white dark:bg-gray-900 rounded-t-3xl h-[80%] p-4">

                        <View className="flex-row items-center justify-between mb-4">
                            <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                Select Country
                            </Text>

                            <TouchableOpacity
                                onPress={() => setShowCountryModal(false)}
                            >
                                <Text className="text-blue-600 font-semibold">
                                    Close
                                </Text>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            value={countrySearch}
                            onChangeText={setCountrySearch}
                            placeholder="Search country..."
                            placeholderTextColor="#9ca3af"
                            className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 dark:text-white mb-3"
                        />

                        <FlatList
                            data={filteredCountries}
                            keyExtractor={(item) => item.value}
                            keyboardShouldPersistTaps="handled"
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    onPress={() => {
                                        setLocation(item.label);
                                        clearError("location");
                                        setShowCountryModal(false);
                                        setCountrySearch("");
                                    }}
                                    className="py-4 border-b border-gray-100 dark:border-gray-800"
                                >
                                    <Text className="text-gray-800 dark:text-gray-100">
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={
                                <Text className="text-gray-500 text-center mt-8">
                                    No countries found.
                                </Text>
                            }
                        />
                    </View>
                </View>
            </Modal>

            {/* TIME PICKERS */}
            {showFromPicker && (
                <DateTimePicker
                    value={
                        fromTime
                            ? new Date(`2020-01-01T${fromTime}:00`)
                            : new Date()
                    }
                    mode="time"
                    is24Hour={false}
                    display="default"
                    onChange={(event, date) =>
                        handleTimeChange(event, date, "from")
                    }
                />
            )}

            {showToPicker && (
                <DateTimePicker
                    value={
                        toTime
                            ? new Date(`2020-01-01T${toTime}:00`)
                            : new Date()
                    }
                    mode="time"
                    is24Hour={false}
                    display="default"
                    onChange={(event, date) =>
                        handleTimeChange(event, date, "to")
                    }
                />
            )}

        </View>
    );
}
