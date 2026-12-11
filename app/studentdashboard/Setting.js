
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

import api from "../Api/axios";

import TwoStepVerificationModal from "./TwoStepVerification";
import SwitchAccountModal from "./SwitchAccountModal";
import AppearanceModal from "../layout/ThemeSetting";
import PasskeysModal from "./PassKeysModal";
import BiodataModal from "./BioDataModal";

// These components must be converted to React Native before using them here.

const SETTINGS_ITEMS = [
  {
    title: "Visibility Setting",
    description: "Control profile visibility",
    icon: "settings",
    color: "#2563eb",
    background: "bg-blue-100",
    action: "visibility",
  },
  {
    title: "Edit Upgrade Profile",
    description: "Update your upgraded profile details",
    icon: "award",
    color: "#16a34a",
    background: "bg-green-100",
    action: "upgrade",
  },
  {
    title: "Profile Setting",
    description: "Edit your personal profile",
    icon: "user",
    color: "#16a34a",
    background: "bg-green-100",
    action: "profile",
  },
  {
    title: "Delete Account",
    description: "Permanently remove account",
    icon: "log-out",
    color: "#dc2626",
    background: "bg-red-100",
    action: "delete",
  },
  {
    title: "Two Step Verification",
    description: "Secure your account login",
    icon: "log-in",
    color: "#ea580c",
    background: "bg-orange-100",
    action: "twoStep",
  },
  {
    title: "Switch Account",
    description: "Add or switch accounts",
    icon: "book-open",
    color: "#0891b2",
    background: "bg-cyan-100",
    action: "switch",
  },
  {
    title: "Passkeys",
    description: "Secure login using fingerprint, Face ID or device PIN",
    icon: "key",
    color: "#ca8a04",
    background: "bg-yellow-100",
    action: "passkeys",
  },
  {
    title: "Biodata",
    description: "Add your personal biodata information",
    icon: "user",
    color: "#2563eb",
    background: "bg-blue-100",
    action: "biodata",
  },
  {
    title: "Appearance",
    description: "Dark mode and theme colors",
    icon: "sliders",
    color: "#9333ea",
    background: "bg-purple-100",
    action: "appearance",
  },
  {
    title: "Privacy",
    description: "Manage your privacy options",
    icon: "shield",
    color: "#db2777",
    background: "bg-pink-100",
    action: "profile",
  },
];

