
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ActivityIndicator,
    ScrollView,
} from "react-native";

import api from "../../Api/axios";
import ImageGridProfile from "./ImageGridProfile";

export default function MyImages({
    chats,
    editContent,
    selectedPost,
    showDeleteModal,
    showEditModal,
    setEditContent,
    setSelectedPost,
    setShowDeleteModal,
    setShowEditModal,
    emojiList,
    setEmojiList,
    newComment,
    postComments,
    setPostComments,
    setLoading,
    showEmoji,
    setShowEmoji,
    loading,
    setNewComment,
    user,
    image,
    setImage,
    commentsByPost,
    setCommentsByPost,
    video,
    setVideo,
}) {
    const [posts, setPosts] = useState([]);
    const [imageLoading, setImageLoading] = useState(false);
    const [error, setError] = useState(null);

    // --------------------------------------------------
    // Fetch user's image posts
    // --------------------------------------------------

    useEffect(() => {
        let mounted = true;

        const fetchImages = async () => {
            try {
                setImageLoading(true);
                setError(null);

                const response = await api.get("/api/posts-single");

                const fetchedPosts = response.data?.posts || [];

                const onlyImages = fetchedPosts.filter((post) =>
                    Array.isArray(post.media) &&
                    post.media.some(
                        (item) => item.type === "image"
                    )
                );

                if (mounted) {
                    setPosts(onlyImages);
                }
            } catch (err) {
                console.error("Fetch images error:", err);

                if (mounted) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load your photos."
                    );
                }
            } finally {
                if (mounted) {
                    setImageLoading(false);
                }
            }
        };

        fetchImages();

        return () => {
            mounted = false;
        };
    }, []);

    // --------------------------------------------------
    // Loading
    // --------------------------------------------------

    if (imageLoading) {
        return (
            <View className="flex-1 items-center justify-center py-10">
                <ActivityIndicator
                    size="large"
                    color="#3b82f6"
                />

                <Text className="text-gray-500 text-sm mt-3">
                    Loading photos...
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // Error
    // --------------------------------------------------

    if (error) {
        return (
            <View className="flex-1 items-center justify-center py-10 px-5">
                <Text className="text-red-500 text-center text-sm">
                    {error}
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // Empty state
    // --------------------------------------------------

    if (posts.length === 0) {
        return (
            <View className="flex-1 items-center justify-center py-10">
                <Text className="text-gray-700 font-bold text-base text-center">
                    No Photo to Display
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // Render image posts
    // --------------------------------------------------

    return (
        <ScrollView
            className="flex-1 w-full"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
                paddingBottom: 20,
            }}
        >
            <View className="w-full gap-4">
                {posts.map((post) => {
                    const imageMedia = (
                        post.media || []
                    ).filter(
                        (item) => item.type === "image"
                    );

                    if (imageMedia.length === 0) {
                        return null;
                    }

                    return (
                        <View
                            key={post.id}
                            className="w-full"
                        >
                            <ImageGridProfile
                                media={imageMedia}
                                post={post}
                                setPosts={setPosts}
                                chats={chats}

                                editContent={editContent}
                                setEditContent={setEditContent}

                                showDeleteModal={showDeleteModal}
                                setShowDeleteModal={setShowDeleteModal}

                                showEditModal={showEditModal}
                                setShowEditModal={setShowEditModal}

                                selectedPost={selectedPost}
                                setSelectedPost={setSelectedPost}

                                emojiList={emojiList}
                                setEmojiList={setEmojiList}

                                setLoading={setLoading}
                                loading={loading}

                                postComments={postComments}
                                setPostComments={setPostComments}

                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}

                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}

                                newComment={newComment}
                                setNewComment={setNewComment}

                                user={user}

                                image={image}
                                setImage={setImage}

                                video={video}
                                setVideo={setVideo}
                            />
                        </View>
                    );
                })}
            </View>
        </ScrollView>
    );
}
