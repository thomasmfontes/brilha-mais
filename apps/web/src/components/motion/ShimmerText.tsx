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
    duration = 2.0,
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
                backgroundImage: `linear-gradient(110deg, ${baseColor} 0%, ${baseColor} 40%, ${shimmerColor} 50%, ${baseColor} 60%, ${baseColor} 100%)`,
                backgroundSize: "260% 100%",
            }}
            initial={{ backgroundPosition: "100% 0%" }}
            animate={{
                backgroundPosition: ["100% 0%", "0% 0%"],
            }}
            transition={{
                duration,
                repeat: Infinity,
                repeatDelay: 1.4,
                ease: "easeInOut",
            }}
        >
            {children}
        </motion.span>
    );
}
