import { useEffect, useRef, useState } from "react";
import { LucideCheck, LucideCopy, LucideDownload, LucideTerminal } from "lucide-react";
import antigravityIcon from "../assets/antigravity-icon.svg";
import { buildAntigravityDeepLink, extractLeadingSlashCommands } from "../utils/promptParser";

interface PromptCardProps {
    prompt: string;
}

type LaunchState = "idle" | "launching" | "fallback";

export default function PromptCard({ prompt }: PromptCardProps) {
    const [copied, setCopied] = useState(false);
    const [launchState, setLaunchState] = useState<LaunchState>("idle");
    const [isMobile, setIsMobile] = useState(false);

    const copyTimerRef = useRef<number | null>(null);
    const launchCleanupRef = useRef<(() => void) | null>(null);

    useEffect(() => {
        if (typeof navigator !== "undefined") {
            setIsMobile(/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
        }
        return () => {
            if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
            launchCleanupRef.current?.();
        };
    }, []);

    const { commands, rest } = extractLeadingSlashCommands(prompt);
    const deepLinkHref = buildAntigravityDeepLink(prompt, isMobile);

    const handleCopy = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(prompt.trim());
            }
            setCopied(true);
            if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
            copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
        } catch {
            // Clipboard permission denied or unavailable
        }
    };

    const handleLaunchClick = () => {
        if (isMobile) return;

        launchCleanupRef.current?.();
        setLaunchState("launching");

        let finished = false;
        const cleanup = () => {
            if (finished) return;
            finished = true;
            window.clearTimeout(timer);
            window.removeEventListener("blur", onAppOpened);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };

        const onAppOpened = () => {
            cleanup();
            setLaunchState("idle");
        };

        const onVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                onAppOpened();
            }
        };

        const timer = window.setTimeout(() => {
            cleanup();
            setLaunchState("fallback");
        }, 2500);

        window.addEventListener("blur", onAppOpened);
        document.addEventListener("visibilitychange", onVisibilityChange);
        launchCleanupRef.current = cleanup;
    };

    return (
        <div className="my-4 rounded-xl border border-slate-200/90 bg-slate-950 text-slate-100 shadow-xs overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <LucideTerminal className="h-3.5 w-3.5 text-amber-400" />
                    <span>Prompt para testar no Antigravity 2.0</span>
                </div>
            </div>

            {/* Prompt body */}
            <div className="px-4 py-3.5 font-mono text-xs sm:text-sm leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
                {commands.length > 0 ? (
                    <>
                        {commands.map((cmd) => (
                            <span
                                key={cmd}
                                className="inline-block rounded bg-amber-500/20 text-amber-300 px-1.5 py-0.5 font-semibold mr-1.5"
                            >
                                {cmd}
                            </span>
                        ))}
                        <span>{rest}</span>
                    </>
                ) : (
                    <span>{rest}</span>
                )}
            </div>

            {/* Footer actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-900/60 border-t border-slate-800/80">
                <div className="text-[11px] text-slate-400">
                    {launchState === "fallback" ? (
                        <span className="flex items-center gap-1.5 text-amber-300">
                            <span>Não abriu?</span>
                            <a
                                href="https://antigravity.google/download"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 underline hover:text-amber-200 font-medium"
                            >
                                <LucideDownload className="h-3 w-3" />
                                Baixar Antigravity
                            </a>
                        </span>
                    ) : commands.length > 0 ? (
                        <span>
                            No app, clique em{" "}
                            {commands.map((cmd, idx) => (
                                <span key={cmd}>
                                    {idx > 0 && (idx === commands.length - 1 ? " e em " : ", ")}
                                    <code className="rounded bg-slate-800 px-1 py-0.5 font-mono text-amber-300">
                                        {cmd}
                                    </code>
                                </span>
                            ))}{" "}
                            e pressione{" "}
                            <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-slate-200">
                                Enter
                            </kbd>{" "}
                            {commands.length > 1
                                ? "em cada um para ativar os comandos"
                                : "para ativar o comando"}
                        </span>
                    ) : (
                        <span>Clique para abrir o app com o prompt preenchido</span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors"
                    >
                        {copied ? (
                            <>
                                <LucideCheck className="h-3.5 w-3.5 text-emerald-400" />
                                <span>Copiado!</span>
                            </>
                        ) : (
                            <>
                                <LucideCopy className="h-3.5 w-3.5" />
                                <span>Copiar</span>
                            </>
                        )}
                    </button>

                    <a
                        href={deepLinkHref}
                        target={isMobile ? "_blank" : undefined}
                        rel={isMobile ? "noopener noreferrer" : undefined}
                        onClick={handleLaunchClick}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-950 text-xs font-semibold shadow-2xs transition-colors"
                    >
                        <img
                            src={antigravityIcon}
                            alt=""
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                        />
                        <span>
                            {launchState === "launching"
                                ? "Abrindo..."
                                : "Testar no Antigravity"}
                        </span>
                    </a>
                </div>
            </div>
        </div>
    );
}
