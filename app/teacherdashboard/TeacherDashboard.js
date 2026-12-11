
import React, { useEffect, useState, useCallback } from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  Alert,
  BackHandler,
} from "react-native";

import {
  Home,
  LayoutDashboard,
  Library,
  Lock,
  PlusSquare,
  Users,
  FilePlus,
  ClipboardList,
  Eye,
  FileText,
  CheckCircle,
  BarChart3,
  ShoppingCart,
  Bookmark,
  Settings,
  Proportions,
  UserCheck,
  Workflow,
  History,
  Star,
  MessageSquare,
  Projector,
  Video,
  Clipboard,
  MessageCircle,
  UserCheck2,
  X,
  Menu,
} from "lucide-react-native";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

// CHILD SCREENS
import ProfilePage from "./AdminProfile";
import TeacherLiveRequests from "./TeacherRequest";
import CreateAssignment from "../assignment/CreateAssignment";
import TeacherAssignmentPreview from "../assignment/TeacherAssignmentPreview";
import AssignmentResults from "../assignment/AssignmentResults";
import CreateExam from "../exam/CreateExam";
import TeacherExamPreview from "../exam/TeacherExamPreview";
import ExamResults from "../exam/ExamResults";
import Setting from "./Setting";
import CreatePost from "../pages/post/CreatePost";
import PostLibrary from "../pages/post/PostLibrary";
import CreateProduct from "../pages/sales/CreateProduct";
import MyProducts from "../pages/sales/MyProduct";
import Order from "../pages/sales/order/Order";
import SaveOrder from "../pages/sales/order/SaveOrder";
import ChatPage from "../chat/chatbox/Chatpage";
import ProposalList from "../pages/mentor/ProposalList";
import TeacherProposalHistory from "../pages/mentor/TeacherProposalHistory";
import TeacherReviews from "../pages/mentor/TeacherReviews";
import MyProductReviews from "../pages/sales/MyProductReviews";
import MyAdvertisements from "../advertisement/MyAdvertisements";
import ReelViewerModal from "../pages/reel/ReelViewerModal";
import GoLiveModal from "../live/GoLiveModal";
import LiveBroadcaster from "../live/LiveBroadcaster";
import CreateProposal from "../pages/mentor/CreateProposal";
import StudentProposalHistory from "../pages/mentor/StudentProposalHistory";
import ProposalTeacherRequests from "../pages/mentor/ProposalTeacherRequests";
import StudentRequest from "../studentdashboard/StudentRequest";
import AcceptedTeacher from "../pages/mentor/AcceptedTeacher";
import AssignmentLibrary from "../assignment/AssignmentLibrary";
import ExamLibrary from "../exam/ExamLibrary";
import MyQuestionPage from "../components/MyQuestionPage";
import AuthorDashboard from "../pages/Author/AuthorDashboard";

const teacherMenu = [
  { id: 5, label: "Student Proposal", icon: Workflow, studentProposal: true },
  { id: 6, label: "History Proposal", icon: History },
  { id: 7, label: "Student Request", icon: Users, studentBadge: true },
  { id: 8, label: "Student Reviews", icon: Star, showReviews: true },
  { id: 9, label: "Create Student Assignment", icon: FilePlus },
  { id: 10, label: "Create Student Examination", icon: ClipboardList },
  { id: 11, label: "View Assignment", icon: Eye },
  { id: 12, label: "View Examination", icon: FileText },
  { id: 13, label: "View Assignment Result", icon: CheckCircle },
  { id: 14, label: "View Examination Result", icon: BarChart3 },
  { id: 15, label: "Advertisement Status", icon: Projector },
  { id: 16, label: "Create Product", icon: FilePlus },
  { id: 17, label: "Product List", icon: Clipboard },
  { id: 18, label: "Promote Product Visibility", icon: BarChart3 },
  { id: 19, label: "Product Reviews", icon: MessageSquare },
  { id: 20, label: "Product Order", icon: ShoppingCart },
  { id: 21, label: "Saved Order", icon: Bookmark, showcount: true },
];

