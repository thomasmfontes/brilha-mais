import React from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { LucidePin } from "lucide-react";

export interface PinnedListProps<T> {
    items: T[];
    getId: (item: T) => string;
    pinnedIds: string[];
    onTogglePin: (id: string) => void;
    renderItem: (
        item: T,
        isPinned: boolean,
        togglePin: () => void
    ) => React.ReactNode;
    pinnedTitle?: string;
    unpinnedTitle?: string;
    gridClassName?: string;
    trailingNode?: React.ReactNode;
    layoutGroupId?: string;
}

/**
 * Animated two-section list (Pinned / Others) where items glide smoothly
 * between groups using Framer Motion shared layout animations.
 */
export function PinnedList<T>({
    items,
    getId,
    pinnedIds,
    onTogglePin,
    renderItem,
    pinnedTitle = "Fixados",
    unpinnedTitle = "Todos os cursos",
    gridClassName = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6",
    trailingNode,
    layoutGroupId = "pinned-list",
}: PinnedListProps<T>) {
    const shouldReduceMotion = useReducedMotion();
    const pinnedSet = new Set(pinnedIds);

    const pinnedItems = items.filter((item) => pinnedSet.has(getId(item)));
    const unpinnedItems = items.filter((item) => !pinnedSet.has(getId(item)));

    const layoutTransition = shouldReduceMotion
        ? { duration: 0 }
        : { type: "spring" as const, stiffness: 360, damping: 32 };

    return (
        <LayoutGroup id={layoutGroupId}>
            <div className="space-y-8">
                {pinnedItems.length > 0 && (
                    <section className="space-y-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                            <LucidePin className="w-3.5 h-3.5 fill-amber-500 text-amber-600 dark:text-amber-400" />
                            <span>{pinnedTitle}</span>
                            <span className="text-[11px] font-medium text-amber-600/80 dark:text-amber-400/80">
                                ({pinnedItems.length})
                            </span>
                        </div>
                        <div className={gridClassName}>
                            {pinnedItems.map((item) => {
                                const id = getId(item);
                                return (
                                    <motion.div
                                        key={id}
                                        layout={!shouldReduceMotion}
                                        transition={layoutTransition}
                                        className="h-full"
                                    >
                                        {renderItem(item, true, () =>
                                            onTogglePin(id)
                                        )}
                                    </motion.div>
                                );
                            })}
                        </div>
                    </section>
                )}

                <section className="space-y-3.5">
                    {pinnedItems.length > 0 && (
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                            <span>{unpinnedTitle}</span>
                        </div>
                    )}
                    <div className={gridClassName}>
                        {unpinnedItems.map((item) => {
                            const id = getId(item);
                            return (
                                <motion.div
                                    key={id}
                                    layout={!shouldReduceMotion}
                                    transition={layoutTransition}
                                    className="h-full"
                                >
                                    {renderItem(item, false, () =>
                                        onTogglePin(id)
                                    )}
                                </motion.div>
                            );
                        })}
                        {trailingNode}
                    </div>
                </section>
            </div>
        </LayoutGroup>
    );
}
