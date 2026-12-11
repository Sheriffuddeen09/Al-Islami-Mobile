
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { Mail, Phone, BadgeCheck, Copy, Check } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";

import api from "../Api/axios";
import LogoutButton from "../Form/LogOut";
import Performance from "./Performance";
import GetMentorProfile from "./GetMentorProfile";
import AdminProfileFriendDashboard from "./AdminProfileFriendDashboard";
import MyPosts from "./mediaprofile/PostProfile";
import MyVideos from "./mediaprofile/VideoProfile";
import MyImages from "./mediaprofile/ImageProfile";
import BiodataDashboard from "./BioDataDashboard";
import TeacherOnboarding from "../Form/TeacherOnboarding";
import Notification from "../notification/Notification";
import ProfileUpgradeModal from "../components/ProfileUpgradeModal";
import { useAuth } from "../layout/AuthProvider";
import UpgradeBadge from "../components/UpgradeBadge";

export default function ProfilePage({
  teachers,
  chats,
  setTeachers,
  handleEdit,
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
  onProfileCompleted,
  setMessages,
  setActiveChat,
  user,
  setUser,
  badges,
  setBadges,
  commentsByPost,
  setCommentsByPost,
  video,
  setVideo,
  showUpgradeModal,
  setShowUpgradeModal,
  navigation,
  protectedScreen = false,
}) {
  const [profile, setProfile] = useState(null);
  const [editVisibility, setEditVisibility] = useState(false);
  const [visibility, setVisibility] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [editContent, setEditContent] = useState("");

  const [teacherFillForm, setTeacherFillForm] = useState(false);
  const [notification, setNotification] = useState({
    message: "",
    type: "",
  });

  const [copied, setCopied] = useState(false);
  const [visibleProfile, setVisibleProfile] = useState(1);

  const { authUser, setAuthUser } = useAuth();

  const showMessage = (message, type = "info") => {
    if (type === "error") {
      Alert.alert("Error", message);
    } else if (type === "success") {
      Alert.alert("Success", message);
    } else {
      Alert.alert("Notice", message);
    }
  };

  // Fetch badges
  useEffect(() => {
    let mounted = true;

    const fetchBadges = async () => {
      try {
        const res = await api.get("/api/user/badges");

        if (mounted) {
          setBadges?.(res.data);
        }
      } catch (error) {
        if (mounted) {
          setBadges?.({
            total: 0,
            assignment: 0,
            exam: 0,
          });
        }
      }
    };

    fetchBadges();

    return () => {
      mounted = false;
    };
  }, [setBadges]);

  // Fetch user status and notifications
  const loadData = useCallback(async () => {
    try {
      await api.get("/sanctum/csrf-cookie");

      const [userRes, notifRes] = await Promise.all([
        api.get("/api/user-status", {
          withCredentials: true,
        }),
        api.get("/api/dashboard/notifications", {
          withCredentials: true,
        }),
      ]);

      const currentUser =
        userRes.data.status === "logged_in"
          ? userRes.data.user
          : null;

      setUser?.(currentUser);

      setNotifications(
        notifRes.data.notifications || []
      );

      if (!currentUser && protectedScreen) {
        navigation?.reset?.({
          index: 0,
          routes: [{ name: "Login" }],
        });
      }
    } catch (error) {
      console.error("Profile dashboard error:", error);
      setUser?.(null);
      setNotifications([]);
    }
  }, [navigation, protectedScreen, setUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh logged-in user
  useEffect(() => {
    let mounted = true;

    const refreshUser = async () => {
      try {
        const userRes = await api.get("/api/user-status", {
          withCredentials: true,
        });

        if (mounted) {
          setUser?.(userRes.data.user || null);
        }
      } catch (error) {
        console.error("Refresh user error:", error);
      }
    };

    refreshUser();

    return () => {
      mounted = false;
    };
  }, [setUser]);

  // Fetch profile
  const fetchProfile = useCallback(async () => {
    setProfileLoading(true);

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
      console.error("Fetch profile error:", error);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleToggleVisibility = (field) => {
    setVisibility((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleVisibleProfile = (id) => {
    setVisibleProfile(id);
  };

  const handleNotificationAction = (actionUrl) => {
    if (!actionUrl) return;

    // Convert backend API URL to the corresponding app route.
    const frontendRoute = actionUrl.replace(
      "http://127.0.0.1:8000/api",
      ""
    );

    navigation?.navigate?.(frontendRoute);
  };

  const copyAuthorLink = async () => {
    const link = profile?.upgrade?.subscription_url;

    if (!link) return;

    try {
      await Clipboard.setStringAsync(link);
      setCopied(true);
      showMessage("Link copied successfully.", "success");

      setTimeout(() => {
        setCopied(false);
      }, 5000);
    } catch (error) {
      showMessage("Unable to copy link.", "error");
    }
  };

  const openAuthorLink = async () => {
    const link = profile?.upgrade?.subscription_url;

    if (!link) return;

    try {
      await Linking.openURL(link);
    } catch (error) {
      showMessage("Unable to open this link.", "error");
    }
  };

  const saveUpgrade = (updatedUser) => {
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
  };

  if (profileLoading) {
    return <ProfileLoader />;
  }

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-950 p-6">
        <Text className="text-base text-gray-300">
          Profile not found.
        </Text>

        <Pressable
          onPress={fetchProfile}
          className="mt-4 rounded-xl bg-blue-600 px-5 py-3"
        >
          <Text className="font-semibold text-white">
            Try Again
          </Text>
        </Pressable>
      </View>
    );
  }

  const upgrade = profile.upgrade;

  return (
    <ScrollView
      className="flex-1 bg-gray-950"
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* DASHBOARD HEADER */}
      <View className="px-4 pt-4">
        <View className="mb-5 flex-row items-center justify-end">
          <View className="mr-3 flex-1 flex-row flex-wrap items-center justify-end">
            <Text className="text-sm font-bold text-white">
              Assalamu Alaykum
            </Text>

            <Text className="ml-2 text-xs font-semibold capitalize text-gray-300">
              {user?.role || ""}
            </Text>

            <Text className="ml-2 text-xs font-semibold text-white">
              {user?.first_name || "No user"}
            </Text>
          </View>

          <LogoutButton />
        </View>

        {/* TEACHER PROFILE REMINDER */}
        {user?.admin_choice === "arabic_teacher" &&
          !user?.teacher_profile_completed && (
            <View className="mb-5 rounded-xl border border-red-400 bg-red-950 p-4">
              <Text className="font-bold text-red-300">
                You must complete your Teacher Profile!
              </Text>

              <Text className="mt-1 text-sm text-red-200">
                Students cannot find you until the profile is finished.
              </Text>

              <Pressable
                onPress={() => setTeacherFillForm(true)}
                className="mt-3 self-start rounded-lg bg-red-600 px-4 py-3"
              >
                <Text className="font-semibold text-white">
                  Complete Profile
                </Text>
              </Pressable>
            </View>
          )}

        {/* NOTIFICATIONS */}
        <View className="mb-5">
          {isLoading ? (
            [1, 2, 3].map((item) => (
              <View
                key={item}
                className="mb-3 h-16 rounded-xl bg-gray-800"
              />
            ))
          ) : (
            notifications.map((item, index) => (
              <View
                key={item.id || index}
                className="mb-3 rounded-xl border border-red-200/20 bg-red-950 p-4"
              >
                <Text className="text-sm font-medium text-red-200">
                  {item.message}
                </Text>

                {!!item.action_url && (
                  <Pressable
                    onPress={() =>
                      handleNotificationAction(item.action_url)
                    }
                    className="mt-3 self-start rounded-lg bg-red-600 px-4 py-3"
                  >
                    <Text className="text-sm font-bold text-white">
                      Select Choice
                    </Text>
                  </Pressable>
                )}
              </View>
            ))
          )}
        </View>
      </View>

      {/* PROFILE CARD */}
      <View className="mx-4 mb-5 overflow-hidden rounded-3xl border border-white/10 bg-gray-900">
        {/* COVER */}
        <View className="h-32 bg-cyan-700" />

        <View className="px-4 pb-6">
          {/* AVATAR */}
          <View className="-mt-14 self-center">
            <View className="h-28 w-28 items-center justify-center rounded-full border-4 border-gray-900 bg-blue-600">
              <Text className="text-5xl font-bold text-white">
                {profile.first_name
                  ? profile.first_name.charAt(0).toUpperCase()
                  : "?"}
              </Text>
            </View>
          </View>

          {/* NAME */}
          <View className="mt-3 items-center">
            <View className="flex-row flex-wrap items-center justify-center">
              <Text className="text-center text-2xl font-bold text-white">
                {profile.first_name} {profile.last_name}
              </Text>

              <View className="ml-2">
                <UpgradeBadge
                  upgrade={upgrade}
                  size={25}
                />
              </View>
            </View>

            {/* PROFILE ID */}
            <Text className="mt-3 rounded-xl border border-white/10 bg-gray-700 px-4 py-2 text-xs font-bold capitalize text-white">
              {profile.role} ID: #{profile.id}
            </Text>

            {/* UPGRADE BUTTON */}
            {upgrade?.status !== "approved" && (
              <Pressable
                onPress={() => setShowUpgradeModal(true)}
                className="mt-3 flex-row items-center rounded-xl bg-green-600 px-4 py-3"
              >
                <BadgeCheck size={19} color="#ffffff" />

                <Text className="ml-2 text-sm font-semibold text-white">
                  Upgrade Profile
                </Text>
              </Pressable>
            )}
          </View>

          {/* FOLLOWER COUNTS */}
          <View className="mt-5 flex-row flex-wrap justify-center">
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

          {/* CONTACT INFORMATION */}
          <View className="mt-5">
            {visibility.email && (
              <View className="mb-3 flex-row items-center rounded-xl border border-white/10 bg-gray-800 p-3">
                <Mail size={18} color="#22d3ee" />

                <Text className="ml-3 flex-1 text-sm text-gray-200">
                  {profile.email}
                </Text>
              </View>
            )}

            {visibility.phone && (
              <View className="flex-row items-center rounded-xl border border-white/10 bg-gray-800 p-3">
                <Phone size={18} color="#4ade80" />

                <Text className="ml-3 flex-1 text-sm text-gray-200">
                  {profile.phone}
                </Text>
              </View>
            )}
          </View>

          {/* APPROVED UPGRADE DETAILS */}
          {upgrade?.status === "approved" && (
            <View className="mt-5">
              {/* AUTHOR LINK */}
              {!!upgrade.subscription_url && (
                <View className="mb-4 rounded-xl border border-white/10 bg-gray-800 p-3">
                  <Text className="mb-2 font-bold text-green-400">
                    Author Profile Link
                  </Text>

                  <Pressable onPress={openAuthorLink}>
                    <Text className="text-sm text-blue-400">
                      {upgrade.subscription_url}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={copyAuthorLink}
                    className={`mt-3 flex-row items-center self-start rounded-lg px-4 py-3 ${
                      copied ? "bg-green-600" : "bg-gray-950"
                    }`}
                  >
                    {copied ? (
                      <Check size={16} color="#ffffff" />
                    ) : (
                      <Copy size={16} color="#ffffff" />
                    )}

                    <Text className="ml-2 text-sm font-semibold text-white">
                      {copied ? "Copied" : "Copy Link"}
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* MARKETER */}
              {upgrade.profile_type === "marketer" && (
                <View>
                  <View className="mb-3 flex-row items-center">
                    <BadgeCheck size={18} color="#4ade80" />

                    <Text className="ml-2 font-semibold text-green-400">
                      Open for Business
                    </Text>
                  </View>

                  {!!upgrade.business_description && (
                    <View className="rounded-xl border border-white/10 bg-gray-800 p-4">
                      <Text className="text-sm leading-6 text-gray-200">
                        {upgrade.business_description}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* QUESTION PAGE */}
              {upgrade.profile_type === "question_page" && (
                <View className="mt-2">
                  <View className="mb-3 flex-row items-center">
                    <BadgeCheck size={18} color="#4ade80" />

                    <Text className="ml-2 font-semibold text-green-400">
                      Question & Answer Page
                    </Text>
                  </View>

                  <View className="flex-row flex-wrap">
                    {(upgrade.question_categories || []).map(
                      (category) => (
                        <View
                          key={category}
                          className="mb-2 mr-2 rounded-full border border-green-500/30 bg-green-500/10 px-3 py-2"
                        >
                          <Text className="text-xs capitalize text-green-300">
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

          {/* BADGE COUNT */}
          <View className="mt-5 items-center rounded-xl bg-gray-800 p-4">
            <Text className="text-lg font-bold text-white">
              🏅 {badges?.total ?? 0} Badges
            </Text>
          </View>
        </View>
      </View>

      {/* BIODATA */}
      <View className="mx-4 mb-5">
        <BiodataDashboard
          profile={profile}
          visibility={visibility}
          handleToggleVisibility={handleToggleVisibility}
          editVisibility={editVisibility}
        />
      </View>

      {/* FRIENDS */}
      <View className="mb-5">
        <AdminProfileFriendDashboard
          togglePopup={togglePopup}
          setMessages={setMessages}
          setActiveChat={setActiveChat}
        />
      </View>

      {/* PROFILE CONTENT TABS */}
      <View className="mb-4">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <ProfileTab
            title="All Post"
            active={visibleProfile === 1}
            onPress={() => handleVisibleProfile(1)}
          />

          <ProfileTab
            title="Video"
            active={visibleProfile === 2}
            onPress={() => handleVisibleProfile(2)}
          />

          <ProfileTab
            title="Photo"
            active={visibleProfile === 3}
            onPress={() => handleVisibleProfile(3)}
          />

          {user?.admin_choice === "arabic_teacher" &&
            user?.teacher_profile_completed && (
              <ProfileTab
                title="Student Performance"
                active={visibleProfile === 4}
                onPress={() => handleVisibleProfile(4)}
              />
            )}

          {user?.admin_choice === "create_free_content" &&
            user?.teacher_profile_completed && (
              <ProfileTab
                title="Student Performance"
                active={visibleProfile === 5}
                onPress={() => handleVisibleProfile(5)}
              />
            )}
        </ScrollView>
      </View>

      {/* POSTS */}
      {visibleProfile === 1 && (
        <View className="px-3">
          <MyPosts
            chats={chats}
            image={image}
            setImage={setImage}
            video={video}
            setVideo={setVideo}
            postComments={postComments}
            setPostComments={setPostComments}
            loading={loading}
            commentsByPost={commentsByPost}
            setCommentsByPost={setCommentsByPost}
            setLoading={setLoading}
            showUsersPopup={showUsersPopup}
            setShowUsersPopup={setShowUsersPopup}
            newComment={newComment}
            setNewComment={setNewComment}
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
        </View>
      )}

      {/* VIDEOS */}
      {visibleProfile === 2 && (
        <View className="px-3">
          <MyVideos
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
        </View>
      )}

      {/* IMAGES */}
      {visibleProfile === 3 && (
        <View className="px-3">
          <MyImages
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
        </View>
      )}

      {/* MENTOR PROFILE */}
      {visibleProfile === 4 && (
        <View className="px-3">
          <GetMentorProfile
            teachers={teachers}
            setTeachers={setTeachers}
            handleEdit={handleEdit}
          />
        </View>
      )}

      {/* PERFORMANCE */}
      {visibleProfile === 5 && (
        <View className="px-3">
          <Performance badges={badges} />
        </View>
      )}

      {/* TEACHER ONBOARDING */}
      <Modal
        visible={teacherFillForm}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setTeacherFillForm(false)}
      >
        <View className="flex-1 bg-gray-950">
          <TeacherOnboarding
            onProfileCompleted={onProfileCompleted}
            setNotification={setNotification}
            onClose={() => setTeacherFillForm(false)}
          />
        </View>
      </Modal>

      {/* NOTIFICATION MODAL */}
      {!!notification.message && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() =>
            setNotification({
              message: "",
              type: "",
            })
          }
        />
      )}

      {/* UPGRADE MODAL */}
      <Modal
        visible={!!showUpgradeModal}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowUpgradeModal(false)}
      >
        <View className="flex-1 bg-gray-950">
          <ProfileUpgradeModal
            onClose={() => setShowUpgradeModal(false)}
            currentUser={authUser}
            onUpgradeSaved={saveUpgrade}
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

// ------------------------------------
// SMALL REUSABLE COMPONENTS
// ------------------------------------

function CountItem({ label, value }) {
  return (
    <View className="mx-2 mb-2 flex-row items-center">
      <Text className="text-sm text-gray-300">
        {label}:
      </Text>

      <Text className="ml-1 font-bold text-white">
        {value}
      </Text>
    </View>
  );
}

function ProfileTab({ title, active, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      className={`mr-2 rounded-lg px-5 py-3 ${
        active ? "bg-blue-600" : "bg-gray-800"
      }`}
    >
      <Text className="whitespace-nowrap text-sm font-semibold text-white">
        {title}
      </Text>
    </Pressable>
  );
}

function ProfileLoader() {
  return (
    <ScrollView className="flex-1 bg-gray-950 p-4">
      <View className="mb-5 h-10 rounded-lg bg-gray-800" />

      <View className="overflow-hidden rounded-3xl bg-gray-900">
        <View className="h-32 bg-gray-800" />

        <View className="items-center px-5 pb-6">
          <View className="-mt-12 h-24 w-24 rounded-full border-4 border-gray-900 bg-gray-700" />

          <View className="mt-5 h-6 w-48 rounded-lg bg-gray-800" />

          <View className="mt-4 h-5 w-36 rounded-lg bg-gray-800" />

          <View className="mt-5 h-10 w-40 rounded-lg bg-gray-800" />

          <View className="mt-5 h-16 w-full rounded-xl bg-gray-800" />
        </View>
      </View>

      <View className="mt-5 rounded-2xl bg-gray-900 p-5">
        <View className="mb-5 h-6 w-40 rounded-lg bg-gray-800" />

        {[1, 2, 3, 4].map((item) => (
          <View
            key={item}
            className="mb-5 h-12 rounded-lg bg-gray-800"
          />
        ))}
      </View>

      <View className="items-center py-5">
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text className="mt-2 text-sm text-gray-400">
          Loading profile...
        </Text>
      </View>
    </ScrollView>
  );
}
