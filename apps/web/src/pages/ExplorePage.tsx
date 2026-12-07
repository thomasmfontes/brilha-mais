import { LucideSearch } from "lucide-react";
import { getIconComponent } from "../utils/icons";
import { CourseCard } from "../components/CourseCard";
import { useCourseStore } from "../store/courseStore";
import api from "../utils/api";
import Skeleton from "../components/Skeleton";
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

export default function ExplorePage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [categories, setCategories] = useState<any[]>([]);
    const [isLoadingCategories, setIsLoadingCategories] = useState(true);
    const [search, setSearch] = useState("");
    const selectedCategory = searchParams.get("category");
    const { courses, fetchCourses, isLoading } = useCourseStore();

    const handleSelectCategory = (categoryId: string | null) => {
        const next = new URLSearchParams(searchParams);
        if (categoryId) {
            next.set("category", categoryId);
        } else {
            next.delete("category");
        }
        setSearchParams(next, { replace: true });
    };

    useEffect(() => {
        const loadData = async () => {
            fetchCourses(useCourseStore.getState().courses.length > 0);
            try {
                const { data } = await api.get('/categories');
                setCategories(data);
            } catch (error) {
                console.error("Error fetching categories:", error);
            } finally {
                setIsLoadingCategories(false);
            }
        };
        loadData();
    }, []);

    const filteredCourses = courses.filter(course => {
        const matchesSearch = course.title.toLowerCase().includes(search.toLowerCase()) ||
            course.instructor?.toLowerCase?.().includes(search.toLowerCase());
        const matchesCategory = !selectedCategory || course.categoryId === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    return (
        <div className="space-y-8 w-full pb-10">
            {/* Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Explorar conteúdo</h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Encontre seu próximo curso e expanda seus conhecimentos.</p>
            </div>

            {/* Search and Filters */}
            <div className="space-y-4">
                {/* Search Bar */}
                <div className="relative flex-1 group max-w-2xl">
                    <LucideSearch className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 group-focus-within:text-[#F19B0A] transition-colors" />
                    <input
                        type="text"
                        placeholder="Buscar cursos por título ou instrutor..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl pl-11 pr-4 py-3 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-[#F19B0A] focus:ring-2 focus:ring-[#F19B0A]/10 outline-none transition-colors shadow-xs"
                    />
                </div>

                {/* Category Chips - Scrollable on Mobile */}
                <div className="flex overflow-x-auto no-scrollbar gap-2 py-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap scroll-smooth items-center">
                    <button
                        onClick={() => handleSelectCategory(null)}
                        className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all border whitespace-nowrap active:scale-[0.98] ${
                            !selectedCategory
                                ? "bg-[#F19B0A] text-white border-[#F19B0A] shadow-xs"
                                : "bg-white text-zinc-600 border-zinc-200/80 hover:border-zinc-300 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-50"
                        }`}
                    >
                        Todos
                    </button>
                    {categories.length === 0 && isLoadingCategories ? (
                        [...Array(4)].map((_, i) => (
                            <div key={i} className="h-9 w-24 bg-zinc-100 dark:bg-zinc-800 rounded-xl animate-pulse" />
                        ))
                    ) : (
                        categories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => handleSelectCategory(cat.id)}
                                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all border flex items-center gap-2 whitespace-nowrap active:scale-[0.98] ${
                                    selectedCategory === cat.id
                                        ? "bg-[#F19B0A] text-white border-[#F19B0A] shadow-xs"
                                        : "bg-white text-zinc-600 border-zinc-200/80 hover:border-zinc-300 hover:text-zinc-900 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:text-zinc-50"
                                }`}
                            >
                                {cat.icon && (
                                    <div className={selectedCategory === cat.id ? "text-white" : "text-zinc-500 dark:text-zinc-400"}>
                                        {getIconComponent(cat.icon, "h-3.5 w-3.5")}
                                    </div>
                                )}
                                <span>{cat.name}</span>
                            </button>
                        ))
                    )}
                </div>
            </div>

            {/* Courses Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {isLoading && courses.length === 0 ? (
                    [...Array(8)].map((_, i) => (
                        <div key={i} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden flex flex-col">
                            <div
                                aria-hidden="true"
                                className="aspect-video w-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800"
                            >
                                <div className="absolute inset-0 scale-110 blur-lg bg-gradient-to-br from-amber-400/30 via-zinc-300/70 to-zinc-400/50 dark:from-amber-500/20 dark:via-zinc-700 dark:to-zinc-900 animate-pulse" />
                            </div>
                            <div className="p-4 sm:p-5 space-y-2">
                                <Skeleton className="h-4 w-3/4" variant="rectangle" />
                                <Skeleton className="h-3 w-1/2" variant="rectangle" />
                            </div>
                        </div>
                    ))
                ) : filteredCourses.length > 0 ? (
                    filteredCourses.map(course => (
                        <CourseCard key={course.id} {...course} hideProgress={true} />
                    ))
                ) : (
                    <div className="col-span-full py-16 text-center space-y-3">
                        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500">
                            <LucideSearch className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-zinc-900 dark:text-zinc-100 font-semibold text-sm">Nenhum curso encontrado</p>
                            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">Tente ajustar seus termos de busca ou selecionar outra categoria.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
