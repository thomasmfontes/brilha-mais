import React from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

export interface ScrollProgressProps {
    containerRef?: React.RefObject<HTMLElement | null>;
    className?: string;
    barClassName?: string;
    heightClassName?: string;
}

/**
 * Reading progress bar driven by window or container scroll position.
 */
export function ScrollProgress({
    containerRef,
    className = "",
    barClassName = "bg-amber-500",
    heightClassName = "h-[2.5px]",
}: ScrollProgressProps) {
    const shouldReduceMotion = useReducedMotion();
    const { scrollYProgress } = useScroll(
        containerRef ? { container: containerRef } : undefined
    );
    const smoothProgress = useSpring(scrollYProgress, {
        stiffness: 280,
        damping: 32,
        restDelta: 0.001,
    });

    const scaleX = shouldReduceMotion ? scrollYProgress : smoothProgress;

    return (
        <div
            aria-hidden="true"
            className={`w-full overflow-hidden pointer-events-none ${heightClassName} ${className}`}
        >
            <motion.div
                style={{ scaleX, transformOrigin: "0% 50%" }}
                className={`h-full w-full ${barClassName}`}
            />
        </div>
    );
}
