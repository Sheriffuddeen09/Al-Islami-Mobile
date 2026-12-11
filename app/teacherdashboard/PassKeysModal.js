
import React, { useCallback, useEffect, useState } from "react";

import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";

import {
  ShieldCheck,
  Fingerprint,
  Trash2,
  Plus,
  ArrowLeft,
} from "lucide-react-native";

import api from "../Api/axios";

export default function PasskeyModal({
  onClose,
  createNativePasskey,
}) {
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [passkeys, setPasskeys] = useState([]);

  // GET PASSKEYS
  const fetchPasskeys = useCallback(async () => {
    try {
      setLoading(true);

      const res = await api.get("/api/passkeys");

      setPasskeys(res.data.passkeys || []);
    } catch (err) {
      console.log("Fetch passkeys error:", err);
      Alert.alert("Error", "Failed to load passkeys.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPasskeys();
  }, [fetchPasskeys]);

  // CREATE PASSKEY
  const createPasskey = async () => {
    if (typeof createNativePasskey !== "function") {
      Alert.alert(
        "Passkey setup required",
        "Native passkey registration has not been connected yet. Configure your Expo passkey library before adding a passkey."
      );
      return;
    }

    try {
      setCreating(true);

      // This function must perform the native WebAuthn/passkey
      // registration and return the registration data expected
      // by your Laravel backend.
      const credential = await createNativePasskey();

      if (
        !credential?.credential_id ||
        !credential?.public_key
      ) {
        throw new Error("Invalid passkey registration response.");
      }

      await api.post("/api/passkeys", {
        credential_id: credential.credential_id,
        public_key: credential.public_key,
        name:
          credential.name ||
          `${Platform.OS} device`,
      });

      Alert.alert("Success", "Passkey created successfully.");

      await fetchPasskeys();
    } catch (err) {
      console.log("Create passkey error:", err);

      Alert.alert(
        "Passkey failed",
        err?.message || "Passkey creation failed."
      );
    } finally {
      setCreating(false);
    }
  };

  // DELETE PASSKEY
  const removePasskey = (id) => {
    Alert.alert(
      "Remove Passkey",
      "Are you sure you want to remove this passkey?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => confirmRemovePasskey(id),
        },
      ]
    );
  };

  const confirmRemovePasskey = async (id) => {
    try {
      setDeletingId(id);

      await api.delete(`/api/passkeys/${id}`);

      setPasskeys((prev) =>
        prev.filter((item) => item.id !== id)
      );

      Alert.alert("Success", "Passkey removed successfully.");
    } catch (err) {
      console.log("Delete passkey error:", err);

      Alert.alert("Error", "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/50 justify-center px-4 py-6">
        <View className="w-full max-w-md self-center max-h-[92%] bg-[var(--bg-color)] rounded-3xl overflow-hidden">

          {/* HEADER */}
          <View className="flex-row items-center gap-4 p-5 border-b border-gray-700">
            <Pressable
              onPress={onClose}
              className="p-2"
              hitSlop={8}
            >
              <ArrowLeft
                size={25}
                color="#FFFFFF"
              />
            </Pressable>

            <Text className="text-2xl font-semibold text-[var(--text-color)]">
              Passkeys
            </Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ICON */}
            <View className="items-center mt-8">
              <View className="relative">
                <View className="bg-[var(--card-color)] rounded-2xl p-8">
                  <Fingerprint
                    size={70}
                    color="#22C55E"
                  />
                </View>

                <View className="absolute -bottom-2 -right-2 bg-green-600 rounded-full p-2">
                  <ShieldCheck
                    size={20}
                    color="#FFFFFF"
                  />
                </View>
              </View>
            </View>

            {/* DESCRIPTION */}
            <View className="items-center px-8 mt-8">
              <Text className="text-lg font-semibold text-[var(--text-color)]">
                Passkeys
              </Text>

              <Text className="text-sm text-[var(--text-color)] opacity-70 mt-3 text-center leading-6">
                Manage your login devices using Face ID,
                fingerprint or device PIN.
              </Text>
            </View>

            {/* PASSKEY LIST */}
            <View className="p-5 mt-6">
              {loading ? (
                <View className="items-center justify-center py-10">
                  <ActivityIndicator
                    size="large"
                    color="#22C55E"
                  />

                  <Text className="text-[var(--text-color)] opacity-60 mt-3">
                    Loading passkeys...
                  </Text>
                </View>
              ) : passkeys.length > 0 ? (
                passkeys.map((item) => (
                  <View
                    key={item.id}
                    className="bg-[var(--card-color)] rounded-2xl p-4 mb-3 flex-row items-center justify-between"
                  >
                    <View className="flex-1 mr-3">
                      <Text className="font-semibold text-[var(--text-color)]">
                        Device Passkey
                      </Text>

                      <Text
                        className="text-sm text-[var(--text-color)] opacity-70 mt-1"
                        numberOfLines={1}
                      >
                        {item.name || "Unknown device"}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => removePasskey(item.id)}
                      disabled={deletingId === item.id}
                      className="p-2"
                    >
                      {deletingId === item.id ? (
                        <ActivityIndicator
                          size="small"
                          color="#EF4444"
                        />
                      ) : (
                        <Trash2
                          size={20}
                          color="#EF4444"
                        />
                      )}
                    </Pressable>
                  </View>
                ))
              ) : (
                <View className="items-center py-10">
                  <Fingerprint
                    size={40}
                    color="#9CA3AF"
                  />

                  <Text className="text-[var(--text-color)] opacity-70 mt-3">
                    No passkeys added yet
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {/* ACTION */}
          <View className="p-5 border-t border-gray-700">
            <Pressable
              onPress={createPasskey}
              disabled={creating}
              className={`w-full rounded-2xl p-4 flex-row justify-center items-center gap-2 ${
                creating ? "bg-green-800" : "bg-green-600"
              }`}
            >
              {creating ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Plus
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text className="text-white font-semibold">
                    Add Passkey
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
