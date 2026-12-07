import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
    AnimatePresence,
    LayoutGroup,
    motion,
    useReducedMotion,
    type HTMLMotionProps,
    type Transition,
} from "framer-motion";

export interface MorphingTextProps
    extends Omit<HTMLMotionProps<"span">, "children"> {
    text: string | string[];
    loop?: boolean;
    holdDelay?: number;
    delay?: number;
    inView?: boolean;
    inViewMargin?: string;
    inViewOnce?: boolean;
}

interface GraphemeToken {
    id: string;
    char: string;
    isNew: boolean;
    enterIndex: number;
}

function splitGraphemes(str: string): string[] {
    const IntlWithSegmenter = Intl as typeof Intl & {
        Segmenter?: new (
            locale: string,
            options: { granularity: "grapheme" }
        ) => { segment: (input: string) => Iterable<{ segment: string }> };
    };
    if (typeof Intl !== "undefined" && IntlWithSegmenter.Segmenter) {
        const segmenter = new IntlWithSegmenter.Segmenter("pt-BR", {
            granularity: "grapheme",
        });
        return Array.from(segmenter.segment(str), (s) => s.segment);
    }
    return Array.from(str);
}

/**
 * Matches shared graphemes between prevTokens and nextChars using LCS
 * so common letters preserve their layoutId and slide smoothly without crossing.
 */
function buildNextTokens(
    prevTokens: GraphemeToken[],
    nextText: string,
    idPrefix: string,
    counterRef: React.MutableRefObject<number>
): GraphemeToken[] {
    const prevChars = prevTokens.map((t) => t.char);
    const nextChars = splitGraphemes(nextText);
    const m = prevChars.length;
    const n = nextChars.length;

    const dp: number[][] = Array.from({ length: m + 1 }, () =>
        Array(n + 1).fill(0)
    );

    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            if (prevChars[i] === nextChars[j]) {
                dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
                dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
    }

    const matchedPrevForNext = new Map<number, string>();
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (prevChars[i] === nextChars[j]) {
            matchedPrevForNext.set(j, prevTokens[i].id);
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            i++;
        } else {
            j++;
        }
    }

    let enterIndex = 0;
    return nextChars.map((char, idx) => {
        const reusedId = matchedPrevForNext.get(idx);
        if (reusedId) {
            return {
                id: reusedId,
                char,
                isNew: false,
                enterIndex: 0,
            };
        }
        counterRef.current += 1;
        return {
            id: `${idPrefix}-${counterRef.current}`,
            char,
            isNew: true,
            enterIndex: enterIndex++,
        };
    });
}

const LAYOUT_SPRING: Transition = {
    type: "spring",
    stiffness: 300,
    damping: 30,
};

/**
 * Morphs between strings by sliding shared characters to their new positions
 * and fading/blurring unmatched characters, matching Animate UI's MorphingText.
 */
