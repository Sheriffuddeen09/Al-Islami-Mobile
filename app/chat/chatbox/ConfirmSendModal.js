
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
} from "react-native";

export default function ConfirmSendModal({
  show,
  files = [],
  username,
  onCancel,
  onConfirm,
}) {
  return (
    <Modal
      visible={show}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-black/70 items-center justify-center px-5">
        <View className="bg-gray-900 rounded-xl p-6 w-full max-w-80">
          {/* TITLE */}
          <Text className="mb-4 text-center text-sm font-bold text-white">
            Send {files.length}{" "}
            {files.length > 1 ? "files" : "file"} to{" "}
            <Text className="text-green-400 font-semibold">
              {username}
            </Text>
            ?
          </Text>

          {/* FILE LIST */}
          <ScrollView
            className="max-h-40 mb-4"
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {files.map((file, index) => (
              <View
                key={`${file.name || "file"}-${index}`}
                className="border-b border-gray-700 py-2"
              >
                <Text
                  numberOfLines={1}
                  className="text-xs text-white"
                >
                  📄 {file.name || "Unnamed file"}
                </Text>
              </View>
            ))}
          </ScrollView>

          {/* ACTIONS */}
          <View className="flex-row justify-between items-center">
            <Pressable
              onPress={onCancel}
              className="px-4 py-2"
            >
              <Text className="text-red-400 font-semibold">
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              className="px-4 py-2"
            >
              <Text className="text-green-400 font-semibold">
                Send
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
