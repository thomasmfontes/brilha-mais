import React, { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { cva, type VariantProps } from "class-variance-authority";
import { LucideMonitor, LucideMoon, LucideSun } from "lucide-react";
import {
    applyThemeToDom,
    getSystemTheme,
    syncMetaThemeColor,
    useTheme,
    type ResolvedTheme,
    type ThemeSelection,
} from "../../contexts/ThemeContext";
import { cn } from "../../utils/cn";

export type Direction = "btt" | "ttb" | "ltr" | "rtl";

type ViewTransitionLike = {
    ready: Promise<void>;
    finished?: Promise<void>;
    skipTransition?: () => void;
};

type DocumentWithViewTransition = Document & {
    startViewTransition?: (callback: () => void) => ViewTransitionLike;
};

type ChildrenRender =
    | React.ReactNode
    | ((state: {
          resolved: ResolvedTheme;
          effective: ThemeSelection;
          toggleTheme: (theme: ThemeSelection) => void;
      }) => React.ReactNode);

export interface ThemeTogglerProps {
    theme: ThemeSelection;
    resolvedTheme: ResolvedTheme;
    setTheme: (theme: ThemeSelection) => void;
    direction?: Direction;
    onImmediateChange?: (theme: ThemeSelection) => void;
    children?: ChildrenRender;
}

const ICON_ANIMATION_DURATION_S = 0.18;
const ICON_SWAP_DELAY_MS = 200;

function cleanupTransitionFlags() {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    delete root.dataset.themeTransition;
    root.classList.remove("theme-transitioning");
}

/**
 * Primitive ported from Animate UI's ThemeToggler effect.
 * Uses declarative View Transition CSS keyframes with flushSync so frame 0 starts
 * clipped immediately without flashing on mobile Safari/WebKit.
 */
export function ThemeToggler({
    theme,
    resolvedTheme,
    setTheme,
    onImmediateChange,
    direction = "ltr",
    children,
}: ThemeTogglerProps) {
    const [current, setCurrent] = useState<{
        effective: ThemeSelection;
        resolved: ResolvedTheme;
    }>({
        effective: theme,
        resolved: resolvedTheme,
    });
    const transitionSeqRef = useRef(0);
    const delayTimerRef = useRef<number | null>(null);
    const activeTransitionRef = useRef<ViewTransitionLike | null>(null);

    useEffect(() => {
        return () => {
            if (delayTimerRef.current !== null) {
                window.clearTimeout(delayTimerRef.current);
            }
            activeTransitionRef.current?.skipTransition?.();
            cleanupTransitionFlags();
        };
    }, []);

    useEffect(() => {
        setCurrent({
            effective: theme,
            resolved: resolvedTheme,
        });
    }, [theme, resolvedTheme]);

    const toggleTheme = useCallback(
        async (nextTheme: ThemeSelection) => {
            if (delayTimerRef.current !== null) {
                window.clearTimeout(delayTimerRef.current);
                delayTimerRef.current = null;
            }

            const seq = ++transitionSeqRef.current;
            const nextResolved =
                nextTheme === "system" ? getSystemTheme() : nextTheme;

            setCurrent({ effective: nextTheme, resolved: nextResolved });
            onImmediateChange?.(nextTheme);

            const prefersReducedMotion =
                typeof window !== "undefined" &&
                window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

            const doc = document as DocumentWithViewTransition;
            const domResolved: ResolvedTheme =
                typeof document !== "undefined" &&
                document.documentElement.classList.contains("dark")
                    ? "dark"
                    : "light";

            if (
                nextResolved === domResolved ||
                !doc.startViewTransition ||
                prefersReducedMotion
            ) {
                activeTransitionRef.current?.skipTransition?.();
                cleanupTransitionFlags();
                flushSync(() => {
                    applyThemeToDom(nextResolved);
                    setTheme(nextTheme);
                });
                return;
            }

            await new Promise<void>((resolve) => {
                delayTimerRef.current = window.setTimeout(() => {
                    delayTimerRef.current = null;
                    resolve();
                }, ICON_SWAP_DELAY_MS);
            });

            if (seq !== transitionSeqRef.current) return;

            const currentDomResolved: ResolvedTheme =
                document.documentElement.classList.contains("dark")
                    ? "dark"
                    : "light";

            if (nextResolved === currentDomResolved) {
                cleanupTransitionFlags();
                flushSync(() => {
                    applyThemeToDom(nextResolved);
                    setTheme(nextTheme);
                });
                return;
            }

            activeTransitionRef.current?.skipTransition?.();
            const root = document.documentElement;
            root.dataset.themeTransition = direction;

            try {
                const transition = doc.startViewTransition(() => {
                    root.classList.add("theme-transitioning");
                    flushSync(() => {
                        applyThemeToDom(nextResolved);
                        setTheme(nextTheme);
                    });
                });
                activeTransitionRef.current = transition;

                await (transition.finished ?? transition.ready);
            } catch {
                if (seq === transitionSeqRef.current) {
                    cleanupTransitionFlags();
                    applyThemeToDom(nextResolved);
                    setTheme(nextTheme);
                }
            } finally {
                if (seq === transitionSeqRef.current) {
                    activeTransitionRef.current = null;
                    cleanupTransitionFlags();
                    syncMetaThemeColor(nextResolved);
                }
            }
        },
        [onImmediateChange, direction, setTheme],
    );

    return (
        <>
            {typeof children === "function"
                ? children({
                      effective: current.effective,
                      resolved: current.resolved,
                      toggleTheme,
                  })
                : children}
        </>
    );
}

const DEFAULT_MODES: ThemeSelection[] = ["light", "dark", "system"];

const THEME_LABELS: Record<ThemeSelection, string> = {
    light: "Claro",
    dark: "Escuro",
    system: "Sistema",
};

function getNextTheme(
    effective: ThemeSelection,
    resolved: ResolvedTheme,
    modes: ThemeSelection[],
): ThemeSelection {
    let idx = modes.indexOf(effective);
    if (idx === -1) idx = modes.indexOf(resolved);
    if (idx === -1) return modes[0] ?? "light";
    return modes[(idx + 1) % modes.length] ?? "light";
}

export const themeTogglerButtonVariants = cva(
    "inline-flex shrink-0 items-center justify-center rounded-xl font-medium transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-50",
    {
        variants: {
            variant: {
                default:
                    "bg-[#F19B0A] text-white hover:bg-[#D98B08] shadow-xs",
                outline:
                    "bg-white border border-zinc-200/90 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 hover:text-zinc-950 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-50 shadow-2xs",
                ghost:
                    "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-50",
                subtle:
                    "bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-950 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50",
            },
            size: {
                sm: "h-8 w-8 text-xs",
                default: "h-9 w-9 text-sm",
                lg: "h-10 w-10 text-sm",
            },
        },
        defaultVariants: {
            variant: "outline",
            size: "default",
        },
    },
);

export interface ThemeTogglerButtonProps
    extends Omit<HTMLMotionProps<"button">, "children">,
        VariantProps<typeof themeTogglerButtonVariants> {
    modes?: ThemeSelection[];
    direction?: Direction;
    showLabel?: boolean;
    label?: string;
    onImmediateChange?: ThemeTogglerProps["onImmediateChange"];
}

/**
 * Animated theme switcher button inspired by Animate UI's ThemeTogglerButton.
 * Cycles through light, dark, and system modes with IconSwap + View Transitions.
 */
export function ThemeTogglerButton({
    variant = "outline",
    size = "default",
    modes = DEFAULT_MODES,
    direction = "ltr",
    showLabel = false,
    label,
    onImmediateChange,
    onClick,
    className,
    ...props
}: ThemeTogglerButtonProps) {
    const { theme, resolvedTheme, setTheme } = useTheme();
    const shouldReduceMotion = useReducedMotion();

    const renderIcon = (activeMode: ThemeSelection) => {
        if (activeMode === "system") {
            return <LucideMonitor className="h-4 w-4" />;
        }
        if (activeMode === "dark") {
            return <LucideMoon className="h-4 w-4" />;
        }
        return <LucideSun className="h-4 w-4" />;
    };

    const iconTransition = shouldReduceMotion
        ? { duration: 0 }
        : { duration: ICON_ANIMATION_DURATION_S, ease: [0.22, 1, 0.36, 1] as const };

    const animatedIcon = (shown: ThemeSelection) => (
        <span className="relative inline-flex items-center justify-center">
            <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                    key={shown}
                    data-icon={shown}
                    aria-hidden="true"
                    initial={
                        shouldReduceMotion
                            ? { opacity: 0 }
                            : {
                                  opacity: 0,
                                  scale: 0.72,
                                  rotate: -45,
                                  filter: "blur(4px)",
                              }
                    }
                    animate={
                        shouldReduceMotion
                            ? { opacity: 1 }
                            : {
                                  opacity: 1,
                                  scale: 1,
                                  rotate: 0,
                                  filter: "blur(0px)",
                              }
                    }
                    exit={
                        shouldReduceMotion
                            ? { opacity: 0 }
                            : {
                                  opacity: 0,
                                  scale: 0.72,
                                  rotate: 45,
                                  filter: "blur(4px)",
                              }
                    }
                    transition={iconTransition}
                    className="inline-flex items-center justify-center"
                >
                    {renderIcon(shown)}
                </motion.span>
            </AnimatePresence>
        </span>
    );

    return (
        <ThemeToggler
            theme={theme}
            resolvedTheme={resolvedTheme}
            setTheme={setTheme}
            direction={direction}
            onImmediateChange={onImmediateChange}
        >
            {({ effective, resolved, toggleTheme }) => {
                const shown: ThemeSelection = modes.includes("system")
                    ? effective
                    : resolved;
                const next = getNextTheme(effective, resolved, modes);
                const currentLabel = THEME_LABELS[shown];
                const nextLabel = THEME_LABELS[next];
                const ariaLabel = `Tema atual: ${currentLabel}. Clique para alternar para ${nextLabel}`;

                return (
                    <motion.button
                        type="button"
                        data-slot="theme-toggler-button"
                        data-theme={shown}
                        aria-label={ariaLabel}
                        title={`Tema: ${currentLabel} (alternar para ${nextLabel})`}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                        onClick={(event) => {
                            onClick?.(event);
                            if (event.defaultPrevented) return;
                            toggleTheme(next);
                        }}
                        className={cn(
                            themeTogglerButtonVariants({ variant, size }),
                            showLabel && "w-auto px-3 gap-2",
                            className,
                        )}
                        {...props}
                    >
                        {label ? (
                            <>
                                <span className="flex items-center gap-3">
                                    <span className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300 shrink-0">
                                        {animatedIcon(shown)}
                                    </span>
                                    <span className="text-sm font-medium leading-none">
                                        {label}
                                    </span>
                                </span>
                                {showLabel && (
                                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                                        {currentLabel}
                                    </span>
                                )}
                            </>
                        ) : (
                            <>
                                {animatedIcon(shown)}
                                {showLabel && (
                                    <span className="text-sm font-medium leading-none">
                                        {currentLabel}
                                    </span>
                                )}
                            </>
                        )}
                    </motion.button>
                );
            }}
        </ThemeToggler>
    );
}
