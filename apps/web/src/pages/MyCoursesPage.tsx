import React, { useEffect } from "react";
import { LucideBookOpen, LucidePin, LucidePlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useCourseStore } from "../store/courseStore";
import { CourseCard } from "../components/CourseCard";
import { PinnedList } from "../components/motion";
import Skeleton from "../components/Skeleton";
import toast from "../utils/toast";

export default function MyCoursesPage() {
    const myCourses = useCourseStore(state => state.myCourses);
    const isLoading = useCourseStore(state => state.isMyCoursesLoading);
    const fetchMyCourses = useCourseStore(state => state.fetchMyCourses);
    const togglePinCourse = useCourseStore(state => state.togglePinCourse);

    const pinnedIds = myCourses
        .filter((c) => c.isPinned)
        .sort((a, b) => {
            const tA = a.pinnedAt ? new Date(a.pinnedAt).getTime() : 0;
            const tB = b.pinnedAt ? new Date(b.pinnedAt).getTime() : 0;
            return tB - tA;
        })
        .map((c) => c.id);

    const togglePin = async (courseId: string) => {
        try {
            await togglePinCourse(courseId);
        } catch {
            toast.error("Não foi possível atualizar o curso fixado.");
        }
    };

    useEffect(() => {
        fetchMyCourses(useCourseStore.getState().myCourses.length > 0);
    }, [fetchMyCourses]);

    const enrolledCourses = myCourses;

    return (
        <div className="space-y-8 w-full pb-10">
            {/* Header with Clean Stat Badge */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Meus cursos</h1>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Acompanhe seu progresso e continue seus estudos.</p>
                </div>

                {/* Refined Stat Pill */}
                <div className="inline-flex items-center gap-3 self-start sm:self-auto bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 px-4 py-2.5 rounded-2xl shadow-2xs">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/60 dark:bg-amber-500/10 dark:border-amber-500/20 flex items-center justify-center text-[#F19B0A] dark:text-amber-400">
                        <LucideBookOpen className="w-4 h-4" />
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-base font-bold text-zinc-900 dark:text-zinc-100">{enrolledCourses.length}</span>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">
                            {enrolledCourses.length === 1 ? 'curso em andamento' : 'cursos em andamento'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Courses Grid */}
            {isLoading && myCourses.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden flex flex-col">
                            <div
                                aria-hidden="true"
                                className="aspect-video w-full overflow-hidden relative bg-zinc-200 dark:bg-zinc-800"
                            >
                                <div className="absolute inset-0 scale-110 blur-lg bg-gradient-to-br from-amber-400/30 via-zinc-300/70 to-zinc-400/50 dark:from-amber-500/20 dark:via-zinc-700 dark:to-zinc-900 animate-pulse" />
                            </div>
                            <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                                <div className="space-y-1.5">
                                    <Skeleton className="h-4 w-3/4" variant="rectangle" />
                                    <Skeleton className="h-3 w-1/2" variant="rectangle" />
                                </div>
                                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                                    <div className="flex justify-between">
                                        <Skeleton className="h-2.5 w-16" variant="rectangle" />
                                        <Skeleton className="h-2.5 w-8" variant="rectangle" />
                                    </div>
                                    <Skeleton className="h-1.5 w-full" variant="rectangle" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <PinnedList
                    items={enrolledCourses}
                    getId={(course) => course.id}
                    pinnedIds={pinnedIds}
                    onTogglePin={togglePin}
                    pinnedTitle="Cursos fixados"
                    unpinnedTitle="Outros cursos"
                    renderItem={(course, isPinned, handleTogglePin) => (
                        <div className="relative h-full group/pin">
                            <CourseCard
                                {...course}
                                progress={course.progress}
                                isEnrolled={true}
                            />
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleTogglePin();
                                }}
                                title={isPinned ? "Desafixar curso" : "Fixar curso no topo"}
                                aria-label={isPinned ? "Desafixar curso" : "Fixar curso no topo"}
                                className={`absolute top-3 right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition-all cursor-pointer shadow-2xs ${
                                    isPinned
                                        ? "bg-amber-500 text-white border-amber-400 opacity-100"
                                        : "bg-white/90 text-zinc-600 border-zinc-200/70 opacity-100 sm:opacity-0 sm:group-hover/pin:opacity-100 hover:text-amber-600 hover:bg-white dark:bg-zinc-900/90 dark:text-zinc-300 dark:border-zinc-700/70 dark:hover:bg-zinc-800 dark:hover:text-amber-400"
                                }`}
                            >
                                <LucidePin className={`w-3.5 h-3.5 ${isPinned ? "fill-current" : ""}`} />
                            </button>
                        </div>
                    )}
                    trailingNode={
                        <Link to="/explore" className="group block h-full">
                            <div className="h-full min-h-[280px] border-2 border-dashed border-zinc-200/80 dark:border-zinc-800 hover:border-amber-400 dark:hover:border-amber-500/50 hover:bg-amber-50/20 dark:hover:bg-amber-500/5 rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 group">
                                <div className="w-12 h-12 rounded-xl bg-zinc-50 border border-zinc-200/60 dark:bg-zinc-800/80 dark:border-zinc-700/60 group-hover:bg-amber-50 dark:group-hover:bg-amber-500/10 group-hover:border-amber-200/80 dark:group-hover:border-amber-500/20 flex items-center justify-center text-zinc-400 dark:text-zinc-500 group-hover:text-[#F19B0A] dark:group-hover:text-amber-400 transition-colors shadow-2xs">
                                    <LucidePlus className="w-5 h-5 transition-transform duration-200 group-hover:scale-110" />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-zinc-950 dark:group-hover:text-zinc-50 transition-colors">
                                        Explorar novos cursos
                                    </h4>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 max-w-[180px]">
                                        Descubra outros conteúdos para continuar evoluindo
                                    </p>
                                </div>
                            </div>
                        </Link>
                    }
                />
            )}
        </div>
    );
}
