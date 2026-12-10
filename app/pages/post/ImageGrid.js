
import React, { useState, useRef } from "react";

import {
    View,
    Text,
    Image,
    TouchableOpacity,
    Modal,
    Dimensions,
    StatusBar,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import PostOptions from "./PostOption";
import ImageGridCommentReactionShare from "./previewimagevideo/ImageGridCommentReactionShare";


const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } =
    Dimensions.get("window");


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ImageGrid({
    media = [],
    chats,
    post,
    currentUser,
    total_reaction,
    me,

    reactionList,
    reactionLoading,
    myReaction,
    toggleReaction,
    onLikeClick,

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

    commentsByPost,
    setCommentsByPost,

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

}) {

    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);


    if (!media || media.length === 0) {
        return null;
    }


    const total = media.length;


    // =========================================
    // OPEN PREVIEW
    // =========================================

    const openPreview = (i) => {
        setIndex(i);
        setOpen(true);
    };


    // =========================================
    // PREVIEW PROPS
    // =========================================

    const previewProps = {
        open,
        setOpen,
        media,
        index,
        setIndex,

        post,
        chats,

        currentUser,
        total_reaction,
        me,

        reactionList,
        reactionLoading,
        myReaction,
        toggleReaction,
        onLikeClick,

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

        commentsByPost,
        setCommentsByPost,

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
    };


    // =========================================
    // ONE IMAGE
    // =========================================

    if (total === 1) {

        return (

            <View className="w-full">

                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => openPreview(0)}
                >

                    <Image
                        source={{ uri: media[0].url }}
                        className="w-full h-80 rounded-lg bg-gray-200"
                        resizeMode="cover"
                    />

                </TouchableOpacity>


                <PreviewModal {...previewProps} />

            </View>
        );
    }


    // =========================================
    // TWO IMAGES
    // =========================================

    if (total === 2) {

        return (

            <View className="w-full flex-row gap-1">

                {media.map((img, i) => (

                    <TouchableOpacity
                        key={img.id || i}
                        activeOpacity={0.9}
                        onPress={() => openPreview(i)}
                        className="flex-1"
                    >

                        <Image
                            source={{ uri: img.url }}
                            className="w-full h-44 rounded bg-gray-200"
                            resizeMode="cover"
                        />

                    </TouchableOpacity>

                ))}


                <PreviewModal {...previewProps} />

            </View>
        );
    }


    // =========================================
    // THREE IMAGES
    // LAYOUT: ONE LARGE + TWO SMALL
    // =========================================

    if (total === 3) {

        return (

            <View className="w-full flex-row gap-1">

                {/* LARGE IMAGE */}

                <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => openPreview(0)}
                    className="flex-1"
                >

                    <Image
                        source={{ uri: media[0].url }}
                        className="w-full h-72 rounded"
                        resizeMode="cover"
                    />

                </TouchableOpacity>


                {/* TWO SMALL IMAGES */}

                <View className="flex-1 gap-1">

                    {media.slice(1).map((img, i) => (

                        <TouchableOpacity
                            key={img.id || i}
                            activeOpacity={0.9}
                            onPress={() => openPreview(i + 1)}
                            className="flex-1"
                        >

                            <Image
                                source={{ uri: img.url }}
                                className="w-full h-[142px] rounded bg-gray-200"
                                resizeMode="cover"
                            />

                        </TouchableOpacity>

                    ))}

                </View>


                <PreviewModal {...previewProps} />

            </View>
        );
    }


    // =========================================
    // FOUR OR MORE IMAGES
    // 2 x 2 GRID + REMAINING COUNT
    // =========================================

    const visible = media.slice(0, 4);
    const remaining = total - 4;


    return (

        <View className="w-full flex-row flex-wrap justify-between">

            {visible.map((img, i) => (

                <TouchableOpacity
                    key={img.id || i}
                    activeOpacity={0.9}
                    onPress={() => openPreview(i)}
                    className="w-[49.5%] h-44 mb-1 relative"
                >

                    <Image
                        source={{ uri: img.url }}
                        className="w-full h-full rounded bg-gray-200"
                        resizeMode="cover"
                    />


                    {/* REMAINING IMAGES OVERLAY */}

                    {i === 3 && remaining > 0 && (

                        <View className="absolute inset-0 bg-black/60 rounded items-center justify-center">

                            <Text className="text-white text-3xl font-bold">
                                +{remaining}
                            </Text>

                        </View>

                    )}

                </TouchableOpacity>

            ))}


            <PreviewModal {...previewProps} />

        </View>
    );
}


