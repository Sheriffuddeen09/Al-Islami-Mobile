
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import api from "../Api/axios";

// Expo environment variables must use EXPO_PUBLIC_ prefix.
const appKey = process.env.EXPO_PUBLIC_REVERB_APP_KEY;

const wsHost =
    process.env.EXPO_PUBLIC_REVERB_HOST || "127.0.0.1";

const wsPort = Number(
    process.env.EXPO_PUBLIC_REVERB_PORT || 8080
);

const scheme =
    process.env.EXPO_PUBLIC_REVERB_SCHEME || "http";

if (!appKey) {
    throw new Error("Missing EXPO_PUBLIC_REVERB_APP_KEY");
}

// Pusher dependency used internally by Laravel Echo.
global.Pusher = Pusher;

const echo = new Echo({
    broadcaster: "reverb",
    client: new Pusher(appKey, {
        wsHost,
        wsPort,
        wssPort: wsPort,
        forceTLS: scheme === "https",
        enabledTransports: ["ws", "wss"],
    }),

    key: appKey,

    wsHost,
    wsPort,
    wssPort: wsPort,

    forceTLS: scheme === "https",
    enabledTransports: ["ws", "wss"],

    authorizer: (channel) => ({
        authorize: async (socketId, callback) => {
            try {
                const response = await api.post(
                    "/api/broadcasting/auth",
                    {
                        socket_id: socketId,
                        channel_name: channel.name,
                    }
                );

                callback(false, response.data);
            } catch (error) {
                console.error(
                    "BROADCAST AUTH ERROR:",
                    error.response?.status,
                    error.response?.data || error.message
                );

                callback(true, error);
            }
        },
    }),
});

export default echo;
