import { Link } from "react-router-dom";
import { ThemeTogglerButton } from "./motion";
import logo from "../assets/logo.png";

export function Navbar() {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-[#FAFAF9]/80 dark:bg-zinc-950/80 backdrop-blur-md transform-gpu border-b border-zinc-200/70 dark:border-zinc-800/70 h-20 flex items-center transition-colors">
            <div className="max-w-6xl mx-auto px-6 lg:px-8 w-full flex justify-between items-center">
                {/* Brand Logo */}
                <Link to="/" aria-label="Brilha Mais - Página Inicial" className="flex items-center gap-3 focus:outline-none">
                    <img
                        src={logo}
                        alt="Brilha Mais"
                        className="h-11 sm:h-12 w-auto object-contain transition-opacity hover:opacity-90 drop-shadow-[0_1px_1px_rgba(120,53,15,0.22)]"
                    />
                </Link>

                {/* Theme Switcher */}
                <div className="flex items-center">
                    <ThemeTogglerButton variant="outline" size="default" />
                </div>
            </div>
        </header>
    );
}
