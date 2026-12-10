
import React, { useRef, useState } from "react";

import {
    View,
    Text,
    Image,
    TouchableOpacity,
    ScrollView,
    Modal,
    ActivityIndicator,
    Alert,
    Dimensions,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import api from "../../Api/axios";

import ImageFlexCommentReactionShare from "./previewimagevideo/ImageFlexCommentReactionShare";


const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");


export default function ImageFlex({
    media = [],
    post,
    chats = [],
    setEditContent,
    setSelectedPost,
    setShowEditModal,
    setPosts,
    fetchProfile,
    currentUser,

    total_reaction,
    me,

    reactionList,
    reactionLoading,
    myReaction,
    toggleReaction,
    onLikeClick,

    video,
    setVideo,

    setEmojiList,
    focusCommentInput,
    emojiList,

    showEmoji,
    setShowEmoji,

    loading,
    newComment,
    setNewComment,
    commentInputRef,
    postComments,
    setPostComments,
    getColor,

    setShowReactions,
    showReactions,

    showUsersPopup,
    setShowUsersPopup,

    showEmojiPicker,
    setShowEmojiPicker,

    allUsers,
    firstUser,
    counts,
    others,

    setLoading,
    setPostIdModal,
    setShares,
    shares,
    setMessageOpenShare,
    handleShare,
    sending,
    messageOpenShare,
    selectedChats,
    setSelectedChats,
    setSending,
    shareToChat,
    postIdModal,

    image,
    setImage,
    user,
    usersPreview,

    commentsByPost,
    setCommentsByPost,
    setShowCommentPop,

}) {

    // =========================================
    // STATES
    // =========================================

    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewIndex, setPreviewIndex] = useState(0);

    const [openOptionId, setOpenOptionId] = useState(null);

    const [showDeleteModalId, setShowDeleteModalId] = useState(false);

    const [loadingProfile, setLoadingProfile] = useState(false);

    const [selectedMediaId, setSelectedMediaId] = useState(null);
    const [selectedPostId, setSelectedPostId] = useState(null);

    const touchStartX = useRef(null);
    const touchStartY = useRef(null);


    // =========================================
    // CURRENT MEDIA
    // =========================================

    const current = media?.[previewIndex];

    const total = media.length;


    // =========================================
    // OPEN PREVIEW
    // =========================================

    const openPreview = (index) => {
        setPreviewIndex(index);
        setPreviewOpen(true);
        setOpenOptionId(null);
    };


    // =========================================
    // CLOSE PREVIEW
    // =========================================

    const closePreview = () => {
        setPreviewOpen(false);
        setOpenOptionId(null);

        setShares(false);
        setMessageOpenShare(false);
    };


    // =========================================
    // PREVIOUS / NEXT
    // =========================================

    const goPrevious = () => {
        setPreviewIndex((index) => Math.max(index - 1, 0));
        setOpenOptionId(null);
    };


    const goNext = () => {
        setPreviewIndex((index) =>
            Math.min(index + 1, media.length - 1)
        );

        setOpenOptionId(null);
    };


    // =========================================
    // SWIPE HANDLERS
    // =========================================

    const handleTouchStart = (event) => {
        touchStartX.current = event.nativeEvent.pageX;
        touchStartY.current = event.nativeEvent.pageY;
    };


    const handleTouchEnd = (event) => {

        if (touchStartX.current === null) {
            return;
        }

        const deltaX =
            event.nativeEvent.pageX - touchStartX.current;

        const deltaY =
            event.nativeEvent.pageY - touchStartY.current;

        touchStartX.current = null;
        touchStartY.current = null;

        // Ignore vertical scrolling
        if (Math.abs(deltaX) < Math.abs(deltaY)) {
            return;
        }

        // Ignore small movements
        if (Math.abs(deltaX) < 50) {
            return;
        }

        if (deltaX < 0) {
            goNext();
        } else {
            goPrevious();
        }
    };


    // =========================================
    // DELETE MEDIA
    // =========================================

    const handleDelete = async (mediaId, postId) => {

        if (!mediaId || !postId) {
            return;
        }

        try {

            setLoadingProfile(true);

            const res = await api.delete(
                `/api/image/media/${mediaId}`
            );

            if (fetchProfile) {
                await fetchProfile();
            }

            if (res.data?.post_deleted) {

                setPosts((prev) =>
                    prev.filter((p) => p.id !== postId)
                );

                closePreview();

            } else {

                setPosts((prev) =>
                    prev.map((p) => {

                        if (p.id !== postId) {
                            return p;
                        }

                        return {
                            ...p,
                            media: (p.media || []).filter(
                                (m) => m.id !== mediaId
                            ),
                        };
                    })
                );

                if (media.length <= 1) {

                    closePreview();

                } else {

                    setPreviewIndex((index) =>
                        Math.min(index, media.length - 2)
                    );
                }
            }

            setShowDeleteModalId(false);
            setSelectedMediaId(null);
            setSelectedPostId(null);

        } catch (error) {

            console.error("Failed to delete media:", error);

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                "Failed to delete image."
            );

        } finally {

            setLoadingProfile(false);
        }
    };


    // =========================================
    // OPEN DELETE CONFIRMATION
    // =========================================

    const confirmDelete = () => {

        setSelectedMediaId(current?.id);
        setSelectedPostId(post?.id);

        setShowDeleteModalId(true);
        setOpenOptionId(null);
    };


    // =========================================
    // EDIT POST
    // =========================================

    const editPost = () => {

        setSelectedPost(post);
        setEditContent(post.content);

        setShowEditModal(true);

        setOpenOptionId(null);
        setPreviewOpen(false);
    };


    // =========================================
    // SHARE TO SELECTED CHATS
    // =========================================

    const sendToChats = async () => {

        try {

            setSending(true);

            for (const chatId of selectedChats) {
                await shareToChat(chatId);
            }

            setSelectedChats([]);

            setMessageOpenShare(false);

        } catch (error) {

            console.error("Failed to share post:", error);

            Alert.alert(
                "Sharing failed",
                "Some messages could not be sent. Please try again."
            );

        } finally {

            setSending(false);
        }
    };


    // =========================================
    // CHAT INFORMATION
    // =========================================

    const getChatDetails = (chat) => {

        const chatUser =
            chat.other_user ||
            chat.other ||
            chat.teacher ||
            chat.student;

        const firstName = chatUser?.first_name || "";
        const lastName = chatUser?.last_name || "";

        const fullName =
            `${firstName} ${lastName}`.trim() ||
            chatUser?.name ||
            chat.name ||
            "Unknown User";

        const avatar =
            chatUser?.profile_image ||
            chatUser?.profile_picture ||
            chatUser?.avatar ||
            chat.image ||
            null;

        return {
            fullName,
            avatar,
        };
    };


    // =========================================
    // SOCIAL SHARE
    // =========================================

    const socialOptions = [
        {
            id: "facebook",
            label: "Facebook",
            icon: "logo-facebook",
            color: "#1877F2",
        },
        {
            id: "whatsapp",
            label: "WhatsApp",
            icon: "logo-whatsapp",
            color: "#25D366",
        },
        {
            id: "twitter",
            label: "Twitter",
            icon: "logo-twitter",
            color: "#1DA1F2",
        },
        {
            id: "telegram",
            label: "Telegram",
            icon: "paper-plane",
            color: "#229ED9",
        },
    ];


    // =========================================
    // NO MEDIA
    // =========================================

    if (!media || media.length === 0) {
        return null;
    }


    // =========================================
    // IMAGE GRID ITEM
    // =========================================

    const ImageItem = ({ item, index }) => {

        if (!item?.url) {
            return null;
        }

        return (

            <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => openPreview(index)}
                className="w-full mb-2"
            >

                <Image
                    source={{ uri: item.url }}
                    className="w-full h-64 rounded-lg bg-gray-200"
                    resizeMode="cover"
                />

            </TouchableOpacity>
        );
    };


    // =========================================
    // MAIN UI
    // =========================================

    return (

        <View className="w-full">

            {/* =====================================
                MEDIA GRID
            ===================================== */}

            <View className="w-full">

                {media.map((item, index) => (

                    <ImageItem
                        key={item.id || index}
                        item={item}
                        index={index}
                    />

                ))}

            </View>


            {/* =====================================
                IMAGE PREVIEW MODAL
            ===================================== */}

            <Modal
                visible={previewOpen && !!current}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closePreview}
            >

                <View className="flex-1 bg-black">

                    {/* =================================
                        HEADER BUTTONS
                    ================================= */}

                    <View className="absolute top-12 right-4 z-50 flex-row items-center gap-3">

                        {/* OPTIONS */}

                        <TouchableOpacity
                            onPress={() =>
                                setOpenOptionId((prev) =>
                                    prev === current?.id
                                        ? null
                                        : current?.id
                                )
                            }
                            className="w-10 h-10 rounded-full bg-white items-center justify-center"
                        >

                            <Ionicons
                                name="ellipsis-horizontal"
                                size={25}
                                color="#000000"
                            />

                        </TouchableOpacity>


                        {/* CLOSE */}

                        <TouchableOpacity
                            onPress={closePreview}
                            className="w-10 h-10 rounded-full bg-white items-center justify-center"
                        >

                            <Ionicons
                                name="close"
                                size={27}
                                color="#000000"
                            />

                        </TouchableOpacity>

                    </View>


                    {/* =================================
                        OPTIONS MENU
                    ================================= */}

                    {openOptionId === current?.id && (

                        <View className="absolute top-24 right-4 z-50 w-40 bg-white rounded-xl p-2 shadow-lg">

                            {post?.content &&
                                post.content.trim() !== "" && (

                                <TouchableOpacity
                                    onPress={editPost}
                                    className="flex-row items-center p-3"
                                >

                                    <Ionicons
                                        name="create-outline"
                                        size={19}
                                        color="#111827"
                                    />

                                    <Text className="text-gray-900 font-semibold ml-2">
                                        Edit
                                    </Text>

                                </TouchableOpacity>

                            )}


                            <TouchableOpacity
                                onPress={confirmDelete}
                                className="flex-row items-center p-3"
                            >

                                <Ionicons
                                    name="trash-outline"
                                    size={19}
                                    color="#DC2626"
                                />

                                <Text className="text-red-600 font-semibold ml-2">
                                    Delete
                                </Text>

                            </TouchableOpacity>


                            <TouchableOpacity
                                onPress={() => {
                                    setOpenOptionId(null);
                                    setShares(true);
                                }}
                                className="flex-row items-center p-3"
                            >

                                <Ionicons
                                    name="share-social-outline"
                                    size={19}
                                    color="#111827"
                                />

                                <Text className="text-gray-900 font-semibold ml-2">
                                    Share
                                </Text>

                            </TouchableOpacity>

                        </View>

                    )}


                    {/* =================================
                        IMAGE PREVIEW
                    ================================= */}

                    <View
                        className="flex-1 items-center justify-center"
                        onTouchStart={handleTouchStart}
                        onTouchEnd={handleTouchEnd}
                    >

                        <Image
                            source={{ uri: current?.url }}
                            style={{
                                width: SCREEN_WIDTH,
                                height: SCREEN_HEIGHT * 0.75,
                            }}
                            resizeMode="contain"
                        />

                    </View>


                    {/* =================================
                        REACTION / COMMENT / SHARE
                    ================================= */}

                    <View className="absolute right-2 top-1/3 z-30">

                        <ImageFlexCommentReactionShare
                            post={post}

                            setShowCommentPop={closePreview}

                            counts={counts}
                            total={total_reaction}
                            me={me}
                            firstUser={firstUser}
                            others={others}
                            allUsers={allUsers}

                            myReaction={myReaction}
                            reactionList={reactionList}
                            reactionLoading={reactionLoading}
                            toggleReaction={toggleReaction}
                            onLikeClick={onLikeClick}

                            showReactions={showReactions}
                            setShowReactions={setShowReactions}

                            showEmojiPicker={showEmojiPicker}
                            setShowEmojiPicker={setShowEmojiPicker}

                            showUsersPopup={showUsersPopup}
                            setShowUsersPopup={setShowUsersPopup}

                            currentUser={currentUser}
                            getColor={getColor}

                            // Comments
                            postComments={postComments}
                            setPostComments={setPostComments}
                            commentsByPost={commentsByPost}
                            setCommentsByPost={setCommentsByPost}
                            commentInputRef={commentInputRef}
                            focusCommentInput={focusCommentInput}
                            newComment={newComment}
                            setNewComment={setNewComment}
                            loading={loading}
                            setLoading={setLoading}

                            showEmoji={showEmoji}
                            setShowEmoji={setShowEmoji}
                            emojiList={emojiList}
                            setEmojiList={setEmojiList}

                            // Sharing
                            chats={chats}
                            setPostIdModal={setPostIdModal}
                            shares={shares}
                            setShares={setShares}
                            setMessageOpenShare={setMessageOpenShare}
                            handleShare={handleShare}
                            sending={sending}
                            messageOpenShare={messageOpenShare}
                            selectedChats={selectedChats}
                            setSelectedChats={setSelectedChats}
                            setSending={setSending}
                            shareToChat={shareToChat}
                            postIdModal={postIdModal}
                            setPosts={setPosts}

                            image={image}
                            usersPreview={usersPreview}
                            setImage={setImage}

                            video={video}
                            setVideo={setVideo}

                            user={user}
                            setOpen={setPreviewOpen}
                        />

                    </View>


                    {/* =================================
                        PREVIOUS / NEXT BUTTONS
                    ================================= */}

                    {previewIndex > 0 && (

                        <TouchableOpacity
                            onPress={goPrevious}
                            className="absolute left-3 top-1/2 w-10 h-10 rounded-full bg-black/60 border border-white items-center justify-center"
                        >

                            <Ionicons
                                name="chevron-back"
                                size={28}
                                color="#FFFFFF"
                            />

                        </TouchableOpacity>

                    )}


                    {previewIndex < media.length - 1 && (

                        <TouchableOpacity
                            onPress={goNext}
                            className="absolute right-3 top-1/2 w-10 h-10 rounded-full bg-black/60 border border-white items-center justify-center"
                        >

                            <Ionicons
                                name="chevron-forward"
                                size={28}
                                color="#FFFFFF"
                            />

                        </TouchableOpacity>

                    )}


                    {/* =================================
                        IMAGE COUNTER
                    ================================= */}

                    {media.length > 1 && (

                        <View className="absolute bottom-8 self-center bg-black/70 px-4 py-2 rounded-full">

                            <Text className="text-white text-xs">
                                {previewIndex + 1} / {media.length}
                            </Text>

                        </View>

                    )}

                </View>

            </Modal>


            {/* =====================================
                SHARE MODAL
            ===================================== */}

            <Modal
                visible={shares}
                transparent
                animationType="fade"
                onRequestClose={() => setShares(false)}
            >

                <View className="flex-1 bg-black/70 justify-center items-center p-4">

                    <View className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">

                        {/* HEADER */}

                        <View className="flex-row items-center justify-between mb-5">

                            <View className="flex-1 items-center">

                                <Text className="text-lg font-bold text-gray-900 dark:text-white">
                                    Share
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Choose how you want to share this
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={() => setShares(false)}
                                className="w-8 h-8 rounded-full bg-gray-800 items-center justify-center"
                            >

                                <Ionicons
                                    name="close"
                                    size={19}
                                    color="#FFFFFF"
                                />

                            </TouchableOpacity>

                        </View>


                        {/* CHAT LIST OPTION */}

                        <TouchableOpacity
                            onPress={() => {
                                setMessageOpenShare(true);
                                setShares(false);
                            }}
                            className="flex-row items-center p-3 rounded-xl border border-gray-200 dark:border-gray-700 mb-4"
                        >

                            <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">

                                <Ionicons
                                    name="chatbubbles"
                                    size={23}
                                    color="#2563EB"
                                />

                            </View>

                            <View className="flex-1 ml-3">

                                <Text className="font-semibold text-sm text-gray-900 dark:text-white">
                                    Chat List
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Share with your chats
                                </Text>

                            </View>

                            <Ionicons
                                name="chevron-forward"
                                size={20}
                                color="#9CA3AF"
                            />

                        </TouchableOpacity>


                        {/* SOCIAL OPTIONS */}

                        <View className="border-t border-gray-200 dark:border-gray-700 pt-4">

                            <View className="flex-row justify-between">

                                {socialOptions.map((item) => (

                                    <TouchableOpacity
                                        key={item.id}
                                        onPress={() => handleShare(item.id)}
                                        className="flex-1 items-center py-2"
                                    >

                                        <Ionicons
                                            name={item.icon}
                                            size={27}
                                            color={item.color}
                                        />

                                        <Text className="text-gray-600 dark:text-gray-300 text-xs mt-2">
                                            {item.label}
                                        </Text>

                                    </TouchableOpacity>

                                ))}

                            </View>

                        </View>

                    </View>

                </View>

            </Modal>


            {/* =====================================
                SHARE TO CHAT MODAL
            ===================================== */}

            <Modal
                visible={messageOpenShare}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setMessageOpenShare(false);
                    setSelectedChats([]);
                }}
            >

                <View className="flex-1 bg-black/70 justify-center p-4">

                    <View className="w-full max-h-[85%] bg-white dark:bg-gray-900 rounded-2xl p-5 border border-gray-200 dark:border-gray-700">

                        {/* HEADER */}

                        <View className="flex-row items-center justify-between mb-4">

                            <View className="flex-1">

                                <Text className="font-bold text-lg text-gray-900 dark:text-white">
                                    Share to chat
                                </Text>

                                <Text className="text-xs text-gray-500 mt-1">
                                    Select one or more chats
                                </Text>

                            </View>

                            <TouchableOpacity
                                onPress={() => {
                                    setMessageOpenShare(false);
                                    setSelectedChats([]);
                                }}
                                className="w-9 h-9 rounded-full bg-gray-800 items-center justify-center"
                            >

                                <Ionicons
                                    name="close"
                                    size={19}
                                    color="#FFFFFF"
                                />

                            </TouchableOpacity>

                        </View>


                        {/* SELECTED COUNT */}

                        <View className="flex-row justify-between items-center mb-3">

                            <Text className="text-xs text-gray-500">
                                {selectedChats.length === 0
                                    ? "No chat selected"
                                    : `${selectedChats.length} chat${selectedChats.length > 1 ? "s" : ""} selected`}
                            </Text>

                            {selectedChats.length > 0 && (

                                <TouchableOpacity
                                    onPress={() => setSelectedChats([])}
                                >

                                    <Text className="text-xs text-red-500">
                                        Clear
                                    </Text>

                                </TouchableOpacity>

                            )}

                        </View>


                        {/* CHAT LIST */}

                        <ScrollView
                            className="flex-1"
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                        >

                            {chats.map((chat) => {

                                const isSelected =
                                    selectedChats.includes(chat.id);

                                const { fullName, avatar } =
                                    getChatDetails(chat);

                                return (

                                    <TouchableOpacity
                                        key={chat.id}
                                        activeOpacity={0.7}
                                        onPress={() => {

                                            setSelectedChats((prev) =>

                                                prev.includes(chat.id)

                                                    ? prev.filter(
                                                        (id) => id !== chat.id
                                                    )

                                                    : [...prev, chat.id]

                                            );

                                        }}
                                        className={`flex-row items-center p-3 mb-2 rounded-xl border ${
                                            isSelected
                                                ? "bg-blue-50 dark:bg-blue-900/20 border-blue-500"
                                                : "border-gray-200 dark:border-gray-700"
                                        }`}
                                    >

                                        {/* AVATAR */}

                                        {avatar ? (

                                            <Image
                                                source={{ uri: avatar }}
                                                className="w-11 h-11 rounded-full bg-gray-200"
                                            />

                                        ) : (

                                            <View className="w-11 h-11 rounded-full bg-blue-500 items-center justify-center">

                                                <Text className="text-white font-bold text-lg">
                                                    {fullName.charAt(0).toUpperCase()}
                                                </Text>

                                            </View>

                                        )}


                                        {/* NAME */}

                                        <View className="flex-1 ml-3">

                                            <Text
                                                numberOfLines={1}
                                                className={`font-medium text-sm ${
                                                    isSelected
                                                        ? "text-blue-600"
                                                        : "text-gray-900 dark:text-white"
                                                }`}
                                            >
                                                {fullName}
                                            </Text>

                                            <Text className="text-xs text-gray-500 mt-1">
                                                {chat.type === "group"
                                                    ? "Group"
                                                    : "Chat"}
                                            </Text>

                                        </View>


                                        {/* SELECT ICON */}

                                        <View className={`w-7 h-7 rounded-full items-center justify-center ${
                                            isSelected
                                                ? "bg-blue-600"
                                                : "border-2 border-gray-300"
                                        }`}>

                                            {isSelected && (

                                                <Ionicons
                                                    name="checkmark"
                                                    size={17}
                                                    color="#FFFFFF"
                                                />

                                            )}

                                        </View>

                                    </TouchableOpacity>

                                );
                            })}


                            {chats.length === 0 && (

                                <View className="py-10 items-center">

                                    <Ionicons
                                        name="chatbubbles-outline"
                                        size={38}
                                        color="#9CA3AF"
                                    />

                                    <Text className="text-sm text-gray-500 mt-3">
                                        No chats available
                                    </Text>

                                </View>

                            )}

                        </ScrollView>


                        {/* SEND BUTTON */}

                        <TouchableOpacity
                            disabled={
                                sending ||
                                selectedChats.length === 0
                            }
                            onPress={sendToChats}
                            className={`mt-4 rounded-xl py-3 flex-row items-center justify-center ${
                                sending || selectedChats.length === 0
                                    ? "bg-gray-400"
                                    : "bg-blue-600"
                            }`}
                        >

                            {sending ? (

                                <>

                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-semibold ml-2">
                                        Sending...
                                    </Text>

                                </>

                            ) : (

                                <>

                                    <Ionicons
                                        name="send"
                                        size={18}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-white font-semibold ml-2">
                                        Send
                                        {selectedChats.length > 0
                                            ? ` (${selectedChats.length})`
                                            : ""}
                                    </Text>

                                </>

                            )}

                        </TouchableOpacity>


                        {/* CANCEL */}

                        <TouchableOpacity
                            disabled={sending}
                            onPress={() => {
                                setMessageOpenShare(false);
                                setSelectedChats([]);
                            }}
                            className="mt-2 rounded-xl py-3 bg-gray-200 dark:bg-gray-800 items-center"
                        >

                            <Text className="text-gray-700 dark:text-gray-200 font-semibold">
                                Cancel
                            </Text>

                        </TouchableOpacity>

                    </View>

                </View>

            </Modal>


            {/* =====================================
                DELETE CONFIRMATION MODAL
            ===================================== */}

            <Modal
                visible={showDeleteModalId}
                transparent
                animationType="fade"
                onRequestClose={() => setShowDeleteModalId(false)}
            >

                <View className="flex-1 bg-black/60 items-center justify-center p-5">

                    <View className="w-full max-w-xs bg-white dark:bg-gray-900 rounded-2xl p-5">

                        <View className="items-center mb-3">

                            <View className="w-12 h-12 rounded-full bg-red-100 items-center justify-center">

                                <Ionicons
                                    name="trash-outline"
                                    size={25}
                                    color="#DC2626"
                                />

                            </View>

                        </View>


                        <Text className="text-center font-semibold text-gray-900 dark:text-white text-base">
                            Delete image?
                        </Text>

                        <Text className="text-center text-sm text-gray-500 mt-2">
                            Are you sure you want to delete this image?
                        </Text>


                        <View className="flex-row justify-end gap-2 mt-5">

                            <TouchableOpacity
                                disabled={loadingProfile}
                                onPress={() => setShowDeleteModalId(false)}
                                className="px-4 py-2.5 rounded-lg bg-gray-200 dark:bg-gray-700"
                            >

                                <Text className="text-gray-800 dark:text-white font-medium">
                                    Cancel
                                </Text>

                            </TouchableOpacity>


                            <TouchableOpacity
                                disabled={loadingProfile}
                                onPress={() =>
                                    handleDelete(
                                        selectedMediaId,
                                        selectedPostId
                                    )
                                }
                                className="px-5 py-2.5 rounded-lg bg-red-600 min-w-20 items-center justify-center"
                            >

                                {loadingProfile ? (

                                    <ActivityIndicator
                                        color="#FFFFFF"
                                        size="small"
                                    />

                                ) : (

                                    <Text className="text-white font-semibold">
                                        Delete
                                    </Text>

                                )}

                            </TouchableOpacity>

                        </View>

                    </View>

                </View>

            </Modal>

        </View>
    );
}