const defaultMenu = [
  { id: 31, label: "Create Product", icon: FilePlus },
  { id: 32, label: "Product List", icon: Clipboard },
  { id: 33, label: "Product Order", icon: ShoppingCart, ordershow: true },
  { id: 34, label: "Saved Order", icon: Bookmark, showcount: true },
  { id: 35, label: "Promote Product Visibility", icon: BarChart3 },
  { id: 36, label: "Product Reviews", icon: MessageSquare },
  { id: 37, label: "Advertisement Status", icon: Projector },
  { id: 38, label: "Create Proposal", icon: Workflow },
  { id: 39, label: "Proposal History", icon: History },
  { id: 40, label: "Proposal Request", icon: Proportions, proposalBadge: true },
  { id: 41, label: "Teacher Request", icon: Users, showBadge: true },
  { id: 42, label: "Review Teacher", icon: UserCheck },
  { id: 43, label: "Continue Assignment", icon: ClipboardList },
  { id: 44, label: "Continue Examination", icon: FileText },
  { id: 45, label: "Assignment Result", icon: CheckCircle },
  { id: 46, label: "Examination Result", icon: BarChart3 },
];

const upgradeRequiredMenuIds = [
  16, 17, 18, 19,
  38, 39, 40, 41, 42, 43, 44, 45, 46,
];

