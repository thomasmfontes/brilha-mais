import { useEffect } from "react";
import { motion, useMotionValue, useTransform, animate, useReducedMotion } from "framer-motion";
import { SlidingNumber } from "./motion";

interface CountUpProps {
    value: number;
    duration?: number;
    variant?: "sliding" | "count";
    className?: string;
    prefix?: string;
    suffix?: string;
}

const CountUp = ({
    value,
    duration = 0.8,
    variant = "sliding",
    className = "",
    prefix = "",
    suffix = "",
}: CountUpProps) => {
    const count = useMotionValue(0);
    const rounded = useTransform(count, (latest) => Math.round(latest));
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        if (variant !== "count" || shouldReduceMotion) return;
        const controls = animate(count, value, {
            duration,
            ease: "easeOut",
        });
        return controls.stop;
    }, [value, count, duration, variant, shouldReduceMotion]);

    if (variant === "sliding") {
        return (
            <SlidingNumber
                number={value}
                prefix={prefix}
                suffix={suffix}
                className={className}
            />
        );
    }

    if (shouldReduceMotion) {
        return (
            <span className={`tabular-nums ${className}`}>
                {prefix}
                {Math.round(value)}
                {suffix}
            </span>
        );
    }

    return (
        <span className={`tabular-nums ${className}`}>
            {prefix}
            <motion.span>{rounded}</motion.span>
            {suffix}
        </span>
    );
};

export default CountUp;