// =====================================================
// IMAGE PREVIEW MODAL
// =====================================================

function PreviewModal({
    open,
    setOpen,
    media,
    index,
    setIndex,

    post,
    chats,

    currentUser,
    total_reaction,
    me,

    reactionList,
    reactionLoading,
    myReaction,
    toggleReaction,
    onLikeClick,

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

    commentsByPost,
    setCommentsByPost,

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

}) {

    const touchStartX = useRef(null);
    const touchStartY = useRef(null);


    if (!open || !media || !media[index]) {
        return null;
    }


    const current = media[index];


    // =========================================
    // PREVIOUS / NEXT
    // =========================================

    const goPrevious = () => {

        setIndex((i) => Math.max(i - 1, 0));

    };


    const goNext = () => {

        setIndex((i) =>
            Math.min(i + 1, media.length - 1)
        );

    };


    // =========================================
    // SWIPE HANDLERS
    // =========================================

    const handleTouchStart = (event) => {

        const touch = event.nativeEvent.touches[0];

        touchStartX.current = touch.pageX;
        touchStartY.current = touch.pageY;

    };


    const handleTouchEnd = (event) => {

        if (touchStartX.current === null) {
            return;
        }

        const touch = event.nativeEvent.changedTouches[0];

        const deltaX =
            touch.pageX - touchStartX.current;

        const deltaY =
            touch.pageY - touchStartY.current;

        touchStartX.current = null;
        touchStartY.current = null;


        // Ignore vertical movements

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
    // CLOSE PREVIEW
    // =========================================

    const closePreview = () => {

        setOpen(false);

    };


    // =========================================
    // UI
    // =========================================

    return (

        <Modal
            visible={open}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={closePreview}
        >

            <View className="flex-1 bg-black">

                <StatusBar
                    backgroundColor="#000000"
                    barStyle="light-content"
                />


                {/* =================================
                    TOP RIGHT BUTTONS
                ================================= */}

                <View className="absolute top-12 right-4 z-50 flex-row items-center gap-4">

                    {/* POST OPTIONS */}

                    <View className="w-10 h-10 rounded-full bg-white items-center justify-center overflow-hidden">

                        <PostOptions
                            post={post}
                            chats={chats}
                        />

                    </View>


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
                    IMAGE / SWIPE AREA
                ================================= */}

                <View
                    className="flex-1 items-center justify-center"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >

                    <Image
                        source={{ uri: current.url }}
                        style={{
                            width: SCREEN_WIDTH,
                            height: SCREEN_HEIGHT * 0.78,
                        }}
                        resizeMode="contain"
                    />

                </View>


                {/* =================================
                    REACTION / COMMENT / SHARE
                ================================= */}

                <View className="absolute right-2 top-1/3 z-30">

                    <ImageGridCommentReactionShare

                        post={post}
                        setOpen={setOpen}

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

                        // COMMENTS

                        postComments={postComments}
                        setPostComments={setPostComments}

                        commentInputRef={commentInputRef}

                        commentsByPost={commentsByPost}
                        setCommentsByPost={setCommentsByPost}

                        focusCommentInput={focusCommentInput}

                        newComment={newComment}
                        setNewComment={setNewComment}

                        loading={loading}
                        setLoading={setLoading}

                        showEmoji={showEmoji}
                        setShowEmoji={setShowEmoji}

                        emojiList={emojiList}
                        setEmojiList={setEmojiList}

                        // SHARING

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

                    />

                </View>


                {/* =================================
                    PREVIOUS BUTTON
                ================================= */}

                {index > 0 && (

                    <TouchableOpacity
                        onPress={goPrevious}
                        className="absolute left-3 top-1/2 w-11 h-11 rounded-full border-2 border-white bg-black/50 items-center justify-center"
                    >

                        <Ionicons
                            name="chevron-back"
                            size={28}
                            color="#FFFFFF"
                        />

                    </TouchableOpacity>

                )}


                {/* =================================
                    NEXT BUTTON
                ================================= */}

                {index < media.length - 1 && (

                    <TouchableOpacity
                        onPress={goNext}
                        className="absolute right-3 top-1/2 w-11 h-11 rounded-full border-2 border-white bg-black/50 items-center justify-center"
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
                            {index + 1} / {media.length}
                        </Text>

                    </View>

                )}

            </View>

        </Modal>
    );
}
