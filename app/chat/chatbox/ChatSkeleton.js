
import { View } from "react-native";

export function ChatSkeleton({ type = "list" }) {
  // CHAT LIST SKELETON
  if (type === "list") {
    return (
      <View className="p-6">
        {[1, 2, 3, 4, 5, 6].map((item) => (
          <View
            key={item}
            className="flex-row items-center gap-3 mb-5"
          >
            {/* AVATAR */}
            <View className="w-12 h-12 rounded-full bg-gray-300 dark:bg-gray-700" />

            {/* CHAT DETAILS */}
            <View className="flex-1">
              <View className="h-3 w-1/2 rounded bg-gray-300 dark:bg-gray-700 mb-2" />
              <View className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
            </View>

            {/* TIME */}
            <View className="h-2 w-10 rounded bg-gray-200 dark:bg-gray-800" />
          </View>
        ))}
      </View>
    );
  }

  // MESSAGE BOX SKELETON
  if (type === "messages") {
    return (
      <View className="flex-1 p-6">
        {Array.from({ length: 12 }, (_, index) => {
          const isRight = index % 2 === 1;

          return (
            <View
              key={index}
              className={`flex-row mb-3 ${
                isRight ? "justify-end" : "justify-start"
              }`}
            >
              <View className="bg-gray-200 dark:bg-gray-800 rounded-2xl p-3 max-w-[80%]">
                <View className="h-3 w-40 rounded bg-gray-400 dark:bg-gray-600 mb-2" />
                <View className="h-3 w-32 rounded bg-gray-300 dark:bg-gray-700 mb-2" />
                <View className="h-3 w-20 rounded bg-gray-300 dark:bg-gray-700" />
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  // ACTIVE USER / CHAT INFO SKELETON
  if (type === "info") {
    return (
      <View className="flex-1 bg-white dark:bg-gray-950">
        {/* HEADER */}
        <View className="p-4 border-b border-gray-200 dark:border-gray-800 flex-row items-center gap-2">
          <View className="w-6 h-6 bg-gray-300 dark:bg-gray-700 rounded" />
          <View className="h-4 w-32 bg-gray-300 dark:bg-gray-700 rounded" />
        </View>

        {/* PROFILE */}
        <View className="items-center p-5 border-b border-gray-200 dark:border-gray-800">
          <View className="w-24 h-24 bg-gray-300 dark:bg-gray-700 rounded-full mb-3" />

          <View className="h-4 w-32 bg-gray-300 dark:bg-gray-700 rounded mb-2" />

          <View className="h-3 w-40 bg-gray-200 dark:bg-gray-800 rounded" />
        </View>

        {/* ACTION BUTTONS */}
        <View className="p-4">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <View
              key={item}
              className="h-10 bg-gray-200 dark:bg-gray-800 rounded-lg mb-3"
            />
          ))}
        </View>
      </View>
    );
  }

  return null;
}
