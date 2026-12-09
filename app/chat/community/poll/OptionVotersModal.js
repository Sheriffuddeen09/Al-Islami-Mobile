
import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import { X, Users, Check } from "lucide-react-native";

import api from "../../../Api/axios";

export default function OptionVotersModal({
  option,
  onClose,
}) {
  const [loading, setLoading] = useState(true);
  const [voters, setVoters] = useState([]);

  useEffect(() => {
    if (!option?.id) {
      setVoters([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchVoters = async () => {
      try {
        setLoading(true);

        const { data } = await api.get(
          `/api/community/poll/options/${option.id}/voters`
        );

        if (!cancelled) {
          setVoters(data.voters || []);
        }
      } catch (error) {
        console.error(
          "Fetch voters error:",
          error.response?.data || error
        );

        if (!cancelled) {
          setVoters([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchVoters();

    return () => {
      cancelled = true;
    };
  }, [option?.id]);

  const getInitial = (voter) =>
    voter?.first_name?.charAt(0)?.toUpperCase() || "?";

  return (
    <Modal
      visible={!!option}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-center px-4 py-6">
        <View className="bg-white rounded-2xl w-full max-w-md self-center overflow-hidden max-h-[85%]">

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">
            <View className="flex-row items-center gap-3 flex-1">
              <View className="w-10 h-10 rounded-full bg-green-100 items-center justify-center">
                <Users size={20} color="#16a34a" />
              </View>

              <View className="flex-1">
                <Text className="font-bold text-lg text-gray-900">
                  Voters
                </Text>

                <Text
                  className="text-sm text-gray-500"
                  numberOfLines={2}
                >
                  {option?.option}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center ml-2"
            >
              <X size={20} color="#374151" />
            </Pressable>
          </View>

          {/* BODY */}
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
          >
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <View
                  key={index}
                  className="flex-row items-center gap-3 px-5 py-4 border-b border-gray-100"
                >
                  <View className="w-12 h-12 rounded-full bg-gray-200" />

                  <View className="flex-1">
                    <View className="h-4 w-40 bg-gray-200 rounded mb-2" />

                    <View className="h-3 w-20 bg-gray-100 rounded" />
                  </View>

                  <ActivityIndicator
                    size="small"
                    color="#9ca3af"
                  />
                </View>
              ))
            ) : voters.length === 0 ? (
              <View className="p-8 items-center justify-center">
                <Users size={35} color="#9ca3af" />

                <Text className="text-gray-500 text-center mt-3">
                  Nobody has voted yet.
                </Text>
              </View>
            ) : (
              voters.map((voter) => (
                <View
                  key={voter.id}
                  className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100"
                >
                  <View className="flex-row items-center gap-3 flex-1">
                    {voter.image ? (
                      <Image
                        source={{ uri: voter.image }}
                        className="w-12 h-12 rounded-full bg-gray-100"
                        resizeMode="cover"
                      />
                    ) : (
                      <View className="w-12 h-12 rounded-full bg-blue-600 items-center justify-center">
                        <Text className="text-white text-lg font-bold">
                          {getInitial(voter)}
                        </Text>
                      </View>
                    )}

                    <View className="flex-1">
                      <Text
                        className="font-semibold text-gray-900"
                        numberOfLines={1}
                      >
                        {voter.first_name} {voter.last_name}
                      </Text>

                      <Text className="text-xs text-gray-500 mt-1">
                        Member
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-green-100 ml-2">
                    <Check size={13} color="#15803d" />

                    <Text className="text-green-700 text-xs font-semibold">
                      Voted
                    </Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>

          {/* FOOTER */}
          <View className="border-t border-gray-200 px-5 py-4 flex-row items-center justify-between bg-gray-50">
            <Text className="text-sm text-gray-700">
              {voters.length === 1
                ? "Person voted"
                : "People voted"}
            </Text>

            <Text className="font-bold text-gray-900">
              {voters.length}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}
