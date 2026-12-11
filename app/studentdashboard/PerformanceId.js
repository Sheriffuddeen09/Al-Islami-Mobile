
import React, { useEffect, useMemo, useState } from "react";

import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Pressable,
  Dimensions,
} from "react-native";

import {
  BarChart,
  PieChart,
} from "react-native-chart-kit";

import { CalendarDays, Filter, X } from "lucide-react-native";

import api from "../Api/axios";

const COLORS = ["#16a34a", "#dc2626"];
const screenWidth = Dimensions.get("window").width;

export default function PerformanceId({ route, id: propId }) {
  const selectedStudentId = propId ?? route?.params?.id;

  const [students, setStudents] = useState([]);
  const [accuracy, setAccuracy] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);

  // FILTER STATE
  const [selectedClass, setSelectedClass] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  // FETCH ANALYTICS
  useEffect(() => {
    let active = true;

    const fetchAnalytics = async () => {
      try {
        setLoading(true);

        const params = selectedStudentId
          ? { student_id: selectedStudentId }
          : {};

        const [
          studentsRes,
          accuracyRes,
          performanceRes,
        ] = await Promise.all([
          api.get("/api/analytics/students"),
          api.get("/api/analytics/accuracyId", { params }),
          api.get("/api/analytics/performanceId", { params }),
        ]);

        if (!active) return;

        setStudents(
          Array.isArray(studentsRes.data)
            ? studentsRes.data
            : []
        );

        setAccuracy(accuracyRes.data);
        setPerformance(performanceRes.data);
      } catch (err) {
        console.error("Student analytics error:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAnalytics();

    return () => {
      active = false;
    };
  }, [selectedStudentId]);

  // AVAILABLE CLASSES
  const classes = useMemo(() => {
    return [
      "all",
      ...new Set(
        students
          .map((student) => student.class)
          .filter(Boolean)
      ),
    ];
  }, [students]);

  // FILTER STUDENTS
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      if (
        selectedClass !== "all" &&
        student.class !== selectedClass
      ) {
        return false;
      }

      if (startDate) {
        const studentDate = new Date(student.created_at);
        const fromDate = new Date(startDate);

        if (studentDate < fromDate) return false;
      }

      if (endDate) {
        const studentDate = new Date(student.created_at);
        const toDate = new Date(endDate);

        toDate.setHours(23, 59, 59, 999);

        if (studentDate > toDate) return false;
      }

      return true;
    });
  }, [students, selectedClass, startDate, endDate]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center py-10">
        <ActivityIndicator size="large" color="#2563EB" />

        <Text className="text-gray-500 mt-3">
          Loading student performance...
        </Text>
      </View>
    );
  }

  // CHART VALUES
  const assignmentScore = Number(
    performance?.assignments ?? 0
  );

  const examScore = Number(
    performance?.exams ?? 0
  );

  const assignmentAccuracy = Number(
    accuracy?.assignment_accuracy ?? 0
  );

  const examAccuracy = Number(
    accuracy?.exam_accuracy ?? 0
  );

  const overallPerformance = (
    (assignmentScore + examScore) / 2
  ).toFixed(1);

  const performanceData = {
    labels: ["Assignments", "Exams"],
    datasets: [
      {
        data: [assignmentScore, examScore],
      },
    ],
  };

  const accuracyData = [
    {
      name: "Assignment Accuracy",
      population: assignmentAccuracy,
      color: COLORS[0],
      legendFontColor: "#374151",
      legendFontSize: 11,
    },
    {
      name: "Exam Accuracy",
      population: examAccuracy,
      color: COLORS[1],
      legendFontColor: "#374151",
      legendFontSize: 11,
    },
  ].filter((item) => item.population > 0);

  const chartConfig = {
    backgroundGradientFrom: "#FFFFFF",
    backgroundGradientTo: "#FFFFFF",
    decimalPlaces: 1,
    color: (opacity = 1) =>
      `rgba(37, 99, 235, ${opacity})`,
    labelColor: (opacity = 1) =>
      `rgba(75, 85, 99, ${opacity})`,
    propsForBackgroundLines: {
      stroke: "#E5E7EB",
    },
    barPercentage: 0.6,
  };

  const clearFilters = () => {
    setSelectedClass("all");
    setStartDate("");
    setEndDate("");
  };

  return (
    <ScrollView
      className="flex-1 bg-gray-100"
      contentContainerStyle={{
        paddingHorizontal: 14,
        paddingVertical: 14,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* HEADER */}
      <View className="border-b-2 border-blue-500 pb-3 mb-4">
        <Text className="font-bold text-xl text-black">
          Student Performance
        </Text>
      </View>

      {/* STATISTICS */}
      <View className="gap-3 mb-6">
        <StatCard
          title="Assignment Accuracy"
          value={`${assignmentAccuracy.toFixed(1)}%`}
        />

        <StatCard
          title="Exam Accuracy"
          value={`${examAccuracy.toFixed(1)}%`}
        />

        <StatCard
          title="Overall Performance"
          value={`${overallPerformance}%`}
        />
      </View>

      {/* FILTER BUTTON */}
      <Pressable
        onPress={() => setShowFilters(!showFilters)}
        className="flex-row items-center justify-center gap-2 bg-white rounded-xl p-3 mb-4 border border-gray-200"
      >
        <Filter size={18} color="#2563EB" />

        <Text className="text-blue-600 font-semibold">
          {showFilters ? "Hide Filters" : "Filter Students"}
        </Text>
      </Pressable>

      {/* FILTERS */}
      {showFilters && (
        <View className="bg-white rounded-xl p-4 mb-5">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="font-bold text-black">
              Student Filters
            </Text>

            <Pressable onPress={clearFilters}>
              <Text className="text-red-600 font-semibold">
                Clear
              </Text>
            </Pressable>
          </View>

          <Text className="text-gray-600 text-sm mb-2">
            Class
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            {classes.map((className) => {
              const selected = selectedClass === className;

              return (
                <Pressable
                  key={className}
                  onPress={() => setSelectedClass(className)}
                  className={`px-4 py-2 rounded-full mr-2 ${
                    selected ? "bg-blue-600" : "bg-gray-100"
                  }`}
                >
                  <Text
                    className={`font-medium ${
                      selected ? "text-white" : "text-gray-700"
                    }`}
                  >
                    {className === "all"
                      ? "All Classes"
                      : className}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text className="text-gray-600 text-sm mb-2">
            Start Date (YYYY-MM-DD)
          </Text>

          <View className="flex-row items-center bg-gray-100 rounded-xl px-3 mb-3">
            <CalendarDays size={18} color="#6B7280" />

            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="2026-01-01"
              placeholderTextColor="#9CA3AF"
              className="flex-1 p-3 text-black"
              autoCapitalize="none"
            />

            {!!startDate && (
              <Pressable onPress={() => setStartDate("")}>
                <X size={18} color="#6B7280" />
              </Pressable>
            )}
          </View>

          <Text className="text-gray-600 text-sm mb-2">
            End Date (YYYY-MM-DD)
          </Text>

          <View className="flex-row items-center bg-gray-100 rounded-xl px-3">
            <CalendarDays size={18} color="#6B7280" />

            <TextInput
              value={endDate}
              onChangeText={setEndDate}
              placeholder="2026-12-31"
              placeholderTextColor="#9CA3AF"
              className="flex-1 p-3 text-black"
              autoCapitalize="none"
            />

            {!!endDate && (
              <Pressable onPress={() => setEndDate("")}>
                <X size={18} color="#6B7280" />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* PERFORMANCE CHART */}
      <View className="bg-white p-4 rounded-xl shadow-sm mb-5">
        <Text className="font-semibold text-black mb-4">
          Performance Comparison
        </Text>

        <BarChart
          data={performanceData}
          width={Math.max(screenWidth - 60, 260)}
          height={240}
          chartConfig={chartConfig}
          fromZero
          showValuesOnTopOfBars
          yAxisSuffix="%"
          style={{
            borderRadius: 12,
          }}
        />
      </View>

      {/* ACCURACY CHART */}
      <View className="bg-white p-4 rounded-xl shadow-sm mb-6">
        <Text className="font-semibold text-black mb-4">
          Answer Accuracy
        </Text>

        {accuracyData.length > 0 ? (
          <PieChart
            data={accuracyData}
            width={Math.max(screenWidth - 60, 260)}
            height={220}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
            hasLegend
          />
        ) : (
          <View className="items-center py-10">
            <Text className="text-gray-500">
              No accuracy data available
            </Text>
          </View>
        )}
      </View>

      {/* STUDENT PERFORMANCE LIST */}
      <View>
        <View className="flex-row items-center justify-between mb-3">
          <Text className="font-semibold text-black text-base">
            Student Performance
          </Text>

          <Text className="text-gray-500 text-xs">
            {filteredStudents.length} students
          </Text>
        </View>

        {filteredStudents.length === 0 ? (
          <View className="bg-white rounded-xl p-6 items-center">
            <Text className="text-gray-500 text-center">
              No Student Performance Available
            </Text>
          </View>
        ) : (
          filteredStudents.map((student, index) => {
            const assignment = Number(
              student.assignment_avg ?? 0
            );

            const exam = Number(
              student.exam_avg ?? 0
            );

            const average = (
              (assignment + exam) / 2
            ).toFixed(1);

            return (
              <View
                key={student.id || index}
                className="bg-white rounded-xl p-4 mb-3 shadow-sm"
              >
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2 flex-1">
                    <View className="bg-blue-100 rounded-full w-9 h-9 items-center justify-center">
                      <Text className="font-bold text-blue-700">
                        {student.rank || index + 1}
                      </Text>
                    </View>

                    <View className="flex-1">
                      <Text
                        className="font-bold text-gray-900"
                        numberOfLines={1}
                      >
                        {student.name}
                      </Text>

                      <Text className="text-gray-500 text-xs">
                        Rank #{student.rank || index + 1}
                      </Text>
                    </View>
                  </View>

                  <View className="bg-green-100 px-3 py-2 rounded-lg">
                    <Text className="text-green-700 font-bold">
                      {average}%
                    </Text>
                  </View>
                </View>

                <View className="flex-row gap-2">
                  <StudentMetric
                    label="Assignment"
                    value={student.assignment_avg}
                  />

                  <StudentMetric
                    label="Exam"
                    value={student.exam_avg}
                  />

                  <StudentMetric
                    label="Badges"
                    value={student.total_badges}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

// STATISTICS CARD
function StatCard({ title, value }) {
  return (
    <View className="bg-white rounded-xl shadow-sm p-4 items-center">
      <Text className="text-gray-500 text-sm">
        {title}
      </Text>

      <Text className="text-black text-2xl font-bold mt-1">
        {value}
      </Text>
    </View>
  );
}

// STUDENT METRIC
function StudentMetric({ label, value }) {
  return (
    <View className="flex-1 bg-gray-50 rounded-lg p-3">
      <Text className="text-gray-500 text-xs">
        {label}
      </Text>

      <Text className="font-semibold text-gray-900 mt-1">
        {value === null || value === undefined || value === 0
          ? "--"
          : value}
      </Text>
    </View>
  );
}
