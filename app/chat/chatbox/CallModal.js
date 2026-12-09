
import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  StatusBar,
} from "react-native";
import { JitsiMeeting } from "@jitsi/react-native-sdk";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react-native";

export default function CallModal({
  activeChat,
  callMode,
  setCallMode,
  incomingCall,
  setIncomingCall,
  meetingData,
  isCaller,
}) {
  const meetingRef = useRef(null);

  const [connecting, setConnecting] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(
    callMode === "audio"
  );
  const [participants, setParticipants] = useState([]);
  const [showAllParticipants, setShowAllParticipants] =
    useState(false);

  // Incoming call timeout
  useEffect(() => {
    if (!incomingCall) return;

    const timer = setTimeout(() => {
      setIncomingCall(null);
      setCallMode(null);
    }, 30000);

    return () => clearTimeout(timer);
  }, [incomingCall, setIncomingCall, setCallMode]);

  // Update video state when switching call modes
  useEffect(() => {
    if (!callMode || !meetingRef.current) return;

    const muted = callMode === "audio";

    meetingRef.current.setVideoMuted(muted);
    setIsVideoMuted(muted);
  }, [callMode]);

  const callerName =
    incomingCall?.callerName ||
    activeChat?.other_user?.first_name ||
    activeChat?.group_name ||
    "Unknown";

  const avatar = callerName?.charAt(0)?.toUpperCase() || "?";

  const roomName =
    meetingData?.room_id ||
    (activeChat?.id ? `chat_${activeChat.id}` : null);

  const joinCall = () => {
    if (!incomingCall) return;

    setIsMuted(false);
    setIsVideoMuted(incomingCall.type === "audio");
    setConnecting(true);

    setCallMode(incomingCall.type);
    setIncomingCall(null);
  };

  const rejectCall = () => {
    setIncomingCall(null);
    setCallMode(null);
  };

  const handleClose = () => {
    meetingRef.current?.close();
    meetingRef.current = null;

    setParticipants([]);
    setIsMuted(false);
    setIsVideoMuted(false);
    setConnecting(false);

    setCallMode(null);
    setIncomingCall(null);
  };

  const toggleMute = () => {
    if (!meetingRef.current) return;

    const nextMuted = !isMuted;

    meetingRef.current.setAudioMuted(nextMuted);
    setIsMuted(nextMuted);
  };

  const switchToVideo = () => {
    if (!meetingRef.current) return;

    meetingRef.current.setVideoMuted(false);
    setIsVideoMuted(false);
    setCallMode("video");
  };

  const switchToAudio = () => {
    if (!meetingRef.current) return;

    meetingRef.current.setVideoMuted(true);
    setIsVideoMuted(true);
    setCallMode("audio");
  };

  const handleParticipantJoined = (participant) => {
    setParticipants((prev) => {
      const id = participant?.id;

      if (!id || prev.some((p) => p.id === id)) {
        return prev;
      }

      return [
        ...prev,
        {
          id,
          name:
            participant?.name ||
            participant?.displayName ||
            "Guest",
        },
      ];
    });
  };

  const handleParticipantLeft = (participant) => {
    setParticipants((prev) =>
      prev.filter((p) => p.id !== participant?.id)
    );
  };

  const handleConferenceJoined = () => {
    setConnecting(false);
  };

  const handleReadyToClose = () => {
    meetingRef.current = null;

    setParticipants([]);
    setIsMuted(false);
    setIsVideoMuted(false);
    setConnecting(false);

    setCallMode(null);
    setIncomingCall(null);
  };

  // Nothing to display
  if (!callMode && !incomingCall) return null;

  return (
    <Modal
      visible={!!callMode || !!incomingCall}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <StatusBar hidden />

      <View className="flex-1 bg-black">

        {/* INCOMING CALL */}
        {incomingCall && !callMode && (
          <View className="absolute top-12 left-4 right-4 z-50 bg-gray-900 border border-gray-700 rounded-2xl p-5 shadow-2xl">
            <View className="flex-row items-center">
              <View className="w-14 h-14 rounded-full bg-green-600 items-center justify-center">
                <Text className="text-white text-2xl font-bold">
                  {avatar}
                </Text>
              </View>

              <View className="flex-1 ml-3">
                <Text className="text-white font-bold text-base">
                  {callerName}
                </Text>

                <Text className="text-gray-300 text-sm mt-1">
                  Incoming {incomingCall.type} call
                </Text>
              </View>
            </View>

            <View className="flex-row gap-3 mt-5">
              <TouchableOpacity
                onPress={joinCall}
                className="flex-1 bg-green-600 rounded-xl py-3 items-center"
              >
                <Text className="text-white font-bold">
                  Join
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={rejectCall}
                className="flex-1 bg-red-600 rounded-xl py-3 items-center"
              >
                <Text className="text-white font-bold">
                  Reject
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ACTIVE CALL */}
        {callMode && (
          <>
            {/* CALLER STATUS */}
            {isCaller === true && (
              <View className="absolute top-12 left-5 right-5 z-30 items-center">
                <View className="bg-black/80 rounded-2xl px-5 py-3 flex-row items-center">
                  <View className="w-9 h-9 bg-green-600 rounded-full items-center justify-center">
                    <Text className="text-white font-bold">
                      {avatar}
                    </Text>
                  </View>

                  <View className="ml-3">
                    <Text className="text-white font-semibold">
                      {callerName}
                    </Text>
                    <Text className="text-green-400 text-xs">
                      Calling...
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* PARTICIPANTS */}
            <View className="absolute top-28 left-4 right-4 z-30">
              <View className="bg-black/75 rounded-2xl p-4">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-white font-bold text-base">
                      {callMode === "video"
                        ? "Video Call"
                        : "Audio Call"}
                    </Text>

                    <Text className="text-gray-300 text-xs mt-1">
                      {participants.length} remote participant
                      {participants.length === 1 ? "" : "s"}
                    </Text>
                  </View>

                  <Users size={22} color="#FFFFFF" />
                </View>

                <View className="border-t border-white/20 mt-3 pt-3">
                  <Text className="text-gray-300 text-xs mb-2">
                    Users in call
                  </Text>

                  {participants.length === 0 ? (
                    <Text className="text-white text-sm">
                      Waiting for others...
                    </Text>
                  ) : (
                    <>
                      <ScrollView
                        className={
                          showAllParticipants
                            ? "max-h-40"
                            : ""
                        }
                        nestedScrollEnabled
                      >
                        {(showAllParticipants
                          ? participants
                          : participants.slice(0, 3)
                        ).map((user) => (
                          <View
                            key={user.id}
                            className="flex-row items-center py-1.5"
                          >
                            <View className="w-7 h-7 rounded-full bg-green-600 items-center justify-center">
                              <Text className="text-white text-xs font-bold">
                                {user.name?.charAt(0)?.toUpperCase()}
                              </Text>
                            </View>

                            <Text
                              numberOfLines={1}
                              className="text-white text-sm ml-2 flex-1"
                            >
                              {user.name}
                            </Text>
                          </View>
                        ))}
                      </ScrollView>

                      {participants.length > 3 && (
                        <TouchableOpacity
                          onPress={() =>
                            setShowAllParticipants((prev) => !prev)
                          }
                          className="flex-row items-center mt-2"
                        >
                          <Text className="text-blue-400 text-xs mr-1">
                            {showAllParticipants
                              ? "Show Less"
                              : `See More (${participants.length - 3})`}
                          </Text>

                          {showAllParticipants ? (
                            <ChevronUp size={14} color="#60A5FA" />
                          ) : (
                            <ChevronDown size={14} color="#60A5FA" />
                          )}
                        </TouchableOpacity>
                      )}
                    </>
                  )}
                </View>
              </View>
            </View>

            {/* JITSI NATIVE MEETING */}
            {roomName && (
              <View className="flex-1">
                <JitsiMeeting
                  key={roomName}
                  ref={meetingRef}
                  room={roomName}
                  serverURL="https://meet.jit.si/"
                  style={{ flex: 1 }}
                  userInfo={{
                    displayName: "Al-Islami User",
                  }}
                  config={{
                    startWithAudioMuted: false,
                    startWithVideoMuted: callMode === "audio",
                    prejoinPageEnabled: false,
                    subject: "Al-Islami Call",
                  }}
                  eventListeners={{
                    onConferenceWillJoin: () => {
                      setConnecting(true);
                    },

                    onConferenceJoined:
                      handleConferenceJoined,

                    onParticipantJoined:
                      handleParticipantJoined,

                    onParticipantLeft:
                      handleParticipantLeft,

                    onReadyToClose:
                      handleReadyToClose,

                    onAudioMutedChanged: ({ muted }) => {
                      setIsMuted(!!muted);
                    },

                    onVideoMutedChanged: ({ muted }) => {
                      setIsVideoMuted(!!muted);
                    },
                  }}
                />
              </View>
            )}

            {/* CONNECTION INDICATOR */}
            {connecting && (
              <View className="absolute inset-0 z-20 items-center justify-center bg-black/40">
                <ActivityIndicator size="large" color="#22C55E" />

                <Text className="text-white mt-3 font-medium">
                  Connecting...
                </Text>
              </View>
            )}

            {/* AUDIO CALL AVATAR */}
            {callMode === "audio" && (
              <View
                pointerEvents="none"
                className="absolute top-0 bottom-24 left-0 right-0 items-center justify-center z-10"
              >
                <View className="w-32 h-32 rounded-full bg-green-600 items-center justify-center">
                  <Text className="text-white text-5xl font-bold">
                    {avatar}
                  </Text>
                </View>

                <Text className="text-white text-xl font-bold mt-4">
                  {callerName}
                </Text>
              </View>
            )}

            {/* CALL CONTROLS */}
            <View className="absolute bottom-0 left-0 right-0 z-50 bg-black/90 px-5 py-5">
              <View className="flex-row items-center justify-center gap-5">

                {/* MUTE */}
                <TouchableOpacity
                  onPress={toggleMute}
                  className={`w-14 h-14 rounded-full items-center justify-center ${
                    isMuted ? "bg-red-600" : "bg-gray-700"
                  }`}
                >
                  {isMuted ? (
                    <MicOff size={24} color="#FFFFFF" />
                  ) : (
                    <Mic size={24} color="#FFFFFF" />
                  )}
                </TouchableOpacity>

                {/* SWITCH AUDIO TO VIDEO */}
                {callMode === "audio" && (
                  <TouchableOpacity
                    onPress={switchToVideo}
                    className="w-14 h-14 rounded-full bg-green-600 items-center justify-center"
                  >
                    <Video size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                )}

                {/* SWITCH VIDEO TO AUDIO */}
                {callMode === "video" && (
                  <TouchableOpacity
                    onPress={switchToAudio}
                    className="w-14 h-14 rounded-full bg-blue-600 items-center justify-center"
                  >
                    <VideoOff size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                )}

                {/* END CALL */}
                <TouchableOpacity
                  onPress={handleClose}
                  className="w-16 h-16 rounded-full bg-red-600 items-center justify-center"
                >
                  <PhoneOff size={26} color="#FFFFFF" />
                </TouchableOpacity>

              </View>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}
