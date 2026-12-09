
import React, { useState } from "react";
import {
  Pressable,
  Text,
  ActivityIndicator,
  View,
  Alert,
} from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Download } from "lucide-react-native";

import ExamResultPDF from "./ExamResultPdf";

export default function ExamFetchPdf({ result }) {
  const [loading, setLoading] = useState(false);

  const downloadPDF = async () => {
    try {
      if (!result) {
        Alert.alert("Error", "Exam result is not available.");
        return;
      }

      setLoading(true);

      // ExamResultPDF should expose a reusable HTML generator.
      const html = ExamResultPDF({ result });

      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });

      const available = await Sharing.isAvailableAsync();

      if (available) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: "Download Exam Result",
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert(
          "PDF Generated",
          `Your PDF was saved to: ${uri}`
        );
      }
    } catch (error) {
      console.error("PDF generation error:", error);

      Alert.alert(
        "PDF Error",
        error.message || "Failed to generate exam result PDF."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Pressable
        onPress={downloadPDF}
        disabled={loading}
        className={`flex-row items-center justify-center px-4 py-3 rounded-lg ${
          loading ? "bg-gray-400" : "bg-blue-600"
        }`}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Download size={18} color="#ffffff" />
        )}

        <Text className="text-white text-sm font-semibold ml-2">
          {loading ? "Generating PDF..." : "Download Result"}
        </Text>
      </Pressable>
    </View>
  );
}
