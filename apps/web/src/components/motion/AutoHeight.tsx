import React, { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Transition } from "framer-motion";

export interface AutoHeightProps {
    children: React.ReactNode;
    isOpen?: boolean;
    className?: string;
    transition?: Transition;
    deps?: React.DependencyList;
}

const DEFAULT_TRANSITION: Transition = {
    type: "spring",
    stiffness: 280,
    damping: 30,
    bounce: 0,
};

/**
 * Smoothly animates container height whenever its children resize
 * or when toggled via `isOpen`, using ResizeObserver and respecting prefers-reduced-motion.
 */
export function AutoHeight({
    children,
    isOpen,
    className = "",
    transition = DEFAULT_TRANSITION,
    deps = [],
}: AutoHeightProps) {
    const contentRef = useRef<HTMLDivElement>(null);
    const [measuredHeight, setMeasuredHeight] = useState<number | "auto">("auto");
    const shouldReduceMotion = useReducedMotion();

    useLayoutEffect(() => {
        const el = contentRef.current;
        if (!el) return;

        const updateHeight = () => {
            setMeasuredHeight(el.getBoundingClientRect().height);
        };

        updateHeight();

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const nextHeight =
                    entry.borderBoxSize?.[0]?.blockSize ??
                    entry.contentRect.height;
                setMeasuredHeight(nextHeight);
            }
        });

        observer.observe(el);
        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    const isControlled = isOpen !== undefined;
    const targetHeight = isControlled && !isOpen ? 0 : measuredHeight;
    const targetOpacity = isControlled && !isOpen ? 0 : 1;

    return (
        <motion.div
            initial={false}
            animate={{
                height: targetHeight,
                opacity: targetOpacity,
            }}
            transition={shouldReduceMotion ? { duration: 0 } : transition}
            aria-hidden={isControlled ? !isOpen : undefined}
            className={`overflow-hidden ${className}`}
        >
            <div ref={contentRef}>{children}</div>
        </motion.div>
    );
}
