
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  Text,
  Pressable,
  View,
} from "react-native";
import { VideoView, useVideoPlayer } from "expo-video";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  LoaderCircle,
  Badge,
  CheckCircle,
  X,
  Lock,
  MapPin,
  Globe2,
  Clock,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react-native";
import Toast from "react-native-toast-message";
import api from "../Api/axios";

const visibilityOptions = [
  {
    value: "25",
    title: "1/4 of Locations",
    shortTitle: "1/4 Locations",
    description:
      "Your advertisement will be visible beyond your own location to approximately one quarter of available locations.",
    badges: 50,
    months: 1,
    icon: MapPin,
  },
  {
    value: "50",
    title: "1/2 of Locations",
    shortTitle: "1/2 Locations",
    description:
      "Your advertisement will be visible to approximately half of available locations.",
    badges: 100,
    months: 2,
    icon: MapPin,
  },
  {
    value: "75",
    title: "3/4 of Locations",
    shortTitle: "3/4 Locations",
    description:
      "Your advertisement will be visible to approximately three quarters of available locations.",
    badges: 200,
    months: 3,
    icon: Globe2,
  },
  {
    value: "100",
    title: "All Locations",
    shortTitle: "All Locations",
    description:
      "Your advertisement will be visible across all available locations.",
    badges: 300,
    months: 4,
    icon: Globe2,
  },
];

const getMediaUrl = (media) => {
  if (!media) return "";

  if (/^https?:\/\//i.test(media)) {
    return media;
  }

  const baseURL = (
    process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000"
  ).replace(/\/+$/, "");

  const cleanPath = media.replace(/^\/+/, "");

  return cleanPath.startsWith("storage/")
    ? `${baseURL}/${cleanPath}`
    : `${baseURL}/storage/${cleanPath}`;
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Not available";
  }

  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

