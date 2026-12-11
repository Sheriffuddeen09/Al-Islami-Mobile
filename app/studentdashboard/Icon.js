
import React from "react";
import { CircleAlert } from "lucide-react-native";

export default function AlertIcon({ size = 24, color = "currentColor" }) {
  return (
    <CircleAlert
      size={size}
      color={color === "currentColor" ? "#6B7280" : color}
      strokeWidth={1.5}
    />
  );
}
