
import { useMemo, useState } from "react";

import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  Search,
  Shield,
  X,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function GroupMembersManager({
  chat,
  members = [],
  currentUserId,
  getColor,
  getInitial,
  setActiveChat,
  onClose,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  // ============================================
  // CHECK ADMIN PERMISSION
  // ============================================

  const isAdmin = members.some(
    (m) =>
      String(m.id) === String(currentUserId) &&
      m.role === "admin"
  );

  // ============================================
  // FILTER MEMBERS
  // ============================================

  const filteredMembers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return members.filter((member) => {
      const name = `${member.first_name || ""} ${
        member.last_name || ""
      }`.toLowerCase();

      return name.includes(term);
    });
  }, [searchTerm, members]);

  // ============================================
  // TOGGLE ADMIN
  // ============================================

  const handleToggleAdmin = async (userId, currentRole) => {
    if (loadingId !== null) return;

    try {
      setLoadingId(userId);

      await api.post(
        `/api/groups/${chat.id}/toggle-admin`,
        {
          user_id: userId,
          action: currentRole === "admin" ? "remove" : "make",
        }
      );

      // Update active chat immediately.
      setActiveChat((prev) => {
        if (!prev) return prev;

        return {
          ...prev,
          members: (prev.members || []).map((member) =>
            String(member.id) === String(userId)
              ? {
                  ...member,
                  role:
                    member.role === "admin"
                      ? "member"
                      : "admin",
                }
              : member
          ),
        };
      });

      Toast.show({
        type: "success",
        text1:
          currentRole === "admin"
            ? "Admin role removed"
            : "Member promoted to admin",
      });
    } catch (err) {
      console.error(
        "Toggle admin error:",
        err.response?.data || err.message
      );

      Toast.show({
        type: "error",
        text1:
          err.response?.data?.message ||
          "Failed to update member role",
      });
    } finally {
      setLoadingId(null);
    }
  };

  // ============================================
  // AVATAR COLORS
  // ============================================

  const resolveColor = (name) => {
    try {
      const color = getColor?.(name || "");

      // Supports Tailwind classes or hex color strings.
      return color || "#16A34A";
    } catch {
      return "#16A34A";
    }
  };

  const resolveInitial = (name) => {
    try {
      return getInitial?.(name || "") || "?";
    } catch {
      return "?";
    }
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/50 items-center justify-center px-4">
        <View className="bg-white w-full max-w-[360px] rounded-2xl shadow-xl overflow-hidden max-h-[75%]">
          {/* ============================================
              HEADER
          ============================================ */}

          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">
            <Text className="font-bold text-lg text-gray-900">
              Administer
            </Text>

            <Pressable
              onPress={onClose}
              hitSlop={10}
              className="p-2 rounded-full active:bg-gray-100"
            >
              <X size={20} color="#374151" />
            </Pressable>
          </View>

          {/* ============================================
              SEARCH
          ============================================ */}

          <View className="p-3 border-b border-gray-200">
            <View className="flex-row items-center border border-gray-300 rounded-xl px-3">
              <Search
                size={17}
                color="#6B7280"
              />

              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Search members..."
                placeholderTextColor="#9CA3AF"
                className="flex-1 px-3 py-3 text-gray-900 text-sm"
                autoCapitalize="none"
                returnKeyType="search"
              />

              {searchTerm.length > 0 && (
                <Pressable
                  onPress={() => setSearchTerm("")}
                >
                  <X
                    size={17}
                    color="#9CA3AF"
                  />
                </Pressable>
              )}
            </View>
          </View>

          {/* ============================================
              MEMBERS LIST
          ============================================ */}

          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {filteredMembers.length === 0 ? (
              <View className="py-8 items-center">
                <Text className="text-gray-400 text-sm">
                  No members found
                </Text>
              </View>
            ) : (
              filteredMembers.map((member) => {
                const isLoading =
                  loadingId === member.id;

                const isCurrentUser =
                  String(member.id) ===
                  String(currentUserId);

                return (
                  <MemberRow
                    key={member.id}
                    user={member}
                    role={member.role}
                    loading={isLoading}
                    isAdmin={isAdmin}
                    isCurrentUser={isCurrentUser}
                    avatarColor={resolveColor(member.first_name)}
                    initial={resolveInitial(member.first_name)}
                    onToggleAdmin={() =>
                      handleToggleAdmin(
                        member.id,
                        member.role
                      )
                    }
                  />
                );
              })
            )}
          </ScrollView>

          {/* FOOTER */}
          <View className="border-t border-gray-100 px-4 py-3">
            <Text className="text-xs text-gray-400 text-center">
              {members.length}{" "}
              {members.length === 1 ? "member" : "members"}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ============================================
// MEMBER ROW
// ============================================

function MemberRow({
  user,
  role,
  loading,
  isAdmin,
  isCurrentUser,
  avatarColor,
  initial,
  onToggleAdmin,
}) {
  const firstName = user.first_name || "";
  const lastName = user.last_name || "";

  const fullName = `${firstName} ${lastName}`.trim();

  const isHexColor =
    typeof avatarColor === "string" &&
    /^#[0-9A-F]{3,8}$/i.test(avatarColor);

  return (
    <View className="flex-row items-center justify-between px-3 py-3 border-b border-gray-100">
      {/* USER DETAILS */}
      <View className="flex-row items-center gap-3 flex-1">
        <View
          style={
            isHexColor
              ? { backgroundColor: avatarColor }
              : undefined
          }
          className={`w-10 h-10 rounded-full items-center justify-center ${
            isHexColor ? "" : avatarColor
          }`}
        >
          <Text className="text-white text-sm font-bold">
            {initial}
          </Text>
        </View>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="text-sm font-medium text-gray-900"
          >
            {fullName || "Unknown member"}
          </Text>

          <Text className="text-xs text-gray-500 capitalize mt-1">
            {role || "member"}
            {isCurrentUser ? " (You)" : ""}
          </Text>
        </View>
      </View>

      {/* ADMIN ACTION */}
      {isAdmin && !isCurrentUser && (
        <View className="ml-2">
          {loading ? (
            <View className="bg-green-500 p-2.5 rounded-lg">
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            </View>
          ) : (
            <Pressable
              onPress={onToggleAdmin}
              className="flex-row items-center gap-1 px-2.5 py-2 rounded-lg bg-green-500 active:bg-green-600"
            >
              <Shield
                size={14}
                color="#FFFFFF"
              />

              <Text className="text-white text-xs font-semibold">
                {role === "admin"
                  ? "Remove Admin"
                  : "Make Admin"}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
