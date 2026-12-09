import { Text, View } from "react-native";

const FacebookToast = ({
  text1,
  text2,
  variant = "info",
}) => {
  const colors = {
    success: "#1877F2",
    error: "#E41E3F",
    info: "#1877F2",
    offline: "#65676B",
    warning: "#F7B928",
  };

  const icons = {
    success: "✓",
    error: "!",
    info: "i",
    offline: "↗",
    warning: "!",
  };

  return (
    <View className="w-[92%] self-center">
      <View className="flex-row items-center bg-white p-4 rounded-xl border border-gray-200 shadow-lg">

        <View
          style={{ backgroundColor: colors[variant] || colors.info }}
          className="w-10 h-10 rounded-full items-center justify-center mr-3"
        >
          <Text className="text-white text-lg font-bold">
            {icons[variant] || icons.info}
          </Text>
        </View>

        <View className="flex-1">
          <Text className="text-sm font-bold text-gray-900">
            {text1 || "Notification"}
          </Text>

          {!!text2 && (
            <Text className="text-xs text-gray-500 mt-1">
              {text2}
            </Text>
          )}
        </View>

      </View>
    </View>
  );
};

export const toastConfig = {
  success: (props) => <FacebookToast {...props} variant="success" />,
  error: (props) => <FacebookToast {...props} variant="error" />,
  info: (props) => <FacebookToast {...props} variant="info" />,
  offline: (props) => <FacebookToast {...props} variant="offline" />,
  warning: (props) => <FacebookToast {...props} variant="warning" />,
};

export default FacebookToast;