import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../../utils/cn";

export interface PanelLeftIconProps {
    /** Reflects whether the sidebar is currently expanded (`true`) or collapsed (`false`). */
    isOpen?: boolean;
    /** Optional parent-controlled hover state so hovering the whole button animates the icon. */
    hovered?: boolean;
    className?: string;
    strokeWidth?: number;
}

/**
 * Animated PanelLeft icon inspired by Animate UI.
 * Smoothly slides the sidebar divider line to mirror the sidebar's expanded/collapsed state
 * and responds with a subtle spring nudge on hover.
 */
export function PanelLeftIcon({
    isOpen = true,
    hovered,
    className,
    strokeWidth = 1.9,
}: PanelLeftIconProps) {
    const shouldReduceMotion = useReducedMotion();
    const [internalHover, setInternalHover] = useState(false);
    const isHovered = hovered ?? internalHover;

    // Base divider position tracks sidebar state; hover nudges toward the target state.
    const baseDividerX = isOpen ? 9.5 : 7;
    const hoverDelta = isOpen ? -1.1 : 1.1;
    const dividerX = isHovered ? baseDividerX + hoverDelta : baseDividerX;

    const springTransition = shouldReduceMotion
        ? { duration: 0 }
        : ({
              type: "spring",
              stiffness: 420,
              damping: 30,
              mass: 0.7,
          } as const);

    return (
        <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            onMouseEnter={() => setInternalHover(true)}
            onMouseLeave={() => setInternalHover(false)}
            className={cn("shrink-0", className)}
        >
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <motion.line
                y1="3.5"
                y2="20.5"
                initial={false}
                animate={{ x1: dividerX, x2: dividerX }}
                transition={springTransition}
            />
        </motion.svg>
    );
}
