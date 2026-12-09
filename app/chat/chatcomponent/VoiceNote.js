
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

import {
  Mic,
  Square,
  X,
  Send,
  Play,
  Pause,
} from "lucide-react-native";

import Toast from "react-native-toast-message";
import api from "../../Api/axios";

export default function VoiceNote({ chatId, onNewMessage }) {
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioUri, setAudioUri] = useState(null);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderStatus = useAudioRecorderState(recorder);

  const time = formatTime(duration);

  function formatTime(seconds) {
    const value = Math.floor(seconds || 0);
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
  }

  // Request microphone permission
  const requestPermission = async () => {
    const permission = await AudioModule.requestRecordingPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Microphone permission",
        "Please allow microphone access to record voice messages."
      );
      return false;
    }

    return true;
  };

  // Start recording
  const startRecording = async () => {
    try {
      const granted = await requestPermission();
      if (!granted) return;

      setAudioUri(null);
      setDuration(0);
      setPlaying(false);

      await recorder.prepareToRecordAsync();
      recorder.record();

      setRecording(true);
    } catch (error) {
      console.error("Recording error:", error);

      Toast.show({
        type: "error",
        text1: "Could not start recording",
      });
    }
  };

  // Stop recording and prepare preview
  const stopRecording = async () => {
    try {
      if (!recording) return;

      await recorder.stop();

      const uri = recorder.uri;

      setRecording(false);

      if (!uri) {
        Toast.show({
          type: "error",
          text1: "No audio recording was created",
        });
        return;
      }

      setAudioUri(uri);
    } catch (error) {
      console.error("Stop recording error:", error);

      Toast.show({
        type: "error",
        text1: "Could not stop recording",
      });
    }
  };

  // Cancel recording or preview
  const cancelRecording = async () => {
    try {
      if (recording) {
        await recorder.stop();
      }
    } catch (error) {
      console.log("Cancel recording:", error);
    }

    setRecording(false);
    setAudioUri(null);
    setDuration(0);
    setPlaying(false);
  };

  // Upload voice message
  const sendVoice = async () => {
    if (!audioUri || loading) return;

    try {
      setLoading(true);

      const form = new FormData();

      form.append("chat_id", String(chatId));

      form.append("voice", {
        uri: audioUri,
        name: `voice-${Date.now()}.m4a`,
        type: "audio/mp4",
      });

      const res = await api.post("/api/messages/voice", form, {
        headers: {
          Accept: "application/json",
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.message && onNewMessage) {
        onNewMessage(res.data.message);
      }

      setAudioUri(null);
      setDuration(0);
      setPlaying(false);

      Toast.show({
        type: "success",
        text1: "Voice message sent",
      });
    } catch (error) {
      console.error(
        "Voice upload error:",
        error.response?.data || error
      );

      Toast.show({
        type: "error",
        text1:
          error.response?.data?.message ||
          "Voice upload failed",
      });
    } finally {
      setLoading(false);
    }
  };

  // Update duration while recording
  useEffect(() => {
    if (recording) {
      setDuration(recorderStatus.durationMillis / 1000 || 0);
    }
  }, [recording, recorderStatus.durationMillis]);

  // Clean up if component unmounts while recording
  useEffect(() => {
    return () => {
      if (recorder.isRecording) {
        recorder.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <View className="relative">

      {/* MICROPHONE BUTTON */}
      {!recording && !audioUri && (
        <Pressable
          onPress={startRecording}
          className="p-2 items-center justify-center"
        >
          <Mic size={21} color="#111827" />
        </Pressable>
      )}

      {/* RECORDING STATE */}
      {recording && (
        <View className="flex-row items-center gap-3 bg-white rounded-xl px-3 py-2 shadow-md">

          <Pressable
            onPress={stopRecording}
            className="w-9 h-9 bg-red-500 rounded-full items-center justify-center"
          >
            <Square size={17} color="white" fill="white" />
          </Pressable>

          <View className="flex-row items-center gap-2">
            <View className="w-2 h-2 rounded-full bg-red-500" />

            <Text className="text-black font-medium">
              {time}
            </Text>
          </View>

          <Pressable onPress={cancelRecording}>
            <X size={20} color="#6b7280" />
          </Pressable>
        </View>
      )}

      {/* AUDIO PREVIEW */}
      {!!audioUri && !recording && (
        <View className="flex-row items-center gap-3 bg-white rounded-xl px-3 py-2 shadow-md">

          <Pressable
            onPress={async () => {
              // Preview playback is handled in the next section
              Toast.show({
                type: "info",
                text1: "Use the audio preview player below",
              });
            }}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            {playing ? (
              <Pause size={19} color="#111827" />
            ) : (
              <Play size={19} color="#111827" />
            )}
          </Pressable>

          <Text className="text-black flex-1 font-medium">
            {time}
          </Text>

          <Pressable
            onPress={cancelRecording}
            disabled={loading}
          >
            <X size={21} color="#6b7280" />
          </Pressable>

          <Pressable
            onPress={sendVoice}
            disabled={loading}
            className="w-10 h-10 rounded-full bg-green-500 items-center justify-center"
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Send size={19} color="white" />
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}
