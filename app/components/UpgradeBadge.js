
import React from "react";
import { View } from "react-native";
import { BadgeCheck } from "lucide-react-native";

export default function UpgradeBadge({
  upgrade,
  size = 18,
}) {
  if (!upgrade || upgrade.status !== "approved") {
    return null;
  }

  return (
    <View className="flex-row items-center justify-center">
      <BadgeCheck
        size={size}
        color="#16a34a"
        fill="#dcfce7"
      />
    </View>
  );
}
