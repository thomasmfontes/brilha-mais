import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface ShineProps {
    children: React.ReactNode;
    className?: string;
    duration?: number;
    repeatDelay?: number;
    enableLoop?: boolean;
}

/**
 * Surface wrapper that sweeps a subtle diagonal light sheen on hover and/or loop.
 */
export function Shine({
    children,
    className = "",
    duration = 0.85,
    repeatDelay = 4,
    enableLoop = true,
}: ShineProps) {
    const shouldReduceMotion = useReducedMotion();
    const [hovered, setHovered] = useState(false);

    if (shouldReduceMotion) {
        return <div className={`relative ${className}`}>{children}</div>;
    }

    return (
        <div
            className={`relative overflow-hidden ${className}`}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            {children}
            <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full"
                style={{
                    background:
                        "linear-gradient(120deg, transparent 25%, rgba(255, 255, 255, 0.35) 50%, transparent 75%)",
                }}
                initial={{ x: "-120%" }}
                animate={
                    hovered
                        ? { x: ["-120%", "120%"] }
                        : enableLoop
                        ? { x: ["-120%", "120%"] }
                        : { x: "-120%" }
                }
                transition={
                    hovered
                        ? { duration: 0.65, ease: "easeInOut" }
                        : enableLoop
                        ? {
                              duration,
                              repeat: Infinity,
                              repeatDelay,
                              ease: "easeInOut",
                          }
                        : { duration: 0 }
                }
            />
        </div>
    );
}
