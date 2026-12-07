import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export function Navbar() {
    return (
        <header className="fixed top-0 left-0 right-0 z-50 bg-[#FAFAF9]/80 backdrop-blur-md border-b border-zinc-200/70 h-20 flex items-center transition-all">
            <div className="max-w-6xl mx-auto px-6 lg:px-8 w-full flex justify-between items-center">
                {/* Brand Logo */}
                <Link to="/" aria-label="Brilha Mais - Página Inicial" className="flex items-center gap-3 focus:outline-none">
                    <img
                        src={logo}
                        alt="Brilha Mais"
                        className="h-11 sm:h-12 w-auto object-contain transition-opacity hover:opacity-90 drop-shadow-[0_1px_1px_rgba(120,53,15,0.22)]"
                    />
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden md:flex items-center gap-6">
                    <Link
                        to="/login"
                        className="text-sm font-medium text-zinc-600 hover:text-zinc-950 transition-colors px-2 py-1"
                    >
                        Entrar
                    </Link>
                    <Link
                        to="/login"
                        className="inline-flex items-center justify-center px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl text-sm font-semibold text-white bg-[#F19B0A] hover:bg-[#D98B08] active:scale-[0.98] transition-all shadow-xs"
                    >
                        Começar agora
                    </Link>
                </div>

                {/* Mobile Direct Action */}
                <div className="flex items-center md:hidden">
                    <Link
                        to="/login"
                        className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold text-zinc-800 bg-white border border-zinc-200/90 hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98] transition-all shadow-2xs"
                    >
                        Entrar
                    </Link>
                </div>
            </div>
        </header>
    );
}
