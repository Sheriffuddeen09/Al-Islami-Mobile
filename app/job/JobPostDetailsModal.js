
import React from "react";

import {
    View,
    Text,
    Modal,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    StatusBar,
} from "react-native";

import {
    Ionicons,
    MaterialCommunityIcons,
} from "@expo/vector-icons";


export default function JobPostDetailsModal({

    job,
    onClose,
    onApprove,
    onDecline,
    approveLoading,
    declineLoading,

}) {

    if (!job) return null;


    const postedBy = [
        job.user?.first_name,
        job.user?.last_name,
    ]
        .filter(Boolean)
        .join(" ") || "-";


    const salary = job.payment !== null && job.payment !== undefined
        ? `${job.currency || ""} ${Number(job.payment).toLocaleString()}`
        : "-";


    const formatDate = (date) => {

        if (!date) return "-";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "-";
        }

        return parsedDate.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });

    };


    // Reusable information card
    const InfoCard = ({
        icon,
        label,
        value,
    }) => (

        <View className="border border-gray-200 rounded-2xl p-4 bg-white flex-1 min-w-0">

            <View className="flex-row items-center">

                <View className="w-10 h-10 rounded-xl bg-blue-50 items-center justify-center">

                    <MaterialCommunityIcons
                        name={icon}
                        size={21}
                        color="#2563eb"
                    />

                </View>

                <Text className="text-gray-700 font-semibold text-sm ml-2 flex-1">
                    {label}
                </Text>

            </View>

            <Text className="mt-3 text-gray-900 text-sm font-medium leading-5">
                {value !== null && value !== undefined && value !== ""
                    ? String(value)
                    : "-"}
            </Text>

        </View>

    );


    // Reusable information section
    const Section = ({
        title,
        icon,
        children,
    }) => (

        <View className="border border-gray-200 rounded-2xl p-5 bg-white">

            <View className="flex-row items-center mb-4">

                <View className="w-10 h-10 bg-blue-50 rounded-xl items-center justify-center">

                    <MaterialCommunityIcons
                        name={icon}
                        size={22}
                        color="#2563eb"
                    />

                </View>

                <Text className="text-gray-900 text-lg font-bold ml-3 flex-1">
                    {title}
                </Text>

            </View>

            <Text className="text-gray-700 text-sm leading-7">
                {children || "Not specified"}
            </Text>

        </View>

    );


    return (

        <Modal
            visible={!!job}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >

            <StatusBar
                backgroundColor="rgba(0,0,0,0.5)"
                barStyle="light-content"
            />

            <View className="flex-1 bg-black/50 justify-center px-3 py-6">

                <View className="flex-1 max-h-full bg-white rounded-3xl overflow-hidden">

                    {/* HEADER */}
                    <View className="bg-white border-b border-gray-200 px-5 py-5 flex-row items-start justify-between">

                        <View className="flex-1 mr-3">

                            <Text className="text-gray-900 text-xl font-bold">
                                {job.title || "Job Details"}
                            </Text>

                            <Text className="text-gray-500 text-sm mt-2">
                                Review Job Request
                            </Text>

                        </View>

                        <TouchableOpacity
                            onPress={onClose}
                            activeOpacity={0.7}
                            className="w-10 h-10 bg-gray-100 rounded-xl items-center justify-center"
                        >

                            <Ionicons
                                name="close"
                                size={25}
                                color="#374151"
                            />

                        </TouchableOpacity>

                    </View>


                    {/* BODY */}
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 18,
                            paddingBottom: 25,
                        }}
                    >

                        {/* OVERVIEW */}
                        <Text className="text-gray-900 font-bold text-lg mb-4">
                            Job Overview
                        </Text>

                        <View className="flex-row flex-wrap -mx-1.5">

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="account-outline"
                                    label="Posted By"
                                    value={postedBy}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="domain"
                                    label="Category"
                                    value={job.category?.name}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="map-marker-outline"
                                    label="Location"
                                    value={job.location}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="briefcase-outline"
                                    label="Job Type"
                                    value={job.job_type}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="wallet-outline"
                                    label="Salary"
                                    value={salary}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="account-group-outline"
                                    label="Employees Needed"
                                    value={job.employee_needed}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="calendar-outline"
                                    label="Expire Date"
                                    value={formatDate(job.expire_date)}
                                />
                            </View>

                            <View className="w-1/2 p-1.5">
                                <InfoCard
                                    icon="clock-outline"
                                    label="Status"
                                    value={job.status}
                                />
                            </View>

                            <View className="w-full p-1.5">
                                <InfoCard
                                    icon="cash-multiple"
                                    label="Additional Compensation"
                                    value={job.additional_compensation || "None"}
                                />
                            </View>

                        </View>


                        {/* ABOUT COMPANY */}
                        <View className="mt-7">

                            <Section
                                title="About Company"
                                icon="domain"
                            >
                                {job.about_us}
                            </Section>

                        </View>


                        {/* JOB DESCRIPTION */}
                        <View className="mt-5">

                            <Section
                                title="Job Description"
                                icon="file-document-outline"
                            >
                                {job.description}
                            </Section>

                        </View>


                        {/* RESPONSIBILITIES */}
                        <View className="mt-5">

                            <Section
                                title="Responsibilities"
                                icon="check-circle-outline"
                            >
                                {job.what_you_do}
                            </Section>

                        </View>


                        {/* QUALIFICATION */}
                        {job.enable_qualification ? (

                            <View className="mt-5">

                                <Section
                                    title="Qualification Required"
                                    icon="certificate-outline"
                                >
                                    {job.qualification}
                                </Section>

                            </View>

                        ) : null}


                        {/* EXPERIENCE */}
                        {job.enable_experience ? (

                            <View className="mt-5">

                                <Section
                                    title="Experience Required"
                                    icon="briefcase-clock-outline"
                                >
                                    {job.experience}
                                </Section>

                            </View>

                        ) : null}


                        {/* YEARS OF EXPERIENCE */}
                        {job.enable_year_experience ? (

                            <View className="mt-5">

                                <Section
                                    title="Minimum Years of Experience"
                                    icon="clock-outline"
                                >
                                    {job.year_experience
                                        ? `${job.year_experience} Years`
                                        : "Not specified"}
                                </Section>

                            </View>

                        ) : null}

                    </ScrollView>


                    {/* FOOTER ACTIONS */}
                    <View className="border-t border-gray-200 bg-white px-4 py-4">

                        <View className="flex-row items-center justify-end flex-wrap">

                            {/* CLOSE */}
                            <TouchableOpacity
                                onPress={onClose}
                                activeOpacity={0.7}
                                className="border border-gray-300 rounded-xl px-4 py-3 mr-2 mb-2"
                            >

                                <Text className="text-gray-700 font-semibold text-sm">
                                    Close
                                </Text>

                            </TouchableOpacity>


                            {/* DECLINE */}
                            <TouchableOpacity
                                onPress={onDecline}
                                disabled={declineLoading || approveLoading}
                                activeOpacity={0.8}
                                className={`rounded-xl px-4 py-3 flex-row items-center mr-2 mb-2 ${
                                    declineLoading || approveLoading
                                        ? "bg-red-400"
                                        : "bg-red-600"
                                }`}
                            >

                                {declineLoading ? (

                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />

                                ) : null}

                                <Text className="text-white font-bold text-sm ml-1">
                                    Decline
                                </Text>

                            </TouchableOpacity>


                            {/* APPROVE */}
                            <TouchableOpacity
                                onPress={onApprove}
                                disabled={approveLoading || declineLoading}
                                activeOpacity={0.8}
                                className={`rounded-xl px-4 py-3 flex-row items-center mb-2 ${
                                    approveLoading || declineLoading
                                        ? "bg-green-400"
                                        : "bg-green-600"
                                }`}
                            >

                                {approveLoading ? (

                                    <ActivityIndicator
                                        size="small"
                                        color="#ffffff"
                                    />

                                ) : null}

                                <Text className="text-white font-bold text-sm ml-1">
                                    Approve
                                </Text>

                            </TouchableOpacity>

                        </View>

                    </View>

                </View>

            </View>

        </Modal>

    );

}
