import { ArrowLeft, Home, LayoutDashboard } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { Navbar } from "../components/Navbar";
import { InteractiveDotGrid, Shine, Slingshot } from "../components/motion";
import { useTheme } from "../contexts/ThemeContext";
import logo from "../assets/logo.png";

export default function NotFoundPage() {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const { resolvedTheme } = useTheme();

    const isAuthenticated =
        typeof window !== "undefined" &&
        Boolean(localStorage.getItem("auth_token"));

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate("/");
        }
    };

    const enterInitial = shouldReduceMotion ? false : { opacity: 0, y: 12 };
    const enterAnimate = { opacity: 1, y: 0 };

    return (
        <div className="relative min-h-[100dvh] bg-[#FAFAF9] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col justify-between overflow-hidden selection:bg-amber-100 selection:text-amber-900 dark:selection:bg-amber-500/30 dark:selection:text-amber-200">
            {/* Interactive Antigravity-style Dot Matrix Background */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                <InteractiveDotGrid theme={resolvedTheme} />
            </div>

            <Navbar />

            <main className="bench-card-stage relative z-10 flex-1 flex flex-col items-center justify-center px-6 mt-20 py-6 sm:py-8">
                <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center">
                    {/* 4 [Slingshot] 4 Composition */}
                    <div className="relative flex items-center justify-center w-[360px] max-w-full h-[156px] sm:h-[220px]">
                        <span
                            aria-hidden="true"
                            className="pointer-events-none select-none absolute top-1/2 translate-y-[calc(-50%-3px)] right-[calc(50%+46px)] text-[84px] sm:text-[98px] font-bold leading-none tracking-tighter text-zinc-900/90 dark:text-zinc-100/90 z-0"
                        >
                            4
                        </span>

                        <div className="relative z-10">
                            <Slingshot />
                        </div>

                        <span
                            aria-hidden="true"
                            className="pointer-events-none select-none absolute top-1/2 translate-y-[calc(-50%-3px)] left-[calc(50%+40px)] text-[84px] sm:text-[98px] font-bold leading-none tracking-tighter text-zinc-900/90 dark:text-zinc-100/90 z-0"
                        >
                            4
                        </span>
                    </div>

                    <p className="relative z-20 text-[11px] font-medium text-zinc-400 dark:text-zinc-500 mt-1 mb-4 sm:mt-2 sm:mb-5 select-none">
                        Puxe o zero e solte
                    </p>

                    {/* Copy */}
                    <motion.div
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{
                            duration: 0.45,
                            delay: shouldReduceMotion ? 0 : 0.06,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="space-y-2.5"
                    >
                        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-zinc-950 dark:text-zinc-50">
                            Essa página saiu de rota.
                        </h1>

                        <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
                            O endereço que você tentou acessar não existe ou foi
                            movido.
                        </p>
                    </motion.div>

                    {/* Actions */}
                    <motion.div
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{
                            duration: 0.45,
                            delay: shouldReduceMotion ? 0 : 0.12,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="mt-6 sm:mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 w-full max-w-xs sm:max-w-none sm:w-auto"
                    >
                        <Shine className="w-full sm:w-auto rounded-xl shadow-[0_12px_28px_-8px_rgba(241,155,10,0.5)]">
                            <Link
                                to={isAuthenticated ? "/dashboard" : "/"}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-b from-[#F5A623] to-[#E58E05] hover:from-[#F19B0A] hover:to-[#D68204] ring-1 ring-inset ring-white/25 active:scale-[0.98] transition-all"
                            >
                                {isAuthenticated ? (
                                    <>
                                        <LayoutDashboard className="w-4 h-4" />
                                        <span>Ir para o painel</span>
                                    </>
                                ) : (
                                    <>
                                        <Home className="w-4 h-4" />
                                        <span>Voltar ao início</span>
                                    </>
                                )}
                            </Link>
                        </Shine>

                        <button
                            type="button"
                            onClick={handleBack}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-zinc-900 dark:text-zinc-100 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xs border border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900 active:scale-[0.98] transition-all shadow-2xs cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Página anterior</span>
                        </button>
                    </motion.div>
                </div>
            </main>

            {/* Seamless Minimalist Footer */}
            <footer className="relative z-10 w-full border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm transform-gpu pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-5 px-6 sm:px-8 mt-auto transition-colors">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-4">
                    <Link
                        to="/"
                        aria-label="Brilha Mais"
                        className="hidden sm:flex items-center gap-2 focus:outline-none"
                    >
                        <img
                            src={logo}
                            alt="Brilha Mais"
                            className="h-6 w-auto hover:opacity-85 transition-opacity drop-shadow-[0_1px_1px_rgba(120,53,15,0.22)]"
                        />
                    </Link>

                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 sm:gap-5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>&copy; 2026 Brilha Mais</span>
                        <span className="text-zinc-300 dark:text-zinc-700">
                            ·
                        </span>
                        <div className="flex items-center gap-3">
                            <Link
                                to="/termos"
                                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                            >
                                Termos de Uso
                            </Link>
                            <span className="text-zinc-300 dark:text-zinc-700">
                                ·
                            </span>
                            <Link
                                to="/privacidade"
                                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                            >
                                Privacidade
                            </Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
