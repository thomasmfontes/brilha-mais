import React, { useEffect } from "react";
import {
    motion,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
    type MotionValue,
    type SpringOptions,
} from "framer-motion";

export interface SlidingNumberProps {
    number: number;
    padStart?: boolean;
    decimalPlaces?: number;
    decimalSeparator?: string;
    thousandSeparator?: string;
    prefix?: string;
    suffix?: string;
    transition?: SpringOptions;
    className?: string;
}

const DEFAULT_SPRING: SpringOptions = {
    stiffness: 200,
    damping: 22,
    mass: 0.6,
};

function Digit({
    place,
    value,
    transition,
}: {
    place: number;
    value: number;
    transition: SpringOptions;
}) {
    const valueRoundedToPlace = Math.floor(value / place);
    const initialValue =
        valueRoundedToPlace > 0 ? Math.max(0, valueRoundedToPlace - 10) : 0;
    const animatedValue = useSpring(initialValue, transition);

    useEffect(() => {
        animatedValue.set(valueRoundedToPlace);
    }, [animatedValue, valueRoundedToPlace]);

    return (
        <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden leading-none">
            {Array.from({ length: 10 }, (_, i) => (
                <DigitNumber key={i} mv={animatedValue} number={i} />
            ))}
        </span>
    );
}

function DigitNumber({ mv, number }: { mv: MotionValue<number>; number: number }) {
    const y = useTransform(mv, (latest) => {
        const placeValue = latest % 10;
        const offset = (10 + number - placeValue) % 10;
        let memo = offset * 100;
        if (offset > 5) {
            memo -= 10 * 100;
        }
        return `${memo}%`;
    });

    return (
        <motion.span
            style={{ y }}
            className="absolute inset-0 flex items-center justify-center leading-none"
        >
            {number}
        </motion.span>
    );
}

/**
 * Animated odometer-style number display that rolls individual digits smoothly.
 */
export function SlidingNumber({
    number,
    padStart = false,
    decimalPlaces,
    decimalSeparator = ",",
    thousandSeparator = "",
    prefix = "",
    suffix = "",
    transition = DEFAULT_SPRING,
    className = "",
}: SlidingNumberProps) {
    const shouldReduceMotion = useReducedMotion();
    const safeNumber = Number.isFinite(number) ? number : 0;
    const isNegative = safeNumber < 0;
    const absValue = Math.abs(safeNumber);

    const formatted =
        decimalPlaces !== undefined
            ? absValue.toFixed(decimalPlaces)
            : String(absValue);

    const [intRaw, decRaw] = formatted.split(".");
    const intStr = padStart ? intRaw.padStart(2, "0") : intRaw;

    if (shouldReduceMotion) {
        const groupedInt = thousandSeparator
            ? intStr.replace(/\B(?=(\d{3})+(?!\d))/g, thousandSeparator)
            : intStr;
        const display = decRaw
            ? `${groupedInt}${decimalSeparator}${decRaw}`
            : groupedInt;
        return (
            <span className={`inline-flex items-baseline tabular-nums ${className}`}>
                {prefix}
                {isNegative ? "-" : ""}
                {display}
                {suffix}
            </span>
        );
    }

    const intNumber = parseInt(intStr, 10) || 0;
    const intPlaces = intStr.split("").map((_, idx) => Math.pow(10, intStr.length - 1 - idx));

    return (
        <span
            className={`inline-flex items-baseline tabular-nums leading-none ${className}`}
            aria-label={`${prefix}${isNegative ? "-" : ""}${formatted}${suffix}`}
        >
            {prefix && <span aria-hidden="true">{prefix}</span>}
            {isNegative && <span aria-hidden="true">-</span>}
            <span className="inline-flex items-baseline" aria-hidden="true">
                {intPlaces.map((place, idx) => {
                    const digitsFromRight = intPlaces.length - 1 - idx;
                    const showSeparator =
                        thousandSeparator &&
                        digitsFromRight > 0 &&
                        digitsFromRight % 3 === 0;
                    return (
                        <React.Fragment key={`int-${place}`}>
                            <Digit place={place} value={intNumber} transition={transition} />
                            {showSeparator && <span>{thousandSeparator}</span>}
                        </React.Fragment>
                    );
                })}
            </span>
            {decRaw !== undefined && (
                <span className="inline-flex items-baseline" aria-hidden="true">
                    <span>{decimalSeparator}</span>
                    {decRaw.split("").map((_, idx) => {
                        const decNumber = parseInt(decRaw, 10) || 0;
                        const place = Math.pow(10, decRaw.length - 1 - idx);
                        return (
                            <Digit
                                key={`dec-${place}`}
                                place={place}
                                value={decNumber}
                                transition={transition}
                            />
                        );
                    })}
                </span>
            )}
            {suffix && <span aria-hidden="true">{suffix}</span>}
        </span>
    );
}

/**
 * Continuous counting number fallback/alternative using motion value animation.
 */
export function CountingNumber({
    number,
    className = "",
}: {
    number: number;
    className?: string;
}) {
    const count = useMotionValue(0);
    const rounded = useTransform(count, (latest) => Math.round(latest));

    useEffect(() => {
        count.set(number);
    }, [count, number]);

    return (
        <motion.span className={`tabular-nums ${className}`}>
            {rounded}
        </motion.span>
    );
}
