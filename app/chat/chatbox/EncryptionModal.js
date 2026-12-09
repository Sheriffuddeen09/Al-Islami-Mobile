
import { useEffect, useState } from "react";

import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import {
  X,
  ShieldCheck,
  Lock,
  Copy,
  Check,
  QrCode,
  Hash,
  Smartphone,
  RefreshCw,
} from "lucide-react-native";

import QRCode from "react-native-qrcode-svg";
import * as SecureStore from "expo-secure-store";
import * as Clipboard from "expo-clipboard";

import Toast from "react-native-toast-message";

import api from "../../Api/axios";

import {
  generateKeyPair,
  sha256,
} from "../../utils/encryption";

export default function EncryptionModal({
  open,
  onClose,
  chatId,
  activeChat,
}) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("pending");

  const [verification, setVerification] = useState(null);

  const [showQR, setShowQR] = useState(false);
  const [showNumber, setShowNumber] = useState(false);
  const [copied, setCopied] = useState(false);

  const [publicKey, setPublicKey] = useState("");
  const [securityNumber, setSecurityNumber] = useState("");

  // ============================================
  // SETUP ENCRYPTION
  // ============================================

  const setupEncryption = async () => {
    if (!chatId || loading) return;

    try {
      setLoading(true);
      setStatus("pending");

      setShowQR(false);
      setShowNumber(false);
      setCopied(false);

      // ============================================
      // GENERATE DEVICE KEYS
      // ============================================

      const keys = await generateKeyPair();

      setPublicKey(keys.publicKey);

      // Save private key securely on the device only.
      await SecureStore.setItemAsync(
        "private_key",
        keys.privateKey
      );

      // ============================================
      // SAVE PUBLIC KEY
      // ============================================

      await api.post("/api/save-public-key", {
        public_key: keys.publicKey,
      });

      // ============================================
      // GENERATE CHAT KEY
      // ============================================

      await api.post(
        `/api/chats/${chatId}/generate-key`
      );

      // ============================================
      // FETCH VERIFICATION
      // ============================================

      const res = await api.get(
        `/api/chats/${chatId}/encryption`
      );

      setVerification(res.data);

      // ============================================
      // GENERATE SECURITY NUMBER
      // ============================================

      const number = await sha256(
        keys.publicKey + res.data.security_code
      );

      setSecurityNumber(number);

      // ============================================
      // AUTO VERIFY
      // ============================================

      const verify = await api.post(
        `/api/chats/${chatId}/auto-verify`
      );

      if (verify.data.verified) {
        setStatus("verified");
      } else {
        setStatus("failed");
      }
    } catch (err) {
      console.error(
        "Encryption setup error:",
        err.response?.data || err.message
      );

      setStatus("failed");
    } finally {
      setLoading(false);
    }
  };

  // ============================================
  // INITIALIZE
  // ============================================

  useEffect(() => {
    if (open && chatId) {
      setupEncryption();
    }
  }, [open, chatId]);

  // ============================================
  // COPY SECURITY NUMBER
  // ============================================

  const copySecurityNumber = async () => {
    if (!securityNumber) return;

    try {
      await Clipboard.setStringAsync(securityNumber);

      setCopied(true);

      Toast.show({
        type: "success",
        text1: "Security number copied",
      });

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Clipboard error:", error);

      Toast.show({
        type: "error",
        text1: "Could not copy security number",
      });
    }
  };

  // ============================================
  // SECURITY NUMBER GROUPING
  // ============================================

  const securityGroups =
    securityNumber?.match(/.{1,5}/g) || [];

  // ============================================
  // QR DATA
  // ============================================

  const qrValue = JSON.stringify({
    security_number: securityNumber,
    chat_id: chatId,
  });

  if (!open) return null;

  return (
    <Modal
      visible={open}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-[#0b141a]">
        {/* ============================================
            HEADER
        ============================================ */}

        <View className="flex-row items-center gap-4 px-4 py-4 border-b border-white/10">
          <Pressable
            onPress={onClose}
            hitSlop={10}
          >
            <X size={26} color="white" />
          </Pressable>

          <View className="flex-1">
            <Text className="text-xl font-semibold text-white">
              Encryption
            </Text>

            <Text className="text-xs text-gray-400 mt-1">
              Messages and calls are end-to-end encrypted
            </Text>
          </View>
        </View>

        {/* ============================================
            BODY
        ============================================ */}

        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingVertical: 28,
            paddingBottom: 50,
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* ============================================
              PENDING
          ============================================ */}

          {status === "pending" && (
            <View className="items-center justify-center py-10">
              <View className="w-40 h-40 rounded-full border-4 border-dashed border-green-500 items-center justify-center mb-8">
                <View className="w-28 h-28 rounded-full bg-green-500/20 items-center justify-center">
                  <ActivityIndicator
                    size="large"
                    color="#4ADE80"
                  />
                </View>
              </View>

              <Text className="text-2xl font-bold text-white mb-3 text-center">
                Verifying Encryption
              </Text>

              <Text className="text-gray-400 text-sm text-center">
                Setting up secure encrypted communication...
              </Text>
            </View>
          )}

          {/* ============================================
              VERIFIED
          ============================================ */}

          {status === "verified" && (
            <View className="items-center">
              {/* VERIFICATION ILLUSTRATION */}
              <View className="relative">
                <View className="w-56 h-56 rounded-full bg-[#d9fdd3] items-center justify-center">
                  <View className="flex-row items-center gap-4">
                    {/* PHONE ONE */}
                    <View className="w-16 h-32 bg-white rounded-xl border-4 border-black items-center pt-5">
                      <View className="w-8 h-3 rounded bg-green-500" />

                      <View className="w-6 h-3 rounded bg-gray-300 mt-4" />

                      <View className="w-6 h-1 rounded bg-black mt-auto mb-3" />
                    </View>

                    {/* PHONE TWO */}
                    <View className="w-16 h-32 bg-white rounded-xl border-4 border-black items-center pt-5">
                      <View className="w-8 h-3 rounded bg-gray-300" />

                      <View className="w-6 h-3 rounded bg-green-500 mt-4" />

                      <View className="w-6 h-1 rounded bg-black mt-auto mb-3" />
                    </View>
                  </View>
                </View>

                {/* VERIFIED BADGE */}
                <View className="absolute bottom-4 right-4 w-16 h-16 rounded-full bg-green-500 items-center justify-center border-4 border-[#0b141a]">
                  <ShieldCheck
                    size={32}
                    color="black"
                  />
                </View>
              </View>

              {/* TITLE */}
              <Text className="mt-8 text-base font-bold text-white text-center">
                End-to-end encryption verified
              </Text>

              <Text className="text-gray-400 text-xs text-center mt-2">
                Your messages with{" "}
                {activeChat?.name || "this contact"} are
                secured with encryption.
              </Text>

              {/* ============================================
                  ENCRYPTION DETAILS
              ============================================ */}

              <View className="w-full mt-8 gap-4">
                <View className="bg-[#111b21] rounded-3xl p-5">
                  <View className="flex-row items-center gap-3 mb-5">
                    <Lock
                      size={22}
                      color="#4ADE80"
                    />

                    <Text className="font-semibold text-white">
                      Encryption Details
                    </Text>
                  </View>

                  <View className="gap-4">
                    <View className="flex-row justify-between items-center">
                      <Text className="text-gray-400 text-sm">
                        Algorithm
                      </Text>

                      <Text className="text-white text-sm">
                        AES-256 + RSA
                      </Text>
                    </View>

                    <View className="flex-row justify-between items-center">
                      <Text className="text-gray-400 text-sm">
                        Key Exchange
                      </Text>

                      <Text className="text-white text-sm">
                        Secure
                      </Text>
                    </View>

                    <View className="flex-row justify-between items-center">
                      <Text className="text-gray-400 text-sm">
                        Verification
                      </Text>

                      <Text className="text-green-400 text-sm">
                        Verified
                      </Text>
                    </View>
                  </View>
                </View>

                {/* ============================================
                    QR CODE SECTION
                ============================================ */}

                <Pressable
                  onPress={() => {
                    setShowQR((prev) => !prev);
                    setShowNumber(false);
                  }}
                  className="w-full bg-[#111b21] rounded-3xl p-5 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-4">
                    <View className="w-14 h-14 rounded-2xl bg-black/20 items-center justify-center">
                      <QrCode
                        size={30}
                        color="white"
                      />
                    </View>

                    <View>
                      <Text className="font-semibold text-white text-sm">
                        Scan QR Code
                      </Text>

                      <Text className="text-gray-400 text-xs mt-1">
                        Verify with another device
                      </Text>
                    </View>
                  </View>

                  <Smartphone
                    size={22}
                    color="white"
                  />
                </Pressable>

                {showQR && (
                  <View className="bg-white rounded-3xl p-6 items-center">
                    {securityNumber ? (
                      <>
                        <QRCode
                          value={qrValue}
                          size={220}
                          color="#000000"
                          backgroundColor="#FFFFFF"
                        />

                        <Text className="text-gray-500 text-xs mt-4 text-center">
                          Scan this code to compare encryption
                          verification details.
                        </Text>
                      </>
                    ) : (
                      <ActivityIndicator color="#16A34A" />
                    )}
                  </View>
                )}

                {/* ============================================
                    SECURITY NUMBER SECTION
                ============================================ */}

                <Pressable
                  onPress={() => {
                    setShowNumber((prev) => !prev);
                    setShowQR(false);
                  }}
                  className="w-full bg-[#111b21] rounded-3xl p-5 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-4">
                    <View className="w-14 h-14 rounded-2xl bg-black/20 items-center justify-center">
                      <Hash
                        size={28}
                        color="white"
                      />
                    </View>

                    <View>
                      <Text className="font-semibold text-white text-sm">
                        Security Number
                      </Text>

                      <Text className="text-gray-400 text-xs mt-1">
                        Compare with recipient
                      </Text>
                    </View>
                  </View>

                  <Lock
                    size={22}
                    color="white"
                  />
                </Pressable>

                {showNumber && (
                  <View className="bg-[#111b21] rounded-3xl p-5">
                    <View className="flex-row flex-wrap gap-3">
                      {securityGroups.map((number, index) => (
                        <View
                          key={index}
                          className="w-[30%] bg-[#202c33] rounded-2xl py-4 items-center justify-center"
                        >
                          <Text className="text-white font-semibold text-sm">
                            {number}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Pressable
                      onPress={copySecurityNumber}
                      className="mt-5 flex-row items-center gap-2"
                    >
                      {copied ? (
                        <>
                          <Check
                            size={18}
                            color="#22C55E"
                          />

                          <Text className="text-green-400 text-sm">
                            Copied
                          </Text>
                        </>
                      ) : (
                        <>
                          <Copy
                            size={18}
                            color="#D1D5DB"
                          />

                          <Text className="text-gray-300 text-sm">
                            Copy Security Number
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                )}

                {/* ============================================
                    PUBLIC KEY
                ============================================ */}

                <View className="bg-[#111b21] rounded-3xl p-5">
                  <Text className="font-semibold text-white mb-3">
                    Public Key
                  </Text>

                  <View className="bg-[#202c33] rounded-2xl p-4">
                    <Text
                      selectable
                      className="text-xs text-gray-300 leading-5"
                    >
                      {publicKey}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* ============================================
              FAILED
          ============================================ */}

          {status === "failed" && (
            <View className="items-center justify-center py-10">
              <View className="w-40 h-40 rounded-full border-[10px] border-red-500/20 items-center justify-center mb-8">
                <Lock
                  size={80}
                  color="#F87171"
                />
              </View>

              <Text className="text-2xl font-bold text-white mb-3 text-center">
                Verification Failed
              </Text>

              <Text className="text-gray-400 text-sm text-center">
                Could not verify encryption at this time.
              </Text>

              <Pressable
                onPress={setupEncryption}
                disabled={loading}
                className="mt-8 bg-green-500 px-8 py-3 rounded-full flex-row items-center gap-2"
              >
                <RefreshCw
                  size={17}
                  color="black"
                />

                <Text className="text-black font-semibold">
                  Retry Verification
                </Text>
              </Pressable>
            </View>
          )}

          {/* ============================================
              LOADING MESSAGE
          ============================================ */}

          {loading && status !== "pending" && (
            <View className="mt-6 flex-row items-center justify-center gap-2">
              <ActivityIndicator
                size="small"
                color="#4ADE80"
              />

              <Text className="text-gray-400 text-sm">
                Preparing secure encrypted session...
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
