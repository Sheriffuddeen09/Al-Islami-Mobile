
import { useAuth } from "./AuthProvider";

export default function useAuthCheck() {
    const context = useAuth();

    // Prevent undefined context errors.
    if (!context) {
        return {
            isLoggedin: false,
            user: null,
        };
    }

    return context;
}
