
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Linking,
  Alert,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import {
  Mail,
  Phone,
  BadgeCheck,
  Copy,
  Check,
  ChevronRight,
} from "lucide-react-native";

import api from "../Api/axios";
import Performance from "./Performance";
import StudentProfileFriendDashboard from "./StudentProfileFriendDashboard";
import LogoutButton from "../Form/LogOut";
import MyPosts from "./mediaprofile/PostProfile";
import MyVideos from "./mediaprofile/VideoProfile";
import MyImages from "./mediaprofile/ImageProfile";
import BiodataDashboard from "./BioDataDashboard";
import ProfileUpgradeModal from "../components/ProfileUpgradeModal";
import { useAuth } from "../layout/AuthProvider";
import UpgradeBadge from "../components/UpgradeBadge";

export default function StudentProfilePage({
  togglePopup,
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
  chats,
  setMessages,
  setActiveChat,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
  showUpgradeModal,
  setShowUpgradeModal,
}) {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [editVisibility, setEditVisibility] = useState(false);
  const [visibility, setVisibility] = useState({});
  const [user, setUser] = useState(null);
  const [visibleProfile, setVisibleProfile] = useState(1);
  const [copied, setCopied] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [editContent, setEditContent] = useState("");

  const [badges, setBadges] = useState({
    total: 0,
    assignment: 0,
    exam: 0,
  });

  const { authUser, setAuthUser } = useAuth();

  // Fetch badges
  useEffect(() => {
    let mounted = true;

    api.get("/api/user/badges")
      .then((res) => {
        if (mounted) setBadges(res.data);
      })
      .catch(() => {
        if (mounted) {
          setBadges({ total: 0, assignment: 0, exam: 0 });
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Fetch logged-in user
  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      try {
        await api.get("/sanctum/csrf-cookie");

        const userRes = await api.get("/api/user-status", {
          withCredentials: true,
        });

        const currentUser =
          userRes.data.status === "logged_in"
            ? userRes.data.user
            : null;

        if (mounted) {
          setUser(currentUser);
        }
      } catch (error) {
        console.error("Unable to load user:", error);

        if (mounted) setUser(null);
      }
    };

    loadUser();

    return () => {
      mounted = false;
    };
  }, []);

  // Fetch profile
  const fetchProfile = async () => {
    setLoadingProfile(true);

    try {
      const res = await api.get("/api/profile");

      setProfile(res.data);

      setVisibility(
        res.data.visibility || {
          dob: false,
          location: false,
          email: false,
          gender: false,
          phone: false,
        }
      );
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleToggleVisibility = (field) => {
    setVisibility((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleVisibleProfile = (id) => {
    setVisibleProfile(id);
  };

  // Copy author profile link
  const handleCopyLink = async () => {
    const url = profile?.upgrade?.subscription_url;

    if (!url) return;

    try {
      await Clipboard.setStringAsync(url);

      setCopied(true);
      Alert.alert("Success", "Link copied successfully.");

      setTimeout(() => {
        setCopied(false);
      }, 5000);
    } catch (error) {
      Alert.alert("Error", "Unable to copy link.");
    }
  };

  const openAuthorLink = async () => {
    const url = profile?.upgrade?.subscription_url;

    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch (error) {
      Alert.alert("Error", "Unable to open this link.");
    }
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const avatarColors = [
    "#F87171",
    "#60A5FA",
    "#4ADE80",
    "#C084FC",
    "#F472B6",
    "#FACC15",
    "#FB923C",
    "#818CF8",
    "#2DD4BF",
    "#22D3EE",
    "#34D399",
    "#A3E635",
    "#FBBF24",
    "#FB7185",
    "#E879F9",
    "#A78BFA",
    "#38BDF8",
    "#94A3B8",
    "#9CA3AF",
    "#A1A1AA",
  ];

  const getColor = (name = "") => {
    const index = name.charCodeAt(0) % avatarColors.length;
    return avatarColors[index];
  };

  if (loadingProfile) {
    return <Loader />;
  }

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center p-6">
        <Text className="text-gray-500 text-base">
          Profile not found
        </Text>
      </View>
    );
  }

  const ProfileTab = ({ id, title }) => (
    <Pressable
      onPress={() => handleVisibleProfile(id)}
      className={`px-5 py-3 rounded-lg mr-2 ${
        visibleProfile === id
          ? "bg-blue-600"
          : "bg-gray-800"
      }`}
    >
      <Text className="text-white text-sm font-semibold">
        {title}
      </Text>
    </Pressable>
  );

  return (
    <View className="flex-1">
      {/* HEADER */}
      <View className="flex-row items-center justify-end mb-4 px-3">
        <View className="flex-row items-center gap-2">
          <View>
            <Text className="text-gray-800 font-bold text-sm">
              Assalamu Alaykum
            </Text>

            <Text className="text-gray-600 text-xs capitalize">
              {profile.role || ""}
            </Text>

            <Text className="text-gray-800 text-xs font-semibold">
              {profile.first_name || "No user"}
            </Text>
          </View>

          <LogoutButton />
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        {/* PROFILE CARD */}
        <View className="mx-3 rounded-3xl overflow-hidden bg-slate-900 border border-white/10">
          {/* COVER */}
          <View className="h-32 bg-cyan-600" />

          <View className="px-4 pb-6">
            {/* AVATAR */}
            <View className="items-center -mt-14">
              <View
                style={{ backgroundColor: getColor(profile.first_name || "") }}
                className="w-28 h-28 rounded-full border-4 border-slate-900 items-center justify-center"
              >
                <Text className="text-white text-5xl font-bold">
                  {getInitial(profile.first_name)}
                </Text>
              </View>
            </View>

            {/* NAME */}
            <View className="items-center mt-3">
              <View className="flex-row flex-wrap items-center justify-center gap-2">
                <Text className="text-white text-2xl font-bold text-center">
                  {profile.first_name} {profile.last_name}
                </Text>

                <UpgradeBadge
                  upgrade={profile.upgrade}
                  size={25}
                />
              </View>

              {/* PROFILE ID */}
              <View className="bg-white/20 border border-white/10 rounded-xl px-4 py-2 mt-3">
                <Text className="text-white text-xs font-bold capitalize">
                  {profile.role} ID: #{profile.id}
                </Text>
              </View>

              {/* UPGRADE BUTTON */}
              {profile.upgrade?.status !== "approved" && (
                <Pressable
                  onPress={() => setShowUpgradeModal(true)}
                  className="flex-row items-center bg-green-600 rounded-xl px-4 py-2 mt-3"
                >
                  <BadgeCheck size={19} color="#FFFFFF" />
                  <Text className="text-white font-semibold text-sm ml-2">
                    Upgrade Profile
                  </Text>
                </Pressable>
              )}
            </View>

            {/* FOLLOW COUNTS */}
            <View className="flex-row justify-center flex-wrap gap-5 mt-5">
              <View className="items-center">
                <Text className="text-gray-300 text-xs">
                  Following
                </Text>
                <Text className="text-white font-bold">
                  {profile.following_count ?? 0}
                </Text>
              </View>

              <View className="items-center">
                <Text className="text-gray-300 text-xs">
                  Followers
                </Text>
                <Text className="text-white font-bold">
                  {profile.followers_count ?? 0}
                </Text>
              </View>

              <View className="items-center">
                <Text className="text-gray-300 text-xs">
                  Friends
                </Text>
                <Text className="text-white font-bold">
                  {profile.friends_count ?? 0}
                </Text>
              </View>
            </View>

            {/* CONTACT INFORMATION */}
            <View className="mt-5 gap-3">
              {visibility.email && profile.email && (
                <View className="flex-row items-center bg-white/10 rounded-xl p-3">
                  <Mail size={18} color="#22D3EE" />
                  <Text className="text-gray-200 text-sm ml-3 flex-1">
                    {profile.email}
                  </Text>
                </View>
              )}

              {visibility.phone && profile.phone && (
                <View className="flex-row items-center bg-white/10 rounded-xl p-3">
                  <Phone size={18} color="#4ADE80" />
                  <Text className="text-gray-200 text-sm ml-3">
                    {profile.phone}
                  </Text>
                </View>
              )}
            </View>

            {/* APPROVED UPGRADE DETAILS */}
            {profile.upgrade?.status === "approved" && (
              <View className="mt-5">
                {/* AUTHOR PROFILE LINK */}
                {profile.upgrade?.subscription_url && (
                  <View className="bg-white/10 rounded-xl p-3">
                    <Text className="text-green-400 font-bold text-sm mb-2">
                      Author Profile Link
                    </Text>

                    <Pressable
                      onPress={openAuthorLink}
                      className="flex-row items-center"
                    >
                      <Text className="text-blue-300 text-xs flex-1">
                        {profile.upgrade.subscription_url}
                      </Text>

                      <ChevronRight size={18} color="#93C5FD" />
                    </Pressable>

                    <Pressable
                      onPress={handleCopyLink}
                      className={`flex-row items-center justify-center rounded-lg p-3 mt-3 ${
                        copied ? "bg-green-600" : "bg-gray-800"
                      }`}
                    >
                      {copied ? (
                        <Check size={16} color="#FFFFFF" />
                      ) : (
                        <Copy size={16} color="#FFFFFF" />
                      )}

                      <Text className="text-white text-sm font-semibold ml-2">
                        {copied ? "Copied" : "Copy Profile Link"}
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* MARKETER */}
                {profile.upgrade.profile_type === "marketer" && (
                  <View className="mt-4">
                    <View className="flex-row items-center mb-2">
                      <BadgeCheck size={18} color="#4ADE80" />
                      <Text className="text-green-400 font-semibold ml-2">
                        Open for Business
                      </Text>
                    </View>

                    {profile.upgrade.business_description && (
                      <Text className="text-gray-200 text-sm leading-6 bg-white/10 rounded-xl p-4">
                        {profile.upgrade.business_description}
                      </Text>
                    )}
                  </View>
                )}

                {/* QUESTION PAGE */}
                {profile.upgrade.profile_type === "question_page" && (
                  <View className="mt-4">
                    <View className="flex-row items-center">
                      <BadgeCheck size={18} color="#4ADE80" />
                      <Text className="text-green-400 font-semibold ml-2">
                        Question & Answer Page
                      </Text>
                    </View>

                    <View className="flex-row flex-wrap gap-2 mt-3">
                      {(profile.upgrade.question_categories || []).map(
                        (category) => (
                          <View
                            key={category}
                            className="bg-green-500/20 border border-green-500/30 rounded-full px-3 py-2"
                          >
                            <Text className="text-green-300 text-xs capitalize">
                              {category.replace(/_/g, " ")}
                            </Text>
                          </View>
                        )
                      )}
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* BADGES */}
            <View className="mt-5 items-center">
              <Text className="text-white text-lg font-bold">
                🏅 {badges.total} Badges
              </Text>
            </View>
          </View>
        </View>

        {/* BIODATA */}
        <View className="mt-4">
          <BiodataDashboard
            profile={profile}
            visibility={visibility}
            handleToggleVisibility={handleToggleVisibility}
            editVisibility={editVisibility}
          />
        </View>

        {/* FRIEND DASHBOARD */}
        <View className="mt-4">
          <StudentProfileFriendDashboard
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        </View>

        {/* PROFILE CONTENT TABS */}
        <View className="mt-6">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: 12,
              paddingBottom: 12,
            }}
          >
            <ProfileTab id={1} title="All Post" />
            <ProfileTab id={2} title="Video" />
            <ProfileTab id={3} title="Photo" />
            <ProfileTab id={4} title="Student Performance" />
          </ScrollView>

          <View className="px-2">
            {visibleProfile === 1 && (
              <MyPosts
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
                showEditModal={false}
                setShowEditModal={() => {}}
                selectedPost={selectedPost}
                setSelectedPost={setSelectedPost}
              />
            )}

            {visibleProfile === 2 && (
              <MyVideos
                chats={chats}
                editContent={editContent}
                setEditContent={setEditContent}
                showDeleteModal={showDeleteModal}
                setShowDeleteModal={setShowDeleteModal}
                showEditModal={false}
                setShowEditModal={() => {}}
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
            )}

            {visibleProfile === 3 && (
              <MyImages
                chats={chats}
                editContent={editContent}
                setEditContent={setEditContent}
                showDeleteModal={showDeleteModal}
                setShowDeleteModal={setShowDeleteModal}
                showEditModal={false}
                setShowEditModal={() => {}}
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
            )}

            {visibleProfile === 4 && (
              <Performance badges={badges} />
            )}
          </View>
        </View>
      </ScrollView>

      {/* PROFILE UPGRADE MODAL */}
      {showUpgradeModal && (
        <ProfileUpgradeModal
          onClose={() => setShowUpgradeModal(false)}
          currentUser={authUser}
          onUpgradeSaved={(updatedUser) => {
            setAuthUser((prev) => ({
              ...prev,
              ...updatedUser,
              upgrade: updatedUser.upgrade,
            }));

            setProfile((prev) => ({
              ...prev,
              ...updatedUser,
              upgrade: updatedUser.upgrade,
            }));
          }}
        />
      )}
    </View>
  );
}

// LOADING COMPONENT
function Loader() {
  return (
    <ScrollView className="flex-1 bg-gray-800 p-4">
      <View className="items-end mb-5">
        <View className="w-32 h-5 bg-gray-600 rounded" />
      </View>

      <View className="bg-gray-700 rounded-3xl overflow-hidden">
        <View className="h-32 bg-gray-600" />

        <View className="p-5">
          <View className="items-center -mt-14">
            <View className="w-28 h-28 rounded-full bg-gray-500 border-4 border-gray-700" />
          </View>

          <View className="items-center mt-5 gap-3">
            <View className="h-6 w-48 bg-gray-500 rounded" />
            <View className="h-4 w-32 bg-gray-500 rounded" />
            <View className="h-8 w-36 bg-gray-500 rounded-xl" />
          </View>

          <View className="mt-6 gap-3">
            <View className="h-12 bg-gray-600 rounded-xl" />
            <View className="h-12 bg-gray-600 rounded-xl" />
          </View>
        </View>
      </View>

      <View className="mt-5 bg-gray-700 rounded-3xl p-5 gap-4">
        <View className="h-5 w-40 bg-gray-500 rounded" />
        <View className="h-4 w-full bg-gray-500 rounded" />
        <View className="h-4 w-3/4 bg-gray-500 rounded" />
      </View>
    </ScrollView>
  );
}
