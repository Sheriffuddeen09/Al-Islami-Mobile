
import { useMemo, useState } from "react";

import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  FlatList,
} from "react-native";

import { Search, X, Users } from "lucide-react-native";
import { useRouter } from "expo-router";

export default function CommunitySearch({
  members = [],
  getColor,
  getInitial,
  showCommunitySearchModal,
  setShowCommunitySearchModal,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const router = useRouter();

  // FILTER MEMBERS
  const filteredCommunities = useMemo(() => {
    if (!searchTerm.trim()) return members;

    return members.filter((member) => {
      const name = `${member.first_name || ""} ${
        member.last_name || ""
      }`.toLowerCase();

      return name.includes(searchTerm.toLowerCase().trim());
    });
  }, [searchTerm, members]);

  const closeModal = () => {
    setShowCommunitySearchModal(false);
    setSearchTerm("");
  };

  const viewProfile = (member) => {
    closeModal();
    router.push(`/profile/${member.id}`);
  };

  const renderMember = ({ item }) => {
    const color = getColor?.(item.first_name) || "bg-gray-500";
    const initial =
      getInitial?.(item.first_name) ||
      item.first_name?.charAt(0)?.toUpperCase() ||
      "?";

    return (
      <View className="flex-row items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">

        {/* MEMBER DETAILS */}
        <View className="flex-row items-center gap-3 flex-1">

          {/* AVATAR */}
          <View
            className={`w-11 h-11 rounded-full items-center justify-center ${color}`}
          >
            <Text className="text-white text-sm font-bold">
              {initial}
            </Text>
          </View>

          {/* NAME */}
          <View className="flex-1">
            <Text
              className="text-gray-900 font-semibold"
              numberOfLines={1}
            >
              {item.first_name} {item.last_name}
            </Text>
          </View>
        </View>

        {/* VIEW PROFILE */}
        <Pressable
          onPress={() => viewProfile(item)}
          className="bg-blue-600 px-4 py-2 rounded-lg active:bg-blue-700"
        >
          <Text className="text-white text-xs font-semibold">
            View
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <Modal
      visible={!!showCommunitySearchModal}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeModal}
    >
      <View className="flex-1 bg-black/50 justify-center items-center px-4">

        <View className="bg-white w-full max-w-md h-[500px] rounded-2xl overflow-hidden">

          {/* HEADER */}
          <View className="flex-row items-center justify-between p-4 border-b border-gray-200">

            <View className="flex-row items-center gap-2">
              <Search size={20} color="#111827" />

              <Text className="text-gray-900 font-semibold text-lg">
                Search Communities
              </Text>
            </View>

            <Pressable
              onPress={closeModal}
              className="w-9 h-9 items-center justify-center rounded-full active:bg-gray-100"
            >
              <X size={22} color="#374151" />
            </Pressable>
          </View>

          {/* SEARCH INPUT */}
          <View className="p-3 border-b border-gray-200">
            <View className="flex-row items-center bg-gray-50 border border-gray-300 rounded-xl px-3">

              <Search size={18} color="#9ca3af" />

              <TextInput
                value={searchTerm}
                onChangeText={setSearchTerm}
                placeholder="Search member..."
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
                className="flex-1 px-3 py-3 text-gray-900"
              />

              {searchTerm.length > 0 && (
                <Pressable onPress={() => setSearchTerm("")}>
                  <X size={18} color="#6b7280" />
                </Pressable>
              )}
            </View>
          </View>

          {/* RESULTS */}
          <FlatList
            data={filteredCommunities}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderMember}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center py-16">
                <Users size={35} color="#9ca3af" />

                <Text className="text-gray-600 text-sm mt-3">
                  No members found
                </Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
}
