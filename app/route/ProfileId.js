
import React, { useEffect, useState, useCallback } from "react";
import {
    View,
    Text,
    ScrollView,
    Pressable,
    ActivityIndicator,
    Alert,
} from "react-native";

import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

import AdminAdded from "../pages/friend/AdminAdded";
import AdminProfileFriend from "../teacherdashboard/AdminProfileFriend";
import GetMentorProfileId from "../teacherdashboard/GetMentorProfileId";
import PerformanceId from "../studentdashboard/PerformanceId";
import StudentProfileFriend from "../studentdashboard/StudentProfileFriend";
import StudentAdded from "../pages/friend/StudentAdded";

import MyImagesIdAdmin from "../teacherdashboard/mediaProfileId/ImageProfileId";
import MyVideosIdAdmin from "../teacherdashboard/mediaProfileId/VideoProfileId";
import MyPostsIdAdmin from "../teacherdashboard/mediaProfileId/PostProfileId";

import MyPostsIdStudent from "../studentdashboard/mediaProfileId/PostProfileId";
import MyVideosIdStudent from "../studentdashboard/mediaProfileId/VideoProfileId";
import MyImagesIdStudent from "../studentdashboard/mediaProfileId/ImageProfileId";

import BioDataProfile from "./BiodataProfile";
import SidebarLeft from "../pages/friend/SidebarLeft";
import SidebarRight from "../pages/homepageComponent/SidebarRight";
import ReelViewerModal from "../pages/reel/ReelViewerModal";

import UpgradeBadge from "../components/UpgradeBadge";
import AskQuestionModal from "../components/AskQuestionModal";

