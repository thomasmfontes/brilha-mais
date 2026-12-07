import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LucideAlertCircle, LucideLoader2 } from "lucide-react";

type PopupFrom = "top" | "bottom" | "left" | "right";

interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    isLoading?: boolean;
    variant?: "danger" | "primary" | "warning";
    from?: PopupFrom;
}

const FROM_TRANSFORMS: Record<PopupFrom, { closed: string; open: string }> = {
    top: {
        closed: "perspective(500px) rotateX(-20deg) scale(0.8)",
        open: "perspective(500px) rotateX(0deg) scale(1)"
    },
    bottom: {
        closed: "perspective(500px) rotateX(20deg) scale(0.8)",
        open: "perspective(500px) rotateX(0deg) scale(1)"
    },
    left: {
        closed: "perspective(500px) rotateY(20deg) scale(0.8)",
        open: "perspective(500px) rotateY(0deg) scale(1)"
    },
    right: {
        closed: "perspective(500px) rotateY(-20deg) scale(0.8)",
        open: "perspective(500px) rotateY(0deg) scale(1)"
    }
};

const BACKDROP_TRANSITION = {
    duration: 0.4,
    ease: [0.215, 0.61, 0.355, 1] as const
};

const POPUP_ENTER_TRANSITION = {
    type: "spring" as const,
    stiffness: 150,
    damping: 25,
    opacity: { duration: 0.4, ease: [0.215, 0.61, 0.355, 1] as const }
};

const POPUP_EXIT_TRANSITION = {
    duration: 0.2,
    ease: [0.33, 0.17, 0.67, 0.5] as const
};

export function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    isLoading = false,
    variant = "danger",
    from = "top"
}: ConfirmModalProps) {
    const [mounted, setMounted] = useState(false);
    const shouldReduceMotion = useReducedMotion();

    // Preserva o último conteúdo válido durante a animação de saída caso o pai limpe o estado ao fechar
    const lastContentRef = useRef({ title, description, confirmText, cancelText, variant });
    if (isOpen) {
        lastContentRef.current = { title, description, confirmText, cancelText, variant };
    }
    const display = isOpen ? { title, description, confirmText, cancelText, variant } : lastContentRef.current;

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !isLoading) {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, isLoading, onClose]);

    const variantStyles = {
        danger: "bg-red-50 text-red-600 border-red-200/60 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20",
        primary: "bg-amber-50 text-amber-600 border-amber-200/60 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
        warning: "bg-amber-50 text-amber-600 border-amber-200/60 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
    };

    const buttonStyles = {
        danger: "bg-red-600 hover:bg-red-700 shadow-red-500/10",
        primary: "bg-amber-500 hover:bg-amber-600 shadow-amber-500/10",
        warning: "bg-amber-500 hover:bg-amber-600 shadow-amber-500/10"
    };

    if (!mounted) return null;

    const transforms = FROM_TRANSFORMS[from];

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 md:p-6 overflow-clip pointer-events-none">
                    {/* Backdrop: aprofunda cor e backdrop-filter progressivamente de 0 */}
                    <motion.div
                        initial={{
                            backgroundColor: "rgba(2, 6, 23, 0)",
                            backdropFilter: "blur(0px)"
                        }}
                        animate={{
                            backgroundColor: "rgba(2, 6, 23, 0.6)",
                            backdropFilter: "blur(4px)",
                            pointerEvents: "auto"
                        }}
                        exit={{
                            backgroundColor: "rgba(2, 6, 23, 0)",
                            backdropFilter: "blur(0px)",
                            pointerEvents: "none"
                        }}
                        transition={BACKDROP_TRANSITION}
                        onClick={() => !isLoading && onClose()}
                        className="fixed inset-0"
                    />

                    {/* Popup: inclina em perspectiva 3D e entra com spring */}
                    <motion.div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-modal-title"
                        aria-describedby="confirm-modal-description"
                        initial={
                            shouldReduceMotion
                                ? { opacity: 0, filter: "blur(4px)" }
                                : { opacity: 0, filter: "blur(4px)", transform: transforms.closed }
                        }
                        animate={
                            shouldReduceMotion
                                ? { opacity: 1, filter: "blur(0px)", pointerEvents: "auto" }
                                : { opacity: 1, filter: "blur(0px)", transform: transforms.open, pointerEvents: "auto" }
                        }
                        exit={
                            shouldReduceMotion
                                ? { opacity: 0, filter: "blur(4px)", pointerEvents: "none", transition: POPUP_EXIT_TRANSITION }
                                : {
                                      opacity: 0,
                                      filter: "blur(4px)",
                                      transform: transforms.closed,
                                      pointerEvents: "none",
                                      transition: POPUP_EXIT_TRANSITION
                                  }
                        }
                        transition={POPUP_ENTER_TRANSITION}
                        className="relative z-[100000] w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl p-6 sm:p-7 shadow-2xl border border-slate-200/80 dark:border-zinc-800 text-left space-y-5"
                    >
                        <div className="flex items-start gap-3.5">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${variantStyles[display.variant]}`}>
                                <LucideAlertCircle className="h-5 w-5" />
                            </div>
                            <div className="space-y-1 min-w-0 flex-1">
                                <h2 id="confirm-modal-title" className="text-base sm:text-lg font-semibold text-slate-900 dark:text-zinc-100 leading-snug">
                                    {display.title}
                                </h2>
                                <p id="confirm-modal-description" className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    {display.description}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-zinc-800">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isLoading}
                                className="h-10 px-4 rounded-xl border border-slate-200/80 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-xs font-medium transition-colors disabled:opacity-50"
                            >
                                {display.cancelText}
                            </button>
                            <button
                                type="button"
                                disabled={isLoading}
                                onClick={onConfirm}
                                className={`h-10 px-4 rounded-xl text-xs font-medium text-white shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 ${buttonStyles[display.variant]}`}
                            >
                                {isLoading ? (
                                    <>
                                        <LucideLoader2 className="h-4 w-4 animate-spin" />
                                        <span>Processando...</span>
                                    </>
                                ) : (
                                    display.confirmText
                                )}
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
}
