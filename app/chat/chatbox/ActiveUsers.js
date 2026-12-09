
import { useState, useEffect, useMemo } from "react";

import {
  View,
  Text,
  Image,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from "react-native";

import * as Clipboard from "expo-clipboard";

import {
  Copy,
  Shield,
  Flag,
  UserCircle,
  MessageCircleHeart,
  Search,
  Users,
  Link2,
  Settings,
  TimerReset,
  Link as LinkIcon,
  ChevronRight,
  ArrowLeft,
  Trash2,
  X,
} from "lucide-react-native";

import { useAuth } from "../../layout/AuthProvider";
import { useRouter } from "expo-router";

import BlockButton from "../chatcomponent/Block";
import { ReportModal } from "../chatcomponent/ReportModal";

import api from "../../Api/axios";

import CreateGroupModal from "./CreateGroupModal";
import GroupSearch from "./GroupSearch";
import AddMemberModal from "./AddMemberModal";
import RemoveMemberModal from "./RemoveMemberModal";
import GroupMembersManager from "./GroupMemberManager";
import GroupSettingsModal from "./GroupSetting";
import InviteViaLinkModal from "./InviteViaLinkModal";
import PendingMembersModal from "./PendingMember";
import { ReportGroupModal } from "./ReportGroupModal";
import ExitGroupModal from "./ExistGroupModal";
import DeleteGroupModal from "./DeleteGroupModal";
import DisappearingMessagesModal from "./DisappearingMessagesModal";
import EncryptionModal from "./EncryptionModal";
import ClearChatModal from "../chatcomponent/ClearModal";
import DeleteChatModal from "./DeleteChatModal";
import GenerateLinkCall from "./GenerateLinkCall";

import Toast from "react-native-toast-message";

export default function ActiveUsers({
  activeChat,
  setActiveChat,
  setChats,
  chats,
  openChat,
  setMessages,
  onHeaderClick,
  uiMode,
  setShowAvatarPreview,
  getColor,
  getInitial,
  avatarName,
  isGroup,
  displayName,
  setShowMeetingModal,
  showMeetingModal,
  incomingCall,
  setIncomingCall,
  setCallMode,
  setForwardMessage,
  openUserReels,
  activeChatReelUserIndex,
  hasActiveChatReel,
  hasUnviewedActiveChatReel,
}) {
  const router = useRouter();

  const { user: authUser } = useAuth();

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [copiedField, setCopiedField] = useState(null);

  const [showBlockModal, setShowBlockModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showReportGroupModal, setShowReportGroupModal] = useState(false);

  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [clearMessage, setClearMessage] = useState(false);

  const [generatedMeeting, setGeneratedMeeting] = useState(null);
  const [selectedExpiry, setSelectedExpiry] = useState("1h");

  const [showModal, setShowModal] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [showGroupSearchModal, setShowGroupSearchModal] =
    useState(false);

  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showGroupMemberModal, setShowGroupMemberModal] =
    useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);

  const [showPending, setShowPending] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [pending, setPending] = useState([]);

  const [showExitModal, setShowExitModal] = useState(false);
  const [showGroupDeleteModal, setGroupShowDeleteModal] =
    useState(false);
  const [showChatDeleteModal, setChatShowDeleteModal] =
    useState(false);

  const [showDisappear, setShowDisappear] = useState(false);
  const [encryption, setEncryption] = useState(false);

  const [showMembers, setShowMembers] = useState(false);

  const blockedMe = activeChat?.block_info?.blocked_me;

  const isAdmin = activeChat?.my_role === "admin";

  // --------------------------------------------------
  // CHAT USER
  // --------------------------------------------------

  const user =
    activeChat?.other_user ??
    activeChat?.other ??
    (activeChat?.teacher_id === authUser?.id
      ? activeChat?.student
      : activeChat?.teacher);

  // --------------------------------------------------
  // FETCH PENDING MEMBERS COUNT
  // --------------------------------------------------

  useEffect(() => {
    if (!isAdmin || !activeChat?.id) {
      setPendingCount(0);
      return;
    }

    let mounted = true;

    const fetchCount = async () => {
      try {
        const res = await api.get(
          `/api/groups/${activeChat.id}/pending-count`
        );

        if (mounted) {
          setPendingCount(Number(res.data.count) || 0);
        }
      } catch (err) {
        console.error("Pending count error:", err);
      }
    };

    fetchCount();

    return () => {
      mounted = false;
    };
  }, [activeChat?.id, isAdmin]);

  // --------------------------------------------------
  // FETCH USERS
  // --------------------------------------------------

  const fetchUsers = async () => {
    setLoadingUsers(true);

    try {
      const res = await api.get("/api/users");

      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch users error:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // --------------------------------------------------
  // COPY TO CLIPBOARD
  // --------------------------------------------------

  const copyToClipboard = async (value, field) => {
    if (!value) return;

    try {
      await Clipboard.setStringAsync(String(value));

      setCopiedField(field);

      Toast.show({
        type: "success",
        text1: "Copied",
        text2: `${field} copied successfully.`,
      });

      setTimeout(() => {
        setCopiedField((current) =>
          current === field ? null : current
        );
      }, 1500);
    } catch (error) {
      console.error("Copy error:", error);

      Toast.show({
        type: "error",
        text1: "Copy failed",
      });
    }
  };

  // --------------------------------------------------
  // MEMBERS
  // --------------------------------------------------

  const members = activeChat?.members || [];

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      const aIsAdmin = a.pivot?.role === "admin";
      const bIsAdmin = b.pivot?.role === "admin";

      if (aIsAdmin && !bIsAdmin) return -1;
      if (!aIsAdmin && bIsAdmin) return 1;

      return 0;
    });
  }, [members]);

  const visibleMembers = sortedMembers.slice(0, 2);

  const extraCount = Math.max(members.length - 2, 0);

  // --------------------------------------------------
  // SEARCH PRIVATE CHATS
  // --------------------------------------------------

  const filteredSearch = useMemo(() => {
    const privateChats = (chats || []).filter((chat) => {
      if (chat.is_group) return false;

      const other =
        chat.other_user ??
        (chat.teacher || chat.student
          ? chat.teacher_id === authUser?.id
            ? chat.student
            : chat.teacher
          : null);

      return !!other;
    });

    if (!searchTerm.trim()) {
      return privateChats;
    }

    return privateChats.filter((chat) => {
      const other =
        chat.other_user ??
        (chat.teacher || chat.student
          ? chat.teacher_id === authUser?.id
            ? chat.student
            : chat.teacher
          : null);

      const name =
        `${other?.first_name ?? ""} ${other?.last_name ?? ""}`
          .trim()
          .toLowerCase();

      return name.includes(searchTerm.toLowerCase());
    });
  }, [searchTerm, chats, authUser?.id]);

  // --------------------------------------------------
  // DISAPPEARING MODE LABEL
  // --------------------------------------------------

  const disappearingLabel = {
    "24h": "24 hours",
    "7d": "7 days",
    "90d": "90 days",
    off: "Off",
  };

  const currentDisappearMode =
    disappearingLabel[activeChat?.disappearing_mode || "off"] ||
    "Off";

  // --------------------------------------------------
  // PROFILE AVATAR
  // --------------------------------------------------

  const openAvatar = () => {
    if (
      !isGroup &&
      activeChatReelUserIndex !== -1 &&
      hasActiveChatReel
    ) {
      openUserReels(activeChatReelUserIndex);
      return;
    }

    setShowAvatarPreview(true);
  };

  // --------------------------------------------------
  // OPEN PROFILE
  // --------------------------------------------------

  const openProfile = (id) => {
    if (!id) return;

    router.push(`/profile/${id}`);
  };

  // --------------------------------------------------
  // ACTION BUTTON
  // --------------------------------------------------

  const ActionButton = ({
    icon,
    label,
    onPress,
    danger = false,
    warning = false,
  }) => (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="flex-row items-center px-5 py-4 border-b border-gray-100"
    >
      <View className="mr-5">{icon}</View>

      <Text
        className={`flex-1 font-semibold text-sm ${
          danger
            ? "text-red-600"
            : warning
              ? "text-yellow-600"
              : "text-gray-800"
        }`}
      >
        {label}
      </Text>

      <ChevronRight size={19} color="#9CA3AF" />
    </TouchableOpacity>
  );

  // --------------------------------------------------
  // DISAPPEARING MESSAGES ACTION
  // --------------------------------------------------

  const DisappearingAction = () => (
    <TouchableOpacity
      onPress={() => setShowDisappear(true)}
      activeOpacity={0.7}
      className="flex-row items-center px-5 py-4 border-b border-gray-100"
    >
      <TimerReset size={24} color="#6B7280" />

      <View className="flex-1 ml-5">
        <Text className="text-gray-800 font-semibold text-sm">
          Disappearing Messages
        </Text>

        <Text className="text-gray-500 text-xs mt-1">
          {currentDisappearMode}
        </Text>
      </View>

      <ChevronRight size={20} color="#9CA3AF" />
    </TouchableOpacity>
  );

  // --------------------------------------------------
  // MODAL WRAPPER
  // --------------------------------------------------

  const ModalOverlay = ({
    visible,
    onClose,
    children,
    fullScreen = false,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-4 py-6">
        <TouchableOpacity
          activeOpacity={1}
          onPress={onClose}
          className="absolute inset-0"
        />

        <View
          className={`bg-white rounded-2xl overflow-hidden ${
            fullScreen
              ? "w-full flex-1"
              : "w-full max-w-md max-h-[90%]"
          }`}
        >
          {children}
        </View>
      </View>
    </Modal>
  );

  // --------------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------------

  return (
    <View className="flex-1 bg-white rounded-xl overflow-hidden">

      {/* HEADER */}

      <View className="flex-row items-center px-4 py-5 border-b border-gray-200 bg-white">

        {uiMode !== "full" && (
          <TouchableOpacity
            onPress={onHeaderClick}
            className="mr-3"
          >
            <ArrowLeft size={24} color="#374151" />
          </TouchableOpacity>
        )}

        {isGroup ? (
          <>
            <Users size={25} color="#374151" />

            <Text className="text-gray-900 text-lg font-bold ml-3">
              Group's Info
            </Text>
          </>
        ) : (
          <>
            <UserCircle size={25} color="#374151" />

            <Text className="text-gray-900 text-lg font-bold ml-3">
              User's Profile
            </Text>
          </>
        )}
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >

        {/* PROFILE */}

        <View className="items-center p-5 border-b border-gray-200">

          <TouchableOpacity
            onPress={openAvatar}
            activeOpacity={0.8}
            className={`w-24 h-24 rounded-full mb-3 items-center justify-center border-4 ${
              !isGroup && hasActiveChatReel
                ? hasUnviewedActiveChatReel
                  ? "border-green-500"
                  : "border-gray-900"
                : "border-transparent"
            } ${getColor(avatarName)}`}
          >
            {isGroup && activeChat?.image_url ? (
              <Image
                source={{ uri: activeChat.image_url }}
                className="w-full h-full rounded-full"
                resizeMode="cover"
              />
            ) : (
              <Text className="text-white font-bold text-4xl">
                {getInitial(avatarName)}
              </Text>
            )}
          </TouchableOpacity>

          <Text className="text-gray-900 font-bold text-lg text-center">
            {displayName}
          </Text>

          {/* GROUP MEMBERS PREVIEW */}

          {isGroup && (
            <View className="flex-row items-center justify-center flex-wrap mt-3">

              {visibleMembers.map((member) => {
                const isMe = member.id === authUser?.id;
                const memberIsAdmin =
                  member.pivot?.role === "admin";

                return (
                  <View
                    key={member.id}
                    className="flex-row items-center mr-3 mb-2"
                  >
                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center ${getColor(
                        member.first_name
                      )}`}
                    >
                      <Text className="text-white text-xs font-bold">
                        {getInitial(member.first_name)}
                      </Text>
                    </View>

                    <Text className="text-gray-800 text-xs font-semibold ml-1">
                      {isMe ? "You" : member.first_name}
                    </Text>

                    {memberIsAdmin && (
                      <View className="bg-yellow-100 rounded px-1 ml-1">
                        <Text className="text-yellow-800 text-[9px] font-bold">
                          admin
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}

              {extraCount > 0 && (
                <TouchableOpacity
                  onPress={() => setShowMembers(true)}
                  className="bg-gray-200 rounded-full px-3 py-1 mb-2"
                >
                  <Text className="text-gray-800 text-xs font-bold">
                    +{extraCount}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* MEMBER COUNT */}

          {isGroup && (
            <Text className="text-gray-500 text-xs mt-1">
              {activeChat.members_count ||
                activeChat.members?.length ||
                activeChat.users_count ||
                activeChat.users?.length ||
                0}{" "}
              members
            </Text>
          )}

          {/* PENDING MEMBERS */}

          {isGroup && isAdmin && pendingCount > 0 && (
            <TouchableOpacity
              onPress={() => setShowPending(true)}
              className="bg-blue-50 rounded-lg px-4 py-2 mt-3"
            >
              <Text className="text-blue-700 text-sm font-semibold">
                Pending Members ({pendingCount})
              </Text>
            </TouchableOpacity>
          )}

          {/* EMAIL */}

          {!isGroup && user?.email && (
            <TouchableOpacity
              onPress={() =>
                copyToClipboard(user.email, "email")
              }
              className="flex-row items-center mt-3"
            >
              <Text className="text-gray-600 text-sm mr-2">
                {user.email}
              </Text>

              <Copy size={15} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>

        {/* ====================================== */}
        {/* PRIVATE CHAT ACTIONS */}
        {/* ====================================== */}

        {!isGroup && (
          <View>

            <ActionButton
              icon={<UserCircle size={24} color="#6B7280" />}
              label="View Profile"
              onPress={() => openProfile(user?.id)}
            />

            <DisappearingAction />

            <ActionButton
              icon={
                <MessageCircleHeart
                  size={24}
                  color="#6B7280"
                />
              }
              label="New Group Chat"
              onPress={() => setShowModal(true)}
            />

            <ActionButton
              icon={<LinkIcon size={24} color="#6B7280" />}
              label="Group Call Link"
              onPress={() => setShowMeetingModal(true)}
            />

            <ActionButton
              icon={<Shield size={24} color="#6B7280" />}
              label="Encryption"
              onPress={() => setEncryption(true)}
            />

            <ActionButton
              icon={<Shield size={24} color="#6B7280" />}
              label={
                activeChat?.block_info?.blocked
                  ? "Unblock User"
                  : "Block User"
              }
              onPress={() => setShowBlockModal(true)}
            />

            <ActionButton
              icon={<Flag size={24} color="#6B7280" />}
              label="Clear Message"
              onPress={() => setClearMessage(true)}
            />

            <ActionButton
              icon={<Flag size={24} color="#6B7280" />}
              label="Report User"
              onPress={() => setShowReportModal(true)}
            />

            <ActionButton
              icon={<Search size={24} color="#6B7280" />}
              label="Search"
              onPress={() => setShowSearchModal(true)}
            />

            {blockedMe && (
              <ActionButton
                icon={<Trash2 size={24} color="#DC2626" />}
                label="Delete Chat"
                danger
                onPress={() => setChatShowDeleteModal(true)}
              />
            )}
          </View>
        )}

        {/* ====================================== */}
        {/* GROUP ACTIONS */}
        {/* ====================================== */}

        {isGroup && (
          <View>

            <ActionButton
              icon={<Link2 size={24} color="#6B7280" />}
              label="Invite Via Link"
              onPress={() => setShowInviteModal(true)}
            />

            {isAdmin && <DisappearingAction />}

            {isAdmin && (
              <>
                <ActionButton
                  icon={<Settings size={24} color="#6B7280" />}
                  label="Group Setting"
                  onPress={() => setShowSettings(true)}
                />

                <ActionButton
                  icon={<LinkIcon size={24} color="#6B7280" />}
                  label="Group Call Link"
                  onPress={() => setShowMeetingModal(true)}
                />
              </>
            )}

            <ActionButton
              icon={
                <MessageCircleHeart
                  size={24}
                  color="#6B7280"
                />
              }
              label="Add New Member"
              onPress={() => setShowAddModal(true)}
            />

            {isAdmin && (
              <ActionButton
                icon={<Shield size={24} color="#6B7280" />}
                label="Remove Member"
                onPress={() => setShowRemoveModal(true)}
              />
            )}

            {isAdmin && (
              <ActionButton
                icon={<Users size={24} color="#6B7280" />}
                label="Group Permissions"
                onPress={() => setShowGroupMemberModal(true)}
              />
            )}

            <ActionButton
              icon={<Flag size={24} color="#6B7280" />}
              label="Clear Message"
              onPress={() => setClearMessage(true)}
            />

            {!isAdmin && (
              <ActionButton
                icon={<Flag size={24} color="#DC2626" />}
                label="Report Group"
                danger
                onPress={() => setShowReportGroupModal(true)}
              />
            )}

            <ActionButton
              icon={<Search size={24} color="#6B7280" />}
              label="Search"
              onPress={() => setShowGroupSearchModal(true)}
            />

            <ActionButton
              icon={<Users size={24} color="#6B7280" />}
              label="Exit Group"
              onPress={() => setShowExitModal(true)}
            />

            <ActionButton
              icon={<Trash2 size={24} color="#DC2626" />}
              label="Delete Group"
              danger
              onPress={() => setGroupShowDeleteModal(true)}
            />
          </View>
        )}

        {/* COPY FEEDBACK */}

        {copiedField && (
          <View className="bg-green-600 p-3 mx-4 mt-3 rounded-lg">
            <Text className="text-white text-center font-semibold text-sm">
              Copied {copiedField} ✔
            </Text>
          </View>
        )}

      </ScrollView>

      {/* ====================================== */}
      {/* ENCRYPTION */}
      {/* ====================================== */}

      <EncryptionModal
        open={encryption}
        onClose={() => setEncryption(false)}
        chatId={activeChat?.id}
        activeChat={activeChat}
      />

      {/* ====================================== */}
      {/* GROUP MEMBER MANAGER */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showGroupMemberModal}
        onClose={() => setShowGroupMemberModal(false)}
      >
        <GroupMembersManager
          chat={activeChat}
          members={members}
          allUsers={users}
          currentUserId={authUser?.id}
          getColor={getColor}
          getInitial={getInitial}
          onClose={() => setShowGroupMemberModal(false)}
          setActiveChat={setActiveChat}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* PENDING MEMBERS */}
      {/* ====================================== */}

      <PendingMembersModal
        chat={activeChat}
        isOpen={showPending}
        onClose={() => setShowPending(false)}
        authUser={authUser}
        pending={pending}
        setPending={setPending}
      />

      {/* ====================================== */}
      {/* BLOCK USER */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showBlockModal}
        onClose={() => setShowBlockModal(false)}
      >
        <View className="p-5">

          <Text className="text-gray-900 font-bold text-lg text-center mb-3">
            {activeChat?.block_info?.blocked
              ? `Unblock ${user?.first_name || "User"}?`
              : `Block ${user?.first_name || "User"}?`}
          </Text>

          <Text className="text-gray-600 text-sm text-center leading-6 mb-6">
            {activeChat?.block_info?.blocked
              ? "Are you sure you want to unblock this user?"
              : "This person won't be able to message or call you. They may know that you have blocked them."}
          </Text>

          <View className="flex-row justify-end items-center">

            <TouchableOpacity
              onPress={() => setShowBlockModal(false)}
              className="px-4 py-3 mr-2"
            >
              <Text className="text-gray-600 font-semibold">
                Cancel
              </Text>
            </TouchableOpacity>

            <BlockButton
              activeChat={activeChat}
              authUser={authUser}
              chatPartner={user}
              setActiveChat={setActiveChat}
              setChats={setChats}
            />

          </View>
        </View>
      </ModalOverlay>

      {/* ====================================== */}
      {/* DELETE GROUP */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showGroupDeleteModal}
        onClose={() => setGroupShowDeleteModal(false)}
      >
        <DeleteGroupModal
          chat={activeChat}
          onClose={() => setGroupShowDeleteModal(false)}
          setChats={setChats}
          setActiveChat={setActiveChat}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* DELETE CHAT */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showChatDeleteModal}
        onClose={() => setChatShowDeleteModal(false)}
      >
        <DeleteChatModal
          chat={activeChat}
          onClose={() => setChatShowDeleteModal(false)}
          setChats={setChats}
          setActiveChat={setActiveChat}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* REMOVE MEMBER */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showRemoveModal}
        onClose={() => setShowRemoveModal(false)}
      >
        <RemoveMemberModal
          chat={activeChat}
          currentUserId={authUser?.id}
          onClose={() => setShowRemoveModal(false)}
          setActiveChat={setActiveChat}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* ADD MEMBER */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
      >
        <AddMemberModal
          setActiveChat={setActiveChat}
          chat={{
            ...activeChat,
            all_chats: chats,
          }}
          onClose={() => setShowAddModal(false)}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* GROUP SETTINGS */}
      {/* ====================================== */}

      <GroupSettingsModal
        chat={activeChat}
        setChat={setActiveChat}
        setShowModal={setShowSettings}
        visible={showSettings}
        onClose={() => setShowSettings(false)}
      />

      {/* ====================================== */}
      {/* INVITE LINK */}
      {/* ====================================== */}

      <InviteViaLinkModal
        chat={activeChat}
        onClose={() => setShowInviteModal(false)}
        visible={showInviteModal}
      />

      {/* ====================================== */}
      {/* GROUP MEMBERS LIST */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showMembers}
        onClose={() => setShowMembers(false)}
      >
        <View className="p-4 max-h-[80%]">

          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-gray-900 font-bold text-lg">
              Group Members
            </Text>

            <TouchableOpacity
              onPress={() => setShowMembers(false)}
            >
              <X size={22} color="#374151" />
            </TouchableOpacity>
          </View>

          <ScrollView>
            {members.map((member) => (
              <TouchableOpacity
                key={member.id}
                onPress={() => {
                  setShowMembers(false);
                  openProfile(member.id);
                }}
                className="flex-row items-center py-3 border-b border-gray-100"
              >
                <View
                  className={`w-10 h-10 rounded-full items-center justify-center ${getColor(
                    member.first_name
                  )}`}
                >
                  <Text className="text-white font-bold">
                    {getInitial(member.first_name)}
                  </Text>
                </View>

                <Text className="text-gray-800 text-sm font-medium ml-3 flex-1">
                  {member.first_name} {member.last_name}
                </Text>

                {member.pivot?.role === "admin" && (
                  <Text className="text-yellow-700 text-xs font-semibold">
                    Admin
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          <TouchableOpacity
            onPress={() => setShowMembers(false)}
            className="mt-4 bg-gray-200 rounded-lg py-3 items-center"
          >
            <Text className="text-gray-800 font-semibold">
              Close
            </Text>
          </TouchableOpacity>
        </View>
      </ModalOverlay>

      {/* ====================================== */}
      {/* DISAPPEARING MESSAGES */}
      {/* ====================================== */}

      <DisappearingMessagesModal
        chat={activeChat}
        visible={showDisappear}
        onClose={() => setShowDisappear(false)}
        onUpdated={(mode) => {
          setActiveChat((prev) => ({
            ...prev,
            disappearing_mode: mode,
          }));

          setShowDisappear(false);
        }}
      />

      {/* ====================================== */}
      {/* REPORT USER */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
      >
        <ReportModal
          chat={activeChat}
          onClose={() => setShowReportModal(false)}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* REPORT GROUP */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showReportGroupModal}
        onClose={() => setShowReportGroupModal(false)}
      >
        <ReportGroupModal
          chat={activeChat}
          onClose={() => setShowReportGroupModal(false)}
        />
      </ModalOverlay>

      {/* ====================================== */}
      {/* EXIT GROUP */}
      {/* ====================================== */}

      <ExitGroupModal
        chat={activeChat}
        visible={showExitModal}
        onClose={() => setShowExitModal(false)}
      />

      {/* ====================================== */}
      {/* CREATE GROUP */}
      {/* ====================================== */}

      <CreateGroupModal
        chats={chats}
        visible={showModal}
        onClose={() => setShowModal(false)}
        loadingUsers={loadingUsers}
        setChats={setChats}
        setActiveChat={setActiveChat}
      />

      {/* ====================================== */}
      {/* SEARCH PRIVATE CHAT */}
      {/* ====================================== */}

      <Modal
        visible={showSearchModal}
        animationType="slide"
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View className="flex-1 bg-white">

          <View className="p-4 border-b border-gray-200 flex-row items-center justify-between">
            <Text className="text-gray-900 font-bold text-lg">
              Search Chat
            </Text>

            <TouchableOpacity
              onPress={() => setShowSearchModal(false)}
            >
              <X size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <View className="p-3 border-b border-gray-100">
            <View className="flex-row items-center bg-gray-100 rounded-xl px-3">
              <Search size={20} color="#6B7280" />

              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Search user..."
                placeholderTextColor="#9CA3AF"
                className="flex-1 py-3 px-3 text-gray-900"
              />

              {searchTerm.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchTerm("")}
                >
                  <X size={18} color="#6B7280" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <ScrollView>
            {filteredSearch.length === 0 ? (
              <View className="items-center py-10">
                <Search size={35} color="#9CA3AF" />

                <Text className="text-gray-400 mt-3">
                  No users found
                </Text>
              </View>
            ) : (
              filteredSearch.map((chat) => {
                const chatUser =
                  chat.other_user ??
                  (chat.teacher_id === authUser?.id
                    ? chat.student
                    : chat.teacher);

                return (
                  <TouchableOpacity
                    key={chat.id}
                    onPress={() => {
                      setShowSearchModal(false);
                      openChat(chat);
                    }}
                    activeOpacity={0.7}
                    className="flex-row items-center p-4 border-b border-gray-100"
                  >
                    <View
                      className={`w-11 h-11 rounded-full items-center justify-center ${getColor(
                        chatUser?.first_name
                      )}`}
                    >
                      <Text className="text-white font-bold">
                        {getInitial(chatUser?.first_name)}
                      </Text>
                    </View>

                    <View className="flex-1 ml-3">
                      <Text className="text-gray-900 font-semibold">
                        {chatUser?.first_name}{" "}
                        {chatUser?.last_name}
                      </Text>
                    </View>

                    <ChevronRight
                      size={20}
                      color="#9CA3AF"
                    />
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* ====================================== */}
      {/* CLEAR CHAT */}
      {/* ====================================== */}

      <ClearChatModal
        chatId={activeChat?.id}
        visible={clearMessage}
        onClose={() => setClearMessage(false)}
        onCleared={() => setMessages([])}
      />

      {/* ====================================== */}
      {/* GROUP CALL */}
      {/* ====================================== */}

      <GenerateLinkCall
        incomingCall={incomingCall}
        setIncomingCall={setIncomingCall}
        showMeetingModal={showMeetingModal}
        setShowMeetingModal={setShowMeetingModal}
        generatedMeeting={generatedMeeting}
        setGeneratedMeeting={setGeneratedMeeting}
        selectedExpiry={selectedExpiry}
        setSelectedExpiry={setSelectedExpiry}
        setForwardMessage={setForwardMessage}
        setCallMode={setCallMode}
      />

      {/* ====================================== */}
      {/* GROUP SEARCH */}
      {/* ====================================== */}

      <ModalOverlay
        visible={showGroupSearchModal}
        onClose={() => setShowGroupSearchModal(false)}
        fullScreen
      >
        <GroupSearch
          members={members}
          openChat={openChat}
          getColor={getColor}
          getInitial={getInitial}
          showMemberSearchModal={showGroupSearchModal}
          setShowMemberSearchModal={setShowGroupSearchModal}
        />
      </ModalOverlay>

    </View>
  );
}
