import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type Transition } from "framer-motion";

export interface AutoHeightProps {
    children: React.ReactNode;
    className?: string;
    transition?: Transition;
    deps?: React.DependencyList;
}

const DEFAULT_TRANSITION: Transition = {
    type: "spring",
    stiffness: 320,
    damping: 32,
    bounce: 0,
};

/**
 * Smoothly animates container height whenever its children resize,
 * using ResizeObserver and respecting prefers-reduced-motion.
 */
export function AutoHeight({
    children,
    className = "",
    transition = DEFAULT_TRANSITION,
    deps = [],
}: AutoHeightProps) {
    const contentRef = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState<number | "auto">("auto");
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const el = contentRef.current;
        if (!el) return;

        const updateHeight = () => {
            setHeight(el.getBoundingClientRect().height);
        };

        updateHeight();

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const nextHeight =
                    entry.borderBoxSize?.[0]?.blockSize ??
                    entry.contentRect.height;
                setHeight(nextHeight);
            }
        });

        observer.observe(el);
        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    return (
        <motion.div
            initial={false}
            animate={{ height }}
            transition={shouldReduceMotion ? { duration: 0 } : transition}
            className={`overflow-hidden ${className}`}
        >
            <div ref={contentRef}>{children}</div>
        </motion.div>
    );
}
