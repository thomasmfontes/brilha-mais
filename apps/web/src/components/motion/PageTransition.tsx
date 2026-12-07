import React from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface PageTransitionProps {
    routeKey: string;
    children: React.ReactNode;
    className?: string;
}

/**
 * Smooth entrance transition when switching routes, respecting prefers-reduced-motion.
 */
export function PageTransition({
    routeKey,
    children,
    className = "",
}: PageTransitionProps) {
    const shouldReduceMotion = useReducedMotion();

    if (shouldReduceMotion) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            key={routeKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
