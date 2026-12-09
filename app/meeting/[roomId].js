
import { useEffect, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import api from "../../Api/axios";
import CallModal from "../../components/meeting/CallModal";
import Toast from "react-native-toast-message";

import {
  Clock,
  PhoneOff,
  Ban,
  AlertTriangle,
  Home,
} from "lucide-react-native";

export default function MeetingRoom({
  incomingCall,
  setIncomingCall,
  callMode,
  setCallMode,
  meetingData,
  activeChat,
  setActiveChat,
  setMeetingData,
}) {
  const { roomId } = useLocalSearchParams();
  const router = useRouter();

  const [meetingError, setMeetingError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roomId) return;

    let cancelled = false;

    const loadMeeting = async () => {
      try {
        setLoading(true);
        setMeetingError(null);

        const res = await api.get(
          `/api/meeting/${encodeURIComponent(roomId)}`
        );

        if (cancelled) return;

        const meeting = res.data.meeting;

        if (!meeting) {
          setMeetingError({
            title: "Meeting Not Found",
            message: "This meeting could not be found.",
            icon: "ended",
          });
          return;
        }

        if (
          meeting.expires_at &&
          new Date(meeting.expires_at).getTime() < Date.now()
        ) {
          setMeetingError({
            title: "Meeting Expired",
            message:
              "This meeting link has expired. Please ask the organizer to create a new meeting.",
            icon: "expired",
          });

          return;
        }

        setMeetingData(meeting);
        setCallMode(meeting.call_type);
      } catch (err) {
        if (cancelled) return;

        console.error("LOAD MEETING ERROR:", err);
        console.error("RESPONSE:", err?.response?.data);

        if (err.response?.status === 404) {
          setMeetingError({
            title: "Meeting Ended",
            message:
              "This meeting has been cancelled, deleted, or has already ended.",
            icon: "ended",
          });
        } else if (err.response?.status === 403) {
          setMeetingError({
            title: "Removed From Meeting",
            message:
              "You were removed from this meeting by the organizer.",
            icon: "removed",
          });
        } else {
          setMeetingError({
            title: "Unable to Join",
            message:
              "Something went wrong while loading this meeting. Please try again.",
            icon: "error",
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadMeeting();

    return () => {
      cancelled = true;
    };
  }, [roomId]);

  const goHome = () => {
    router.replace("/");
  };

  const renderErrorIcon = () => {
    switch (meetingError?.icon) {
      case "expired":
        return <Clock size={48} color="#d97706" />;

      case "ended":
        return <PhoneOff size={48} color="#dc2626" />;

      case "removed":
        return <Ban size={48} color="#dc2626" />;

      default:
        return <AlertTriangle size={48} color="#d97706" />;
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center px-6">
        <ActivityIndicator size="large" color="#2563eb" />

        <Text className="text-gray-600 mt-4 text-sm">
          Loading meeting...
        </Text>
      </View>
    );
  }

  if (meetingError) {
    return (
      <View className="flex-1 bg-gray-100 items-center justify-center px-6">
        <View className="bg-white w-full max-w-md rounded-2xl p-7 items-center shadow-sm">

          <View className="w-24 h-24 rounded-full bg-gray-100 items-center justify-center mb-5">
            {renderErrorIcon()}
          </View>

          <Text className="text-2xl font-bold text-gray-800 text-center">
            {meetingError.title}
          </Text>

          <Text className="text-gray-500 mt-3 leading-6 text-center">
            {meetingError.message}
          </Text>

          <Pressable
            onPress={goHome}
            className="mt-8 w-full bg-blue-600 active:bg-blue-700 py-3.5 rounded-xl flex-row items-center justify-center gap-2"
          >
            <Home size={19} color="#ffffff" />

            <Text className="text-white font-semibold">
              Return Home
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-100">
      <CallModal
        activeChat={activeChat}
        callMode={callMode}
        setCallMode={setCallMode}
        incomingCall={incomingCall}
        setIncomingCall={setIncomingCall}
        meetingData={meetingData}
      />
    </View>
  );
}
