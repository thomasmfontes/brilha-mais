import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface ShimmerTextProps {
    children: React.ReactNode;
    className?: string;
    duration?: number;
    baseColor?: string;
    shimmerColor?: string;
}

/**
 * Text with an animated horizontal shimmer highlight, respecting prefers-reduced-motion.
 */
export function ShimmerText({
    children,
    className = "",
    duration = 2.4,
    baseColor = "#78350f",
    shimmerColor = "#f59e0b",
}: ShimmerTextProps) {
    const shouldReduceMotion = useReducedMotion();

    if (shouldReduceMotion) {
        return <span className={className}>{children}</span>;
    }

    return (
        <motion.span
            className={`inline-block bg-clip-text text-transparent ${className}`}
            style={{
                backgroundImage: `linear-gradient(110deg, ${baseColor} 35%, ${shimmerColor} 50%, ${baseColor} 65%)`,
                backgroundSize: "220% 100%",
            }}
            animate={{
                backgroundPosition: ["120% 0%", "-120% 0%"],
            }}
            transition={{
                duration,
                repeat: Infinity,
                repeatDelay: 1.2,
                ease: "linear",
            }}
        >
            {children}
        </motion.span>
    );
}
