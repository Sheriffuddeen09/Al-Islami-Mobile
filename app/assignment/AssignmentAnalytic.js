
import React from "react";
import {
  View,
  Text,
  Dimensions,
  ScrollView,
} from "react-native";

import { BarChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;

export default function AssignmentAnalytics({ data }) {
  const scoreDistribution = data?.score_distribution || [];
  const scores = data?.scores || [];

  // Score distribution chart
  const distributionChart = {
    labels: scoreDistribution.map((item) => item.range),
    datasets: [
      {
        data: scoreDistribution.map(
          (item) => Number(item.count) || 0
        ),
      },
    ],
  };

  // Individual student scores chart
  const studentChart = {
    labels: scores.map((_, index) => `Student ${index + 1}`),
    datasets: [
      {
        data: scores.map((score) => Number(score) || 0),
      },
    ],
  };

  const chartConfig = {
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) =>
      `rgba(124, 58, 237, ${opacity})`,
    labelColor: (opacity = 1) =>
      `rgba(75, 85, 99, ${opacity})`,
    propsForBackgroundLines: {
      stroke: "#e5e7eb",
    },
  };

  return (
    <ScrollView className="flex-1 bg-gray-100 dark:bg-gray-950">

      {/* Summary Cards */}
      <View className="flex-row flex-wrap justify-between mt-4 px-4">

        <View className="w-[48%] bg-white dark:bg-gray-900 p-4 rounded-xl shadow mb-4">
          <Text className="text-gray-500 dark:text-gray-400 text-sm">
            Submitted
          </Text>
          <Text className="text-2xl font-bold text-blue-600 mt-2">
            {data?.submitted ?? 0}
          </Text>
        </View>

        <View className="w-[48%] bg-white dark:bg-gray-900 p-4 rounded-xl shadow mb-4">
          <Text className="text-gray-500 dark:text-gray-400 text-sm">
            Late
          </Text>
          <Text className="text-2xl font-bold text-red-500 mt-2">
            {data?.late ?? 0}
          </Text>
        </View>

        <View className="w-full bg-white dark:bg-gray-900 p-4 rounded-xl shadow mb-4">
          <Text className="text-gray-500 dark:text-gray-400 text-sm">
            Average Score
          </Text>
          <Text className="text-2xl font-bold text-purple-600 mt-2">
            {data?.average_score ?? 0}%
          </Text>
        </View>

      </View>

      {/* Score Distribution */}
      <View className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-md mx-4 mt-2 mb-5">

        <Text className="font-semibold text-lg text-gray-900 dark:text-white mb-4">
          Score Distribution
        </Text>

        {scoreDistribution.length > 0 ? (
          <BarChart
            data={distributionChart}
            width={screenWidth - 64}
            height={300}
            fromZero
            showValuesOnTopOfBars
            chartConfig={chartConfig}
            style={{ borderRadius: 12 }}
          />
        ) : (
          <Text className="text-gray-500 text-center py-8">
            No score distribution available.
          </Text>
        )}

      </View>

      {/* Individual Student Scores */}
      <View className="bg-white dark:bg-gray-900 p-4 rounded-xl shadow-md mx-4 mb-6">

        <Text className="font-semibold text-lg text-gray-900 dark:text-white mb-4">
          Individual Student Scores
        </Text>

        {scores.length > 0 ? (
          <BarChart
            data={studentChart}
            width={screenWidth - 64}
            height={300}
            fromZero
            showValuesOnTopOfBars
            chartConfig={chartConfig}
            style={{ borderRadius: 12 }}
          />
        ) : (
          <Text className="text-gray-500 text-center py-8">
            No individual student scores available.
          </Text>
        )}

      </View>

    </ScrollView>
  );
}
