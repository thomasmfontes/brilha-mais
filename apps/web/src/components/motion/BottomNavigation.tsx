import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface BottomNavigationProps {
    children: React.ReactNode;
    scrollContainerRef?: React.RefObject<HTMLElement | null>;
    resetKey?: string | number;
    threshold?: number;
    className?: string;
    style?: React.CSSProperties;
}

/**
 * Floating bottom navigation wrapper that smoothly hides on scroll down
 * and reappears on scroll up or route change.
 */
export function BottomNavigation({
    children,
    scrollContainerRef,
    resetKey,
    threshold = 12,
    className = "",
    style,
}: BottomNavigationProps) {
    const [visible, setVisible] = useState(true);
    const lastScrollYRef = useRef(0);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        setVisible(true);
        lastScrollYRef.current = 0;
    }, [resetKey]);

    useEffect(() => {
        const container = scrollContainerRef?.current;
        const target: HTMLElement | Window = container ?? window;

        const getScrollTop = () =>
            container ? container.scrollTop : window.scrollY;

        lastScrollYRef.current = getScrollTop();

        const handleScroll = () => {
            const currentY = getScrollTop();
            const delta = currentY - lastScrollYRef.current;

            if (currentY <= 24) {
                setVisible(true);
                lastScrollYRef.current = currentY;
                return;
            }

            if (Math.abs(delta) < threshold) {
                return;
            }

            setVisible(delta < 0);
            lastScrollYRef.current = currentY;
        };

        target.addEventListener("scroll", handleScroll, { passive: true });
        return () => target.removeEventListener("scroll", handleScroll);
    }, [scrollContainerRef, threshold]);

    return (
        <motion.nav
            initial={false}
            animate={
                shouldReduceMotion
                    ? { opacity: visible ? 1 : 0 }
                    : {
                          y: visible ? 0 : 96,
                          opacity: visible ? 1 : 0,
                          scale: visible ? 1 : 0.96,
                      }
            }
            transition={
                shouldReduceMotion
                    ? { duration: 0.1 }
                    : { type: "spring", stiffness: 360, damping: 32 }
            }
            style={{
                ...style,
                pointerEvents: visible ? "auto" : "none",
            }}
            className={className}
        >
            {children}
        </motion.nav>
    );
}