export default function Setting({
  setShowUpgradeModal,
  showUpgradeModal,
  navigation,
}) {
  const [profile, setProfile] = useState(null);

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingVisibility, setLoadingVisibility] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  const [editVisibility, setEditVisibility] = useState(false);
  const [visibility, setVisibility] = useState({});

  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});

  const [openVisibility, setOpenVisibility] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

  const [showTwoStep, setShowTwoStep] = useState(false);
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);
  const [showPasskeys, setShowPasskeys] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);

  const [openBioModal, setOpenBioModal] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [bioLoading, setBioLoading] = useState(true);

  const [notification, setNotification] = useState({
    show: false,
    type: "",
    message: "",
  });

  const showNotification = (type, message) => {
    setNotification({ show: true, type, message });

    setTimeout(() => {
      setNotification({ show: false, type: "", message: "" });
    }, 3000);
  };

  // --------------------------------
  // FETCH PROFILE
  // --------------------------------

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get("/api/profile");

      setProfile(res.data);

      setVisibility(
        res.data.visibility || {
          dob: false,
          location: false,
          email: false,
          gender: false,
          phone: false,
        }
      );
    } catch (err) {
      console.error("Profile fetch failed:", err);
      Alert.alert("Error", "Failed to load your profile.");
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  // --------------------------------
  // CHECK BIODATA
  // --------------------------------

  const checkBio = useCallback(async () => {
    try {
      setBioLoading(true);

      const res = await api.get("/api/biodata/me");

      setEnabled(!!res.data);
    } catch (err) {
      setEnabled(false);
    } finally {
      setBioLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
    checkBio();
  }, [fetchProfile, checkBio]);

  // --------------------------------
  // VISIBILITY
  // --------------------------------

  const handleToggleVisibility = (field) => {
    setVisibility((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const saveVisibility = async () => {
    try {
      setLoadingVisibility(true);

      await api.put("/api/profile/visibility", {
        visibility,
      });

      setEditVisibility(false);

      Alert.alert("Success", "Profile visibility updated.");
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message ||
          "Failed to update visibility."
      );
    } finally {
      setLoadingVisibility(false);
    }
  };

  // --------------------------------
  // PROFILE EDITING
  // --------------------------------

  const openProfileEditor = () => {
    setEditForm({
      first_name: profile?.first_name || "",
      last_name: profile?.last_name || "",
      email: profile?.email || "",
      phone: profile?.phone || "",
      location: profile?.location || "",
      dob: profile?.dob || "",
      gender: profile?.gender || "",
    });

    setShowEditModal(true);
  };

  const handleFormChange = (name, value) => {
    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const saveProfile = async () => {
    try {
      setLoadingProfile(true);

      await api.put("/api/profile", editForm);

      await fetchProfile();

      setShowEditModal(false);

      Alert.alert("Success", "Profile updated successfully.");
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message ||
          "Failed to update profile."
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  // --------------------------------
  // DELETE ACCOUNT
  // --------------------------------

  const handleDeleteAccount = async () => {
    try {
      setLoadingDelete(true);

      await api.delete("/api/delete-account");

      // Clear stored authentication and application data.
      await AsyncStorage.clear();

      delete api.defaults.headers.common.Authorization;

      setOpenDelete(false);

      if (navigation?.reset) {
        navigation.reset({
          index: 0,
          routes: [{ name: "Login" }],
        });
      } else if (navigation?.replace) {
        navigation.replace("Login");
      } else {
        Alert.alert(
          "Account deleted",
          "Your account was deleted. Please return to the login screen."
        );
      }
    } catch (err) {
      console.error("Account deletion failed:", err);

      Alert.alert(
        "Error",
        err.response?.data?.message ||
          "Unable to delete your account."
      );
    } finally {
      setLoadingDelete(false);
    }
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This action cannot be undone. Your account profile will be permanently removed. Are you sure you want to continue?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: handleDeleteAccount,
        },
      ]
    );
  };

  // --------------------------------
  // SETTINGS ITEM ACTIONS
  // --------------------------------

  const handleSettingAction = (action) => {
    switch (action) {
      case "visibility":
        setOpenVisibility(true);
        break;

      case "upgrade":
        if (profile?.upgrade?.status === "approved") {
          setShowUpgradeModal?.(true);
        }
        break;

      case "profile":
        openProfileEditor();
        break;

      case "delete":
        setOpenDelete(true);
        break;

      case "twoStep":
        setShowTwoStep(true);
        break;

      case "switch":
        setShowSwitchAccount(true);
        break;

      case "passkeys":
        setShowPasskeys(true);
        break;

      case "biodata":
        setOpenBioModal(true);
        break;

      case "appearance":
        setShowAppearance(true);
        break;

      default:
        break;
    }
  };

  if (loadingProfile) {
    return <SettingsLoader />;
  }

  return (
    <View className="flex-1 bg-gray-100">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View className="px-4 py-4 border-b-2 border-blue-400">
          <Text className="text-2xl font-bold text-gray-900">
            Settings
          </Text>
        </View>

        {/* SETTINGS GRID */}
        <View className="flex-row flex-wrap px-3 mt-5">
          {SETTINGS_ITEMS.map((item) => {
            const isApproved =
              profile?.upgrade?.status === "approved";

            const disabled =
              item.action === "upgrade" && !isApproved;

            let title = item.title;
            let description = item.description;

            if (item.action === "upgrade" && !isApproved) {
              description =
                "Upgrade your profile to unlock this feature";
            }

            if (item.action === "biodata") {
              title = bioLoading
                ? "Loading..."
                : enabled
                  ? "Manage Biodata"
                  : "Biodata";

              description = enabled
                ? "Edit your profile, education and career"
                : "Add your personal biodata information";
            }

            return (
              <View
                key={item.action}
                className="w-1/2 p-1"
              >
                <Pressable
                  onPress={() => handleSettingAction(item.action)}
                  disabled={disabled}
                  className={`bg-white rounded-xl p-3 min-h-[145px] shadow-sm border border-gray-100 ${
                    disabled ? "opacity-50" : "active:opacity-80"
                  }`}
                >
                  <View
                    className={`${item.background} w-12 h-12 rounded-full items-center justify-center mb-3`}
                  >
                    <Feather
                      name={item.icon}
                      size={23}
                      color={item.color}
                    />
                  </View>

                  <Text className="text-gray-900 font-bold text-sm">
                    {title}
                  </Text>

                  <Text className="text-gray-500 text-xs mt-1 leading-5">
                    {description}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* -------------------------------- */}
      {/* PROFILE VISIBILITY MODAL */}
      {/* -------------------------------- */}

      <Modal
        visible={openVisibility}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setOpenVisibility(false);
          setEditVisibility(false);
        }}
      >
        <View className="flex-1 bg-black/60 justify-center px-3 py-6">
          <View className="bg-white rounded-2xl p-4 max-h-[90%]">
            <View className="flex-row items-center justify-between border-b border-gray-200 pb-3">
              <Text className="text-lg font-bold text-gray-900">
                Profile Visibility
              </Text>

              <View className="flex-row items-center gap-4">
                <Pressable
                  onPress={() => setEditVisibility(!editVisibility)}
                  className="p-2 bg-gray-100 rounded-lg"
                >
                  <Feather
                    name={editVisibility ? "x" : "edit-2"}
                    size={20}
                    color="#111827"
                  />
                </Pressable>

                <Pressable
                  onPress={() => {
                    setOpenVisibility(false);
                    setEditVisibility(false);
                  }}
                  className="p-2 bg-gray-100 rounded-lg"
                >
                  <Feather name="x" size={20} color="#111827" />
                </Pressable>
              </View>
            </View>

            <ScrollView
              className="mt-4"
              showsVerticalScrollIndicator={false}
            >
              <ProfileCard
                icon="calendar"
                label="Date of Birth"
                value={
                  visibility.dob
                    ? profile?.dob
                    : "Hidden"
                }
                editable={editVisibility}
                onToggle={() => handleToggleVisibility("dob")}
                isVisible={visibility.dob}
              />

              <ProfileCard
                icon="map-pin"
                label="Location"
                value={
                  visibility.location
                    ? profile?.location
                    : "Hidden"
                }
                editable={editVisibility}
                onToggle={() => handleToggleVisibility("location")}
                isVisible={visibility.location}
              />

              <ProfileCard
                icon="mail"
                label="Email"
                value={
                  visibility.email
                    ? profile?.email
                    : "Hidden"
                }
                editable={editVisibility}
                onToggle={() => handleToggleVisibility("email")}
                isVisible={visibility.email}
              />

              <ProfileCard
                icon="phone"
                label="Phone"
                value={
                  visibility.phone
                    ? profile?.phone
                    : "Hidden"
                }
                editable={editVisibility}
                onToggle={() => handleToggleVisibility("phone")}
                isVisible={visibility.phone}
              />

              <ProfileCard
                icon="user"
                label="Gender"
                value={
                  visibility.gender
                    ? profile?.gender
                    : "Hidden"
                }
                editable={editVisibility}
                onToggle={() => handleToggleVisibility("gender")}
                isVisible={visibility.gender}
              />

              {editVisibility && (
                <Pressable
                  onPress={saveVisibility}
                  disabled={loadingVisibility}
                  className="bg-green-600 rounded-xl p-4 mt-4 flex-row items-center justify-center"
                >
                  {loadingVisibility ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Feather
                        name="check"
                        size={20}
                        color="#ffffff"
                      />
                      <Text className="text-white font-bold ml-2">
                        Save Visibility
                      </Text>
                    </>
                  )}
                </Pressable>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* -------------------------------- */}
      {/* EDIT PROFILE MODAL */}
      {/* -------------------------------- */}

      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View className="flex-1 bg-black/60 justify-center px-4 py-6">
          <View className="bg-white rounded-2xl p-5 max-h-[90%]">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-xl font-bold text-gray-900">
                Edit Profile
              </Text>

              <Pressable
                onPress={() => setShowEditModal(false)}
                className="p-2"
              >
                <Feather name="x" size={24} color="#111827" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <FormInput
                label="First Name"
                value={editForm.first_name}
                onChangeText={(value) =>
                  handleFormChange("first_name", value)
                }
              />

              <FormInput
                label="Last Name"
                value={editForm.last_name}
                onChangeText={(value) =>
                  handleFormChange("last_name", value)
                }
              />

              <FormInput
                label="Email"
                value={editForm.email}
                onChangeText={(value) =>
                  handleFormChange("email", value)
                }
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <FormInput
                label="Phone"
                value={editForm.phone}
                onChangeText={(value) =>
                  handleFormChange("phone", value)
                }
                keyboardType="phone-pad"
              />

              <FormInput
                label="Location"
                value={editForm.location}
                onChangeText={(value) =>
                  handleFormChange("location", value)
                }
              />

              <FormInput
                label="Date of Birth"
                value={editForm.dob}
                onChangeText={(value) =>
                  handleFormChange("dob", value)
                }
                placeholder="YYYY-MM-DD"
              />

              <FormInput
                label="Gender"
                value={editForm.gender}
                onChangeText={(value) =>
                  handleFormChange("gender", value)
                }
              />

              <View className="flex-row gap-3 mt-5">
                <Pressable
                  onPress={() => setShowEditModal(false)}
                  className="flex-1 bg-gray-500 rounded-xl p-4 items-center"
                >
                  <Text className="text-white font-bold">
                    Cancel
                  </Text>
                </Pressable>

                <Pressable
                  onPress={saveProfile}
                  disabled={loadingProfile}
                  className="flex-1 bg-blue-600 rounded-xl p-4 items-center"
                >
                  {loadingProfile ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-white font-bold">
                      Save Changes
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* -------------------------------- */}
      {/* DELETE ACCOUNT MODAL */}
      {/* -------------------------------- */}

      <Modal
        visible={openDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setOpenDelete(false)}
      >
        <View className="flex-1 bg-black/60 justify-center items-center px-5">
          <View className="bg-white rounded-2xl p-6 w-full max-w-md">
            <View className="items-center mb-3">
              <Feather
                name="alert-triangle"
                size={38}
                color="#dc2626"
              />
            </View>

            <Text className="text-xl font-bold text-gray-900 text-center mb-3">
              Delete Account
            </Text>

            <Text className="text-sm text-gray-700 text-center leading-6 mb-7">
              This action cannot be undone. Your account profile will
              be permanently removed and cannot be restored. Are you
              sure you want to close your account?
            </Text>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setOpenDelete(false)}
                disabled={loadingDelete}
                className="flex-1 bg-gray-700 rounded-xl p-3 items-center"
              >
                <Text className="text-white font-semibold">
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={confirmDeleteAccount}
                disabled={loadingDelete}
                className="flex-1 bg-red-700 rounded-xl p-3 items-center"
              >
                {loadingDelete ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text className="text-white font-semibold">
                    Delete Account
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* -------------------------------- */}
      {/* OTHER SETTINGS MODALS */}
      {/* -------------------------------- */}

      <SwitchAccountModal
        open={showSwitchAccount}
        onClose={() => setShowSwitchAccount(false)}
        navigate={(screen, params) =>
          navigation?.navigate?.(screen, params)
        }
        showNotification={showNotification}
      />

      <AppearanceModal
        open={showAppearance}
        onClose={() => setShowAppearance(false)}
      />

      {showPasskeys && (
        <PasskeysModal
          onClose={() => setShowPasskeys(false)}
        />
      )}

      {openBioModal && (
        <BiodataModal
          userId={null}
          onClose={() => {
            setOpenBioModal(false);
            checkBio();
          }}
        />
      )}

      {showTwoStep && (
        <TwoStepVerificationModal
          onClose={() => setShowTwoStep(false)}
        />
      )}

      {/* -------------------------------- */}
      {/* NOTIFICATION */}
      {/* -------------------------------- */}

      {notification.show && (
        <View
          className={`absolute top-3 left-4 right-4 z-50 rounded-xl p-4 ${
            notification.type === "success"
              ? "bg-green-600"
              : "bg-red-600"
          }`}
        >
          <Text className="text-white font-semibold text-center">
            {notification.message}
          </Text>
        </View>
      )}
    </View>
  );
}

// --------------------------------
// PROFILE VISIBILITY ROW
// --------------------------------

function ProfileCard({
  icon,
  label,
  value,
  editable,
  onToggle,
  isVisible,
}) {
  return (
    <View className="bg-gray-50 rounded-xl p-3 mb-3 flex-row items-center justify-between">
      <View className="flex-row items-center flex-1">
        <View className="w-11 h-11 rounded-full bg-blue-100 items-center justify-center">
          <Feather name={icon} size={19} color="#2563eb" />
        </View>

        <View className="ml-3 flex-1">
          <Text className="text-gray-500 text-xs">
            {label}
          </Text>

          <Text
            className="text-gray-900 font-semibold mt-1"
            numberOfLines={2}
          >
            {value || "Not added"}
          </Text>
        </View>
      </View>

      {editable && (
        <Pressable
          onPress={onToggle}
          className="p-2"
        >
          <Feather
            name={isVisible ? "eye" : "eye-off"}
            size={21}
            color={isVisible ? "#16a34a" : "#dc2626"}
          />
        </Pressable>
      )}
    </View>
  );
}

// --------------------------------
// PROFILE FORM INPUT
// --------------------------------

function FormInput({
  label,
  value,
  onChangeText,
  ...props
}) {
  return (
    <View className="mb-4">
      <Text className="text-gray-700 font-semibold mb-2">
        {label}
      </Text>

      <TextInput
        value={value || ""}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor="#9ca3af"
        className="border border-gray-300 rounded-xl px-4 py-3 text-gray-900 bg-white"
        {...props}
      />
    </View>
  );
}

// --------------------------------
// LOADING SKELETON
// --------------------------------

function SettingsLoader() {
  return (
    <View className="flex-1 bg-gray-100 p-3">
      <View className="h-8 w-36 bg-gray-300 rounded mb-6" />

      <View className="flex-row flex-wrap">
        {Array.from({ length: 10 }).map((_, index) => (
          <View
            key={index}
            className="w-1/2 p-1"
          >
            <View className="bg-white rounded-xl p-4 min-h-[145px]">
              <View className="w-12 h-12 rounded-full bg-gray-200 mb-4" />
              <View className="h-4 w-3/4 bg-gray-200 rounded mb-3" />
              <View className="h-3 w-full bg-gray-200 rounded mb-2" />
              <View className="h-3 w-2/3 bg-gray-200 rounded" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
