
import { useCallback, useEffect, useState } from "react";

import {
    ActivityIndicator,
    Image,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { VideoView, useVideoPlayer } from "expo-video";

import { useLocalSearchParams, useRouter } from "expo-router";

import {
    AlertCircle,
    ArrowLeft,
    Calendar,
    FileText,
    Film,
    Image as ImageIcon,
    MessageSquare
} from "lucide-react-native";

import api from "../Api/axios";


const PostReportUser = () => {

    const { postId } = useLocalSearchParams();
    const router = useRouter();

    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // --------------------------------
    // MEDIA URL
    // --------------------------------

    const getMediaUrl = (item) => {

        const mediaUrl = item?.url || item?.path;

        if (!mediaUrl) return null;

        if (
            mediaUrl.startsWith("http://") ||
            mediaUrl.startsWith("https://")
        ) {
            return mediaUrl;
        }

        const baseURL = (
            api.defaults.baseURL || "http://localhost:8000"
        ).replace(/\/api\/?$/, "").replace(/\/$/, "");

        const path = mediaUrl.startsWith("/")
            ? mediaUrl
            : `/storage/${mediaUrl}`;

        return `${baseURL}${path}`;
    };


    // --------------------------------
    // FETCH REPORT
    // --------------------------------

    const fetchReport = useCallback(async (isRefresh = false) => {

        if (!postId) {
            setReport(null);
            setLoading(false);
            setRefreshing(false);
            return;
        }

        try {

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const { data } = await api.get(
                `/api/post/report/${postId}`
            );

            setReport(data);

        } catch (error) {

            console.error(
                "FETCH REPORT ERROR:",
                error.response?.data || error.message
            );

            setReport(null);

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, [postId]);


    useEffect(() => {
        fetchReport();
    }, [fetchReport]);


    const onRefresh = () => {
        fetchReport(true);
    };


    // --------------------------------
    // LOADING
    // --------------------------------

    if (loading) {

        return (
            <View className="flex-1 items-center justify-center bg-gray-50">

                <ActivityIndicator
                    size="large"
                    color="#ef4444"
                />

                <Text className="mt-3 text-sm text-gray-500">
                    Loading report...
                </Text>

            </View>
        );

    }


    // --------------------------------
    // NOT FOUND
    // --------------------------------

    if (!report) {

        return (
            <View className="flex-1 items-center justify-center bg-gray-50 px-6">

                <AlertCircle
                    size={48}
                    color="#ef4444"
                />

                <Text className="mt-4 text-lg font-bold text-red-500">
                    Report not found
                </Text>

                <TouchableOpacity
                    onPress={() => router.back()}
                    className="mt-5 rounded-xl bg-gray-200 px-6 py-3"
                >
                    <Text className="font-semibold text-gray-700">
                        Go Back
                    </Text>
                </TouchableOpacity>

            </View>
        );

    }


    // --------------------------------
    // REPORT DATA
    // --------------------------------

    const postType =
        report.post_type ||
        report.post?.post_type ||
        "post";

    const isReel = postType === "reel";

    const reporterName =
        report.reporter?.name || "Unknown reporter";

    const reporterInitial =
        reporterName.charAt(0)?.toUpperCase() || "?";

    const formattedDate = report.created_at
        ? new Date(report.created_at).toLocaleString()
        : "Unknown date";


    // --------------------------------
    // MEDIA ITEM
    // --------------------------------

    const player = useVideoPlayer(videoUrl, (player) => {
        player.loop = false;
        });

    const renderMedia = (item) => {

        const mediaUrl = getMediaUrl(item);

        if (!mediaUrl) return null;

        return (
            <View
                key={item.id}
                className="mb-4 overflow-hidden rounded-xl border border-gray-200 bg-gray-100"
            >

                {item.type === "image" && (

                    <Image
                        source={{ uri: mediaUrl }}
                        className="h-64 w-full"
                        resizeMode="cover"
                    />

                )}


                {item.type === "video" && (

                     
                    <VideoView
                    className="h-64 w-full bg-black"
                    player={player}
                    style={{ width: "100%", height: 250 }}
                    contentFit="contain"
                    nativeControls
                    />
                )}

            </View>
        );

    };


    // --------------------------------
    // SINGLE VIDEO FALLBACK
    // --------------------------------

    const singleVideoUrl = report.post?.video
        ? typeof report.post.video === "string"
            ? report.post.video
            : report.post.video.url
        : null;


    // --------------------------------
    // UI
    // --------------------------------

    return (

        <View className="flex-1 bg-gray-50">

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 24,
                    paddingBottom: 40,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#ef4444"]}
                        tintColor="#ef4444"
                    />
                }
                showsVerticalScrollIndicator={false}
            >

                <View className="mx-auto w-full max-w-3xl">

                    {/* BACK BUTTON */}

                    <TouchableOpacity
                        onPress={() => router.back()}
                        className="mb-5 flex-row items-center self-start rounded-xl bg-white px-4 py-3"
                        activeOpacity={0.7}
                    >

                        <ArrowLeft
                            size={19}
                            color="#374151"
                        />

                        <Text className="ml-2 font-semibold text-gray-700">
                            Back
                        </Text>

                    </TouchableOpacity>


                    {/* MAIN CARD */}

                    <View className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg">

                        {/* HEADER */}

                        <View className="bg-red-500 px-6 py-6">

                            <View className="flex-row items-center">

                                <FileText
                                    size={24}
                                    color="#ffffff"
                                />

                                <Text className="ml-3 text-2xl font-bold text-white">
                                    Report
                                </Text>

                            </View>

                            <Text className="mt-2 text-sm text-red-100">
                                Report details and information
                            </Text>

                        </View>


                        <View className="p-5">

                            {/* REPORTER */}

                            <View className="mb-7 flex-row flex-wrap items-center justify-between">

                                <View className="mb-3 flex-row items-center">

                                    <View className="h-14 w-14 items-center justify-center rounded-full bg-red-100">

                                        <Text className="text-xl font-bold text-red-600">
                                            {reporterInitial}
                                        </Text>

                                    </View>

                                    <View className="ml-4 flex-shrink">

                                        <Text className="text-lg font-bold text-gray-800">
                                            {reporterName}
                                        </Text>

                                        <Text className="mt-1 text-sm text-gray-500">
                                            {report.reporter?.email || "No email available"}
                                        </Text>

                                    </View>

                                </View>


                                <View className="flex-row items-center rounded-full bg-gray-100 px-3 py-2">

                                    <Calendar
                                        size={14}
                                        color="#6b7280"
                                    />

                                    <Text className="ml-2 text-xs text-gray-500">
                                        {formattedDate}
                                    </Text>

                                </View>

                            </View>


                            <View className="mb-6 h-px bg-gray-200" />


                            {/* TYPE */}

                            <View className="mb-6">

                                <Text className="mb-2 text-sm font-medium text-gray-500">
                                    Type
                                </Text>

                                <View className="self-start rounded-full bg-blue-100 px-4 py-2">

                                    <Text className="text-sm font-semibold capitalize text-blue-600">
                                        {postType}
                                    </Text>

                                </View>

                            </View>


                            {/* REASON */}

                            <View className="mb-6">

                                <Text className="mb-2 text-sm font-medium text-gray-500">
                                    Reason
                                </Text>

                                <View className="self-start rounded-full bg-red-100 px-4 py-2">

                                    <Text className="text-sm font-semibold text-red-600">
                                        {report.reason || "Not specified"}
                                    </Text>

                                </View>

                            </View>


                            {/* DETAILS */}

                            <View className="mb-7">

                                <Text className="mb-2 text-sm font-medium text-gray-500">
                                    Details
                                </Text>

                                <View className="rounded-xl border border-gray-200 bg-gray-50 p-4">

                                    <Text className="text-base leading-7 text-gray-700">
                                        {report.details || "No details provided"}
                                    </Text>

                                </View>

                            </View>


                            <View className="mb-7 h-px bg-gray-200" />


                            {/* POST / REEL */}

                            <View>

                                <View className="mb-5">

                                    <Text className="mb-2 text-sm font-medium text-gray-500">
                                        {isReel ? "Reel ID" : "Post ID"}
                                    </Text>

                                    <Text className="text-xl font-bold text-gray-800">
                                        {report.post?.id || "No ID available"}
                                    </Text>

                                </View>


                                {/* CONTENT */}

                                {report.post?.content ? (

                                    <View className="mb-6">

                                        <View className="mb-2 flex-row items-center">

                                            <MessageSquare
                                                size={17}
                                                color="#6b7280"
                                            />

                                            <Text className="ml-2 text-sm font-semibold text-gray-500">
                                                Content
                                            </Text>

                                        </View>

                                        <View className="rounded-xl border border-gray-200 bg-gray-50 p-4">

                                            <Text className="text-base leading-7 text-gray-700">
                                                {report.post.content}
                                            </Text>

                                        </View>

                                    </View>

                                ) : null}


                                {/* MEDIA */}

                                {report.post?.media?.length > 0 ? (

                                    <View className="mb-5">

                                        <View className="mb-3 flex-row items-center">

                                            <ImageIcon
                                                size={18}
                                                color="#6b7280"
                                            />

                                            <Text className="ml-2 text-sm font-semibold text-gray-500">
                                                Media
                                            </Text>

                                        </View>

                                        {report.post.media.map(renderMedia)}

                                    </View>

                                ) : null}


                                {/* SINGLE VIDEO FALLBACK */}

                                {!report.post?.media?.length && singleVideoUrl ? (

                                    <View className="mb-5">

                                        <View className="mb-3 flex-row items-center">

                                            <Film
                                                size={18}
                                                color="#6b7280"
                                            />

                                            <Text className="ml-2 text-sm font-semibold text-gray-500">
                                                Media
                                            </Text>

                                        </View>

                                        <VideoView
                                            className="h-80 w-full overflow-hidden rounded-xl bg-black"
                                            player={player}
                                            style={{ width: "100%", height: 250 }}
                                            contentFit="contain"
                                            nativeControls
                                            />
                                             
                                    </View>

                                ) : null}

                            </View>

                        </View>

                    </View>

                </View>

            </ScrollView>

        </View>

    );

};

export default PostReportUser;
