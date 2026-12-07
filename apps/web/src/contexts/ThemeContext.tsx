import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

export type ThemeSelection = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "brilha-mais-theme";

interface ThemeContextValue {
    theme: ThemeSelection;
    resolvedTheme: ResolvedTheme;
    setTheme: (theme: ThemeSelection) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function isThemeSelection(value: unknown): value is ThemeSelection {
    return value === "light" || value === "dark" || value === "system";
}

export function getSystemTheme(): ResolvedTheme {
    if (typeof window === "undefined" || !window.matchMedia) {
        return "light";
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function readStoredTheme(): ThemeSelection {
    try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        return isThemeSelection(stored) ? stored : "light";
    } catch {
        return "light";
    }
}

export function resolveTheme(selection: ThemeSelection): ResolvedTheme {
    return selection === "system" ? getSystemTheme() : selection;
}

export function syncMetaThemeColor(resolved: ResolvedTheme): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.colorScheme = resolved;
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
        metaThemeColor.setAttribute(
            "content",
            resolved === "dark" ? "#09090B" : "#FAFAF9",
        );
    }
}

export function applyThemeToDom(resolved: ResolvedTheme): void {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("dark", resolved === "dark");

    if (!root.dataset.themeTransition) {
        syncMetaThemeColor(resolved);
    }
}

/**
 * Provides theme state ('light' | 'dark' | 'system') synced with localStorage,
 * OS color scheme preference, and cross-tab storage updates.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = useState<ThemeSelection>(() =>
        readStoredTheme(),
    );
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
        getSystemTheme(),
    );

    const resolvedTheme: ResolvedTheme =
        theme === "system" ? systemTheme : theme;

    useEffect(() => {
        applyThemeToDom(resolvedTheme);
    }, [resolvedTheme]);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;

        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const handleChange = (event: MediaQueryListEvent) => {
            const nextSystem: ResolvedTheme = event.matches ? "dark" : "light";
            setSystemTheme(nextSystem);
            if (theme === "system") {
                applyThemeToDom(nextSystem);
            }
        };

        mediaQuery.addEventListener("change", handleChange);
        return () => mediaQuery.removeEventListener("change", handleChange);
    }, [theme]);

    useEffect(() => {
        const handleStorage = (event: StorageEvent) => {
            if (event.key !== THEME_STORAGE_KEY) return;
            const nextTheme = isThemeSelection(event.newValue)
                ? event.newValue
                : "light";
            setThemeState(nextTheme);
            applyThemeToDom(resolveTheme(nextTheme));
        };

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, []);

    const setTheme = useCallback((next: ThemeSelection) => {
        try {
            window.localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
            // Ignore storage errors in restricted environments
        }
        setThemeState(next);
        applyThemeToDom(resolveTheme(next));
    }, []);

    const value = useMemo<ThemeContextValue>(
        () => ({
            theme,
            resolvedTheme,
            setTheme,
        }),
        [theme, resolvedTheme, setTheme],
    );

    return (
        <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error("useTheme must be used within a ThemeProvider");
    }
    return context;
}