export default function ProfileId({
    handleMessageOpen,
    profileId,
    chats,

    image,
    setImage,
    postComments,
    setPostComments,
    loading,
    setLoading,

    showUsersPopup,
    setShowUsersPopup,
    newComment,
    setNewComment,
    showEmoji,
    setShowEmoji,
    emojiList,
    setEmojiList,

    togglePopup,
    setActiveChat,
    setMessages,

    jobProfile,
    setJobProfile,
    showAdvertisement,
    setShowAdvertisement,
    showJobCreate,
    setShowJobCreate,
    fetchJobProfile,
    show,
    setShow,
    user,
    commentsByPost,
    setCommentsByPost,

    reelUsers,
    openUserReels,
    sending,
    setSending,
    closeViewer,
    nextReel,
    previousReel,
    selectedReel,
    selectedUser,
    markReelViewed,

    open,
    setOpen,
    openReport,
    setOpenReport,
    showImagePicker,
    setShowImagePicker,
    messageOpenShare,
    setMessageOpenShare,
    shares,
    setShares,
    setMyReels,
    setReelUsers,
    selectedReelIndex,
    selectedUserIndex,
    setMediaIndex,
    mediaIndex,
    setProgress,
    progress,
    setMessage,
    message,
    setReaction,
    reaction,
    setShowOptions,
    showOptions,
    video,
    setVideo,
    handlePostCreated,
}) {
    const { user: authUser } = useAuth();

    const [profile, setProfile] = useState(null);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [visibility, setVisibility] = useState({});

    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedPost, setSelectedPost] = useState(null);
    const [editContent, setEditContent] = useState("");

    const [loadingMessageId, setLoadingMessageId] = useState(null);
    const [showAskQuestionModal, setShowAskQuestionModal] = useState(false);
    const [showBusinessDescription, setShowBusinessDescription] = useState(false);

    const [unfollowLoading, setUnfollowLoading] = useState(false);
    const [followedUserIds, setFollowedUserIds] = useState([]);
    const [followIdsLoaded, setFollowIdsLoaded] = useState(false);
    const [followLoadingId, setFollowLoadingId] = useState(null);

    const [visibleProfile, setVisibleProfile] = useState(1);

    const loggedInUser = authUser ?? user;
    const targetProfile = profile?.user ?? profile;

    const targetUserId = Number(targetProfile?.id);
    const loggedInUserId = Number(loggedInUser?.id);

    const sameUser =
        loggedInUserId > 0 && loggedInUserId === targetUserId;

    const isProfileUpgraded =
        String(targetProfile?.upgrade?.status ?? "").toLowerCase() ===
        "approved";

    const isMarketer =
        profile?.upgrade?.status === "approved" &&
        profile?.upgrade?.profile_type === "marketer";

    // --------------------------------------------------
    // Fetch profile
    // --------------------------------------------------

    const fetchProfile = useCallback(async () => {
        if (!profileId) {
            setProfile(null);
            setLoadingProfile(false);
            return;
        }

        try {
            setLoadingProfile(true);

            const response = await api.get(`/api/profile/${profileId}`);

            setProfile(response.data);

            setVisibility(
                response.data.visibility || {
                    dob: false,
                    location: false,
                    email: false,
                    gender: false,
                    phone: false,
                }
            );
        } catch (error) {
            console.error("Unable to load profile:", error);
            setProfile(null);
        } finally {
            setLoadingProfile(false);
        }
    }, [profileId]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    // --------------------------------------------------
    // Fetch followed user IDs
    // --------------------------------------------------

    useEffect(() => {
        let cancelled = false;

        const fetchFollowingIds = async () => {
            setFollowIdsLoaded(false);

            try {
                const response = await api.get("/api/following/ids", {
                    withCredentials: true,
                });

                if (!cancelled) {
                    setFollowedUserIds(
                        (response.data.following_ids || []).map(Number)
                    );
                }
            } catch (error) {
                console.error("Unable to load following users:", error);
            } finally {
                if (!cancelled) {
                    setFollowIdsLoaded(true);
                }
            }
        };

        if (loggedInUser?.id) {
            fetchFollowingIds();
        } else {
            setFollowedUserIds([]);
            setFollowIdsLoaded(true);
        }

        return () => {
            cancelled = true;
        };
    }, [loggedInUser?.id]);

    // --------------------------------------------------
    // Chat-list check
    // --------------------------------------------------

    const isUserInChatList = (userId) => {
        if (!userId || !Array.isArray(chats)) return false;

        const targetId = Number(userId);

        return chats.some((chat) => {
            const ids = [
                chat?.teacher_id,
                chat?.student_id,
                chat?.user_one_id,
                chat?.user_two_id,
                chat?.teacher?.id,
                chat?.student?.id,
                chat?.user_one?.id,
                chat?.user_two?.id,
                chat?.other_user?.id,
                chat?.other?.id,
                ...(Array.isArray(chat?.users)
                    ? chat.users.map((item) => item?.id)
                    : []),
            ]
                .filter((id) => id !== null && id !== undefined)
                .map(Number);

            return ids.includes(targetId);
        });
    };

    const alreadyFollowing =
        Array.isArray(followedUserIds) &&
        followedUserIds.some((id) => Number(id) === targetUserId);

    const showFollowButton = Boolean(
        followIdsLoaded &&
        loggedInUserId > 0 &&
        targetUserId > 0 &&
        !sameUser &&
        isProfileUpgraded &&
        !isUserInChatList(targetUserId) &&
        !alreadyFollowing
    );

    // --------------------------------------------------
    // Follow user
    // --------------------------------------------------

    const handleFollow = async (userId) => {
        const numericTargetId = Number(userId);

        if (!numericTargetId || followLoadingId === numericTargetId) return;
        if (numericTargetId === loggedInUserId) return;

        const role = String(loggedInUser?.role ?? "").toLowerCase();
        const targetRole = String(targetProfile?.role ?? "").toLowerCase();

        if (role !== targetRole) {
            Alert.alert(
                "Cannot follow",
                "You can only follow users with the same role."
            );
            return;
        }

        if (!["admin", "student"].includes(role)) return;

        if (isUserInChatList(numericTargetId)) {
            Alert.alert(
                "Already connected",
                "This user is already in your chat list."
            );
            return;
        }

        if (followedUserIds.includes(numericTargetId)) return;

        setFollowedUserIds((previous) => [
            ...previous,
            numericTargetId,
        ]);

        setFollowLoadingId(numericTargetId);

        try {
            const { data } = await api.post(
                `/api/users/${numericTargetId}/follow`,
                {},
                { withCredentials: true }
            );

            Alert.alert(
                "Success",
                data.message || "You are now following this user."
            );
        } catch (error) {
            console.error("Failed to follow user:", error);

            setFollowedUserIds((previous) =>
                previous.filter((id) => id !== numericTargetId)
            );

            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Unable to follow this user."
            );
        } finally {
            setFollowLoadingId(null);
        }
    };

    // --------------------------------------------------
    // Unfollow user
    // --------------------------------------------------

    const isFollowingProfile = followedUserIds.some(
        (id) => Number(id) === Number(profile?.id)
    );

    const handleUnfollow = async () => {
        if (!profile?.id || unfollowLoading) return;

        try {
            setUnfollowLoading(true);

            await api.delete(`/api/users/${profile.id}/follow`, {
                withCredentials: true,
            });

            setFollowedUserIds((previous) =>
                previous.filter((id) => Number(id) !== Number(profile.id))
            );

            Alert.alert("Success", "You have unfollowed this user.");
        } catch (error) {
            Alert.alert(
                "Error",
                error.response?.data?.message ||
                    "Unable to unfollow this user."
            );
        } finally {
            setUnfollowLoading(false);
        }
    };

    // --------------------------------------------------
    // Visibility and profile tabs
    // --------------------------------------------------

    const handleToggleVisibility = (field) => {
        setVisibility((previous) => ({
            ...previous,
            [field]: !previous[field],
        }));
    };

    const showStudentFriend = () => {
        if (!authUser || !profile) return false;

        return (
            authUser.role === "student" &&
            profile.role === "student" &&
            authUser.id !== profile.id
        );
    };

    const showAdminFriend = () => {
        if (!authUser || !profile) return false;

        return (
            authUser.role === "admin" &&
            profile.role === "admin" &&
            authUser.id !== profile.id
        );
    };

    // --------------------------------------------------
    // Open marketer chat
    // --------------------------------------------------

    const openMarketerChat = async () => {
        if (!targetUserId) {
            Alert.alert("Error", "User ID not found.");
            return;
        }

        try {
            setLoadingMessageId(targetUserId);

            const { data } = await api.get(
                `/api/create-chat/user/${targetUserId}`
            );

            setActiveChat(data.chat);
            setMessages(data.messages);
            togglePopup();
        } catch (error) {
            console.error("Open chat error:", error);

            Alert.alert(
                "Error",
                error.response?.data?.message || "Failed to open chat."
            );
        } finally {
            setLoadingMessageId(null);
        }
    };

    // --------------------------------------------------
    // Copy profile link
    // --------------------------------------------------

    const copyProfileLink = async () => {
        const link = profile?.upgrade?.subscription_url;

        if (!link) return;

        try {
            await Clipboard.setStringAsync(link);
            Alert.alert("Copied", "Link copied successfully.");
        } catch (error) {
            console.error(error);
            Alert.alert("Error", "Unable to copy link.");
        }
    };

    // --------------------------------------------------
    // Reel information
    // --------------------------------------------------

    const profileReelUserId = Number(profile?.profile?.id);

    const profileReelUserIndex = Array.isArray(reelUsers)
        ? reelUsers.findIndex((item) => {
              const itemUserId = Number(item?.user?.id);
              const directUserId = Number(item?.user_id);

              const reels = Array.isArray(item?.reels)
                  ? item.reels
                  : [];

              const reelUserIds = reels.map((reel) =>
                  Number(reel?.user_id)
              );

              return (
                  itemUserId === profileReelUserId ||
                  directUserId === profileReelUserId ||
                  reelUserIds.includes(profileReelUserId)
              );
          })
        : -1;

    const profileUserReels =
        profileReelUserIndex >= 0 &&
        Array.isArray(reelUsers?.[profileReelUserIndex]?.reels)
            ? reelUsers[profileReelUserIndex].reels
            : [];

    const hasUnviewedProfileReel = profileUserReels.some(
        (reel) => reel?.has_viewed !== true
    );

    const hasProfileReel = profileUserReels.length > 0;

    // --------------------------------------------------
    // Avatar helpers
    // --------------------------------------------------

    const avatarColors = [
        "bg-red-500",
        "bg-blue-500",
        "bg-green-500",
        "bg-purple-500",
        "bg-pink-500",
        "bg-yellow-500",
        "bg-orange-500",
        "bg-indigo-500",
        "bg-teal-500",
        "bg-cyan-500",
        "bg-emerald-500",
        "bg-lime-500",
    ];

    const getInitial = (name) => {
        if (!name) return "?";
        return name.charAt(0).toUpperCase();
    };

    const getAvatarColor = (name = "") => {
        const index = name.charCodeAt(0) % avatarColors.length;

        return avatarColors[index] || "bg-blue-500";
    };

    // --------------------------------------------------
    // Loading and empty states
    // --------------------------------------------------

    if (loadingProfile) {
        return <ProfileLoader />;
    }

    if (!profile) {
        return (
            <View className="flex-1 bg-slate-950 items-center justify-center p-6">
                <Ionicons
                    name="person-circle-outline"
                    size={64}
                    color="#94a3b8"
                />
                <Text className="text-white text-lg font-semibold mt-3">
                    Profile not found
                </Text>
            </View>
        );
    }

    // --------------------------------------------------
    // Profile header
    // --------------------------------------------------

    const renderProfileHeader = () => (
        <View className="mx-3 mt-5 rounded-3xl overflow-hidden border border-slate-700 bg-slate-900">
            {/* Cover */}
            <View className="h-32 bg-cyan-700">
                <View className="flex-1 bg-purple-900/40" />
            </View>

            <View className="px-4 pb-6">
                {/* Avatar */}
                <View className="items-center -mt-14">
                    <Pressable
                        onPress={() => {
                            if (
                                profileReelUserIndex !== -1 &&
                                hasProfileReel
                            ) {
                                openUserReels(profileReelUserIndex);
                            }
                        }}
                        className={`w-28 h-28 rounded-full border-4 items-center justify-center ${getAvatarColor(
                            profile.first_name
                        )} ${
                            hasProfileReel && hasUnviewedProfileReel
                                ? "border-green-500"
                                : "border-slate-900"
                        }`}
                    >
                        <Text className="text-white text-5xl font-bold">
                            {getInitial(profile.first_name)}
                        </Text>
                    </Pressable>
                </View>

                {/* Name and badge */}
                <View className="items-center mt-4">
                    <View className="flex-row items-center justify-center flex-wrap">
                        <Text className="text-white text-2xl font-bold text-center">
                            {profile.first_name} {profile.last_name}
                        </Text>

                        <View className="ml-2">
                            <UpgradeBadge
                                upgrade={profile.upgrade}
                                size={25}
                            />
                        </View>
                    </View>

                    <View className="flex-row flex-wrap justify-center items-center mt-3">
                        <View className="bg-slate-700 px-4 py-1.5 rounded-full mr-2 mb-2">
                            <Text className="text-white text-xs font-bold capitalize">
                                {profile.role}
                            </Text>
                        </View>

                        {(profile.upgrade?.question_categories || []).map(
                            (category) => (
                                <View
                                    key={category}
                                    className="bg-green-900/40 border border-green-700 px-3 py-1.5 rounded-full mr-2 mb-2"
                                >
                                    <Text className="text-green-300 text-xs capitalize">
                                        {category.replaceAll("_", " ")}
                                    </Text>
                                </View>
                            )
                        )}
                    </View>
                </View>

                {/* Counts */}
                <View className="flex-row justify-around mt-5 py-3 border-y border-slate-700">
                    <CountItem
                        label="Following"
                        value={profile.following_count ?? 0}
                    />
                    <CountItem
                        label="Followers"
                        value={profile.followers_count ?? 0}
                    />
                    <CountItem
                        label="Friends"
                        value={profile.friends_count ?? 0}
                    />
                </View>

                {/* Contact details */}
                <View className="mt-4">
                    {visibility.email && profile.email ? (
                        <View className="flex-row items-center mb-3">
                            <Ionicons
                                name="mail-outline"
                                size={18}
                                color="#22d3ee"
                            />
                            <Text className="text-slate-200 ml-3 flex-1">
                                {profile.email}
                            </Text>
                        </View>
                    ) : null}

                    {visibility.phone && profile.phone ? (
                        <View className="flex-row items-center">
                            <Ionicons
                                name="call-outline"
                                size={18}
                                color="#4ade80"
                            />
                            <Text className="text-slate-200 ml-3">
                                {profile.phone}
                            </Text>
                        </View>
                    ) : null}
                </View>

                {/* Profile actions */}
                <View className="flex-row flex-wrap mt-5">
                    {profile.upgrade?.status === "approved" &&
                        profile.upgrade?.profile_type === "marketer" && (
                            <ActionButton
                                title="Message"
                                icon="chatbubble-outline"
                                color="bg-green-700"
                                loading={loadingMessageId === targetUserId}
                                onPress={openMarketerChat}
                            />
                        )}

                    {profile.upgrade?.status === "approved" &&
                        profile.upgrade?.profile_type === "question_page" && (
                            <ActionButton
                                title="Ask a Question"
                                icon="help-circle-outline"
                                color="bg-green-700"
                                onPress={() => setShowAskQuestionModal(true)}
                            />
                        )}

                    {!isMarketer && showStudentFriend() && (
                        <StudentAdded
                            togglePopup={togglePopup}
                            setMessages={setMessages}
                            setActiveChat={setActiveChat}
                        />
                    )}

                    {!isMarketer && showAdminFriend() && (
                        <AdminAdded
                            togglePopup={togglePopup}
                            setMessages={setMessages}
                            setActiveChat={setActiveChat}
                        />
                    )}

                    {showFollowButton && (
                        <ActionButton
                            title="Follow"
                            icon="person-add-outline"
                            color="bg-blue-700"
                            loading={followLoadingId === targetUserId}
                            onPress={() => handleFollow(targetUserId)}
                        />
                    )}

                    {!sameUser && isFollowingProfile && (
                        <ActionButton
                            title="Unfollow"
                            icon="person-remove-outline"
                            color="bg-red-700"
                            loading={unfollowLoading}
                            onPress={handleUnfollow}
                        />
                    )}
                </View>

                {/* Approved upgrade details */}
                {profile.upgrade?.status === "approved" && (
                    <View className="mt-5">
                        {profile.upgrade?.subscription_url ? (
                            <View className="bg-slate-800 rounded-2xl p-3 mb-4">
                                <Text className="text-green-400 font-bold mb-2">
                                    Author Profile Link
                                </Text>

                                <Text className="text-blue-300 text-sm mb-3">
                                    {profile.upgrade.subscription_url}
                                </Text>

                                <Pressable
                                    onPress={copyProfileLink}
                                    className="bg-green-700 rounded-xl py-2.5 px-4 self-start flex-row items-center"
                                >
                                    <Ionicons
                                        name="copy-outline"
                                        size={16}
                                        color="white"
                                    />
                                    <Text className="text-white font-semibold ml-2">
                                        Copy link
                                    </Text>
                                </Pressable>
                            </View>
                        ) : null}

                        {profile.upgrade?.profile_type === "marketer" && (
                            <View className="bg-slate-800 rounded-2xl p-3">
                                <View className="flex-row items-center justify-between">
                                    <View className="flex-row items-center">
                                        <MaterialCommunityIcons
                                            name="check-decagram"
                                            size={20}
                                            color="#4ade80"
                                        />
                                        <Text className="text-green-400 font-semibold ml-2">
                                            Open for Business
                                        </Text>
                                    </View>

                                    {profile.upgrade.business_description ? (
                                        <Pressable
                                            onPress={() =>
                                                setShowBusinessDescription(
                                                    (previous) => !previous
                                                )
                                            }
                                            className="p-2"
                                        >
                                            <Ionicons
                                                name={
                                                    showBusinessDescription
                                                        ? "chevron-up"
                                                        : "chevron-down"
                                                }
                                                size={20}
                                                color="#d1d5db"
                                            />
                                        </Pressable>
                                    ) : null}
                                </View>

                                {showBusinessDescription &&
                                profile.upgrade.business_description ? (
                                    <Text className="text-slate-200 text-sm leading-6 mt-3">
                                        {profile.upgrade.business_description}
                                    </Text>
                                ) : null}
                            </View>
                        )}
                    </View>
                )}
            </View>
        </View>
    );

    // --------------------------------------------------
    // Admin and student profile tabs
    // --------------------------------------------------

    const renderProfileTabs = () => {
        const isAdmin = profile.role === "admin";
        const isStudent = profile.role === "student";

        if (!isAdmin && !isStudent) return null;

        const tabs = [
            { id: 1, title: "All Posts" },
            { id: 2, title: "Video" },
            { id: 3, title: "Photo" },
        ];

        if (isAdmin && profile.admin_choice === "arabic_teacher") {
            tabs.push({ id: 4, title: "Teacher Profile" });
        }

        if (isAdmin && profile.admin_choice === "create_free_content") {
            tabs.push({ id: 5, title: "Student Performance" });
        }

        if (isStudent) {
            tabs.push({ id: 4, title: "Student Performance" });
        }

        return (
            <View className="mt-6">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="border-b-2 border-blue-300"
                    contentContainerClassName="pb-3 px-2"
                >
                    {tabs.map((tab) => (
                        <Pressable
                            key={tab.id}
                            onPress={() => setVisibleProfile(tab.id)}
                            className={`px-5 py-3 rounded-xl mr-2 ${
                                visibleProfile === tab.id
                                    ? "bg-blue-700"
                                    : "bg-slate-800"
                            }`}
                        >
                            <Text className="text-white text-sm font-semibold">
                                {tab.title}
                            </Text>
                        </Pressable>
                    ))}
                </ScrollView>

                <View className="mt-4">
                    {visibleProfile === 1 &&
                        (isAdmin ? (
                            <MyPostsIdAdmin
                                chats={chats}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                                postComments={postComments}
                                setPostComments={setPostComments}
                                loading={loading}
                                setLoading={setLoading}
                                showUsersPopup={showUsersPopup}
                                setShowUsersPopup={setShowUsersPopup}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                emojiList={emojiList}
                                setEmojiList={setEmojiList}
                                editContent={editContent}
                                setEditContent={setEditContent}
                                showDeleteModal={showDeleteModal}
                                setShowDeleteModal={setShowDeleteModal}
                                showEditModal={showEditModal}
                                setShowEditModal={setShowEditModal}
                                selectedPost={selectedPost}
                                setSelectedPost={setSelectedPost}
                            />
                        ) : (
                            <MyPostsIdStudent
                                chats={chats}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                                postComments={postComments}
                                setPostComments={setPostComments}
                                loading={loading}
                                setLoading={setLoading}
                                showUsersPopup={showUsersPopup}
                                setShowUsersPopup={setShowUsersPopup}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                emojiList={emojiList}
                                setEmojiList={setEmojiList}
                                editContent={editContent}
                                setEditContent={setEditContent}
                                showDeleteModal={showDeleteModal}
                                setShowDeleteModal={setShowDeleteModal}
                                showEditModal={showEditModal}
                                setShowEditModal={setShowEditModal}
                                selectedPost={selectedPost}
                                setSelectedPost={setSelectedPost}
                            />
                        ))}

                    {visibleProfile === 2 &&
                        (isAdmin ? (
                            <MyVideosIdAdmin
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
                                postComments={postComments}
                                setPostComments={setPostComments}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                loading={loading}
                                user={user}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                            />
                        ) : (
                            <MyVideosIdStudent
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
                                postComments={postComments}
                                setPostComments={setPostComments}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                loading={loading}
                                user={user}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                            />
                        ))}

                    {visibleProfile === 3 &&
                        (isAdmin ? (
                            <MyImagesIdAdmin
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
                                postComments={postComments}
                                setPostComments={setPostComments}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                loading={loading}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                user={user}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                            />
                        ) : (
                            <MyImagesIdStudent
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
                                postComments={postComments}
                                setPostComments={setPostComments}
                                showEmoji={showEmoji}
                                setShowEmoji={setShowEmoji}
                                newComment={newComment}
                                setNewComment={setNewComment}
                                loading={loading}
                                commentsByPost={commentsByPost}
                                setCommentsByPost={setCommentsByPost}
                                user={user}
                                image={image}
                                setImage={setImage}
                                video={video}
                                setVideo={setVideo}
                            />
                        ))}

                    {isAdmin && visibleProfile === 4 &&
                        profile.admin_choice === "arabic_teacher" && (
                            <GetMentorProfileId />
                        )}

                    {((isAdmin &&
                        visibleProfile === 5 &&
                        profile.admin_choice === "create_free_content") ||
                        (isStudent && visibleProfile === 4)) && (
                        <PerformanceId />
                    )}
                </View>
            </View>
        );
    };

    // --------------------------------------------------
    // Main screen
    // --------------------------------------------------

    return (
        <View className="flex-1 bg-slate-950">
            <ScrollView
                className="flex-1"
                contentContainerStyle={{ paddingBottom: 40 }}
                showsVerticalScrollIndicator={false}
            >
                <SidebarLeft
                    jobProfile={jobProfile}
                    setJobProfile={setJobProfile}
                    fetchJobProfile={fetchJobProfile}
                    handlePostCreated={handlePostCreated}
                    show={show}
                    setShow={setShow}
                    showAdvertisement={showAdvertisement}
                    setShowAdvertisement={setShowAdvertisement}
                    showJobCreate={showJobCreate}
                    setShowJobCreate={setShowJobCreate}
                />

                {renderProfileHeader()}

                <View className="mt-5">
                    <BioDataProfile
                        userId={profile.id}
                        handleToggleVisibility={handleToggleVisibility}
                        profile={profile}
                        visibility={visibility}
                    />
                </View>

                {profile.role === "student" && (
                    <StudentProfileFriend
                        togglePopup={togglePopup}
                        setActiveChat={setActiveChat}
                        setMessages={setMessages}
                    />
                )}

                {profile.role === "admin" && (
                    <AdminProfileFriend
                        handleMessageOpen={handleMessageOpen}
                    />
                )}

                <View className="px-2 mt-5">
                    {renderProfileTabs()}
                </View>

                {showAskQuestionModal && (
                    <AskQuestionModal
                        owner={profile}
                        categories={
                            profile.upgrade?.question_categories || []
                        }
                        onClose={() => setShowAskQuestionModal(false)}
                    />
                )}

                {selectedReel && selectedUser && (
                    <ReelViewerModal
                        chats={chats}
                        user={selectedUser.user}
                        reel={selectedReel}
                        reelIndex={selectedReelIndex}
                        totalReels={selectedUser.reels?.length || 0}
                        onClose={closeViewer}
                        onNext={nextReel}
                        onPrevious={previousReel}
                        showOptions={showOptions}
                        setShowOptions={setShowOptions}
                        message={message}
                        setMessage={setMessage}
                        sending={sending}
                        setSending={setSending}
                        reaction={reaction}
                        setReelUsers={setReelUsers}
                        setMyReels={setMyReels}
                        setReaction={setReaction}
                        currentUserIndex={selectedUserIndex}
                        reelUsers={reelUsers}
                        currentUser={user}
                        selectedReel={selectedReel}
                        mediaIndex={mediaIndex}
                        setMediaIndex={setMediaIndex}
                        progress={progress}
                        setProgress={setProgress}
                        nextReel={nextReel}
                        markReelViewed={markReelViewed}
                        open={open}
                        setOpen={setOpen}
                        showImagePicker={showImagePicker}
                        setShowImagePicker={setShowImagePicker}
                        messageOpenShare={messageOpenShare}
                        setMessageOpenShare={setMessageOpenShare}
                        openReport={openReport}
                        setOpenReport={setOpenReport}
                        shares={shares}
                        setShares={setShares}
                    />
                )}

                <SidebarRight />
            </ScrollView>
        </View>
    );
}