export default function TeacherDashboardLayout(props) {
  const {
    onProfileCompleted,
    chats,
    handlePostCreated,
    user,
    setUser,
    teachers,
    setTeachers,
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
    orderCount,
    setOrderCount,
    savedCount,
    setSavedCount,
    setActiveChat,
    setMessages,
    togglePopup,
    activeChat,
    setChats,
    messagesMap,
    setMessagesMap,
    setUiMode,
    uiMode,
    showSettings,
    setShowSettings,
    incomingCall,
    setIncomingCall,
    callMode,
    setCallMode,
    meetingData,
    setMeetingData,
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
    handleReelCreated,
    video,
    setVideo,
    fetchUnreadCount,
    loadingChats,
    fetchChats,
    loadingProposal,
    setLoadingProposal,
    proposals,
    setProposals,
    fetchProposals,
    fetchRequests,
    requests,
    loadingRequests,
    proposalRequests,
    proposalLoading,
    proposalPendingCounts,
    pendingRequests,
  } = props;

  const { currentUser, authUser } = useAuth();

  const authUserId = currentUser?.id;
  const userId = user?.id;

  // ------------------------------------
  // DASHBOARD STATE
  // ------------------------------------

  const [visible, setVisible] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [savedChoice, setSavedChoice] = useState(null);
  const [choiceLoading, setChoiceLoading] = useState(true);

  const [proposalCounts, setProposalCounts] = useState(0);
  const [studentProposal, setStudentProposal] = useState(0);
  const [reviewPending, setReviewPending] = useState(0);

  const [editingTeacher, setEditingTeacher] = useState(null);
  const [badges, setBadges] = useState({
    total: 0,
    assignment: 0,
    exam: 0,
  });

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const [showLiveModal, setShowLiveModal] = useState(false);
  const [liveData, setLiveData] = useState(null);
  const [livePost, setLivePost] = useState(null);
  const [isLive, setIsLive] = useState(false);

  const [pendingProposal, setPendingProposal] = useState(false);
  const [isProposal, setIsProposal] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  // ------------------------------------
  // FETCH USER CHOICE
  // ------------------------------------

  const fetchChoice = useCallback(async () => {
    setChoiceLoading(true);

    try {
      const res = await api.get("/api/user-status");
      setSavedChoice(res.data.admin_choice);
    } catch (error) {
      console.error("Fetch user choice error:", error);
    } finally {
      setChoiceLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChoice();
  }, [fetchChoice]);

  // ------------------------------------
  // NOTIFICATION COUNTS
  // ------------------------------------

  const fetchProposalNotification = useCallback(async () => {
    try {
      const res = await api.get("/api/proposals/notifications");

      setStudentProposal(
        Number(res.data.pending_proposals) || 0
      );
    } catch (error) {
      console.error("Proposal notification error:", error);
    }
  }, []);

  const fetchNotification = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications/proposals");

      setProposalCounts(
        Number(res.data.pending_requests) || 0
      );
    } catch (error) {
      console.error("Fetch proposal count error:", error);
    }
  }, []);

  const fetchReviewNotification = useCallback(async () => {
    try {
      const res = await api.get(
        "/api/teacher/reviews/notifications"
      );

      setReviewPending(
        Number(res.data.pending_reviews) || 0
      );
    } catch (error) {
      console.error("Fetch review notification error:", error);
    }
  }, []);

  useEffect(() => {
    fetchProposalNotification();
    fetchNotification();
    fetchReviewNotification();
  }, [
    fetchProposalNotification,
    fetchNotification,
    fetchReviewNotification,
  ]);

  useEffect(() => {
    if (pendingProposal) {
      setStudentProposal(0);
    }
  }, [pendingProposal]);

  useEffect(() => {
    if (isProposal) {
      setProposalCounts(0);
    }
  }, [isProposal]);

  useEffect(() => {
    if (isReviewOpen) {
      setReviewPending(0);
    }
  }, [isReviewOpen]);

  // ------------------------------------
  // ORDER COUNTS
  // ------------------------------------

  const fetchOrderCount = useCallback(async () => {
    if (!userId) return;

    try {
      const res = await api.get("/api/orders/count", {
        params: { user_id: userId },
      });

      if (res.data.success) {
        setOrderCount(res.data.count);
      }
    } catch (error) {
      console.error("Fetch order count error:", error);
    }
  }, [userId, setOrderCount]);

  const handleClearOrderCount = async () => {
    if (!userId) return;

    try {
      await api.post("/api/orders/seen", {
        user_id: userId,
      });

      setOrderCount(0);
    } catch (error) {
      console.error("Clear order count error:", error);
    }
  };

  useEffect(() => {
    fetchOrderCount();
  }, [fetchOrderCount]);

  // ------------------------------------
  // SAVED PRODUCT COUNTS
  // ------------------------------------

  const fetchSavedCount = useCallback(async () => {
    if (!userId) return;

    try {
      const res = await api.get(
        `/api/saved-products/count/${userId}`
      );

      setSavedCount(res.data.count);
    } catch (error) {
      console.error("Fetch saved count error:", error);
    }
  }, [userId, setSavedCount]);

  const clearSavedCount = async () => {
    if (!userId) return;

    try {
      await api.post(
        `/api/saved-products/count/${userId}/clear`
      );

      setSavedCount(0);
    } catch (error) {
      console.error("Clear saved count error:", error);
    }
  };

  useEffect(() => {
    fetchSavedCount();
  }, [fetchSavedCount]);

  // ------------------------------------
  // NAVIGATION
  // ------------------------------------

  const handleVisible = (id) => {
    setVisible(id);
    setSidebarOpen(false);
  };

  const handleOpenModel = () => {
    setSidebarOpen((previous) => !previous);
  };

  const handleEdit = (teacher) => {
    setEditingTeacher(teacher);
  };

  const handleClose = () => {
    setEditingTeacher(null);
  };

  const handleUpdate = (updatedTeacher) => {
    setTeachers((previous) =>
      previous.map((teacher) =>
        teacher.id === updatedTeacher.id
          ? updatedTeacher
          : teacher
      )
    );

    setEditingTeacher(updatedTeacher);
  };

  const handleCreateProposal = () => {
    setPendingProposal((previous) => !previous);
  };

  const handlePendingProposal = () => {
    setIsProposal((previous) => !previous);
  };

  const handleTeacherReviews = () => {
    setIsReviewOpen(true);
  };

  const handleMenuClick = async (item) => {
    if (item.label === "Saved Order" && userId) {
      await clearSavedCount();
    }
  };

  // ------------------------------------
  // MENU CONFIGURATION
  // ------------------------------------

  const isLocked = !choiceLoading && !savedChoice;
  const isTeacher = savedChoice === "arabic_teacher";

  const hasUpgradedProfile =
    authUser?.upgrade?.status === "approved";

  const menu = isTeacher ? teacherMenu : defaultMenu;

  const handleSelectMenu = async (item) => {
    const requiresUpgrade =
      upgradeRequiredMenuIds.includes(item.id) &&
      !hasUpgradedProfile;

    if (requiresUpgrade) {
      setShowUpgradeModal(true);
      return;
    }

    setVisible(item.id);
    setSidebarOpen(false);

    await handleMenuClick(item);

    if (item.ordershow) {
      await handleClearOrderCount();
    }

    if (item.studentProposal) {
      handleCreateProposal();
    }

    if (item.proposalBadge) {
      handlePendingProposal();
    }

    if (item.showReviews) {
      handleTeacherReviews();
    }
  };

  // ------------------------------------
  // ANDROID BACK BUTTON
  // ------------------------------------

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (sidebarOpen) {
          setSidebarOpen(false);
          return true;
        }

        return false;
      }
    );

    return () => subscription.remove();
  }, [sidebarOpen]);

  // ------------------------------------
  // MENU ITEM COMPONENT
  // ------------------------------------

  const renderMenuItem = (item) => {
    const Icon = item.icon;

    const requiresUpgrade =
      upgradeRequiredMenuIds.includes(item.id) &&
      !hasUpgradedProfile;

    let badgeCount = 0;

    if (item.studentBadge) {
      badgeCount = pendingRequests || 0;
    } else if (item.showReviews) {
      badgeCount = reviewPending;
    } else if (item.proposalBadge) {
      badgeCount = proposalCounts;
    } else if (item.studentProposal) {
      badgeCount = studentProposal;
    } else if (item.showcount) {
      badgeCount = savedCount;
    } else if (item.ordershow) {
      badgeCount = orderCount;
    }

    return (
      <Pressable
        key={item.id}
        onPress={() => handleSelectMenu(item)}
        className={`mb-1 min-h-12 flex-row items-center rounded-xl px-3 py-3 ${
          visible === item.id
            ? "bg-gray-600"
            : "bg-transparent"
        }`}
      >
        <Icon
          size={19}
          color={visible === item.id ? "#ffffff" : "#777777"}
        />

        <Text
          numberOfLines={2}
          className={`ml-3 flex-1 text-sm font-semibold ${
            visible === item.id
              ? "text-white"
              : "text-gray-800"
          }`}
        >
          {item.label}
        </Text>

        {requiresUpgrade && (
          <Text className="mr-1 rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-700">
            Upgrade
          </Text>
        )}

        {badgeCount > 0 && (
          <View className="min-w-6 items-center rounded-full bg-red-500 px-2 py-1">
            <Text className="text-xs font-bold text-white">
              {badgeCount}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  // ------------------------------------
  // SIDEBAR
  // ------------------------------------

  const renderSidebar = () => (
    <View className="flex-1 bg-white px-4 pb-8 pt-5">

      <View className="mb-8 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Text className="text-xl font-extrabold text-purple-500">
            Al
          </Text>

          <Text className="mx-2 text-xl font-bold text-gray-400">
            •
          </Text>

          <Text className="text-xl font-extrabold text-gray-900">
            Islam
          </Text>
        </View>

        <Pressable
          onPress={() => setSidebarOpen(false)}
          className="rounded-lg bg-gray-100 p-2"
        >
          <X size={21} color="#333333" />
        </Pressable>
      </View>

      <Text className="mb-3 text-xs font-bold tracking-wider text-purple-500">
        GENERAL
      </Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
      >
        {/* DASHBOARD */}
        <Pressable
          onPress={() => handleVisible(1)}
          className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
            visible === 1 ? "bg-gray-600" : ""
          }`}
        >
          <LayoutDashboard
            size={19}
            color={visible === 1 ? "#ffffff" : "#777777"}
          />

          <Text
            className={`ml-3 text-sm font-semibold ${
              visible === 1 ? "text-white" : "text-gray-800"
            }`}
          >
            Dashboard
          </Text>
        </Pressable>

        {/* HOME */}
        <Pressable
          onPress={() => {
            setSidebarOpen(false);
            Alert.alert(
              "Home Page",
              "Connect this action to your native Home screen."
            );
          }}
          className="mb-1 flex-row items-center rounded-xl px-3 py-3"
        >
          <Home size={19} color="#777777" />

          <Text className="ml-3 text-sm font-semibold text-gray-800">
            Home Page
          </Text>
        </Pressable>

        {/* LIBRARY */}
        <Pressable
          onPress={() => handleVisible(2)}
          className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
            visible === 2 ? "bg-gray-600" : ""
          }`}
        >
          <Library
            size={19}
            color={visible === 2 ? "#ffffff" : "#777777"}
          />

          <Text
            className={`ml-3 text-sm font-semibold ${
              visible === 2 ? "text-white" : "text-gray-800"
            }`}
          >
            Library
          </Text>
        </Pressable>

        {/* CREATE POST */}
        <Pressable
          onPress={() => handleVisible(3)}
          className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
            visible === 3 ? "bg-gray-600" : ""
          }`}
        >
          <PlusSquare
            size={19}
            color={visible === 3 ? "#ffffff" : "#777777"}
          />

          <Text
            className={`ml-3 text-sm font-semibold ${
              visible === 3 ? "text-white" : "text-gray-800"
            }`}
          >
            Create Post
          </Text>
        </Pressable>

        {/* SETTINGS */}
        <Pressable
          onPress={() => handleVisible(4)}
          className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
            visible === 4 ? "bg-gray-600" : ""
          }`}
        >
          <Settings
            size={19}
            color={visible === 4 ? "#ffffff" : "#777777"}
          />

          <Text
            className={`ml-3 text-sm font-semibold ${
              visible === 4 ? "text-white" : "text-gray-800"
            }`}
          >
            Setting
          </Text>
        </Pressable>

        {/* LIVE VIDEO */}
        <Pressable
          onPress={() => handleVisible(50)}
          className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
            visible === 50 ? "bg-gray-600" : ""
          }`}
        >
          <Video
            size={19}
            color={visible === 50 ? "#ffffff" : "#777777"}
          />

          <Text
            className={`ml-3 text-sm font-semibold ${
              visible === 50 ? "text-white" : "text-gray-800"
            }`}
          >
            Live Video
          </Text>
        </Pressable>

        {/* QUESTION PAGE */}
        {authUser?.upgrade?.status === "approved" &&
          authUser?.upgrade?.profile_type === "question_page" && (
            <Pressable
              onPress={() => handleVisible(51)}
              className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
                visible === 51 ? "bg-gray-600" : ""
              }`}
            >
              <MessageCircle
                size={19}
                color={visible === 51 ? "#ffffff" : "#777777"}
              />

              <Text
                className={`ml-3 text-sm font-semibold ${
                  visible === 51 ? "text-white" : "text-gray-800"
                }`}
              >
                Manage Questions
              </Text>
            </Pressable>
          )}

        {/* AUTHOR */}
        {authUser?.upgrade?.status === "approved" &&
          authUser?.upgrade?.profile_type === "author" && (
            <Pressable
              onPress={() => handleVisible(52)}
              className={`mb-1 flex-row items-center rounded-xl px-3 py-3 ${
                visible === 52 ? "bg-gray-600" : ""
              }`}
            >
              <UserCheck2
                size={19}
                color={visible === 52 ? "#ffffff" : "#777777"}
              />

              <Text
                className={`ml-3 text-sm font-semibold ${
                  visible === 52 ? "text-white" : "text-gray-800"
                }`}
              >
                Author Create Profile
              </Text>
            </Pressable>
          )}

        {/* SET SECTION */}
        <View className="mb-3 mt-7">
          <Text className="mb-3 text-xs font-bold tracking-wider text-purple-500">
            SET SECTION
          </Text>

          {choiceLoading ? (
            <View className="items-center py-8">
              <ActivityIndicator size="large" color="#9333ea" />

              <Text className="mt-3 text-sm text-gray-500">
                Loading menu...
              </Text>
            </View>
          ) : isLocked ? (
            <View className="items-center rounded-xl bg-gray-100 px-4 py-8">
              <Lock size={25} color="#6b7280" />

              <Text className="mt-3 text-center text-sm font-semibold text-gray-700">
                Choose Your Option First
              </Text>
            </View>
          ) : (
            menu.map(renderMenuItem)
          )}
        </View>
      </ScrollView>
    </View>
  );

  // ------------------------------------
  // MAIN CONTENT
  // ------------------------------------

  const renderContent = () => {
    switch (visible) {
      case 1:
        return (
          <ProfilePage
            chats={chats}
            handleVisible={handleVisible}
            user={user}
            setUser={setUser}
            teachers={teachers}
            setTeachers={setTeachers}
            handleEdit={handleEdit}
            togglePopup={togglePopup}
            image={image}
            setImage={setImage}
            video={video}
            setVideo={setVideo}
            onProfileCompleted={onProfileCompleted}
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
            setMessages={setMessages}
            setActiveChat={setActiveChat}
            badges={badges}
            setBadges={setBadges}
            showUpgradeModal={showUpgradeModal}
            setShowUpgradeModal={setShowUpgradeModal}
          />
        );

      case 2:
        return <PostLibrary />;

      case 3:
        return <CreatePost handlePostCreated={handlePostCreated} />;

      case 4:
        return (
          <Setting
            editingTeacher={editingTeacher}
            handleEdit={handleEdit}
            handleClose={handleClose}
            handleUpdate={handleUpdate}
            setShowUpgradeModal={setShowUpgradeModal}
            showUpgradeModal={showUpgradeModal}
          />
        );

      case 5:
        return (
          <ProposalList
            badges={badges}
            setBadges={setBadges}
            fetchProposals={fetchProposals}
            proposals={proposals}
            setProposals={setProposals}
            loading={loadingProposal}
            setLoadingProposal={setLoadingProposal}
          />
        );

      case 6:
        return (
          <TeacherProposalHistory
            setChats={setChats}
            togglePopup={togglePopup}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 7:
        return (
          <TeacherLiveRequests
            setChats={setChats}
            fetchRequests={fetchRequests}
            requests={requests}
            loadingRequests={loadingRequests}
            togglePopup={togglePopup}
            proposalCounts={pendingRequests}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 8:
        return (
          <TeacherReviews
            teacherId={authUserId}
            reviewPending={reviewPending}
          />
        );

      case 9:
        return <CreateAssignment />;

      case 10:
        return <CreateExam />;

      case 11:
        return <TeacherAssignmentPreview />;

      case 12:
        return <TeacherExamPreview />;

      case 13:
      case 45:
        return <AssignmentResults />;

      case 14:
      case 46:
        return <ExamResults />;

      case 15:
      case 37:
        return <MyAdvertisements />;

      case 16:
      case 31:
        return <CreateProduct />;

      case 17:
      case 32:
        return <MyProducts />;

      case 18:
        return (
          <View className="flex-1 p-5">
            <Text className="text-lg font-bold text-gray-900">
              Product Visibility
            </Text>
            <Text className="mt-2 text-sm text-gray-500">
              Connect your native Product Visibility screen here.
            </Text>
          </View>
        );

      case 19:
      case 36:
        return <MyProductReviews />;

      case 20:
      case 33:
        return (
          <Order
            setChats={setChats}
            togglePopup={togglePopup}
            setOrderCount={setOrderCount}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 21:
      case 34:
        return <SaveOrder />;

      case 38:
        return (
          <CreateProposal
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            chats={chats}
            setMessages={setMessages}
          />
        );

      case 39:
        return <StudentProposalHistory />;

      case 40:
        return (
          <ProposalTeacherRequests
            requests={proposalRequests}
            loading={proposalLoading}
            setChats={setChats}
            togglePopup={togglePopup}
            proposalCounts={proposalPendingCounts}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 41:
        return (
          <StudentRequest
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            chats={chats}
            setMessages={setMessages}
          />
        );

      case 42:
        return <AcceptedTeacher />;

      case 43:
        return <AssignmentLibrary />;

      case 44:
        return <ExamLibrary />;

      case 50:
        return (
          <GoLiveModal
            showLiveModal={showLiveModal}
            setShowLiveModal={setShowLiveModal}
            setLiveData={setLiveData}
            setLivePost={setLivePost}
            setIsLive={setIsLive}
          />
        );

      case 51:
        return <MyQuestionPage />;

      case 52:
        return <AuthorDashboard />;

      default:
        return (
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-base text-gray-500">
              Select a dashboard section.
            </Text>
          </View>
        );
    }
  };

  // ------------------------------------
  // RENDER
  // ------------------------------------

  return (
    <View className="flex-1 bg-gray-50">

      {/* CHAT PAGE */}
      <ChatPage
        fetchChats={fetchChats}
        loadingChats={loadingChats}
        fetchUnreadCount={fetchUnreadCount}
        chats={chats}
        handleReelCreated={handleReelCreated}
        setChats={setChats}
        activeChat={activeChat}
        setActiveChat={setActiveChat}
        messagesMap={messagesMap}
        setMessagesMap={setMessagesMap}
        setUiMode={setUiMode}
        uiMode={uiMode}
        togglePopup={togglePopup}
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        setMessages={setMessages}
        setCallMode={setCallMode}
        callMode={callMode}
        setIncomingCall={setIncomingCall}
        incomingCall={incomingCall}
        setMeetingData={setMeetingData}
        meetingData={meetingData}
        openUserReels={openUserReels}
        reelUsers={reelUsers}
      />

      {/* REEL VIEWER */}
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

      {/* TOP BAR */}
      <View className="z-10 flex-row items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
        <Pressable
          onPress={() => setSidebarOpen(true)}
          className="rounded-lg bg-gray-100 p-2"
        >
          <Menu size={23} color="#333333" />
        </Pressable>

        <Text className="text-base font-bold text-gray-900">
          Al-Islami Dashboard
        </Text>

        <View className="w-9" />
      </View>

      {/* DASHBOARD CONTENT */}
      <View className="flex-1">
        {renderContent()}
      </View>

      {/* NATIVE SIDEBAR DRAWER */}
      <Modal
        visible={sidebarOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSidebarOpen(false)}
      >
        <View className="flex-1 flex-row">
          <View className="h-full w-[82%] max-w-[340px] bg-white">
            {renderSidebar()}
          </View>

          <Pressable
            onPress={() => setSidebarOpen(false)}
            className="flex-1 bg-black/50"
          />
        </View>
      </Modal>

      {/* LIVE BROADCASTER */}
      {isLive && liveData && livePost && (
        <LiveBroadcaster
          liveData={liveData}
          post={livePost}
          onEnded={() => {
            setIsLive(false);
            setLiveData(null);
            setLivePost(null);
          }}
        />
      )}
    </View>
  );
}
