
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

// =====================================
// HTML ESCAPING
// =====================================

const escapeHTML = (value) => {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

// =====================================
// PDF HTML GENERATOR
// =====================================

const generateAssignmentHTML = (result) => {
    const percentage =
        result.total_questions > 0
            ? (result.score / result.total_questions) * 100
            : 0;

    const grade =
        percentage >= 75 ? "Excellent" :
        percentage >= 65 ? "Very Good" :
        percentage >= 50 ? "Good" :
        percentage >= 40 ? "Pass" : "Fail";

    const badgeCount =
        grade === "Excellent" ? 5 :
        grade === "Very Good" ? 3 :
        grade === "Good" ? 2 :
        grade === "Pass" ? 1 : 0;

    const gradeColor =
        grade === "Excellent" ? "#16a34a" :
        grade === "Very Good" ? "#2563eb" :
        grade === "Good" ? "#ca8a04" :
        grade === "Pass" ? "#9333ea" : "#dc2626";

    const questions = result.assignment?.questions || [];

    const answers = result.answers || [];

    const questionsHTML = questions.map((q, index) => {
        const answer = answers.find(
            (a) => Number(a.question_id) === Number(q.id)
        );

        const optionsHTML = ["A", "B", "C", "D"]
            .map((opt) => {
                const isCorrect = q.correct_answer === opt;
                const isChosen = answer?.selected_answer === opt;

                let className = "";

                if (isCorrect) {
                    className = "correct";
                } else if (isChosen) {
                    className = "wrong";
                }

                const selectedLabel = isChosen
                    ? " (Your answer)"
                    : "";

                return `
                    <div class="option ${className}">
                        ${opt}. ${escapeHTML(
                            q[`option_${opt.toLowerCase()}`]
                        )}${selectedLabel}
                    </div>
                `;
            })
            .join("");

        const correctHint =
            answer &&
            answer.selected_answer !== q.correct_answer
                ? `
                    <div class="correct-hint">
                        Correct Answer: ${escapeHTML(q.correct_answer)}
                    </div>
                `
                : "";

        return `
            <div class="question-box">
                <div class="question">
                    ${index + 1}. ${escapeHTML(q.question)}
                </div>

                ${optionsHTML}

                ${correctHint}
            </div>
        `;
    }).join("");

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />

            <style>
                @page {
                    size: A4;
                    margin: 30px;
                }

                body {
                    font-family: Helvetica, Arial, sans-serif;
                    font-size: 11px;
                    color: #111827;
                }

                .header {
                    margin-bottom: 15px;
                    border-bottom: 2px solid #0f766e;
                    padding-bottom: 12px;
                }

                .assignment-title {
                    font-size: 18px;
                    font-weight: bold;
                    color: #0f766e;
                }

                .grade {
                    font-size: 25px;
                    font-weight: bold;
                    color: ${gradeColor};
                    margin-top: 12px;
                }

                .student {
                    font-size: 15px;
                    font-weight: bold;
                    margin-top: 8px;
                }

                .badge {
                    font-size: 12px;
                    font-weight: bold;
                    margin-top: 10px;
                }

                .score {
                    font-size: 20px;
                    font-weight: bold;
                    margin-top: 8px;
                }

                .percentage {
                    color: #0f766e;
                    font-size: 14px;
                    font-weight: bold;
                    margin-top: 6px;
                }

                .meta {
                    margin-top: 8px;
                    font-size: 11px;
                }

                .score-box {
                    margin: 15px 0;
                    padding: 12px;
                    background-color: #f0fdfa;
                    border-radius: 6px;
                }

                .question-box {
                    margin-bottom: 14px;
                    padding-bottom: 10px;
                    border-bottom: 1px solid #ddd;
                    page-break-inside: avoid;
                }

                .question {
                    font-size: 12px;
                    font-weight: bold;
                    margin-bottom: 7px;
                }

                .option {
                    margin-left: 12px;
                    margin-top: 5px;
                    line-height: 1.4;
                }

                .correct {
                    color: green;
                    font-weight: bold;
                }

                .wrong {
                    color: red;
                    font-weight: bold;
                }

                .correct-hint {
                    margin-left: 14px;
                    margin-top: 6px;
                    color: green;
                    font-size: 10px;
                    font-weight: bold;
                }
            </style>
        </head>

        <body>

            <div class="header">

                <div class="assignment-title">
                    ${escapeHTML(result.assignment?.title)}
                </div>

                <div class="grade">
                    ${grade} Result
                </div>

                <div class="student">
                    ${escapeHTML(result.student?.first_name)}
                    •
                    ${escapeHTML(result.student?.last_name)}
                </div>

                <div class="badge">
                    Earn: ${badgeCount}
                </div>

                <div class="score">
                    Score: ${escapeHTML(result.score)}
                    /
                    ${escapeHTML(result.total_questions)}
                </div>

                <div class="percentage">
                    Percentage: ${percentage.toFixed(1)}%
                </div>

                <div class="meta">
                    Teacher:
                    ${escapeHTML(result.assignment?.teacher?.first_name)}
                    ${escapeHTML(result.assignment?.teacher?.last_name)}
                </div>

            </div>

            <div class="score-box">
                <strong>Score Summary</strong>

                <p>
                    Score: ${escapeHTML(result.score)}
                    / ${escapeHTML(result.total_questions)}
                </p>

                <p>
                    Percentage: ${percentage.toFixed(1)}%
                </p>

                <p>
                    Grade: ${grade}
                </p>
            </div>

            <h3>Assignment Questions and Answers</h3>

            ${questionsHTML}

        </body>
        </html>
    `;
};

// =====================================
// ASSIGNMENT RESULT PDF COMPONENT
// =====================================

export default function AssignmentResultPDF({ result }) {
    const [loading, setLoading] = useState(false);

    const generatePDF = async () => {
        try {
            if (!result || !result.assignment) {
                Alert.alert(
                    "Missing Result",
                    "Assignment result is not available."
                );
                return;
            }

            setLoading(true);

            const html = generateAssignmentHTML(result);

            const { uri } = await Print.printToFileAsync({
                html,
                width: 595,
                height: 842,
                base64: false,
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
                    `PDF location: ${uri}`
                );
            }

        } catch (error) {
            console.log("Assignment PDF Error:", error);

            Alert.alert(
                "PDF Error",
                "Unable to generate assignment result PDF."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <View className="my-3">

            <TouchableOpacity
                onPress={generatePDF}
                disabled={loading}
                activeOpacity={0.8}
                className="bg-blue-600 px-4 py-3 rounded-lg flex-row items-center justify-center"
            >
                {loading ? (
                    <ActivityIndicator color="#ffffff" />
                ) : (
                    <Text className="text-white font-semibold text-sm">
                        Download Result
                    </Text>
                )}
            </TouchableOpacity>

        </View>
    );
}