function AdvertisementDescription({ description }) {
  const [expanded, setExpanded] = useState(false);

  const text = description || "";
  const shouldTruncate = text.length > 300;

  return (
    <View className="mt-4">
      <Text className="text-gray-600 dark:text-gray-300 text-base leading-7">
        {shouldTruncate && !expanded
          ? `${text.slice(0, 300)}...`
          : text}
      </Text>

      {shouldTruncate && (
        <Pressable
          onPress={() => setExpanded((previous) => !previous)}
          className="mt-2 self-start"
        >
          <Text className="text-blue-600 font-semibold">
            {expanded ? "See less" : "See more"}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function AdvertisementVideo({ uri }) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = false;
  });

  return (
    <VideoView
      player={player}
      nativeControls
      contentFit="contain"
      style={{ width: "100%", height: 280 }}
    />
  );
}

function OptionCard({
  option,
  enoughBadges,
  onPress,
  disabled,
}) {
  const Icon = option.icon;

  return (
    <Pressable
      disabled={!enoughBadges || disabled}
      onPress={onPress}
      className={`rounded-2xl border p-5 ${
        enoughBadges
          ? "border-blue-500 bg-white dark:bg-gray-900"
          : "border-gray-300 bg-gray-100 dark:bg-gray-800"
      }`}
    >
      <View className="flex-row items-center justify-between">
        <View className="w-12 h-12 rounded-xl bg-blue-100 items-center justify-center">
          <Icon size={24} color="#2563eb" />
        </View>

        {!enoughBadges && (
          <Lock size={20} color="#ef4444" />
        )}
      </View>

      <Text className="mt-5 text-xl font-bold text-gray-900 dark:text-white">
        {option.title}
      </Text>

      <Text className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
        {option.description}
      </Text>

      <View className="mt-5 flex-row flex-wrap gap-2">
        <View className="rounded-full bg-yellow-100 px-3 py-1">
          <Text className="text-yellow-700 text-sm font-bold">
            {option.badges} 🏅
          </Text>
        </View>

        <View className="rounded-full bg-purple-100 px-3 py-1">
          <Text className="text-purple-700 text-sm font-bold">
            {option.months}{" "}
            {option.months === 1 ? "Month" : "Months"}
          </Text>
        </View>
      </View>

      {!enoughBadges && (
        <Text className="mt-4 text-sm text-red-500 font-semibold">
          You need {option.badges} more badges.
        </Text>
      )}
    </Pressable>
  );
}

export default function SelectAdvertisementVisibility() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [unlockLoading, setUnlockLoading] = useState(false);
  const [advertisement, setAdvertisement] = useState(null);

  const [badges, setBadges] = useState({ total: 0 });
  const [selectedAudience, setSelectedAudience] = useState("");
  const [selectedAudienceLabel, setSelectedAudienceLabel] = useState("");
  const [selectedOption, setSelectedOption] = useState(null);

  const [openModal, setOpenModal] = useState(false);
  const [successModal, setSuccessModal] = useState(false);
  const [adsWatched, setAdsWatched] = useState(0);

  const fetchAdvertisement = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get(`/api/advertisement/${id}`);

      setAdvertisement(response.data.advertisement || null);
    } catch (error) {
      console.error("ADVERTISEMENT FETCH ERROR:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to fetch advertisement.",
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchBadges = useCallback(async () => {
    try {
      const response = await api.get("/api/user/badges");

      setBadges({
        total: Number(response.data?.total || 0),
      });
    } catch (error) {
      console.error("BADGE FETCH ERROR:", error);
      setBadges({ total: 0 });
    }
  }, []);

  useEffect(() => {
    fetchAdvertisement();
    fetchBadges();
  }, [fetchAdvertisement, fetchBadges]);

  const getVisibilityOption = (audience) =>
    visibilityOptions.find(
      (option) => String(option.value) === String(audience)
    );

  const currentVisibility = advertisement
    ? getVisibilityOption(advertisement.audience)
    : null;

  const visibilityExpired = Boolean(
    advertisement?.visibility_expires_at &&
      new Date(advertisement.visibility_expires_at).getTime() <
        Date.now()
  );

  const visibilityActive =
    Boolean(advertisement?.visibility_unlocked) &&
    !visibilityExpired;

  const handleSelection = (option) => {
    if (visibilityActive) {
      Toast.show({
        type: "error",
        text1: "Your advertisement visibility is still active.",
      });
      return;
    }

    if (advertisement?.status !== "approved") {
      Toast.show({
        type: "error",
        text1: "Advertisement must be approved first.",
      });
      return;
    }

    setSelectedAudience(option.value);
    setSelectedAudienceLabel(option.title);
    setSelectedOption(option);
    setOpenModal(true);
  };

  const closeModal = () => {
    if (unlockLoading) return;

    setOpenModal(false);
    setSelectedAudience("");
    setSelectedAudienceLabel("");
    setSelectedOption(null);
  };

  const unlockVisibility = async () => {
    if (!selectedAudience || !selectedOption) {
      Toast.show({
        type: "error",
        text1: "Please select a visibility option.",
      });
      return;
    }

    if (badges.total < selectedOption.badges) {
      Toast.show({
        type: "error",
        text1: `You need ${selectedOption.badges} badges.`,
      });
      return;
    }

    try {
      setUnlockLoading(true);

      const response = await api.post(
        `/api/advertisement/unlock-visibility/${id}`,
        {
          audience: selectedAudience,
        }
      );

      setAdvertisement(response.data.advertisement);

      await fetchBadges();

      setOpenModal(false);
      setSuccessModal(true);

      setSelectedAudience("");
      setSelectedAudienceLabel("");
      setSelectedOption(null);

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Advertisement visibility unlocked successfully.",
      });
    } catch (error) {
      console.error("UNLOCK VISIBILITY ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);

      if (error.response?.status === 422) {
        const errors = error.response?.data?.errors;

        if (errors) {
          Object.values(errors)
            .flat()
            .forEach((message) => {
              Toast.show({
                type: "error",
                text1: String(message),
              });
            });
        } else {
          Toast.show({
            type: "error",
            text1: "Please check your selection.",
          });
        }
      } else {
        Toast.show({
          type: "error",
          text1:
            error.response?.data?.message ||
            "Unable to unlock advertisement visibility.",
        });
      }
    } finally {
      setUnlockLoading(false);
    }
  };

  const handleWatchAd = async () => {
    if (adsWatched >= 6) return;

    try {
      const response = await api.post("/api/student/watch-ad");

      setBadges({
        total: Number(response.data?.total || 0),
      });

      setAdsWatched((previous) => previous + 1);

      Toast.show({
        type: "success",
        text1: "+5 badges earned.",
      });
    } catch (error) {
      console.error("WATCH AD ERROR:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to watch advertisement.",
      });
    }
  };

  const hasInsufficientVisibilityBadges = visibilityOptions.some(
    (option) => badges.total < option.badges
  );

  const goBack = () => {
    router.push("/dashboard/my-advertisements");
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-50 dark:bg-gray-950 px-5 pt-16">
        <View className="h-72 rounded-3xl bg-gray-200 dark:bg-gray-800" />
        <View className="h-10 rounded-xl bg-gray-200 dark:bg-gray-800 mt-5" />
        <View className="h-32 rounded-xl bg-gray-200 dark:bg-gray-800 mt-5" />
        <ActivityIndicator size="large" color="#2563eb" className="mt-8" />
      </View>
    );
  }

  if (!advertisement) {
    return (
      <View className="flex-1 justify-center items-center px-6 bg-gray-50 dark:bg-gray-950">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white text-center">
          Advertisement Not Found
        </Text>

        <Pressable
          onPress={goBack}
          className="mt-6 px-6 py-4 rounded-xl bg-blue-600"
        >
          <Text className="text-white font-bold">
            Back to My Advertisements
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50 dark:bg-gray-950">
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-4 pt-12">
          <View className="flex-row items-center justify-between mb-6">
            <View className="flex-1 pr-3">
              <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                Advertisement Visibility
              </Text>

              <Text className="mt-2 text-gray-600 dark:text-gray-300">
                Select how widely you want your advertisement to be displayed.
              </Text>
            </View>

            <Pressable
              onPress={goBack}
              className="border border-gray-300 dark:border-gray-700 rounded-xl p-3"
            >
              <ArrowLeft size={20} color="#64748b" />
            </Pressable>
          </View>

          <View className="rounded-3xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
            {advertisement.media &&
              advertisement.media_type === "image" && (
                <Image
                  source={{
                    uri: getMediaUrl(advertisement.media),
                  }}
                  resizeMode="cover"
                  style={{ width: "100%", height: 280 }}
                />
              )}

            {advertisement.media &&
              advertisement.media_type === "video" && (
                <AdvertisementVideo
                  uri={getMediaUrl(advertisement.media)}
                />
              )}

            <View className="p-5">
              <View className="flex-row flex-wrap gap-2 mb-5">
                <View className="rounded-full bg-blue-100 px-4 py-2">
                  <Text className="text-blue-700 font-semibold">
                    {advertisement.type}
                  </Text>
                </View>

                <View className="rounded-full bg-green-100 px-4 py-2">
                  <Text className="text-green-700 font-semibold">
                    {advertisement.status}
                  </Text>
                </View>
              </View>

              <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                {advertisement.title}
              </Text>

              <AdvertisementDescription
                description={advertisement.description}
              />

              {advertisement.visibility_unlocked && (
                <View
                  className={`mt-7 rounded-2xl border p-5 ${
                    visibilityActive
                      ? "border-green-500 bg-green-50 dark:bg-green-950"
                      : "border-red-500 bg-red-50 dark:bg-red-950"
                  }`}
                >
                  <View className="flex-row items-center gap-3">
                    {visibilityActive ? (
                      <CheckCircle size={24} color="#16a34a" />
                    ) : (
                      <Clock size={24} color="#dc2626" />
                    )}

                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                      {visibilityActive
                        ? "Visibility Active"
                        : "Visibility Expired"}
                    </Text>
                  </View>

                  <View className="mt-5 gap-3">
                    <InfoBox
                      label="Audience"
                      value={
                        currentVisibility?.title ||
                        `${advertisement.audience}%`
                      }
                    />

                    <InfoBox
                      label="Badges Used"
                      value={`${advertisement.required_badges || 0} 🏅`}
                    />

                    <InfoBox
                      label="Started"
                      value={formatDate(
                        advertisement.visibility_started_at
                      )}
                    />

                    <InfoBox
                      label="Expires"
                      value={formatDate(
                        advertisement.visibility_expires_at
                      )}
                      valueColor={
                        visibilityExpired ? "#dc2626" : "#16a34a"
                      }
                    />
                  </View>

                  {visibilityActive && (
                    <View className="mt-5 flex-row items-center gap-2">
                      <ShieldCheck size={18} color="#15803d" />
                      <Text className="flex-1 text-sm text-green-700 dark:text-green-400">
                        Your advertisement is currently visible at the
                        selected visibility level.
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {(!advertisement.visibility_unlocked ||
                visibilityExpired) && (
                <View className="mt-8 border border-blue-500 rounded-3xl p-4">
                  <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                    Select Visibility
                  </Text>

                  <Text className="mt-2 text-gray-600 dark:text-gray-300">
                    The badges will be deducted from your account when you
                    confirm your selection.
                  </Text>

                  <View className="mt-6 gap-4">
                    {visibilityOptions.map((option) => {
                      const enoughBadges =
                        badges.total >= option.badges;

                      return (
                        <OptionCard
                          key={option.value}
                          option={option}
                          enoughBadges={enoughBadges}
                          disabled={unlockLoading}
                          onPress={() => handleSelection(option)}
                        />
                      );
                    })}
                  </View>

                  <View className="mt-7 rounded-2xl bg-gray-100 dark:bg-gray-800 p-5">
                    <View className="flex-row items-center gap-3">
                      <Badge size={28} color="#ca8a04" />

                      <View className="flex-1">
                        <Text className="text-sm text-gray-600 dark:text-gray-300">
                          Your Badge Balance
                        </Text>

                        <Text className="font-bold text-xl text-gray-900 dark:text-white">
                          {badges.total} 🏅
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      disabled={adsWatched >= 6}
                      onPress={handleWatchAd}
                      className={`mt-5 rounded-xl py-4 items-center ${
                        adsWatched >= 6
                          ? "bg-gray-400"
                          : "bg-blue-600"
                      }`}
                    >
                      <Text className="text-white font-bold">
                        Watch Ad +5 Badges ({adsWatched}/6)
                      </Text>
                    </Pressable>
                  </View>

                  {hasInsufficientVisibilityBadges && (
                    <Pressable
                      onPress={() => router.push("/contact")}
                      className="mt-5 items-center"
                    >
                      <Text className="text-blue-600 font-bold">
                        Inquiry for more Badges 🏅
                      </Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* CONFIRM VISIBILITY MODAL */}
      <Modal
        visible={openModal && Boolean(selectedOption)}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <View className="flex-1 bg-black/60 justify-center px-4">
          <View className="bg-white rounded-3xl p-6">
            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-gray-900">
                Confirm Visibility
              </Text>

              <Pressable
                disabled={unlockLoading}
                onPress={closeModal}
                className="p-2"
              >
                <X size={24} color="#374151" />
              </Pressable>
            </View>

            <View className="mt-6 rounded-2xl border border-gray-200 p-5">
              <View className="flex-row items-center gap-4">
                <View className="w-14 h-14 rounded-xl bg-blue-100 items-center justify-center">
                  <Globe2 size={26} color="#2563eb" />
                </View>

                <View className="flex-1">
                  <Text className="text-sm text-gray-500">
                    Selected Visibility
                  </Text>

                  <Text className="font-bold text-lg text-gray-900">
                    {selectedAudienceLabel}
                  </Text>
                </View>
              </View>

              <View className="mt-5 flex-row gap-3">
                <View className="flex-1 rounded-xl bg-yellow-50 p-4 items-center">
                  <Text className="text-xs text-yellow-700">Cost</Text>
                  <Text className="font-bold text-xl text-yellow-700">
                    {selectedOption?.badges} 🏅
                  </Text>
                </View>

                <View className="flex-1 rounded-xl bg-purple-50 p-4 items-center">
                  <Text className="text-xs text-purple-700">Duration</Text>
                  <Text className="font-bold text-xl text-purple-700">
                    {selectedOption?.months}{" "}
                    {selectedOption?.months === 1 ? "Month" : "Months"}
                  </Text>
                </View>
              </View>
            </View>

            <View className="mt-5 flex-row items-start gap-3 rounded-xl bg-red-50 p-4">
              <Lock size={20} color="#b91c1c" />

              <Text className="flex-1 text-sm leading-6 text-red-700">
                <Text className="font-bold">Important: </Text>
                {selectedOption?.badges} badges will be deducted from your
                account. This action cannot be undone.
              </Text>
            </View>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                disabled={unlockLoading}
                onPress={closeModal}
                className="flex-1 border border-gray-300 rounded-xl py-4 items-center"
              >
                <Text className="font-bold text-gray-800">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={
                  unlockLoading ||
                  badges.total < (selectedOption?.badges || 0)
                }
                onPress={unlockVisibility}
                className="flex-1 bg-blue-600 rounded-xl py-4 items-center justify-center"
              >
                {unlockLoading ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="#ffffff" />
                    <Text className="text-white font-bold">
                      Unlocking
                    </Text>
                  </View>
                ) : (
                  <Text className="text-white font-bold text-center">
                    Unlock with Badges
                  </Text>
                )}
              </Pressable>
            </View>

            {selectedOption &&
              badges.total < selectedOption.badges && (
                <Text className="mt-4 text-center text-sm text-red-500 font-semibold">
                  You have {badges.total} badges but need{" "}
                  {selectedOption.badges}.
                </Text>
              )}
          </View>
        </View>
      </Modal>

      {/* SUCCESS MODAL */}
      <Modal
        visible={successModal}
        transparent
        animationType="fade"
        onRequestClose={() => setSuccessModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center px-4">
          <View className="bg-white dark:bg-gray-900 rounded-3xl p-7">
            <View className="items-center mb-5">
              <View className="w-20 h-20 rounded-full bg-green-100 items-center justify-center">
                <CheckCircle size={50} color="#16a34a" />
              </View>
            </View>

            <Text className="text-2xl font-bold text-center text-gray-900 dark:text-white">
              Visibility Unlocked!
            </Text>

            <Text className="mt-4 text-center leading-7 text-gray-600 dark:text-gray-300">
              Your advertisement visibility has been successfully upgraded.
            </Text>

            <View className="mt-6 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Advertisement
              </Text>

              <Text className="mt-1 font-bold text-gray-900 dark:text-white">
                {advertisement.title}
              </Text>

              <View className="mt-4 gap-4">
                <SummaryRow
                  label="Visibility"
                  value={
                    currentVisibility?.title ||
                    `${advertisement.audience}%`
                  }
                />

                <SummaryRow
                  label="Duration"
                  value={
                    currentVisibility
                      ? `${currentVisibility.months} ${
                          currentVisibility.months === 1
                            ? "Month"
                            : "Months"
                        }`
                      : "-"
                  }
                />

                <SummaryRow
                  label="Expires"
                  value={formatDate(
                    advertisement.visibility_expires_at
                  )}
                />
              </View>
            </View>

            <Pressable
              onPress={() => {
                setSuccessModal(false);
                goBack();
              }}
              className="mt-7 rounded-xl bg-blue-600 py-4 items-center"
            >
              <Text className="text-white font-bold">
                Back to My Advertisements
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setSuccessModal(false)}
              className="mt-3 py-3 items-center"
            >
              <Text className="text-gray-600 dark:text-gray-300 font-semibold">
                Close
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoBox({ label, value, valueColor }) {
  return (
    <View className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
      <Text className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </Text>

      <Text
        className="font-bold mt-1 text-gray-900 dark:text-white"
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </Text>
    </View>
  );
}

function SummaryRow({ label, value }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="text-gray-600 dark:text-gray-300">
        {label}
      </Text>

      <Text className="flex-1 text-right font-bold text-gray-900 dark:text-white">
        {value}
      </Text>
    </View>
  );
}
