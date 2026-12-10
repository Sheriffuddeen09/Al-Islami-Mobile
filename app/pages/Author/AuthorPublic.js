
import React from "react";
import {
    View,
    ScrollView,
} from "react-native";

import SidebarLeft from "../homepageComponent/SideBarLeft";
import SidebarRight from "../homepageComponent/SidebarRight";
import AuthorPublicPage from "./AuthorPublicPage";

export default function AuthorPublic({
    handleMessageOpen,
    jobProfile,
    setJobProfile,
    fetchJobProfile,
    show,
    setShow,
    showSuccessModal,
    setShowSuccessModal,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    handleVideoClick,
    videoCount,
    currentUser,
    setMessages,
    setActiveChat,
    togglePopup,
    handlePostCreated,
}) {
    return (
        <View className="flex-1 bg-gray-50 dark:bg-gray-950">
            <View className="flex-1 flex-row w-full">

                {/* LEFT SIDEBAR */}
                <SidebarLeft
                    jobProfile={jobProfile}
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
                />

                {/* MAIN CONTENT */}
                <View className="flex-1 min-w-0">
                    <ScrollView
                        className="flex-1"
                        contentContainerStyle={{
                            padding: 12,
                            paddingTop: 16,
                            paddingBottom: 40,
                        }}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        <AuthorPublicPage
                            currentUser={currentUser}
                            setMessages={setMessages}
                            togglePopup={togglePopup}
                            setActiveChat={setActiveChat}
                            handleMessageOpen={handleMessageOpen}
                        />
                    </ScrollView>
                </View>

                {/* RIGHT SIDEBAR */}
                <SidebarRight />

            </View>
        </View>
    );
}
