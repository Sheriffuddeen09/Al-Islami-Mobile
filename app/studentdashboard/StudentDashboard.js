
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import api from "../Api/axios";
import { useAuth } from "../layout/AuthProvider";

// Dashboard screens
import StudentRequest from "./StudentRequest";
import StudentProfilePage from "./StudentProfile";
import AssignmentLibrary from "../assignment/AssignmentLibrary";
import AssignmentResults from "../assignment/AssignmentResults";
import ExamResults from "../exam/ExamResults";
import ExamLibrary from "../exam/ExamLibrary";
import Setting from "./Setting";
import CreatePost from "../pages/post/CreatePost";
import PostLibrary from "../pages/post/PostLibrary";
import Order from "../pages/sales/order/Order";
import SaveOrder from "../pages/sales/order/SaveOrder";

import ChatPage from "../chat/chatbox/Chatpage";
import CreateProposal from "../pages/mentor/CreateProposal";
import ProposalTeacherRequests from "../pages/mentor/ProposalTeacherRequests";
import StudentProposalHistory from "../pages/mentor/StudentProposalHistory";
import AcceptedTeacher from "../pages/mentor/AcceptedTeacher";

import MyAdvertisements from "../advertisement/MyAdvertisements";
import ReelViewerModal from "../pages/reel/ReelViewerModal";
import GoLiveModal from "../live/GoLiveModal";
import LiveBroadcaster from "../live/LiveBroadcaster";

import CreateProduct from "../pages/sales/CreateProduct";
import MyProducts from "../pages/sales/MyProduct";
import MyProductReviews from "../pages/sales/MyProductReviews";

import MyQuestionPage from "../components/MyQuestionPage";
import AuthorDashboard from "../pages/Author/AuthorDashboard";

const GENERAL_MENU = [
  { id: 1, label: "Dashboard", icon: "grid" },
  { id: 2, label: "Library", icon: "book-open" },
  { id: 3, label: "Create Post", icon: "plus-square" },
  { id: 4, label: "Settings", icon: "settings" },
  { id: 5, label: "Live Video", icon: "video" },
];

const SECTION_MENU = [
  { id: 6, label: "Create Proposal", icon: "git-branch" },
  { id: 7, label: "Proposal History", icon: "clock" },
  {
    id: 8,
    label: "Proposal Request",
    icon: "layers",
    proposalBadge: true,
  },
  {
    id: 9,
    label: "Teacher Request",
    icon: "users",
    showBadge: true,
  },
  { id: 10, label: "Review Teacher", icon: "user-check" },
  { id: 11, label: "Continue Assignment", icon: "clipboard" },
  { id: 12, label: "Continue Examination", icon: "file-text" },
  { id: 13, label: "Assignment Result", icon: "check-circle" },
  { id: 14, label: "Examination Result", icon: "bar-chart-2" },
  { id: 15, label: "Advertisement Status", icon: "monitor" },
  { id: 16, label: "Create Product", icon: "file-plus" },
  { id: 17, label: "Product List", icon: "list" },
  { id: 18, label: "Promote Product Visibility", icon: "trending-up", path: "ProductVisibility" },
  { id: 19, label: "Product Reviews", icon: "message-square" },
  {
    id: 20,
    label: "Product Order",
    icon: "shopping-cart",
  },
  {
    id: 21,
    label: "Saved Order",
    icon: "bookmark",
    showcount: true,
  },
];

const UPGRADE_REQUIRED_ITEMS = [16, 17, 18, 19];

