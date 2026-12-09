
import { useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  Search,
  UserCircle,
  Vote,
  Link2,
  Shield,
  LogOut,
  Trash2,
  X,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

import AddCommunityMemberModal from "./AddCommunityMemberModal";
import RemoveCommunityMemberModal from "./RemoveCommunityMemberModal";
import CommunitySearch from "./CommunitySearch";
import ClearCommunityModal from "./ClearCommunityModal";
import DeleteCommunityModal from "./DeleteCommunityModal";
import AdminDeleteCommunityModal from "./AdminDeleteCommunityModal";
import InviteViaLinkModal from "./InviteViaLinkModal";
import { ReportCommunityModal } from "./ReportCommunityModal";
import PollVotingModal from "./poll/CreatePollVotingModal";

export default function CommunityActions({
  community,
  setCommunities,
  setExploreCommunities,
  activeCommunity,
  setActiveCommunity,
  setCommunityMessages,
  isAdmin,
  authUser,
  setMessages,
  onBack,
  communityMessagesCache,
}) {
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState(null);

  const [unfollowLoading, setUnfollowLoading] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showPollVotingModal, setShowPollVotingModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [showCommunitySearchModal, setShowCommunitySearchModal] =
    useState(false);
  const [communityClearMessage, setCommunityClearMessage] = useState(false);
  const [communityDeleteMessage, setCommunityDeleteMessage] = useState(false);
  const [adminCommunityDeleteMessage, setAdminCommunityDeleteMessage] =
    useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showReportCommunityModal, setShowReportCommunityModal] =
    useState(false);

  const colors = [
    "#f87171",
    "#60a5fa",
    "#4ade80",
    "#c084fc",
    "#f472b6",
    "#facc15",
    "#fb923c",
    "#818cf8",
    "#2dd4bf",
    "#22d3ee",
    "#34d399",
    "#a3e635",
    "#fbbf24",
    "#fb7185",
    "#e879f9",
    "#a78bfa",
    "#38bdf8",
    "#94a3b8",
    "#9ca3af",
    "#a1a1aa",
    "#a8a29e",
    "#a3a3a3",
    "#ef4444",
    "#3b82f6",
  ];

  const getColor = (name = "") => {
    const index =
      (name.charCodeAt(0) || 0) % colors.length;

    return colors[index];
  };

  const getInitial = (name) => {
    if (!name) return "?";
    return name.charAt(0).toUpperCase();
  };

  const members = activeCommunity?.members || [];

  // UNFOLLOW COMMUNITY
  const handleUnfollowCommunity = async (selected) => {
    if (!selected?.id || unfollowLoading !== null) return;

    try {
      setUnfollowLoading(selected.id);

      await api.post(
        `/api/communities/${selected.id}/unfollow`
      );

      setCommunities((prev) =>
        prev.filter((item) => item.id !== selected.id)
      );

      setExploreCommunities?.((prev) => [
        {
          ...selected,
          membership_status: "left",
        },
        ...prev.filter((item) => item.id !== selected.id),
      ]);

      if (
        Number(activeCommunity?.id) === Number(selected.id)
      ) {
        setActiveCommunity(null);
        setCommunityMessages([]);
      }

      setShowLeaveModal(false);
      setSelectedCommunity(null);

      Toast.show({
        type: "success",
        text1: `You unfollowed ${selected.community_name}.`,
      });
    } catch (error) {
      console.error(
        "Failed to unfollow:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1: "Failed to unfollow community.",
      });
    } finally {
      setUnfollowLoading(null);
    }
  };

  return (
    <View className="w-full">

      {/* MENU BUTTONS */}

      <MenuButton
        label="Search"
        icon={Search}
        onPress={() => setShowCommunitySearchModal(true)}
      />

      {isAdmin && (
        <MenuButton
          label="Add Member to Channel"
          icon={UserCircle}
          onPress={() => setShowAddModal(true)}
        />
      )}

      {isAdmin && (
        <MenuButton
          label="Poll Voting"
          icon={Vote}
          onPress={() => setShowPollVotingModal(true)}
        />
      )}

      {!isAdmin && (
        <MenuButton
          label="Report Channel"
          icon={UserCircle}
          onPress={() => setShowReportCommunityModal(true)}
        />
      )}

      {isAdmin && (
        <MenuButton
          label="Invite Via Link"
          icon={Link2}
          onPress={() => setShowInviteModal(true)}
        />
      )}

      {isAdmin && (
        <MenuButton
          label="Remove Member in Channel"
          icon={Shield}
          onPress={() => setShowRemoveModal(true)}
        />
      )}

      {!isAdmin && (
        <MenuButton
          label="Unfollow Channel"
          icon={LogOut}
          onPress={() => {
            setSelectedCommunity(community);
            setShowLeaveModal(true);
          }}
        />
      )}

      {isAdmin && (
        <MenuButton
          label="Clear Channel Message"
          icon={Trash2}
          onPress={() => setCommunityClearMessage(true)}
        />
      )}

      {!isAdmin && (
        <MenuButton
          label="Delete Channel"
          icon={Trash2}
          onPress={() => setCommunityDeleteMessage(true)}
        />
      )}

      {isAdmin && (
        <MenuButton
          label="Delete Channel"
          icon={Trash2}
          onPress={() => setAdminCommunityDeleteMessage(true)}
        />
      )}

      {/* UNFOLLOW CONFIRMATION */}

      <Modal
        visible={showLeaveModal && !!selectedCommunity}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (unfollowLoading === null) {
            setShowLeaveModal(false);
            setSelectedCommunity(null);
          }
        }}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="bg-white w-full max-w-sm rounded-2xl p-6">

            <View className="flex-row justify-between items-center">
              <Text className="text-lg text-gray-900 font-bold">
                Unfollow Channel?
              </Text>

              <Pressable
                disabled={unfollowLoading !== null}
                onPress={() => {
                  setShowLeaveModal(false);
                  setSelectedCommunity(null);
                }}
              >
                <X size={21} color="#6b7280" />
              </Pressable>
            </View>

            <Text className="mt-3 text-sm text-gray-600 leading-6">
              You will stop receiving updates from{" "}
              <Text className="font-bold text-gray-900">
                {selectedCommunity?.community_name}
              </Text>
              . You can follow it again later from Explore.
            </Text>

            <View className="mt-6 flex-row justify-end gap-3">

              {/* CANCEL */}
              <Pressable
                disabled={unfollowLoading !== null}
                onPress={() => {
                  setShowLeaveModal(false);
                  setSelectedCommunity(null);
                }}
                className="px-4 py-3 rounded-lg border border-gray-300"
              >
                <Text className="text-gray-800 font-semibold">
                  Cancel
                </Text>
              </Pressable>

              {/* CONFIRM */}
              <Pressable
                onPress={() =>
                  handleUnfollowCommunity(selectedCommunity)
                }
                disabled={unfollowLoading !== null}
                className={`px-4 py-3 rounded-lg min-w-[125px] items-center justify-center ${
                  unfollowLoading === selectedCommunity?.id
                    ? "bg-red-400"
                    : "bg-red-600"
                }`}
              >
                {unfollowLoading === selectedCommunity?.id ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator
                      size="small"
                      color="white"
                    />
                    <Text className="text-white font-semibold">
                      Leaving
                    </Text>
                  </View>
                ) : (
                  <Text className="text-white font-semibold">
                    Leave Channel
                  </Text>
                )}
              </Pressable>

            </View>
          </View>
        </View>
      </Modal>

      {/* ADD MEMBER */}
      {showAddModal && (
        <AddCommunityMemberModal
          communityId={activeCommunity?.id}
          onClose={() => setShowAddModal(false)}
          setActiveCommunity={setActiveCommunity}
        />
      )}

      {/* REMOVE MEMBER */}
      {showRemoveModal && (
        <RemoveCommunityMemberModal
          chat={activeCommunity}
          onClose={() => setShowRemoveModal(false)}
          currentUserId={authUser?.id}
          setActiveCommunity={setActiveCommunity}
        />
      )}

      {/* COMMUNITY SEARCH */}
      {showCommunitySearchModal && (
        <CommunitySearch
          members={members}
          getColor={getColor}
          getInitial={getInitial}
          showCommunitySearchModal={showCommunitySearchModal}
          setShowCommunitySearchModal={setShowCommunitySearchModal}
        />
      )}

      {/* REPORT COMMUNITY */}
      {showReportCommunityModal && (
        <ReportCommunityModal
          community={activeCommunity}
          onClose={() => setShowReportCommunityModal(false)}
        />
      )}

      {/* CLEAR COMMUNITY */}
      {communityClearMessage && (
        <ClearCommunityModal
          communityId={activeCommunity?.id}
          onClose={() => setCommunityClearMessage(false)}
          onCleared={() => setMessages([])}
        />
      )}

      {/* DELETE COMMUNITY */}
      {communityDeleteMessage && (
        <DeleteCommunityModal
          community={activeCommunity}
          onClose={() => setCommunityDeleteMessage(false)}
          setCommunities={setCommunities}
          setActiveCommunity={setActiveCommunity}
        />
      )}

      {/* INVITE VIA LINK */}
      {showInviteModal && (
        <InviteViaLinkModal
          community={activeCommunity}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {/* ADMIN DELETE COMMUNITY */}
      {adminCommunityDeleteMessage && (
        <AdminDeleteCommunityModal
          activeCommunity={activeCommunity}
          onClose={() => setAdminCommunityDeleteMessage(false)}
          setCommunities={setCommunities}
          setActiveCommunity={setActiveCommunity}
        />
      )}

      {/* POLL VOTING */}
      {showPollVotingModal && (
        <PollVotingModal
          community={activeCommunity}
          setMessages={setMessages}
          onClose={() => setShowPollVotingModal(false)}
          onBack={onBack}
          communityMessagesCache={communityMessagesCache}
          activeCommunity={activeCommunity}
          setCommunityMessages={setCommunityMessages}
        />
      )}

    </View>
  );
}


// REUSABLE MENU BUTTON
function MenuButton({
  label,
  onPress,
  icon: Icon,
}) {
  return (
    <Pressable
      onPress={onPress}
      className="w-full flex-row items-center justify-between px-4 py-3 rounded-xl active:bg-gray-700"
    >
      <View className="flex-row items-center gap-3">
        {Icon && (
          <Icon
            size={25}
            color="currentColor"
          />
        )}

        <Text className="font-medium text-base text-gray-900">
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
