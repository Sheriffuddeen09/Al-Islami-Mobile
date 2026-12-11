
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  Switch,
} from "react-native";

import {
  X,
  Plus,
  Check,
  Trash2,
  User,
  Eye,
  EyeOff,
} from "lucide-react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../Api/axios";

export default function SwitchAccountModal({
  open,
  onClose,
  navigate,
  showNotification,
}) {
  const [accounts, setAccounts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  // Notifications
  const notify = (message, type = "success") => {
    if (showNotification) {
      showNotification(message, type);
    } else {
      Alert.alert(
        type === "error" ? "Error" : "Notification",
        message
      );
    }
  };

  // Load saved accounts and current user
  useEffect(() => {
    if (!open) return;

    const loadAccounts = async () => {
      try {
        const storedAccounts = await AsyncStorage.getItem("accounts");
        const storedUser = await AsyncStorage.getItem("user");

        const parsedAccounts = storedAccounts
          ? JSON.parse(storedAccounts)
          : [];

        setAccounts(
          Array.isArray(parsedAccounts) ? parsedAccounts : []
        );

        setCurrentUser(
          storedUser ? JSON.parse(storedUser) : null
        );
      } catch (error) {
        console.error("Failed to load accounts:", error);
        setAccounts([]);
        setCurrentUser(null);
      }
    };

    loadAccounts();
  }, [open]);

  // Add another account
  const addAccount = async () => {
    if (!email.trim() || !password) {
      notify("Email and password required", "error");
      return;
    }

    if (loading) return;

    try {
      setLoading(true);

      await api.get("/sanctum/csrf-cookie");

      const res = await api.post("/api/login", {
        email: email.trim(),
        password,
        remember_me: remember,
      });

      const newAccount = {
        token: res.data.token,
        user: res.data.user,
        expires_at: res.data.expires_at,
      };

      // Save active account credentials
      await AsyncStorage.multiSet([
        ["token", res.data.token],
        ["user", JSON.stringify(res.data.user)],
      ]);

      // Save multiple accounts without duplicates
      const updated = [
        newAccount,
        ...accounts.filter(
          (acc) => acc.user?.id !== newAccount.user?.id
        ),
      ];

      await AsyncStorage.setItem(
        "accounts",
        JSON.stringify(updated)
      );

      setAccounts(updated);
      setCurrentUser(res.data.user);

      setAdding(false);
      setEmail("");
      setPassword("");
      setShowPassword(false);

      notify("Account added successfully", "success");
    } catch (error) {
      console.error("Account login failed:", error);

      notify(
        error.response?.data?.message ||
          "Invalid login credentials",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  // Switch account
  const switchAccount = async (account) => {
    if (!account?.token || !account?.user) {
      notify("Account information is incomplete", "error");
      return;
    }

    try {
      await AsyncStorage.multiSet([
        ["token", account.token],
        ["user", JSON.stringify(account.user)],
      ]);

      setCurrentUser(account.user);

      notify(
        `Switched to ${account.user.first_name || account.user.email}`,
        "success"
      );

      onClose?.();

      const destination =
        account.user.role === "student"
          ? "/student/dashboard"
          : "/admin/dashboard";

      if (navigate) {
        navigate(destination);
      }
    } catch (error) {
      console.error("Account switch failed:", error);
      notify("Failed to switch account", "error");
    }
  };

  // Remove saved account
  const removeAccount = async (id) => {
    const updated = accounts.filter(
      (acc) => acc.user?.id !== id
    );

    try {
      await AsyncStorage.setItem(
        "accounts",
        JSON.stringify(updated)
      );

      setAccounts(updated);

      notify("Account removed", "success");
    } catch (error) {
      console.error("Failed to remove account:", error);
      notify("Failed to remove account", "error");
    }
  };

  // Cancel adding account
  const cancelAdding = () => {
    setAdding(false);
    setEmail("");
    setPassword("");
    setShowPassword(false);
  };

  return (
    <Modal
      visible={!!open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/60 justify-center items-center px-4">
        <View className="bg-white w-full max-w-md rounded-3xl overflow-hidden max-h-[90%]">

          {/* HEADER */}
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-200">
            <View>
              <Text className="text-xl font-bold text-gray-900">
                Switch Account
              </Text>

              <Text className="text-sm text-gray-500 mt-1">
                Manage your accounts
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
            >
              <X size={22} color="#374151" />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* ACCOUNT LIST */}
            <View className="p-4">
              {accounts.map((account) => {
                const user = account.user || {};

                const isCurrent =
                  currentUser?.id === user.id;

                return (
                  <View
                    key={user.id}
                    className="border border-gray-200 rounded-2xl p-3 mb-3"
                  >
                    <View className="flex-row items-center">

                      {/* PROFILE IMAGE */}
                      {user.image ? (
                        <Image
                          source={{ uri: user.image }}
                          className="w-14 h-14 rounded-full bg-gray-100"
                        />
                      ) : (
                        <View className="w-14 h-14 rounded-full bg-blue-100 items-center justify-center">
                          <User size={26} color="#2563EB" />
                        </View>
                      )}

                      {/* ACCOUNT INFO */}
                      <View className="flex-1 ml-3">
                        <Text
                          className="font-semibold text-gray-900"
                          numberOfLines={1}
                        >
                          {user.first_name || ""}{" "}
                          {user.last_name || ""}
                        </Text>

                        <Text
                          className="text-sm text-gray-500 mt-1"
                          numberOfLines={1}
                        >
                          {user.email || ""}
                        </Text>

                        {isCurrent && (
                          <View className="flex-row items-center mt-2">
                            <Check size={14} color="#16A34A" />

                            <Text className="text-green-600 text-xs font-semibold ml-1">
                              Current account
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {/* ACCOUNT ACTIONS */}
                    <View className="flex-row items-center mt-3 gap-2">
                      <Pressable
                        onPress={() => switchAccount(account)}
                        disabled={isCurrent}
                        className={`flex-1 py-3 rounded-xl items-center justify-center ${
                          isCurrent
                            ? "bg-gray-200"
                            : "bg-blue-600"
                        }`}
                      >
                        <Text
                          className={`font-semibold text-sm ${
                            isCurrent
                              ? "text-gray-500"
                              : "text-white"
                          }`}
                        >
                          {isCurrent ? "Active" : "Switch"}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => removeAccount(user.id)}
                        className="w-12 h-12 rounded-xl bg-red-50 items-center justify-center"
                      >
                        <Trash2 size={19} color="#EF4444" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}

              {/* EMPTY STATE */}
              {!accounts.length && (
                <View className="items-center py-10">
                  <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center mb-3">
                    <User size={28} color="#9CA3AF" />
                  </View>

                  <Text className="text-gray-500 text-sm">
                    No saved accounts
                  </Text>
                </View>
              )}
            </View>

            {/* ADD ACCOUNT FORM */}
            {adding ? (
              <View className="border-t border-gray-200 p-5">

                <Text className="text-lg font-bold text-gray-900 mb-4">
                  Add another account
                </Text>

                {/* EMAIL */}
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  className="w-full border border-gray-300 rounded-2xl px-4 py-4 text-gray-900 mb-4"
                />

                {/* PASSWORD */}
                <View className="relative mb-4 justify-center">
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password"
                    placeholderTextColor="#9CA3AF"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!loading}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-4 pr-12 text-gray-900"
                  />

                  <Pressable
                    onPress={() =>
                      setShowPassword((prev) => !prev)
                    }
                    className="absolute right-4"
                  >
                    {showPassword ? (
                      <EyeOff size={21} color="#6B7280" />
                    ) : (
                      <Eye size={21} color="#6B7280" />
                    )}
                  </Pressable>
                </View>

                {/* REMEMBER ME */}
                <View className="flex-row items-center justify-between mb-5">
                  <Text className="text-gray-700 text-sm">
                    Remember Me
                  </Text>

                  <Switch
                    value={remember}
                    onValueChange={setRemember}
                    trackColor={{
                      false: "#D1D5DB",
                      true: "#93C5FD",
                    }}
                    thumbColor={remember ? "#2563EB" : "#F9FAFB"}
                  />
                </View>

                {/* FORM ACTIONS */}
                <View className="flex-row gap-3">
                  <Pressable
                    onPress={cancelAdding}
                    disabled={loading}
                    className="flex-1 py-4 rounded-2xl bg-gray-100 items-center"
                  >
                    <Text className="text-gray-700 font-semibold">
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={addAccount}
                    disabled={loading}
                    className="flex-1 py-4 rounded-2xl bg-blue-600 items-center justify-center flex-row"
                  >
                    {loading ? (
                      <>
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                        />

                        <Text className="text-white font-semibold ml-2">
                          Adding
                        </Text>
                      </>
                    ) : (
                      <Text className="text-white font-semibold">
                        Add Account
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              /* ADD ANOTHER ACCOUNT BUTTON */
              <View className="border-t border-gray-200 p-4">
                <Pressable
                  onPress={() => setAdding(true)}
                  className="w-full py-4 rounded-2xl bg-blue-50 flex-row items-center justify-center"
                >
                  <Plus size={21} color="#2563EB" />

                  <Text className="text-blue-600 font-semibold ml-2">
                    Add another account
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