export default function StudentDashboard({
  chats,
  image,
  setImage,
  postComments,
  setPostComments,
  myLoading,
  setLoading,
  showUsersPopup,
  setShowUsersPopup,
  newComment,
  setNewComment,
  showEmoji,
  setShowEmoji,
  emojiList,
  setEmojiList,
  handlePostCreated,
  togglePopup,
  savedCount,
  setSavedCount,
  setActiveChat,
  setMessages,
  setChats,
  activeChat,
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
  fetchMyRequests,
  myRequests,
  loading,
  proposalRequests,
  proposalLoading,
  proposalPendingCounts,
  navigation,
}) {
  const [visible, setVisible] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [pendingRequests, setPendingRequests] = useState(0);
  const [proposalCounts, setProposalCounts] = useState(0);

  const [showHeader, setShowHeader] = useState(true);
  const [isScrolling, setIsScrolling] = useState(false);

  const [showLiveModal, setShowLiveModal] = useState(false);
  const [liveData, setLiveData] = useState(null);
  const [livePost, setLivePost] = useState(null);
  const [isLive, setIsLive] = useState(false);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const { authUser } = useAuth();
  const { user } = useAuth();

  const scrollTimerRef = useRef(null);
  const headerTimerRef = useRef(null);
  const lastScrollY = useRef(0);

  const hasUpgradedProfile =
    authUser?.upgrade?.status === "approved";

  // --------------------------------
  // NOTIFICATION COUNTS
  // --------------------------------

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications/requests");
      setPendingRequests(res.data.pending_requests || 0);
    } catch (error) {
      console.error("Failed to fetch request notifications:", error);
    }
  }, []);

  const fetchProposalNotifications = useCallback(async () => {
    try {
      const res = await api.get("/api/notifications/proposals");
      setProposalCounts(res.data.pending_requests || 0);
    } catch (error) {
      console.error("Failed to fetch proposal notifications:", error);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    fetchProposalNotifications();
  }, [fetchNotifications, fetchProposalNotifications]);

  const clearNotificationCount = async () => {
    try {
      await api.post("/api/notifications/requests/seen");
      setPendingRequests(0);
    } catch (error) {
      console.error("Failed to clear notification count:", error);
    }
  };

  const clearSavedCount = async () => {
    if (!user?.id) return;

    try {
      await api.post(`/api/saved-products/count/${user.id}/clear`);
      setSavedCount(0);
    } catch (error) {
      console.error("Error clearing saved count:", error);
    }
  };

  const fetchSavedCount = useCallback(async () => {
    if (!user?.id) return;

    try {
      const res = await api.get(
        `/api/saved-products/count/${user.id}`
      );

      setSavedCount(res.data.count || 0);
    } catch (error) {
      console.error("Failed to fetch saved count:", error);
    }
  }, [user?.id, setSavedCount]);

  useEffect(() => {
    fetchSavedCount();
  }, [fetchSavedCount]);

  // --------------------------------
  // SCROLL BEHAVIOUR
  // --------------------------------

  const handleMessagesScroll = () => {
    setIsScrolling(true);

    clearTimeout(scrollTimerRef.current);

    scrollTimerRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 700);
  };

  const handleMainScroll = (event) => {
    const currentY = event.nativeEvent.contentOffset.y;

    handleMessagesScroll();

    if (currentY <= 10) {
      setShowHeader(true);
      lastScrollY.current = currentY;
      return;
    }

    if (currentY > lastScrollY.current) {
      setShowHeader(false);
    } else if (currentY < lastScrollY.current) {
      setShowHeader(true);
    }

    lastScrollY.current = currentY;

    clearTimeout(headerTimerRef.current);

    headerTimerRef.current = setTimeout(() => {
      setShowHeader(true);
    }, 500);
  };

  useEffect(() => {
    return () => {
      clearTimeout(scrollTimerRef.current);
      clearTimeout(headerTimerRef.current);
    };
  }, []);

  // --------------------------------
  // NAVIGATION / MENU
  // --------------------------------

  const handleVisible = (id) => {
    setVisible(id);
    setSidebarOpen(false);
  };

  const handleOpenModel = () => {
    setSidebarOpen((prev) => !prev);
  };

  const handleMenuClick = async (item) => {
    if (item.label === "Saved Order") {
      await clearSavedCount();
    }

    if (item.id === 18) {
      // This screen name must match your React Navigation route.
      navigation?.navigate?.("ProductVisibility");
    }
  };

  const handleSectionPress = async (item) => {
    if (
      UPGRADE_REQUIRED_ITEMS.includes(item.id) &&
      !hasUpgradedProfile
    ) {
      setShowUpgradeModal(true);
      setSidebarOpen(false);
      return;
    }

    setVisible(item.id);
    setSidebarOpen(false);

    await handleMenuClick(item);

    if (item.id === 8) {
      await clearNotificationCount();
    }

    if (item.id === 7) {
      setProposalCounts(0);
    }
  };

  const handleGeneralPress = (id) => {
    if (id === 5) {
      setVisible(5);
      setSidebarOpen(false);
      return;
    }

    handleVisible(id);
  };

  const goHome = () => {
    setSidebarOpen(false);
    navigation?.navigate?.("Home");
  };

  // --------------------------------
  // GENERAL MENU ITEM
  // --------------------------------

  const renderGeneralItem = (item) => {
    const active = visible === item.id;

    return (
      <Pressable
        key={item.id}
        onPress={() => handleGeneralPress(item.id)}
        className={`flex-row items-center rounded-xl px-3 py-3 mb-1 ${
          active ? "bg-gray-600" : "active:bg-gray-200"
        }`}
      >
        <Feather
          name={item.icon}
          size={19}
          color={active ? "#ffffff" : "#6b21a8"}
        />

        <Text
          className={`ml-3 text-sm font-semibold ${
            active ? "text-white" : "text-gray-800"
          }`}
        >
          {item.label}
        </Text>
      </Pressable>
    );
  };

  // --------------------------------
  // UPGRADE-BASED MENU ITEMS
  // --------------------------------

  const renderUpgradeMenuItem = (item) => {
    const active = visible === item.id;

    const requiresUpgrade = UPGRADE_REQUIRED_ITEMS.includes(item.id);
    const locked = requiresUpgrade && !hasUpgradedProfile;

    let badgeCount = 0;

    if (item.showBadge) {
      badgeCount = pendingRequests;
    } else if (item.proposalBadge) {
      badgeCount = proposalCounts;
    } else if (item.showcount) {
      badgeCount = savedCount;
    }

    return (
      <Pressable
        key={item.id}
        onPress={() => handleSectionPress(item)}
        className={`flex-row items-center rounded-xl px-3 py-3 mb-1 ${
          active ? "bg-gray-600" : "active:bg-gray-200"
        } ${locked ? "opacity-60" : ""}`}
      >
        <Feather
          name={item.icon}
          size={18}
          color={active ? "#ffffff" : "#6b21a8"}
        />

        <Text
          className={`flex-1 ml-3 text-sm font-semibold ${
            active ? "text-white" : "text-gray-800"
          }`}
        >
          {item.label}
        </Text>

        {locked && (
          <Text className="text-[10px] font-bold text-green-700 bg-green-100 px-2 py-1 rounded-full">
            Upgrade
          </Text>
        )}

        {!locked && badgeCount > 0 && (
          <View className="bg-red-500 min-w-6 h-6 px-1 rounded-full items-center justify-center">
            <Text className="text-white text-xs font-bold">
              {badgeCount > 99 ? "99+" : badgeCount}
            </Text>
          </View>
        )}
      </Pressable>
    );
  };

  // --------------------------------
  // SIDEBAR CONTENT
  // --------------------------------

  const renderSidebar = () => (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center justify-between px-4 pt-12 pb-7">
        <View className="flex-row items-center">
          <Text className="text-lg font-bold text-purple-700">
            Al-Islami
          </Text>
          <Text className="text-lg font-bold text-gray-800">
            {" "}• Knowledge
          </Text>
        </View>

        <Pressable
          onPress={() => setSidebarOpen(false)}
          className="p-2 rounded-lg bg-gray-100"
        >
          <Feather name="x" size={21} color="#111827" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1 px-3"
        onScroll={handleMessagesScroll}
        showsVerticalScrollIndicator={isScrolling}
      >
        <Text className="text-xs font-bold text-purple-800 mb-2 px-2">
          GENERAL
        </Text>

        {GENERAL_MENU.map(renderGeneralItem)}

        {authUser?.upgrade?.status === "approved" &&
          authUser?.upgrade?.profile_type === "question_page" && (
            <Pressable
              onPress={() => handleVisible(51)}
              className={`flex-row items-center rounded-xl px-3 py-3 mb-1 ${
                visible === 51 ? "bg-gray-600" : "active:bg-gray-200"
              }`}
            >
              <Feather
                name="message-circle"
                size={19}
                color={visible === 51 ? "#ffffff" : "#6b21a8"}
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

        {authUser?.upgrade?.status === "approved" &&
          authUser?.upgrade?.profile_type === "author" && (
            <Pressable
              onPress={() => handleVisible(52)}
              className={`flex-row items-center rounded-xl px-3 py-3 mb-1 ${
                visible === 52 ? "bg-gray-600" : "active:bg-gray-200"
              }`}
            >
              <Feather
                name="user-check"
                size={19}
                color={visible === 52 ? "#ffffff" : "#6b21a8"}
              />
              <Text
                className={`ml-3 text-sm font-semibold ${
                  visible === 52 ? "text-white" : "text-gray-800"
                }`}
              >
                Author Profile
              </Text>
            </Pressable>
          )}

        <Text className="text-xs font-bold text-purple-800 mt-7 mb-2 px-2">
          SET SECTION
        </Text>

        {SECTION_MENU.map(renderUpgradeMenuItem)}

        <View className="h-10" />
      </ScrollView>
    </View>
  );

  // --------------------------------
  // MAIN SCREEN CONTENT
  // --------------------------------

  const renderCurrentScreen = () => {
    switch (visible) {
      case 1:
        return (
          <StudentProfilePage
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            chats={chats}
            setMessages={setMessages}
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
            setShowUpgradeModal={setShowUpgradeModal}
            showUpgradeModal={showUpgradeModal}
          />
        );

      case 2:
        return <PostLibrary />;

      case 3:
        return (
          <CreatePost
            handlePostCreated={handlePostCreated}
          />
        );

      case 4:
        return (
          <Setting
            setShowUpgradeModal={setShowUpgradeModal}
            showUpgradeModal={showUpgradeModal}
            navigation={navigation}
          />
        );

      case 5:
        return (
          <GoLiveModal
            showLiveModal={showLiveModal}
            setShowLiveModal={setShowLiveModal}
            setLiveData={setLiveData}
            setLivePost={setLivePost}
            setIsLive={setIsLive}
          />
        );

      case 6:
        return (
          <CreateProposal
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            chats={chats}
            setMessages={setMessages}
          />
        );

      case 7:
        return <StudentProposalHistory />;

      case 8:
        return (
          <ProposalTeacherRequests
            setChats={setChats}
            requests={proposalRequests}
            loading={proposalLoading}
            togglePopup={togglePopup}
            proposalCounts={proposalPendingCounts}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 9:
        return (
          <StudentRequest
            togglePopup={togglePopup}
            setActiveChat={setActiveChat}
            chats={chats}
            setMessages={setMessages}
            fetchMyRequests={fetchMyRequests}
            loading={myLoading}
            myRequests={myRequests}
          />
        );

      case 10:
        return <AcceptedTeacher />;

      case 11:
        return <AssignmentLibrary />;

      case 12:
        return <ExamLibrary />;

      case 13:
        return <AssignmentResults />;

      case 14:
        return <ExamResults />;

      case 15:
        return <MyAdvertisements />;

      case 16:
        return <CreateProduct />;

      case 17:
        return <MyProducts />;

      case 19:
        return <MyProductReviews />;

      case 20:
        return (
          <Order
            setChats={setChats}
            togglePopup={togglePopup}
            chats={chats}
            setActiveChat={setActiveChat}
            setMessages={setMessages}
          />
        );

      case 21:
        return <SaveOrder />;

      case 51:
        return <MyQuestionPage />;

      case 52:
        return <AuthorDashboard />;

      default:
        return (
          <View className="flex-1 items-center justify-center p-6">
            <Text className="text-gray-500 text-center">
              Select a dashboard section from the menu.
            </Text>
          </View>
        );
    }
  };

  return (
    <View className="flex-1 bg-gray-100">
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

      {/* HEADER */}
      <View
        className={`flex-row items-center justify-between px-4 py-3 bg-white border-b border-gray-200 ${
          showHeader ? "flex" : "hidden"
        }`}
      >
        <View>
          <Text className="font-bold text-purple-700 text-lg">
            Al-Islami
          </Text>
          <Text className="text-xs text-gray-500">
            Student Dashboard
          </Text>
        </View>

        <Pressable
          onPress={() => setSidebarOpen(true)}
          className="p-2 rounded-lg bg-gray-100"
        >
          <Feather name="menu" size={24} color="#111827" />
        </Pressable>
      </View>

      {/* MAIN DASHBOARD SCREEN */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, padding: 12 }}
        onScroll={handleMainScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {renderCurrentScreen()}
      </ScrollView>

      {/* MOBILE SIDEBAR DRAWER */}
      <Modal
        visible={sidebarOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSidebarOpen(false)}
      >
        <View className="flex-1 flex-row">
          <View className="w-[82%] max-w-[340px] h-full bg-white">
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

      {/* UPGRADE MODAL PLACEHOLDER */}
      {showUpgradeModal && (
        <Modal
          visible={showUpgradeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowUpgradeModal(false)}
        >
          <View className="flex-1 bg-black/60 justify-center items-center px-5">
            <View className="bg-white rounded-2xl p-5 w-full">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-lg font-bold text-gray-900">
                  Profile Upgrade Required
                </Text>

                <Pressable onPress={() => setShowUpgradeModal(false)}>
                  <Feather name="x" size={22} color="#111827" />
                </Pressable>
              </View>

              <Text className="text-gray-600 leading-6 mb-5">
                Upgrade your profile to access this feature.
              </Text>

              <Pressable
                onPress={() => {
                  setShowUpgradeModal(false);
                  setVisible(4);
                }}
                className="bg-purple-700 rounded-xl p-3 items-center"
              >
                <Text className="text-white font-bold">
                  Go to Settings
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}
