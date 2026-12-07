import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LucideCamera, LucideX } from "lucide-react";
import BlurImage from "./BlurImage";

export interface AvatarPreviewData {
    id: string;
    url: string;
    name: string;
    originRect?: {
        left: number;
        top: number;
        width: number;
        height: number;
    };
}

interface AvatarLightboxModalProps {
    previewAvatar: AvatarPreviewData | null;
    onClose: () => void;
    onChangePhoto?: (userId: string) => void;
}

export function AvatarLightboxModal({
    previewAvatar,
    onClose,
    onChangePhoto,
}: AvatarLightboxModalProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!previewAvatar) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [previewAvatar, onClose]);

    if (!mounted) return null;

    const vw = typeof window !== "undefined" ? window.innerWidth : 1024;
    const vh = typeof window !== "undefined" ? window.innerHeight : 768;
    const targetSize = Math.min(448, vw - 32, vh - 48);
    const origin = previewAvatar?.originRect;
    const initialX = origin ? origin.left + origin.width / 2 - vw / 2 : 0;
    const initialY = origin ? origin.top + origin.height / 2 - vh / 2 : 0;
    const initialScale = origin && targetSize > 0 ? origin.width / targetSize : 0.92;

    return createPortal(
        <AnimatePresence>
            {previewAvatar && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-950/65 dark:bg-black/80 will-change-[opacity]"
                    />

                    {/* Expanding / Collapsing Avatar Card */}
                    <motion.div
                        initial={{
                            x: initialX,
                            y: initialY,
                            scale: initialScale,
                            borderRadius: origin ? "9999px" : "16px",
                            opacity: origin ? 1 : 0,
                        }}
                        animate={{
                            x: 0,
                            y: 0,
                            scale: 1,
                            borderRadius: "16px",
                            opacity: 1,
                        }}
                        exit={{
                            x: initialX,
                            y: initialY,
                            scale: initialScale,
                            borderRadius: origin ? "9999px" : "16px",
                            opacity: origin ? 0.95 : 0,
                        }}
                        transition={{
                            type: "spring",
                            stiffness: 360,
                            damping: 32,
                            mass: 0.85,
                        }}
                        style={{ width: targetSize, height: targetSize }}
                        className="relative z-[100000] bg-zinc-950 overflow-hidden shadow-2xl border border-zinc-200/80 dark:border-zinc-800 will-change-transform"
                    >
                        {previewAvatar.url ? (
                            <BlurImage
                                src={previewAvatar.url}
                                alt={previewAvatar.name}
                                className="w-full h-full object-cover select-none"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-zinc-900 text-zinc-400 font-semibold text-6xl select-none">
                                {previewAvatar.name.charAt(0) || "?"}
                            </div>
                        )}

                        {/* Scrim + Controls fade in after expansion starts, fade out immediately on close */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{
                                opacity: 1,
                                transition: { delay: 0.12, duration: 0.2 },
                            }}
                            exit={{
                                opacity: 0,
                                transition: { duration: 0.1 },
                            }}
                            className="absolute inset-0 pointer-events-none"
                        >
                            {/* Clean Scrim Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />

                            {/* Close Button Top Right */}
                            <button
                                type="button"
                                onClick={onClose}
                                className="pointer-events-auto absolute top-4 right-4 h-9 w-9 rounded-xl bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer border border-white/10"
                                title="Fechar"
                            >
                                <LucideX className="h-4 w-4" />
                            </button>

                            {/* Bottom Identity & Action Bar */}
                            <div className="pointer-events-auto absolute bottom-0 left-0 w-full p-5 sm:p-6 flex items-end justify-between gap-4">
                                <div className="min-w-0">
                                    <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight truncate leading-tight">
                                        {previewAvatar.name}
                                    </h3>
                                    <div className="flex items-center gap-1.5 mt-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#F19B0A]" />
                                        <p className="text-xs text-white/70 font-medium">Foto de perfil</p>
                                    </div>
                                </div>

                                {onChangePhoto && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChangePhoto(previewAvatar.id);
                                            onClose();
                                        }}
                                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F19B0A] hover:bg-[#D98B08] active:scale-[0.98] text-white rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-2xs shrink-0 cursor-pointer"
                                    >
                                        <LucideCamera className="h-4 w-4" />
                                        <span>Trocar foto</span>
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body,
    );
}