export function MorphingText({
    text,
    loop = false,
    holdDelay = 2500,
    delay = 0,
    inView = false,
    inViewMargin = "0px",
    inViewOnce = true,
    className = "",
    ...props
}: MorphingTextProps) {
    const texts = useMemo(
        () => (Array.isArray(text) ? text : [text]),
        [text]
    );
    const shouldReduceMotion = useReducedMotion();
    const uid = useId();
    const rootRef = useRef<HTMLSpanElement>(null);
    const tokenCounterRef = useRef(0);

    const [index, setIndex] = useState(0);
    const [tokens, setTokens] = useState<GraphemeToken[]>(() =>
        splitGraphemes(texts[0] ?? "").map((char) => {
            tokenCounterRef.current += 1;
            return {
                id: `${uid}-${tokenCounterRef.current}`,
                char,
                isNew: false,
                enterIndex: 0,
            };
        })
    );

    const [isInView, setIsInView] = useState(!inView);
    const [isPageVisible, setIsPageVisible] = useState(
        typeof document === "undefined"
            ? true
            : document.visibilityState === "visible"
    );
    const [hasStarted, setHasStarted] = useState(delay <= 0);

    useEffect(() => {
        if (delay <= 0) {
            setHasStarted(true);
            return;
        }
        const t = window.setTimeout(() => setHasStarted(true), delay);
        return () => window.clearTimeout(t);
    }, [delay]);

    useEffect(() => {
        const handleVisibility = () => {
            setIsPageVisible(document.visibilityState === "visible");
        };
        document.addEventListener("visibilitychange", handleVisibility);
        return () =>
            document.removeEventListener("visibilitychange", handleVisibility);
    }, []);

    useEffect(() => {
        const el = rootRef.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    if (inView && inViewOnce) {
                        observer.disconnect();
                    }
                } else if (!inView || !inViewOnce) {
                    setIsInView(false);
                }
            },
            { rootMargin: inViewMargin }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [inView, inViewMargin, inViewOnce]);

    useEffect(() => {
        if (texts.length <= 1) return;
        if (!hasStarted || !isInView || !isPageVisible) return;
        if (!loop && index >= texts.length - 1) return;

        const timer = window.setTimeout(() => {
            const nextIdx = (index + 1) % texts.length;
            setIndex(nextIdx);
            setTokens((prev) =>
                buildNextTokens(prev, texts[nextIdx] ?? "", uid, tokenCounterRef)
            );
        }, holdDelay);

        return () => window.clearTimeout(timer);
    }, [
        texts,
        index,
        loop,
        holdDelay,
        hasStarted,
        isInView,
        isPageVisible,
        uid,
    ]);

    const currentText = texts[index] ?? "";

    if (shouldReduceMotion) {
        return (
            <motion.span
                ref={rootRef}
                aria-label={currentText}
                className={`inline-block relative ${className}`}
                {...props}
            >
                <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                        key={currentText}
                        aria-hidden="true"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="inline-block"
                    >
                        {currentText}
                    </motion.span>
                </AnimatePresence>
            </motion.span>
        );
    }

    return (
        <LayoutGroup id={`morph-${uid}`}>
            <motion.span
                ref={rootRef}
                aria-label={currentText}
                className={`inline-flex flex-wrap justify-center whitespace-pre ${className}`}
                {...props}
            >
                <AnimatePresence mode="popLayout" initial={false}>
                    {tokens.map((token) => (
                        <motion.span
                            key={token.id}
                            layout="position"
                            aria-hidden="true"
                            initial={
                                token.isNew
                                    ? {
                                          opacity: 0,
                                          y: "0.12em",
                                          filter: "blur(6px)",
                                      }
                                    : false
                            }
                            animate={{
                                opacity: 1,
                                y: 0,
                                filter: "blur(0px)",
                            }}
                            exit={{
                                opacity: 0,
                                filter: "blur(6px)",
                                transition: {
                                    duration: 0.15,
                                    ease: "easeOut",
                                },
                            }}
                            transition={{
                                layout: LAYOUT_SPRING,
                                opacity: {
                                    duration: 0.3,
                                    delay: token.isNew
                                        ? 0.08 + token.enterIndex * 0.012
                                        : 0,
                                    ease: [0.23, 1, 0.32, 1],
                                },
                                y: {
                                    duration: 0.3,
                                    delay: token.isNew
                                        ? 0.08 + token.enterIndex * 0.012
                                        : 0,
                                    ease: [0.23, 1, 0.32, 1],
                                },
                                filter: {
                                    duration: 0.3,
                                    delay: token.isNew
                                        ? 0.08 + token.enterIndex * 0.012
                                        : 0,
                                    ease: [0.23, 1, 0.32, 1],
                                },
                            }}
                            className="inline-block"
                        >
                            {token.char === " " ? "\u00A0" : token.char}
                        </motion.span>
                    ))}
                </AnimatePresence>
            </motion.span>
        </LayoutGroup>
    );
}
