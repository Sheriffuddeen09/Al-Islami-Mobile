
import React, { createContext, useContext } from "react";

const AppStateContext = createContext(null);

export function AppStateProvider({ children, value }) {
    return (
        <AppStateContext.Provider value={value}>
            {children}
        </AppStateContext.Provider>
    );
}

export function useAppState() {
    const context = useContext(AppStateContext);

    if (!context) {
        throw new Error(
            "useAppState must be used inside AppStateProvider"
        );
    }

    return context;
}
