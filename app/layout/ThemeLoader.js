
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { useColorScheme } from "react-native";
import api from "../Api/axios";

export const primaryThemes = [
    { id: "white", color: "#FFFFFF" },
    { id: "black", color: "#0b141a" },
    { id: "gray", color: "#202c33" },
    { id: "blue", color: "#f5f5f5" },
    { id: "skyblue", color: "#3B82F6" },
    { id: "green", color: "#22C55E" },
    { id: "purple", color: "#A855F7" },
    { id: "orange", color: "#F97316" },
    { id: "pink", color: "#EC4899" },
];

export const textThemes = [
    { id: "auto", color: "auto" },
    { id: "white", color: "#FFFFFF" },
    { id: "black", color: "#000000" },
    { id: "gray", color: "#202c33" },
    { id: "blueText", color: "#3B82F6" },
    { id: "greenText", color: "#22C55E" },
    { id: "purpleText", color: "#A855F7" },
    { id: "orangeText", color: "#F97316" },
    { id: "pinkText", color: "#EC4899" },
];

const ThemeContext = createContext(null);

const getThemeColors = (mode, themeId, textColorId) => {
    const currentTheme =
        primaryThemes.find((theme) => theme.id === themeId);

    const currentText =
        textThemes.find((theme) => theme.id === textColorId);

    const isDark = mode === "dark";

    let finalTextColor = isDark ? "#FFFFFF" : "#000000";

    if (textColorId === "auto") {
        finalTextColor = isDark ? "#FFFFFF" : "#000000";
    } else if (currentText) {
        finalTextColor = currentText.color;
    }

    return {
        mode,
        themeId,
        textColorId,
        isDark,

        primaryColor: currentTheme?.color || "#f5f5f5",
        textColor: finalTextColor,

        backgroundColor: isDark ? "#17191c" : "#ffffff",
        cardColor: isDark ? "#17191c" : "#f5f5f5",

        borderColor: isDark ? "#374151" : "#e5e7eb",
        secondaryTextColor: isDark ? "#9ca3af" : "#6b7280",
        inputColor: isDark ? "#202c33" : "#f9fafb",
    };
};

export function ThemeProvider({ children }) {
    const systemColorScheme = useColorScheme();

    const [theme, setTheme] = useState(() =>
        getThemeColors("light", "blue", "auto")
    );

    const [themeLoading, setThemeLoading] = useState(true);

    const applyTheme = useCallback(
        (mode, themeId, textColorId) => {
            const nextTheme = getThemeColors(
                mode || "light",
                themeId || "blue",
                textColorId || "auto"
            );

            setTheme(nextTheme);
            return nextTheme;
        },
        []
    );

    const loadTheme = useCallback(async () => {
        try {
            const res = await api.get("/api/theme");

            const user = res.data || {};

            const mode = user.theme_mode || "light";
            const themeId = user.theme_color || "blue";
            const textColorId = user.text_color || "auto";

            applyTheme(mode, themeId, textColorId);
        } catch (error) {
            console.log(
                "THEME LOAD ERROR:",
                error.response?.data || error.message
            );
        } finally {
            setThemeLoading(false);
        }
    }, [applyTheme]);

    useEffect(() => {
        loadTheme();
    }, [loadTheme]);

    // Update the theme after the user changes their preferences.
    const updateTheme = useCallback(
        (mode, themeId, textColorId) => {
            return applyTheme(mode, themeId, textColorId);
        },
        [applyTheme]
    );

    const value = useMemo(
        () => ({
            ...theme,
            themeLoading,
            loadTheme,
            updateTheme,
            setTheme,
        }),
        [theme, themeLoading, loadTheme, updateTheme]
    );

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error(
            "useTheme must be used inside ThemeProvider"
        );
    }

    return context;
}

// Optional compatibility export if your app previously rendered <ThemeLoader />.
export default function ThemeLoader() {
    const { themeLoading } = useTheme();

    return null;
}
