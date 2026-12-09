
import React, { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import {
  X,
  BadgeCheck,
  UserRound,
  BookOpen,
  Store,
  Check,
  Tags,
} from "lucide-react-native";

import { useRouter } from "expo-router";
import Toast from "react-native-toast-message";
import api from "../Api/axios";

const PROFILE_TYPES = [
  {
    value: "none",
    label: "None",
    description: "Upgrade your name without special profile features.",
    icon: UserRound,
  },
  {
    value: "author",
    label: "Author",
    description: "Create a profile for followers and subscribers.",
    icon: BookOpen,
  },
  {
    value: "marketer",
    label: "Marketer",
    description: "Promote your business and services.",
    icon: Store,
  },
  {
    value: "question_page",
    label: "Question Page",
    description: "Receive and answer questions in selected categories.",
    icon: BookOpen,
  },
];

export default function ProfileUpgradeModal({
  onClose,
  currentUser,
  onUpgradeSaved,
}) {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [badgeBalance, setBadgeBalance] = useState(0);
  const [upgradeCost, setUpgradeCost] = useState(50);

  const [hasUpgrade, setHasUpgrade] = useState(false);
  const [upgrade, setUpgrade] = useState(null);

  const [upgradeName, setUpgradeName] = useState("");
  const [profileType, setProfileType] = useState("none");
  const [tagEnabled, setTagEnabled] = useState(false);

  const [categories, setCategories] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);

  const [businessDescription, setBusinessDescription] = useState("");
  const [subscriptionUrl, setSubscriptionUrl] = useState("");

  useEffect(() => {
    loadUpgrade();
  }, []);

  const loadUpgrade = async () => {
    try {
      setLoading(true);

      const response = await api.get("/api/profile-upgrade", {
        withCredentials: true,
      });

      const data = response.data;

      setUpgrade(data.upgrade || null);
      setHasUpgrade(Boolean(data.has_upgrade));
      setBadgeBalance(Number(data.badge_balance || 0));
      setUpgradeCost(Number(data.upgrade_cost || 50));
      setAvailableCategories(data.categories || []);

      setUpgradeName(
        data.current_name ||
          `${currentUser?.first_name || ""} ${
            currentUser?.last_name || ""
          }`.trim()
      );

      if (data.upgrade) {
        setProfileType(data.upgrade.profile_type || "none");
        setTagEnabled(Boolean(data.upgrade.tag_enabled));
        setCategories(data.upgrade.question_categories || []);
        setBusinessDescription(data.upgrade.business_description || "");
        setSubscriptionUrl(data.upgrade.subscription_url || "");
      }
    } catch (error) {
      console.error(error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to load profile upgrade.",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (category) => {
    setCategories((previous) =>
      previous.includes(category)
        ? previous.filter((item) => item !== category)
        : [...previous, category]
    );
  };

  const handleSave = async () => {
    if (!upgradeName.trim()) {
      Toast.show({
        type: "error",
        text1: "Enter your upgrade name.",
      });
      return;
    }

    if (profileType === "question_page" && categories.length === 0) {
      Toast.show({
        type: "error",
        text1: "Select at least one question category.",
      });
      return;
    }

    if (!hasUpgrade && badgeBalance < upgradeCost) {
      Toast.show({
        type: "error",
        text1: `You need ${upgradeCost} badges to upgrade.`,
      });
      return;
    }

    try {
      setSaving(true);

      const response = await api.post(
        "/api/profile-upgrade",
        {
          upgrade_name: upgradeName.trim(),
          profile_type: profileType,
          tag_enabled: tagEnabled,
          question_categories: categories,
          business_description:
            profileType === "marketer"
              ? businessDescription
              : null,
        },
        { withCredentials: true }
      );

      const updatedUpgrade = response.data.upgrade;

      const updatedUser = {
        ...(response.data.user || currentUser),
        upgrade: updatedUpgrade,
      };

      setUpgrade(updatedUpgrade);
      setHasUpgrade(true);
      setBadgeBalance(Number(response.data.badge_balance));

      setSubscriptionUrl(
        updatedUpgrade?.subscription_url || ""
      );

      onUpgradeSaved?.(updatedUser);

      Toast.show({
        type: "success",
        text1:
          response.data.message ||
          "Profile upgrade successful.",
      });

      onClose?.();
    } catch (error) {
      console.error("Profile upgrade error:", error);

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Unable to save profile upgrade.",
      });
    } finally {
      setSaving(false);
    }
  };

  const selectedType = PROFILE_TYPES.find(
    (item) => item.value === profileType
  );

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!saving) onClose?.();
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/60 px-3 py-5"
      >
        <Pressable
          className="absolute inset-0"
          onPress={() => {
            if (!saving) onClose?.();
          }}
        />

        <View className="w-full max-w-lg max-h-[92%] self-center overflow-hidden rounded-2xl bg-white dark:bg-gray-900">
          {/* HEADER */}
          <View className="flex-row items-center justify-between border-b border-gray-200 dark:border-gray-700 p-5">
            <View className="flex-1">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                Profile Upgrade
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Upgrade your name and unlock profile features.
              </Text>
            </View>

            <Pressable
              onPress={() => {
                if (!saving) onClose?.();
              }}
              disabled={saving}
              className="rounded-full p-2 bg-gray-100 dark:bg-gray-800"
            >
              <X size={22} color="#9ca3af" />
            </Pressable>
          </View>

          {loading ? (
            <View className="h-72 items-center justify-center">
              <ActivityIndicator size="large" color="#16a34a" />
            </View>
          ) : (
            <>
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 14 }}
              >
                {/* BADGE BALANCE */}
                <View className="mb-5 flex-row items-center justify-between rounded-xl bg-green-50 dark:bg-green-950/30 p-4">
                  <View className="flex-1">
                    <Text className="text-sm text-gray-700 dark:text-gray-300">
                      Badge Balance
                    </Text>

                    <Text className="text-xl font-bold text-green-600 mt-1">
                      {badgeBalance}
                    </Text>

                    {badgeBalance < upgradeCost && (
                      <Pressable
                        onPress={() => {
                          onClose?.();
                          router.push("/contact");
                        }}
                        className="mt-2"
                      >
                        <Text className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                          Inquiry for more Badges 🏅
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  <View className="items-end ml-3">
                    <Text className="text-sm text-gray-600 dark:text-gray-400">
                      {hasUpgrade ? "Upgrade status" : "Upgrade cost"}
                    </Text>

                    <Text className="font-semibold text-gray-900 dark:text-white mt-1">
                      {hasUpgrade
                        ? "Already upgraded"
                        : `${upgradeCost} badges`}
                    </Text>
                  </View>
                </View>

                {/* UPGRADE NAME */}
                <View className="mb-5">
                  <Text className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Upgrade Name
                  </Text>

                  <TextInput
                    value={upgradeName}
                    onChangeText={setUpgradeName}
                    maxLength={100}
                    placeholder="Enter your new name"
                    placeholderTextColor="#9ca3af"
                    editable={!saving}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-gray-900 dark:text-white"
                  />

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    This changes your actual first and last name.
                  </Text>
                </View>

                {/* PROFILE TYPE */}
                <View className="mb-5">
                  <Text className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Profile Type
                  </Text>

                  <View className="gap-2">
                    {PROFILE_TYPES.map((type) => {
                      const Icon = type.icon;
                      const selected = profileType === type.value;

                      return (
                        <Pressable
                          key={type.value}
                          onPress={() => setProfileType(type.value)}
                          disabled={saving}
                          className={`flex-row items-center gap-3 rounded-xl border p-3 ${
                            selected
                              ? "border-green-500 bg-green-50 dark:bg-green-950/30"
                              : "border-gray-200 dark:border-gray-700"
                          }`}
                        >
                          <View className="rounded-lg bg-gray-100 dark:bg-gray-800 p-2">
                            <Icon
                              size={20}
                              color="#6b7280"
                            />
                          </View>

                          <View className="flex-1">
                            <Text className="font-semibold text-gray-900 dark:text-white">
                              {type.label}
                            </Text>

                            <Text className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              {type.description}
                            </Text>
                          </View>

                          {selected && (
                            <Check
                              size={20}
                              color="#16a34a"
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* TAGGING */}
                <View className="mb-5 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                      <View className="flex-row items-center gap-2">
                        <Tags
                          size={18}
                          color="#6b7280"
                        />

                        <Text className="font-semibold text-gray-900 dark:text-white">
                          Enable User Tagging
                        </Text>
                      </View>

                      <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Allow friends to tag you in posts and products.
                      </Text>
                    </View>

                    <Switch
                      value={tagEnabled}
                      onValueChange={setTagEnabled}
                      disabled={saving}
                      trackColor={{
                        false: "#d1d5db",
                        true: "#16a34a",
                      }}
                      thumbColor="#ffffff"
                    />
                  </View>
                </View>

                {/* QUESTION PAGE */}
                {profileType === "question_page" && (
                  <View className="mb-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/50 dark:bg-blue-950/20 p-4">
                    <Text className="mb-2 font-semibold text-gray-900 dark:text-white">
                      Question Categories
                    </Text>

                    <Text className="mb-3 text-sm text-gray-600 dark:text-gray-400">
                      Select the topics you want to receive questions about.
                    </Text>

                    <View className="flex-row flex-wrap gap-2">
                      {availableCategories.map((category) => {
                        const selected = categories.includes(category);

                        return (
                          <Pressable
                            key={category}
                            onPress={() => toggleCategory(category)}
                            disabled={saving}
                            className={`rounded-full border px-3 py-2 ${
                              selected
                                ? "border-blue-600 bg-blue-600"
                                : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800"
                            }`}
                          >
                            <Text
                              className={`text-sm ${
                                selected
                                  ? "text-white font-semibold"
                                  : "text-gray-800 dark:text-gray-200"
                              }`}
                            >
                              {category}
                            </Text>
                          </Pressable>
                        );
                      })}

                      {availableCategories.length === 0 && (
                        <Text className="text-sm text-gray-500">
                          No categories available.
                        </Text>
                      )}
                    </View>
                  </View>
                )}

                {/* MARKETER */}
                {profileType === "marketer" && (
                  <View className="mb-5">
                    <Text className="mb-2 font-semibold text-gray-800 dark:text-gray-200">
                      Business Description
                    </Text>

                    <TextInput
                      value={businessDescription}
                      onChangeText={setBusinessDescription}
                      multiline
                      textAlignVertical="top"
                      maxLength={2000}
                      editable={!saving}
                      placeholder="Describe your business, products, services and why people should trade with you."
                      placeholderTextColor="#9ca3af"
                      className="w-full min-h-[110px] rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-gray-900 dark:text-white"
                    />

                    <Text className="text-right text-xs text-gray-500 mt-1">
                      {businessDescription.length}/2000
                    </Text>
                  </View>
                )}

                {/* AUTHOR NOTE */}
                {!hasUpgrade && profileType === "author" && (
                  <Text className="mt-2 text-xs text-purple-600 dark:text-purple-400">
                    Save your Author profile before generating your link.
                  </Text>
                )}

                {/* PREVIEW */}
                <View className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                  <Text className="mb-2 text-xs font-semibold uppercase text-gray-500">
                    Preview
                  </Text>

                  <View className="flex-row items-center gap-2">
                    <Text className="text-lg font-bold text-gray-900 dark:text-white">
                      {upgradeName || "Your Name"}
                    </Text>

                    <BadgeCheck
                      size={22}
                      color="#16a34a"
                      fill="#dcfce7"
                    />
                  </View>

                  <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {selectedType?.label}
                  </Text>
                </View>
              </ScrollView>

              {/* FOOTER */}
              <View className="flex-row items-center justify-between gap-3 border-t border-gray-200 dark:border-gray-700 p-4">
                <Pressable
                  onPress={onClose}
                  disabled={saving}
                  className="rounded-xl border border-gray-300 dark:border-gray-700 px-4 py-3"
                >
                  <Text className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Close
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleSave}
                  disabled={saving}
                  className="flex-row items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3"
                  style={{
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving && (
                    <ActivityIndicator
                      size="small"
                      color="#ffffff"
                    />
                  )}

                  <Text className="text-sm font-semibold text-white">
                    {hasUpgrade
                      ? "Update Upgrade"
                      : `Upgrade (${upgradeCost} badges)`}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
