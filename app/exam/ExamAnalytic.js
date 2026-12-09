import React from "react";
import {
  View,
  Text,
  Dimensions,
  ScrollView,
} from "react-native";

import { BarChart } from "react-native-chart-kit";

const screenWidth = Dimensions.get("window").width;

export default function ExamAnalytics({ data }) {
  // Get score distribution
  const scoreDistribution = data?.score_distribution || [];

  // Prepare chart data
  const chartData = {
    labels: scoreDistribution.map((item) => item.range),
    datasets: [
      {
        data: scoreDistribution.map(
          (item) => Number(item.count) || 0
        ),
      },
    ],
  };

  return (
    <ScrollView className="flex-1 bg-gray-100 dark:bg-gray-950">
      <View className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow-md mt-6 mx-4">

        <Text className="font-semibold text-lg text-gray-900 dark:text-white mb-4">
          Score Distribution
        </Text>

        {scoreDistribution.length > 0 ? (
          <BarChart
            data={chartData}
            width={screenWidth - 64}
            height={300}
            fromZero
            showValuesOnTopOfBars
            chartConfig={{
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
            }}
            style={{
              borderRadius: 12,
            }}
          />
        ) : (
          <Text className="text-gray-500 text-center py-10">
            No score distribution data available.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}