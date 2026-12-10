
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Modal,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from "react-native";

import { Picker } from "@react-native-picker/picker";

import api from "../../Api/axios";

export default function StudentProposalHistory() {
    const [historys, setHistorys] = useState([]);
    const [loading, setLoading] = useState(true);

    const [actionLoading, setActionLoading] = useState(null);
    const [selectedProposal, setSelectedProposal] = useState(null);

    const [showEdit, setShowEdit] = useState(false);
    const [saving, setSaving] = useState(false);

    const [title, setTitle] = useState("");
    const [subject, setSubject] = useState("");
    const [price, setPrice] = useState("");
    const [currency, setCurrency] = useState("NGN");
    const [teacherType, setTeacherType] = useState("any");
    const [teachingMode, setTeachingMode] = useState("online");
    const [location, setLocation] = useState("");
    const [qualification, setQualification] = useState("");
    const [hours, setHours] = useState("");
    const [fromTime, setFromTime] = useState("");
    const [toTime, setToTime] = useState("");
    const [description, setDescription] = useState("");
    const [expiresIn, setExpiresIn] = useState("7_days");

    const [deleteModal, setDeleteModal] = useState(null);
    const [editLoading, setEditLoading] = useState(null);
    const [editProposal, setEditProposal] = useState(null);

    // Avatar colors
    const colors = [
        "bg-red-400",
        "bg-blue-400",
        "bg-green-400",
        "bg-purple-400",
        "bg-pink-400",
        "bg-yellow-400",
        "bg-orange-400",
        "bg-indigo-400",
        "bg-teal-400",
        "bg-cyan-400",
        "bg-emerald-400",
        "bg-lime-400",
        "bg-amber-400",
        "bg-rose-400",
        "bg-fuchsia-400",
        "bg-violet-400",
        "bg-sky-400",
        "bg-slate-400",
        "bg-gray-400",
        "bg-zinc-400",
        "bg-stone-400",
        "bg-neutral-400",
        "bg-red-500",
        "bg-blue-500",
    ];

    const getColor = (name = "") => {
        if (!name) return "bg-gray-500";

        const index = name.charCodeAt(0) % colors.length;
        return colors[index];
    };

    const getInitial = (name = "") => {
        if (!name) return "?";
        return name.charAt(0).toUpperCase();
    };

    // Currency symbol
    const currencySymbol = (value) => {
        switch (value) {
            case "NGN":
                return "₦";
            case "USD":
                return "$";
            case "EUR":
                return "€";
            default:
                return value || "";
        }
    };

    // Fetch proposal history
    const fetchHistory = async () => {
        try {
            const res = await api.get("/api/student/proposals");

            setHistorys(
                Array.isArray(res.data) ? res.data : []
            );
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    // Populate edit form
    useEffect(() => {
        if (!editProposal) return;

        setTitle(editProposal.title ?? "");
        setSubject(editProposal.subject ?? "");
        setPrice(String(editProposal.price ?? ""));
        setCurrency(editProposal.currency ?? "NGN");
        setTeacherType(editProposal.teacher_type ?? "any");
        setTeachingMode(editProposal.teaching_mode ?? "online");
        setLocation(editProposal.preferred_location ?? "");
        setQualification(editProposal.qualification ?? "");
        setHours(String(editProposal.teaching_hours ?? ""));
        setFromTime(editProposal.from_time ?? "");
        setToTime(editProposal.to_time ?? "");
        setDescription(editProposal.description ?? "");
        setExpiresIn("7_days");
    }, [editProposal]);

    // Delete proposal history
    const deleteHistory = async (id) => {
        if (actionLoading !== null) return;

        setActionLoading(id);

        try {
            await api.delete(`/api/student/proposals/${id}`);

            setHistorys(prev =>
                prev.filter(item => item.id !== id)
            );

            setDeleteModal(null);

        } catch (error) {
            Alert.alert(
                "Error",
                error.response?.data?.message ||
                "Unable to delete proposal history."
            );
        } finally {
            setActionLoading(null);
        }
    };

    // Fetch proposal before editing
    const handleEdit = async (id) => {
        if (editLoading !== null) return;

        setEditLoading(id);

        try {
            const res = await api.get(
                `/api/student/proposals/${id}`
            );

            setEditProposal(res.data);
            setShowEdit(true);

        } catch (error) {
            Alert.alert(
                "Error",
                "Unable to fetch proposal."
            );
        } finally {
            setEditLoading(null);
        }
    };

    // Update proposal
    const updateProposal = async () => {
        if (!editProposal || saving) return;

        if (!title.trim()) {
            Alert.alert("Validation", "Please enter a proposal title.");
            return;
        }

        if (!price || Number(price) <= 0) {
            Alert.alert("Validation", "Please enter a valid price.");
            return;
        }

        if (teachingMode === "physical" && !location.trim()) {
            Alert.alert(
                "Validation",
                "Please enter your preferred location."
            );
            return;
        }

        if (!hours || Number(hours) < 1) {
            Alert.alert(
                "Validation",
                "Teaching hours must be at least 1."
            );
            return;
        }

        if (!fromTime || !toTime) {
            Alert.alert(
                "Validation",
                "Please enter the start and end times."
            );
            return;
        }

        if (toTime <= fromTime) {
            Alert.alert(
                "Validation",
                "End time must be later than start time."
            );
            return;
        }

        if (!description.trim()) {
            Alert.alert(
                "Validation",
                "Please enter a description."
            );
            return;
        }

        try {
            setSaving(true);

            const res = await api.put(
                `/api/student/proposals/${editProposal.id}`,
                {
                    title,
                    subject,
                    price,
                    currency,
                    teacher_type: teacherType,
                    teaching_mode: teachingMode,
                    preferred_location: location,
                    qualification,
                    teaching_hours: hours,
                    from_time: fromTime,
                    to_time: toTime,
                    description,
                    expires_in: expiresIn,
                }
            );

            setHistorys(prev =>
                prev.map(item =>
                    item.id === editProposal.id
                        ? res.data.proposal
                        : item
                )
            );

            setShowEdit(false);
            setEditProposal(null);

            Alert.alert(
                "Success",
                res.data.message || "Proposal updated successfully."
            );

        } catch (error) {
            Alert.alert(
                "Update Failed",
                error.response?.data?.message ||
                "Update failed."
            );
        } finally {
            setSaving(false);
        }
    };

    // Reusable input
    const FormInput = ({
        label,
        value,
        onChangeText,
        placeholder,
        keyboardType = "default",
        multiline = false,
    }) => (
        <View className="mb-4">
            <Text className="font-semibold text-gray-800 mb-2">
                {label}
            </Text>

            <TextInput
                value={String(value ?? "")}
                onChangeText={onChangeText}
                placeholder={placeholder || label}
                placeholderTextColor="#9CA3AF"
                keyboardType={keyboardType}
                multiline={multiline}
                textAlignVertical={multiline ? "top" : "center"}
                className={`border border-gray-300 rounded-xl px-4 py-3 text-black bg-white ${
                    multiline ? "min-h-32" : ""
                }`}
            />
        </View>
    );

    // Reusable picker
    const FormPicker = ({
        label,
        value,
        onValueChange,
        items,
    }) => (
        <View className="mb-4">
            <Text className="font-semibold text-gray-800 mb-2">
                {label}
            </Text>

            <View className="border border-gray-300 rounded-xl overflow-hidden bg-white">
                <Picker
                    selectedValue={value}
                    onValueChange={onValueChange}
                    style={{
                        color: "#111827",
                        height: 52,
                    }}
                >
                    {items.map(item => (
                        <Picker.Item
                            key={item.value}
                            label={item.label}
                            value={item.value}
                        />
                    ))}
                </Picker>
            </View>
        </View>
    );

    // Loading screen
    if (loading) {
        return (
            <ScrollView
                className="flex-1 bg-gray-50"
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 30,
                }}
            >
                {[...Array(4)].map((_, index) => (
                    <View
                        key={index}
                        className="bg-white rounded-2xl border border-gray-200 p-6 mb-3"
                    >
                        <View className="flex-row gap-5">
                            <View className="w-20 h-20 rounded-full bg-gray-200" />

                            <View className="flex-1 gap-3">
                                <View className="h-5 bg-gray-200 rounded" />
                                <View className="h-4 bg-gray-200 rounded w-2/3" />
                                <View className="h-4 bg-gray-200 rounded" />
                                <View className="h-4 bg-gray-200 rounded w-3/4" />
                            </View>
                        </View>
                    </View>
                ))}
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 bg-gray-50">

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    padding: 12,
                    paddingBottom: 40,
                }}
            >

                {/* HEADER */}
                <View className="border-b-2 border-blue-500 pb-3 mb-5">
                    <Text className="text-2xl font-bold text-gray-900">
                        History Proposal
                    </Text>
                </View>

                {/* EMPTY STATE */}
                {historys.length === 0 && (
                    <View className="bg-white border-2 border-gray-200 rounded-xl shadow-sm p-8 items-center">
                        <Text className="text-xl font-bold text-gray-900">
                            No History
                        </Text>

                        <Text className="mt-2 text-gray-600 text-center">
                            You haven't sent any proposal request yet.
                        </Text>
                    </View>
                )}

                {/* PROPOSAL HISTORY */}
                {historys.map(proposal => (
                    <View
                        key={proposal.id}
                        className="bg-white rounded-2xl border border-gray-200 shadow-sm mt-3 overflow-hidden"
                    >
                        <View className="p-5">

                            <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => setSelectedProposal(proposal)}
                            >
                                <View className="flex-row gap-4">

                                    {/* AVATAR */}
                                    <View
                                        className={`w-20 h-20 rounded-full items-center justify-center border-4 border-black shadow-lg ${getColor(
                                            proposal.title || ""
                                        )}`}
                                    >
                                        <Text className="text-3xl font-bold text-white">
                                            {getInitial(proposal.title)}
                                        </Text>
                                    </View>

                                    {/* CONTENT */}
                                    <View className="flex-1">

                                        <Text className="font-bold text-lg text-gray-800">
                                            {proposal.title}
                                        </Text>

                                        <Text className="text-blue-600 font-semibold mt-1">
                                            {proposal.subject}
                                        </Text>

                                        <View className="flex-row flex-wrap gap-3 mt-3">
                                            <Text className="text-sm font-semibold text-gray-800">
                                                👨‍🏫 {proposal.teacher_type}
                                            </Text>

                                            {proposal.teaching_mode !== "online" && (
                                                <Text className="text-sm font-semibold text-gray-800">
                                                    📍 {proposal.preferred_location}
                                                </Text>
                                            )}
                                        </View>

                                        <View className="flex-row flex-wrap gap-4 mt-3">
                                            <Text className="text-sm text-gray-800">
                                                💰 {currencySymbol(proposal.currency)}
                                                {proposal.price}
                                            </Text>

                                            <Text className="text-sm text-gray-800">
                                                ⏰ {proposal.teaching_hours} hrs
                                            </Text>
                                        </View>

                                        <Text className="text-sm text-gray-700 mt-2">
                                            🕒 {proposal.from_time} - {proposal.to_time}
                                        </Text>

                                    </View>
                                </View>

                                {/* DESCRIPTION */}
                                <Text className="mt-4 text-sm font-semibold text-gray-700 leading-6">
                                    {proposal.description?.length > 200
                                        ? proposal.description.substring(0, 200) + "..."
                                        : proposal.description}
                                </Text>

                                <Text className="text-blue-600 text-xs font-bold text-right mt-3">
                                    View Full Proposal →
                                </Text>
                            </TouchableOpacity>

                            {/* ACTION BUTTONS */}
                            <View className="flex-row gap-3 mt-5">

                                <TouchableOpacity
                                    onPress={() => handleEdit(proposal.id)}
                                    disabled={editLoading === proposal.id}
                                    className="flex-1 bg-blue-600 rounded-lg py-3 items-center"
                                >
                                    {editLoading === proposal.id ? (
                                        <ActivityIndicator color="#FFFFFF" />
                                    ) : (
                                        <Text className="text-white font-bold">
                                            Edit
                                        </Text>
                                    )}
                                </TouchableOpacity>

                                <TouchableOpacity
                                    onPress={() => setDeleteModal(proposal.id)}
                                    disabled={actionLoading === proposal.id}
                                    className="flex-1 bg-gray-800 rounded-xl py-3 items-center"
                                >
                                    <Text className="text-white font-semibold">
                                        Delete History
                                    </Text>
                                </TouchableOpacity>

                            </View>

                        </View>
                    </View>
                ))}

            </ScrollView>

            {/* DELETE CONFIRMATION MODAL */}
            <Modal
                visible={deleteModal !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setDeleteModal(null)}
            >
                <View className="flex-1 bg-black/50 justify-center items-center px-5">

                    <View className="bg-white rounded-2xl w-full max-w-md p-6">

                        <Text className="text-xl font-bold text-black text-center">
                            Delete Proposal History
                        </Text>

                        <View className="items-center my-6">
                            <View className="w-16 h-16 rounded-full bg-red-100 items-center justify-center">
                                <Text className="text-3xl text-red-600">
                                    🗑
                                </Text>
                            </View>
                        </View>

                        <Text className="text-center text-gray-700 leading-6">
                            Are you sure you want to permanently delete this proposal history?
                        </Text>

                        <Text className="text-center text-red-600 font-semibold mt-4">
                            This action cannot be undone and may affect all related fetched records linked to this proposal.
                        </Text>

                        <View className="flex-row gap-3 mt-7">

                            <TouchableOpacity
                                onPress={() => setDeleteModal(null)}
                                className="flex-1 bg-gray-200 rounded-lg py-3 items-center"
                            >
                                <Text className="font-bold text-black">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={() => deleteHistory(deleteModal)}
                                disabled={actionLoading === deleteModal}
                                className="flex-1 bg-red-600 rounded-lg py-3 items-center"
                            >
                                {actionLoading === deleteModal ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text className="font-bold text-white">
                                        Delete
                                    </Text>
                                )}
                            </TouchableOpacity>

                        </View>

                    </View>
                </View>
            </Modal>

            {/* EDIT PROPOSAL MODAL */}
            <Modal
                visible={showEdit && !!editProposal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowEdit(false)}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                    className="flex-1 bg-black/60 justify-end"
                >

                    <View className="bg-white rounded-t-3xl max-h-[95%] overflow-hidden">

                        {/* EDIT HEADER */}
                        <View className="flex-row items-center justify-between border-b border-gray-200 px-5 py-5">

                            <View className="flex-1">
                                <Text className="text-2xl font-bold text-gray-900">
                                    Edit Proposal
                                </Text>

                                <Text className="text-gray-500 text-sm mt-1">
                                    Update your proposal information.
                                </Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => setShowEdit(false)}
                                className="p-2"
                            >
                                <Text className="text-gray-500 text-3xl">
                                    ×
                                </Text>
                            </TouchableOpacity>

                        </View>

                        {/* EDIT FORM */}
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{
                                padding: 20,
                                paddingBottom: 30,
                            }}
                        >

                            <FormInput
                                label="Title"
                                value={title}
                                onChangeText={setTitle}
                                placeholder="Proposal title"
                            />

                            <FormInput
                                label="Subject"
                                value={subject}
                                onChangeText={setSubject}
                                placeholder="Subject"
                            />

                            <FormInput
                                label="Price"
                                value={price}
                                onChangeText={setPrice}
                                keyboardType="decimal-pad"
                                placeholder="Enter price"
                            />

                            <FormPicker
                                label="Currency"
                                value={currency}
                                onValueChange={setCurrency}
                                items={[
                                    { label: "Nigerian Naira (₦)", value: "NGN" },
                                    { label: "US Dollar ($)", value: "USD" },
                                    { label: "Euro (€)", value: "EUR" },
                                ]}
                            />

                            <FormPicker
                                label="Preferred Teacher"
                                value={teacherType}
                                onValueChange={setTeacherType}
                                items={[
                                    { label: "Male", value: "male" },
                                    { label: "Female", value: "female" },
                                    { label: "Any", value: "any" },
                                ]}
                            />

                            <FormPicker
                                label="Teaching Mode"
                                value={teachingMode}
                                onValueChange={setTeachingMode}
                                items={[
                                    { label: "Online", value: "online" },
                                    { label: "Physical", value: "physical" },
                                ]}
                            />

                            {teachingMode === "physical" && (
                                <FormInput
                                    label="Location"
                                    value={location}
                                    onChangeText={setLocation}
                                    placeholder="Preferred location"
                                />
                            )}

                            <FormInput
                                label="Qualification"
                                value={qualification}
                                onChangeText={setQualification}
                                placeholder="Required qualification"
                            />

                            <FormInput
                                label="Teaching Hours"
                                value={hours}
                                onChangeText={setHours}
                                keyboardType="numeric"
                                placeholder="Number of hours"
                            />

                            <FormInput
                                label="Start Time (HH:mm)"
                                value={fromTime}
                                onChangeText={setFromTime}
                                placeholder="09:00"
                            />

                            <FormInput
                                label="End Time (HH:mm)"
                                value={toTime}
                                onChangeText={setToTime}
                                placeholder="11:00"
                            />

                            <FormPicker
                                label="Proposal Expiry"
                                value={expiresIn}
                                onValueChange={setExpiresIn}
                                items={[
                                    { label: "20 Minutes", value: "20_minutes" },
                                    { label: "7 Days", value: "7_days" },
                                    { label: "14 Days", value: "14_days" },
                                    { label: "30 Days", value: "30_days" },
                                    { label: "60 Days", value: "60_days" },
                                ]}
                            />

                            <Text className="text-xs text-red-500 mb-5">
                                Changing this will reset the proposal expiry from the current time.
                            </Text>

                            <FormInput
                                label="Description"
                                value={description}
                                onChangeText={setDescription}
                                multiline
                                placeholder="Describe your proposal"
                            />

                        </ScrollView>

                        {/* EDIT FOOTER */}
                        <View className="border-t border-gray-200 px-5 py-4 flex-row gap-3">

                            <TouchableOpacity
                                onPress={() => setShowEdit(false)}
                                disabled={saving}
                                className="flex-1 bg-gray-200 rounded-xl py-4 items-center"
                            >
                                <Text className="font-bold text-gray-900">
                                    Cancel
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={updateProposal}
                                disabled={saving}
                                className="flex-1 bg-blue-600 rounded-xl py-4 items-center"
                            >
                                {saving ? (
                                    <View className="flex-row items-center gap-2">
                                        <ActivityIndicator color="#FFFFFF" />
                                        <Text className="text-white font-bold">
                                            Updating
                                        </Text>
                                    </View>
                                ) : (
                                    <Text className="text-white font-bold">
                                        Update Proposal
                                    </Text>
                                )}
                            </TouchableOpacity>

                        </View>

                    </View>
                </KeyboardAvoidingView>
            </Modal>

            {/* FULL PROPOSAL DETAILS MODAL */}
            <Modal
                visible={!!selectedProposal}
                transparent
                animationType="fade"
                onRequestClose={() => setSelectedProposal(null)}
            >
                <View className="flex-1 bg-black/60 justify-center px-4 py-6">

                    <View className="bg-white rounded-2xl max-h-[90%] overflow-hidden">

                        <View className="flex-row justify-between items-center px-5 py-4 border-b border-gray-200">

                            <Text className="text-xl font-bold text-gray-900">
                                Proposal Details
                            </Text>

                            <TouchableOpacity
                                onPress={() => setSelectedProposal(null)}
                            >
                                <Text className="text-3xl text-gray-500">
                                    ×
                                </Text>
                            </TouchableOpacity>

                        </View>

                        {selectedProposal && (
                            <ScrollView
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    padding: 20,
                                    paddingBottom: 30,
                                }}
                            >

                                <View className="flex-row items-center gap-4">

                                    <View
                                        className={`w-24 h-24 rounded-full border-4 border-gray-900 items-center justify-center ${getColor(
                                            selectedProposal.title || ""
                                        )}`}
                                    >
                                        <Text className="text-4xl font-bold text-white">
                                            {getInitial(selectedProposal.title)}
                                        </Text>
                                    </View>

                                    <View className="flex-1">
                                        <Text className="text-xl font-bold text-black">
                                            {selectedProposal.title}
                                        </Text>

                                        <Text className="text-blue-600 font-semibold mt-1">
                                            {selectedProposal.subject}
                                        </Text>
                                    </View>

                                </View>

                                <View className="flex-row flex-wrap mt-7">

                                    <DetailItem
                                        label="Budget"
                                        value={`${currencySymbol(selectedProposal.currency)} ${selectedProposal.price}`}
                                    />

                                    <DetailItem
                                        label="Teacher"
                                        value={selectedProposal.teacher_type}
                                    />

                                    <DetailItem
                                        label="Teaching Mode"
                                        value={selectedProposal.teaching_mode}
                                    />

                                    {selectedProposal.teaching_mode !== "online" && (
                                        <DetailItem
                                            label="Preferred Location"
                                            value={`📍 ${selectedProposal.preferred_location || "N/A"}`}
                                        />
                                    )}

                                    <DetailItem
                                        label="Qualification"
                                        value={selectedProposal.qualification}
                                    />

                                    <DetailItem
                                        label="Teaching Hours"
                                        value={`${selectedProposal.teaching_hours} Hours`}
                                    />

                                    <DetailItem
                                        label="From - To"
                                        value={`🕒 ${selectedProposal.from_time} - ${selectedProposal.to_time}`}
                                    />

                                </View>

                                <View className="mt-6">
                                    <Text className="font-bold text-lg text-black mb-2">
                                        Description
                                    </Text>

                                    <Text className="text-sm text-gray-700 leading-6">
                                        {selectedProposal.description}
                                    </Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setSelectedProposal(null)}
                                    className="bg-gray-200 rounded-lg py-3 px-6 self-end mt-7"
                                >
                                    <Text className="font-bold text-black">
                                        Close
                                    </Text>
                                </TouchableOpacity>

                            </ScrollView>
                        )}

                    </View>
                </View>
            </Modal>

        </View>
    );
}

// Proposal details item
function DetailItem({ label, value }) {
    return (
        <View className="w-1/2 pr-3 mb-5">
            <Text className="font-bold text-sm text-gray-900 mb-2">
                {label}
            </Text>

            <Text className="text-sm text-gray-700">
                {value || "N/A"}
            </Text>
        </View>
    );
}
