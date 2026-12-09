
import { useMemo, useState } from "react";

import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
} from "react-native";

import {
  Search,
  X,
  UserRound,
} from "lucide-react-native";

import { useRouter } from "expo-router";

export default function MemberSearch({
  members = [],
  getColor,
  getInitial,
  showMemberSearchModal,
  setShowMemberSearchModal,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const router = useRouter();

  // ============================================
  // FILTER MEMBERS
  // ============================================

  const filteredMembers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    if (!term) return members;

    return members.filter((member) => {
      const name = `${member.first_name || ""} ${
        member.last_name || ""
      }`.toLowerCase();

      return name.includes(term);
    });
  }, [searchTerm, members]);

  // ============================================
  // AVATAR HELPERS
  // ============================================

  const resolveColor = (name) => {
    try {
      return getColor?.(name || "") || "#16A34A";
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

  // ============================================
  // OPEN PROFILE
  // ============================================

  const openProfile = (member) => {
    setShowMemberSearchModal(false);
    setSearchTerm("");

    router.push(`/profile/${member.id}`);
  };

  return (
    <>
      {/* ============================================
          SEARCH BUTTON
      ============================================ */}

      <Pressable
        onPress={() => setShowMemberSearchModal(true)}
        className="p-2 rounded-full active:bg-gray-100"
        hitSlop={8}
      >
        <Search
          size={20}
          color="#374151"
        />
      </Pressable>

      {/* ============================================
          SEARCH MODAL
      ============================================ */}

      <Modal
        visible={showMemberSearchModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() =>
          setShowMemberSearchModal(false)
        }
      >
        <View className="flex-1 bg-black/50 items-center justify-center px-4">
          <View className="bg-white w-full max-w-md h-[500px] rounded-2xl shadow-xl overflow-hidden">
            {/* HEADER */}
            <View className="p-4 border-b border-gray-200 flex-row justify-between items-center">
              <Text className="font-semibold text-lg text-gray-900">
                Search Members
              </Text>

              <Pressable
                onPress={() =>
                  setShowMemberSearchModal(false)
                }
                hitSlop={10}
                className="p-1"
              >
                <X
                  size={23}
                  color="#374151"
                />
              </Pressable>
            </View>

            {/* SEARCH INPUT */}
            <View className="p-3 border-b border-gray-200">
              <View className="flex-row items-center border border-gray-300 rounded-xl px-3">
                <Search
                  size={18}
                  color="#9CA3AF"
                />

                <TextInput
                  value={searchTerm}
                  onChangeText={setSearchTerm}
                  placeholder="Search member..."
                  placeholderTextColor="#9CA3AF"
                  className="flex-1 px-3 py-3 text-gray-900 text-sm"
                  autoCapitalize="none"
                  autoCorrect={false}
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

            {/* RESULTS */}
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {filteredMembers.length === 0 ? (
                <View className="flex-1 items-center justify-center py-10">
                  <UserRound
                    size={35}
                    color="#9CA3AF"
                  />

                  <Text className="text-center text-gray-400 p-3">
                    No members found
                  </Text>
                </View>
              ) : (
                filteredMembers.map((member) => {
                  const firstName = member.first_name || "";
                  const lastName = member.last_name || "";

                  const avatarColor = resolveColor(firstName);

                  const isHexColor =
                    typeof avatarColor === "string" &&
                    /^#[0-9A-F]{3,8}$/i.test(avatarColor);

                  return (
                    <View
                      key={member.id}
                      className="flex-row items-center justify-between gap-3 p-3 border-b border-gray-100"
                    >
                      {/* LEFT SIDE */}
                      <View className="flex-row items-center gap-3 flex-1">
                        {/* AVATAR */}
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
                            {resolveInitial(firstName)}
                          </Text>
                        </View>

                        {/* NAME */}
                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            className="font-medium text-gray-900 text-sm"
                          >
                            {firstName} {lastName}
                          </Text>
                        </View>
                      </View>

                      {/* VIEW PROFILE */}
                      <Pressable
                        onPress={() => openProfile(member)}
                        className="bg-blue-600 px-4 py-2 rounded-lg active:bg-blue-700"
                      >
                        <Text className="text-xs text-white font-semibold">
                          View
                        </Text>
                      </Pressable>
                    </View>
                  );
                })
              )}
            </ScrollView>

            {/* FOOTER */}
            <View className="border-t border-gray-100 py-3 px-4">
              <Text className="text-center text-xs text-gray-400">
                {filteredMembers.length}{" "}
                {filteredMembers.length === 1
                  ? "member found"
                  : "members found"}
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
