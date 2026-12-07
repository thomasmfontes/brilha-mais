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
        ? { duration: 0 }
        : { duration: 0.16, ease: "easeOut" as const };

    return (
        <motion.button
            type="button"
            onClick={handleCopy}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            title={title}
            aria-label={copied && copiedLabel ? copiedLabel : ariaLabel}
            className={`inline-flex items-center gap-1.5 transition-colors ${className}`}
        >
            <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                    <motion.span
                        key="copied"
                        initial={shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { scale: 0.5, opacity: 0 }}
                        transition={iconTransition}
                        className="inline-flex items-center gap-1.5"
                    >
                        <LucideCheck className={`${iconClassName} ${copiedIconClassName}`} />
                        {copiedLabel && <span>{copiedLabel}</span>}
                    </motion.span>
                ) : (
                    <motion.span
                        key="copy"
                        initial={shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={shouldReduceMotion ? undefined : { scale: 0.5, opacity: 0 }}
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
