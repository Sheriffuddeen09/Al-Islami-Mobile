
import React from "react";
import { View, Text, ActivityIndicator } from "react-native";

import { useAuth } from "../../layout/AuthProvider";

import AdminFriend from "./AdminFriend";
import StudentFriend from "./StudentFriend";

export default function Friend({
    students,
    setStudents,
    setAdminIncomingRequests,
    adminIncomingRequests,
    studentIncomingRequests,
    setStudentIncomingRequests,
    admins,
    setAdmins,

    jobProfile,
    setJobProfile,

    show,
    setShow,
    fetchJobProfile,

    showSuccessModal,
    setShowSuccessModal,

    showAdvertisement,
    setShowAdvertisement,

    showJobCreate,
    setShowJobCreate,

    videoCount,
    handleVideoClick,

    loadingAdmin,
    loadingStudent,

    fetchStudent,
    fetchAdmin,

    loadingAdminIncomingRequests,
    loadingStudentIncomingRequests,

    handlePostCreated,
}) {
    const auth = useAuth();

    const userRole = auth.user?.role;

    // Wait for authentication
    if (!auth.user) {
        return (
            <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-gray-950">
                <ActivityIndicator size="large" color="#2563eb" />

                <Text className="text-gray-500 dark:text-gray-400 mt-3">
                    Loading...
                </Text>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">

            {/* Student Friend Screen */}
            {userRole === "student" && (
                <StudentFriend
                    fetchMyRequests={fetchStudent}
                    students={students}
                    setStudents={setStudents}
                    incomingRequests={studentIncomingRequests}
                    setIncomingRequests={setStudentIncomingRequests}
                    jobProfile={jobProfile}
                    loadingStudentIncomingRequests={
                        loadingStudentIncomingRequests
                    }
                    setJobProfile={setJobProfile}
                    fetchJobProfile={fetchJobProfile}
                    handlePostCreated={handlePostCreated}
                    show={show}
                    setShow={setShow}
                    showSuccessModal={showSuccessModal}
                    setShowSuccessModal={setShowSuccessModal}
                    showAdvertisement={showAdvertisement}
                    setShowAdvertisement={setShowAdvertisement}
                    showJobCreate={showJobCreate}
                    setShowJobCreate={setShowJobCreate}
                    handleVideoClick={handleVideoClick}
                    videoCount={videoCount}
                    loading={loadingStudent}
                />
            )}

            {/* Admin Friend Screen */}
            {userRole === "admin" && (
                <AdminFriend
                    fetchAdmin={fetchAdmin}
                    admins={admins}
                    setAdmins={setAdmins}
                    incomingRequests={adminIncomingRequests}
                    setIncomingRequests={setAdminIncomingRequests}
                    jobProfile={jobProfile}
                    loadingAdminIncomingRequests={
                        loadingAdminIncomingRequests
                    }
                    setJobProfile={setJobProfile}
                    fetchJobProfile={fetchJobProfile}
                    handlePostCreated={handlePostCreated}
                    show={show}
                    setShow={setShow}
                    showSuccessModal={showSuccessModal}
                    setShowSuccessModal={setShowSuccessModal}
                    showAdvertisement={showAdvertisement}
                    setShowAdvertisement={setShowAdvertisement}
                    showJobCreate={showJobCreate}
                    setShowJobCreate={setShowJobCreate}
                    handleVideoClick={handleVideoClick}
                    videoCount={videoCount}
                    loading={loadingAdmin}
                />
            )}

            {/* Unsupported role */}
            {userRole !== "student" && userRole !== "admin" && (
                <View className="flex-1 items-center justify-center px-6">
                    <Text className="text-gray-500 dark:text-gray-400 text-center">
                        Friend features are not available for this account.
                    </Text>
                </View>
            )}
        </View>
    );
}
