
import React, { createContext, useContext, useState } from "react";

const HeaderMenuContext = createContext(null);

export function HeaderMenuProvider({ children }) {
    const [menuVisible, setMenuVisible] = useState(false);

    const openMenu = () => setMenuVisible(true);
    const closeMenu = () => setMenuVisible(false);
    const toggleMenu = () => setMenuVisible((previous) => !previous);

    return (
        <HeaderMenuContext.Provider
            value={{
                menuVisible,
                setMenuVisible,
                openMenu,
                closeMenu,
                toggleMenu,
            }}
        >
            {children}
        </HeaderMenuContext.Provider>
    );
}

export function useHeaderMenu() {
    const context = useContext(HeaderMenuContext);

    if (!context) {
        throw new Error(
            "useHeaderMenu must be used inside HeaderMenuProvider"
        );
    }

    return context;
}