// --------------------------------------------------
// Reusable components
// --------------------------------------------------

function CountItem({ label, value }) {
    return (
        <View className="items-center flex-1">
            <Text className="text-white font-bold text-lg">
                {value}
            </Text>
            <Text className="text-slate-400 text-xs mt-1">
                {label}
            </Text>
        </View>
    );
}

function ActionButton({
    title,
    icon,
    color = "bg-blue-700",
    loading = false,
    onPress,
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={loading}
            className={`${color} rounded-xl px-3 py-3 mr-2 mb-2 flex-row items-center justify-center`}
        >
            {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
            ) : (
                <>
                    <Ionicons name={icon} size={17} color="#ffffff" />
                    <Text className="text-white font-semibold text-sm ml-2">
                        {title}
                    </Text>
                </>
            )}
        </Pressable>
    );
}

function ProfileLoader() {
    return (
        <ScrollView className="flex-1 bg-slate-950 px-3 pt-8">
            <View className="bg-slate-800 rounded-3xl overflow-hidden">
                <View className="h-32 bg-slate-700" />

                <View className="items-center -mt-12">
                    <View className="w-24 h-24 rounded-full bg-slate-600 border-4 border-slate-800" />
                </View>

                <View className="p-5 items-center">
                    <View className="w-48 h-6 rounded-lg bg-slate-700 mb-4" />
                    <View className="w-32 h-4 rounded-lg bg-slate-700 mb-5" />

                    <View className="flex-row justify-around w-full">
                        <View className="w-20 h-10 rounded-lg bg-slate-700" />
                        <View className="w-20 h-10 rounded-lg bg-slate-700" />
                        <View className="w-20 h-10 rounded-lg bg-slate-700" />
                    </View>

                    <View className="w-full h-12 rounded-xl bg-slate-700 mt-6" />
                    <View className="w-full h-12 rounded-xl bg-slate-700 mt-3" />
                    <View className="w-full h-12 rounded-xl bg-slate-700 mt-3" />
                </View>
            </View>

            <View className="h-48 bg-slate-800 rounded-3xl mt-5" />
            <View className="h-48 bg-slate-800 rounded-3xl mt-5" />
        </ScrollView>
    );
}
