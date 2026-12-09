
import { useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";

import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

export default function AssignmentFetchPdf({ result }) {
    const [loading, setLoading] = useState(false);

    const downloadPDF = async () => {
        try {
            if (!result) {
                Alert.alert(
                    "No Result",
                    "Assignment result is not available."
                );
                return;
            }

            setLoading(true);

            const html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            padding: 25px;
                            color: #222;
                        }
                        h1 {
                            text-align: center;
                            color: #2563eb;
                        }
                    </style>
                </head>
                <body>
                    <h1>Assignment Result</h1>
                    ${Object.entries(result)
                        .map(([key, value]) => `
                            <p>
                                <strong>${key.replace(/_/g, " ")}:</strong>
                                ${String(value ?? "")}
                            </p>
                        `)
                        .join("")}
                </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({
                html,
            });

            const available = await Sharing.isAvailableAsync();

            if (available) {
                await Sharing.shareAsync(uri, {
                    mimeType: "application/pdf",
                    dialogTitle: "Assignment Result",
                    UTI: "com.adobe.pdf",
                });
            } else {
                Alert.alert(
                    "PDF Generated",
                    `PDF saved at: ${uri}`
                );
            }
        } catch (error) {
            console.log("PDF Error:", error);

            Alert.alert(
                "Error",
                "Unable to generate assignment result."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="my-2">
            <TouchableOpacity
                onPress={downloadPDF}
                disabled={loading}
                activeOpacity={0.8}
                className="bg-blue-600 px-3 py-2 rounded-lg items-center justify-center flex-row"
            >
                {loading ? (
                    <ActivityIndicator color="#ffffff" />
                ) : (
                    <Text className="text-white text-sm font-semibold">
                        Download Result
                    </Text>
                )}
            </TouchableOpacity>
        </View>
    );
}
