
import React, { useEffect, useState } from "react";

import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";

import {
  ShieldCheck,
  XCircle,
  ArrowLeft,
  LockKeyhole,
} from "lucide-react-native";

import api from "../Api/axios";

export default function TwoStepVerificationModal({
  onClose,
}) {
  // SAVE / CHANGE / REMOVE LOADING
  const [loading, setLoading] = useState(false);

  // INITIAL FETCH LOADING
  const [statusLoading, setStatusLoading] = useState(true);

  // ENABLED STATUS
  const [enabled, setEnabled] = useState(false);

  // PIN INPUT
  const [pin, setPin] = useState("");

  // SUCCESS TEXT
  const [success, setSuccess] = useState("");

  // NOTIFICATION
  const notify = (message, type = "error") => {
    Alert.alert(
      type === "success" ? "Success" : "Notice",
      message
    );
  };

  // GET TWO STEP STATUS
  const fetchStatus = async () => {
    try {
      setStatusLoading(true);

      const res = await api.get("/api/two-step");

      setEnabled(Boolean(res.data.enabled));
    } catch (err) {
      console.error(err);

      notify("Failed to fetch status");
    } finally {
      setStatusLoading(false);
    }
  };

  // FETCH STATUS WHEN COMPONENT OPENS
  useEffect(() => {
    fetchStatus();
  }, []);

  // ENABLE OR CHANGE PIN
  const handleSave = async () => {
    if (pin.length !== 6) {
      notify("PIN must be 6 digits");
      return;
    }

    if (loading || statusLoading) return;

    try {
      setLoading(true);
      setSuccess("");

      if (enabled) {
        // CHANGE PIN
        const res = await api.post(
          "/api/two-step/change",
          { pin }
        );

        notify(res.data.message, "success");

        setSuccess("PIN changed successfully");
      } else {
        // ENABLE TWO STEP
        const res = await api.post(
          "/api/two-step/setup",
          { pin }
        );

        notify(res.data.message, "success");

        setSuccess(
          "Two-step verification enabled"
        );

        setEnabled(true);
      }

      setPin("");

      await fetchStatus();
    } catch (err) {
      console.error(err);

      notify(
        err?.response?.data?.message ||
          "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };

  // TURN OFF VERIFICATION
  const removeVerification = async () => {
    if (loading) return;

    try {
      setLoading(true);
      setSuccess("");

      const res = await api.delete(
        "/api/two-step/remove"
      );

      notify(res.data.message, "success");

      setEnabled(false);
      setSuccess(
        "Two-step verification turned off"
      );

      setPin("");
    } catch (err) {
      console.error(err);

      notify(
        err?.response?.data?.message ||
          "Failed to turn off"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={true}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 bg-black/50 justify-center px-4 py-6">

        <View className="w-full max-w-md self-center bg-white dark:bg-gray-950 rounded-3xl overflow-hidden shadow-2xl max-h-[90%]">

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* HEADER */}
            <View className="flex-row items-center gap-4 p-4 border-b border-gray-200 dark:border-gray-700">

              <Pressable
                onPress={onClose}
                disabled={loading}
                className="w-10 h-10 items-center justify-center rounded-full"
              >
                <ArrowLeft
                  size={24}
                  color="#6B7280"
                />
              </Pressable>

              <Text className="text-xl font-semibold text-gray-900 dark:text-white flex-1">
                Two-step verification
              </Text>
            </View>

            {/* ICON */}
            <View className="items-center mt-8">

              <View className="relative">

                <View className="bg-gray-100 dark:bg-gray-800 rounded-2xl px-10 py-5 items-center justify-center">
                  <View className="flex-row items-center gap-3">
                    {[1, 2, 3].map((item) => (
                      <View
                        key={item}
                        className="w-3 h-3 rounded-full bg-gray-700 dark:bg-gray-200"
                      />
                    ))}
                  </View>

                  <LockKeyhole
                    size={30}
                    color="#6B7280"
                    style={{ marginTop: 12 }}
                  />
                </View>

                <View className="absolute -bottom-3 -left-3 bg-white dark:bg-gray-950 rounded-full p-2 shadow-lg">
                  <ShieldCheck
                    size={30}
                    color="#22C55E"
                  />
                </View>
              </View>
            </View>

            {/* INFORMATION */}
            <View className="items-center mt-10 px-8">

              {statusLoading ? (
                <ActivityIndicator
                  size="small"
                  color="#2563EB"
                />
              ) : (
                <>
                  <Text className="text-sm font-semibold text-center text-gray-900 dark:text-white">
                    {enabled
                      ? "Two-step verification is enabled."
                      : "Protect your account with a PIN."}
                  </Text>

                  <Text className="mt-3 text-sm text-center leading-6 text-gray-600 dark:text-gray-300">
                    You'll need this PIN when logging in on a new device after 30 days.
                  </Text>
                </>
              )}
            </View>

            {/* PIN INPUT */}
            <View className="px-6 mt-10">

              <TextInput
                value={pin}
                onChangeText={(value) => {
                  setPin(
                    value.replace(/\D/g, "").slice(0, 6)
                  );
                  setSuccess("");
                }}
                placeholder={
                  enabled
                    ? "Enter new PIN"
                    : "Enter 6-digit PIN"
                }
                placeholderTextColor="#9CA3AF"
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
                editable={!statusLoading && !loading}
                textContentType="oneTimeCode"
                className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-2xl p-4 text-center text-gray-900 dark:text-white text-lg tracking-[10px]"
              />

              <Text className="text-gray-400 text-xs text-center mt-2">
                Enter exactly 6 digits
              </Text>
            </View>

            {/* SUCCESS */}
            {!!success && (
              <View className="mt-4 mx-6 bg-green-50 dark:bg-green-900/20 rounded-xl p-3">
                <Text className="text-green-600 dark:text-green-400 text-center text-sm font-medium">
                  {success}
                </Text>
              </View>
            )}

            {/* ACTIONS */}
            <View className="mt-8 px-6 pb-6 gap-4">

              {/* ENABLE / CHANGE */}
              <Pressable
                onPress={handleSave}
                disabled={loading || statusLoading}
                className={`w-full rounded-2xl p-4 items-center justify-center ${
                  loading || statusLoading
                    ? "bg-green-400"
                    : "bg-green-600"
                }`}
              >
                {loading ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <Text className="font-semibold text-white">
                    {enabled ? "Change PIN" : "Enable"}
                  </Text>
                )}
              </Pressable>

              {/* TURN OFF */}
              {!statusLoading && enabled && (
                <Pressable
                  onPress={removeVerification}
                  disabled={loading}
                  className="w-full border border-red-500 rounded-2xl p-4 flex-row items-center justify-center"
                >
                  {loading ? (
                    <ActivityIndicator
                      size="small"
                      color="#EF4444"
                    />
                  ) : (
                    <>
                      <XCircle
                        size={20}
                        color="#EF4444"
                      />

                      <Text className="text-red-500 font-semibold ml-2">
                        Turn Off
                      </Text>
                    </>
                  )}
                </Pressable>
              )}

              {/* CLOSE */}
              <Pressable
                onPress={onClose}
                disabled={loading}
                className="w-full py-3 items-center"
              >
                <Text className="text-gray-500 dark:text-gray-400 font-medium">
                  Close
                </Text>
              </Pressable>

            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
