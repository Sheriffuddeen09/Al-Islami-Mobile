
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

// API URL
const API_URL =
  process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8000";

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// REQUEST INTERCEPTOR
// Attach the latest authentication token before every request
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    } catch (error) {
      console.log("Token retrieval error:", error);
      return Promise.reject(error);
    }
  },
  (error) => Promise.reject(error)
);

// RESPONSE INTERCEPTOR
api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (!error.response) {
      Toast.show({
        type: "offline",
        text1: "Connection problem",
        text2: "You are offline. Please check your network.",
        visibilityTime: 4000,
      });
    } else {
      const status = error.response.status;

      const message =
        error.response.data?.message ||
        "Something went wrong. Please try again.";

      if (status === 401) {
        Toast.show({
          type: "error",
          text1: "Session expired",
          text2: "Please log in again.",
          visibilityTime: 4000,
        });
      } else {
        Toast.show({
          type: "error",
          text1: status >= 500 ? "Server error" : "Request failed",
          text2: message,
          visibilityTime: 4000,
        });
      }
    }

    return Promise.reject(error);
  }
);

export default api;


// =====================================
// LIVE CLASS API
// =====================================

export const getLiveRequests = () => {
  return api.get("/api/live-class/requests");
};

export const respondToRequest = (id, action) => {
  return api.post(`/api/live-class/respond/${id}`, {
    action,
  });
};
