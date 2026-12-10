
import React from "react";

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import ReelVideoImageDescription from "../reel/ReelVideoImageDescription";
import ReelDescriptionOnly from "../reel/ReelDescriptionOnly";
import PostDescriptionOnly from "./PostDescriptionOnly";
import PostImageVideoDescription from "./PostImageVideoDescription";


export default function CreatePostModal({
    text,
    setText,
    visibility,
    setVisibility,
    submitPost,
    loading,
    showVisibilityModal,
    setShowVisibilityModal,
    handleSelectImages,
    video,
    imagePost,
    handleVideoUpload,
    images,
    selected,
    setSelected,
}) {

    const options = [
        {
            id: "reel-description",
            title: "Reel Description",
            description: "Create a reel using description only.",
            icon: "film-outline",
        },
        {
            id: "reel-full",
            title: "Reel",
            description: "Upload video, image and description.",
            icon: "videocam-outline",
        },
        {
            id: "post-description",
            title: "Post Description",
            description: "Create a text-only post.",
            icon: "document-text-outline",
        },
        {
            id: "post-all",
            title: "Post Full",
            description: "Upload image, video and description.",
            icon: "images-outline",
        },
    ];


    // =========================================
    // SELECTED COMPONENTS
    // =========================================

    if (selected === "reel-full") {

        return (
            <ReelVideoImageDescription
                closeModal={() => setSelected(null)}
                text={text}
                setText={setText}
                showVisibilityModal={showVisibilityModal}
                setShowVisibilityModal={setShowVisibilityModal}
                submitPost={submitPost}
                loading={loading}
                visibility={visibility}
                setVisibility={setVisibility}
            />
        );
    }


    if (selected === "reel-description") {

        return (
            <ReelDescriptionOnly
                closeModal={() => setSelected(null)}
            />
        );
    }


    if (selected === "post-description") {

        return (
            <PostDescriptionOnly
                closeModal={() => setSelected(null)}
                text={text}
                setText={setText}
                loading={loading}
                submitPost={submitPost}
                visibility={visibility}
                setVisibility={setVisibility}
            />
        );
    }


    if (selected === "post-all") {

        return (
            <PostImageVideoDescription
                closeModal={() => setSelected(null)}
                images={images}
                text={text}
                setText={setText}
                loading={loading}
                submitPost={submitPost}
                visibility={visibility}
                setVisibility={setVisibility}
                handleVideoUpload={handleVideoUpload}
                handleSelectImages={handleSelectImages}
                imagePost={imagePost}
                video={video}
            />
        );
    }


    // =========================================
    // POST TYPE SELECTION SCREEN
    // =========================================

    return (

        <ScrollView
            className="flex-1 bg-white dark:bg-gray-950"
            contentContainerStyle={{
                padding: 12,
                flexGrow: 1,
                justifyContent: "center",
            }}
            showsVerticalScrollIndicator={false}
        >

            <View className="w-full border border-green-500 rounded-2xl p-4 bg-white dark:bg-gray-900">

                {/* HEADER */}

                <View className="flex-row items-center justify-between mb-5">

                    <View className="flex-1">

                        <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                            Create Post
                        </Text>

                        <Text className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Choose what you want to create.
                        </Text>

                    </View>

                </View>


                {/* OPTIONS */}

                <View className="flex-row flex-wrap justify-between">

                    {options.map((item) => (

                        <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.8}
                            onPress={() => setSelected(item.id)}
                            className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-4 mb-3 bg-white dark:bg-gray-900"
                        >

                            {/* ICON */}

                            <View className="w-14 h-14 rounded-full bg-blue-100 dark:bg-blue-950 items-center justify-center mb-3">

                                <Ionicons
                                    name={item.icon}
                                    size={27}
                                    color="#2563EB"
                                />

                            </View>


                            {/* TITLE */}

                            <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                {item.title}
                            </Text>


                            {/* DESCRIPTION */}

                            <Text className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                {item.description}
                            </Text>


                            {/* ARROW */}

                            <View className="flex-row justify-end mt-2">

                                <Ionicons
                                    name="arrow-forward-circle-outline"
                                    size={23}
                                    color="#16A34A"
                                />

                            </View>

                        </TouchableOpacity>

                    ))}

                </View>

            </View>

        </ScrollView>
    );
}
