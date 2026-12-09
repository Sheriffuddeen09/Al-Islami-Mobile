
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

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
api.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// RESPONSE INTERCEPTOR
api.interceptors.response.use(
    (response) => response,

    (error) => {
        if (!error.response) {
            Toast.show({
                type: "error",
                text1: "Connection problem",
                text2: "You are offline. Please check your internet connection.",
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
                });
            } else if (status >= 500) {
                Toast.show({
                    type: "error",
                    text1: "Server error",
                    text2: message,
                });
            } else {
                Toast.show({
                    type: "error",
                    text1: "Request failed",
                    text2: message,
                });
            }
        }

        return Promise.reject(error);
    }
);

export default api;

// LIVE CLASS REQUESTS
export const getLiveRequests = () => {
    return api.get("/api/live-class/requests");
};

export const respondToRequest = (id, action) => {
    return api.post(`/api/live-class/respond/${id}`, { action });
};
