import { useEffect, useState } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Navbar } from "../components/Navbar";
import { Link } from "react-router-dom";
import api from "../utils/api";
import logo from "../assets/logo.png";
import { ShimmerText, Shine, MorphingText } from "../components/motion";
import { useTheme } from "../contexts/ThemeContext";

interface FeaturedForm {
    id: string;
    slug: string;
    title: string;
}

export default function LandingPage() {
    const [featuredForm, setFeaturedForm] = useState<FeaturedForm | null>(null);
    const shouldReduceMotion = useReducedMotion();
    const { resolvedTheme } = useTheme();

    useEffect(() => {
        let cancelled = false;
        api.get("/forms/public/featured")
            .then((res) => {
                if (
                    !cancelled &&
                    Array.isArray(res.data) &&
                    res.data.length > 0
                ) {
                    setFeaturedForm(res.data[0]);
                }
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    const enterInitial = shouldReduceMotion ? false : { opacity: 0, y: 12 };
    const enterAnimate = { opacity: 1, y: 0 };

    return (
        <div className="relative min-h-[100dvh] bg-[#FAFAF9] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col justify-between overflow-hidden selection:bg-amber-100 selection:text-amber-900 dark:selection:bg-amber-500/30 dark:selection:text-amber-200">
            {/* Subtle Atmospheric Background */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
            >
                {/* Radial-masked dot grid */}
                <div
                    className="absolute inset-0 opacity-45 dark:opacity-15"
                    style={{
                        backgroundImage:
                            "radial-gradient(#d4d4d8 1px, transparent 1px)",
                        backgroundSize: "24px 24px",
                        WebkitMaskImage:
                            "radial-gradient(ellipse 75% 58% at 50% 44%, #000 25%, transparent 80%)",
                        maskImage:
                            "radial-gradient(ellipse 75% 58% at 50% 44%, #000 25%, transparent 80%)",
                    }}
                />
                {/* Primary ambient amber glow behind hero */}
                <div className="absolute top-[22%] left-1/2 -translate-x-1/2 w-[560px] h-[340px] rounded-full bg-[#F19B0A]/12 blur-3xl" />
                {/* Secondary warm halo */}
                <div className="absolute bottom-[14%] left-1/2 -translate-x-1/2 w-[360px] h-[200px] rounded-full bg-amber-300/10 blur-3xl" />
            </div>

            <Navbar />

            {/* Clean Splash Hero Section */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 pt-24 pb-12 sm:pt-28 sm:pb-16">
                <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
                    {/* Status Pill */}
                    <motion.div
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50/90 dark:bg-amber-500/10 backdrop-blur-xs border border-amber-200/80 dark:border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs font-medium mb-7 shadow-[0_2px_10px_-4px_rgba(241,155,10,0.28)]"
                    >
                        <span className="relative flex h-2 w-2">
                            {!shouldReduceMotion && (
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F19B0A] opacity-60" />
                            )}
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F19B0A]" />
                        </span>
                        <ShimmerText
                            baseColor={resolvedTheme === "dark" ? "#fcd34d" : "#78350f"}
                            shimmerColor={resolvedTheme === "dark" ? "#fffbeb" : "#f59e0b"}
                        >
                            Plataforma aberta ao público
                        </ShimmerText>
                    </motion.div>

                    {/* Headline */}
                    <motion.h1
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{
                            duration: 0.5,
                            delay: shouldReduceMotion ? 0 : 0.06,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-[-0.03em] text-zinc-950 dark:text-zinc-50 leading-[1.08] max-w-3xl"
                    >
                        Sua jornada para <br className="hidden sm:inline" />
                        <MorphingText
                            text={[
                                "o próximo nível.",
                                "novas conquistas.",
                                "brilhar mais.",
                            ]}
                            loop
                            holdDelay={2800}
                            className="text-[#F19B0A]"
                        />
                    </motion.h1>

                    {/* Subtitle Description */}
                    <motion.p
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{
                            duration: 0.5,
                            delay: shouldReduceMotion ? 0 : 0.12,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="text-base sm:text-lg md:text-xl text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed mt-6 mb-9 font-normal"
                    >
                        Ilumine o seu futuro com conhecimento de ponta.
                        Videoaulas exclusivas para você se desenvolver e brilhar
                        em qualquer área.
                    </motion.p>

                    {/* Action Buttons */}
                    <motion.div
                        initial={enterInitial}
                        animate={enterAnimate}
                        transition={{
                            duration: 0.5,
                            delay: shouldReduceMotion ? 0 : 0.18,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                        className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto"
                    >
                        <Shine className="w-full sm:w-auto rounded-xl shadow-[0_12px_28px_-8px_rgba(241,155,10,0.5)]">
                            <Link
                                id="btn-hero-cta"
                                to="/login"
                                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl text-sm sm:text-base font-semibold text-white bg-gradient-to-b from-[#F5A623] to-[#E58E05] hover:from-[#F19B0A] hover:to-[#D68204] ring-1 ring-inset ring-white/25 active:scale-[0.98] transition-all"
                            >
                                <span>Começar agora</span>
                                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </Link>
                        </Shine>

                        {featuredForm && (
                            <Link
                                to={`/inscricao/${featuredForm.slug}`}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xs border border-zinc-200/90 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-900 active:scale-[0.98] transition-all shadow-2xs"
                            >
                                <ClipboardList className="w-4 h-4 text-[#F19B0A]" />
                                <span>Inscreva-se na Turma</span>
                            </Link>
                        )}
                    </motion.div>
                </div>
            </main>

            {/* Seamless Minimalist Footer */}
            <footer className="relative z-10 w-full border-t border-zinc-200/70 dark:border-zinc-800/70 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-5 px-6 sm:px-8 mt-auto">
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
                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                        <div className="flex items-center gap-3">
                            <Link
                                to="/termos"
                                className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                            >
                                Termos de Uso
                            </Link>
                            <span className="text-zinc-300 dark:text-zinc-700">·</span>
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
