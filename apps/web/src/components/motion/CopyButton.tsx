import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LucideCheck, LucideCopy } from "lucide-react";

export interface CopyButtonProps {
    content: string;
    label?: string;
    copiedLabel?: string;
    delay?: number;
    onCopy?: () => void;
    onCopyError?: (error: unknown) => void;
    className?: string;
    iconClassName?: string;
    copiedIconClassName?: string;
    title?: string;
    tapScale?: number;
    "aria-label"?: string;
}

/**
 * Button that copies text to the clipboard and animates between Copy and Check icons.
 */
export function CopyButton({
    content,
    label,
    copiedLabel,
    delay = 1800,
    onCopy,
    onCopyError,
    className = "",
    iconClassName = "h-3.5 w-3.5",
    copiedIconClassName = "text-emerald-400",
    title,
    tapScale = 0.97,
    "aria-label": ariaLabel = "Copiar",
}: CopyButtonProps) {
    const [copied, setCopied] = useState(false);
    const timerRef = useRef<number | null>(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        return () => {
            if (timerRef.current) window.clearTimeout(timerRef.current);
        };
    }, []);

    const handleCopy = async () => {
        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error("Clipboard API unavailable");
            }
            await navigator.clipboard.writeText(content);
            setCopied(true);
            onCopy?.();
            if (timerRef.current) window.clearTimeout(timerRef.current);
            timerRef.current = window.setTimeout(() => setCopied(false), delay);
        } catch (error) {
            onCopyError?.(error);
        }
    };

    const iconTransition = shouldReduceMotion
        ? { duration: 0.15, ease: [0.23, 1, 0.32, 1] as const }
        : { duration: 0.15, ease: [0.23, 1, 0.32, 1] as const };

    const tapSpring = {
        type: "spring" as const,
        stiffness: 550,
        damping: 30,
        restSpeed: 10,
    };

    return (
        <motion.button
            type="button"
            onClick={handleCopy}
            whileTap={shouldReduceMotion || tapScale === 1 ? undefined : { scale: tapScale }}
            transition={tapSpring}
            data-copied={copied ? "" : undefined}
            title={title}
            aria-label={copied && copiedLabel ? copiedLabel : ariaLabel}
            className={`inline-flex items-center justify-center shrink-0 transition-colors ${label || copiedLabel ? "gap-1.5" : ""} ${className}`}
        >
            <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                    <motion.span
                        key="copied"
                        initial={shouldReduceMotion ? { opacity: 0, filter: "blur(2px)" } : { scale: 0.5, opacity: 0, filter: "blur(2px)" }}
                        animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                        exit={shouldReduceMotion ? { opacity: 0, filter: "blur(2px)" } : { scale: 0.5, opacity: 0, filter: "blur(2px)" }}
                        transition={iconTransition}
                        className="inline-flex items-center gap-1.5"
                    >
                        <LucideCheck className={`${iconClassName} ${copiedIconClassName}`} />
                        {copiedLabel && <span>{copiedLabel}</span>}
                    </motion.span>
                ) : (
                    <motion.span
                        key="copy"
                        initial={shouldReduceMotion ? { opacity: 0, filter: "blur(2px)" } : { scale: 0.5, opacity: 0, filter: "blur(2px)" }}
                        animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
                        exit={shouldReduceMotion ? { opacity: 0, filter: "blur(2px)" } : { scale: 0.5, opacity: 0, filter: "blur(2px)" }}
                        transition={iconTransition}
                        className="inline-flex items-center gap-1.5"
                    >
                        <LucideCopy className={iconClassName} />
                        {label && <span>{label}</span>}
                    </motion.span>
                )}
            </AnimatePresence>
        </motion.button>
    );
}
