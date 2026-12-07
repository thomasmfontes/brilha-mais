import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import type { ResolvedTheme } from "../../contexts/ThemeContext";
import { cn } from "../../utils/cn";

export interface InteractiveDotGridProps {
    theme?: ResolvedTheme;
    spacing?: number;
    dotRadius?: number;
    interactionRadius?: number;
    repelStrength?: number;
    className?: string;
}

interface GridDot {
    ox: number;
    oy: number;
    x: number;
    y: number;
    phase: number;
}

/**
 * Antigravity-inspired interactive dot matrix canvas.
 * Gently floats and repels dots near the pointer with smooth spring physics
 * and subtle amber proximity highlights, while keeping Light/Dark edges clean.
 */
export function InteractiveDotGrid({
    theme = "light",
    spacing = 24,
    dotRadius = 1.35,
    interactionRadius = 160,
    repelStrength = 18,
    className,
}: InteractiveDotGridProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationFrameId = 0;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let dots: GridDot[] = [];

        const pointer = {
            x: -9999,
            y: -9999,
            targetX: -9999,
            targetY: -9999,
            active: false,
        };

        const isDark = theme === "dark";
        const baseRgb = isDark ? [185, 185, 195] : [120, 120, 132];
        const baseAlpha = isDark ? 0.34 : 0.5;
        const activeRgb = isDark ? [251, 191, 36] : [241, 155, 10];
        const activeAlpha = 0.95;

        const buildGrid = () => {
            const rect = canvas.getBoundingClientRect();
            width = Math.max(1, Math.floor(rect.width));
            height = Math.max(1, Math.floor(rect.height));
            dpr = Math.min(window.devicePixelRatio || 1, 2);

            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            dots = [];
            const cols = Math.ceil(width / spacing) + 1;
            const rows = Math.ceil(height / spacing) + 1;
            const offsetX = ((width - (cols - 1) * spacing) / 2) % spacing;
            const offsetY = ((height - (rows - 1) * spacing) / 2) % spacing;

            for (let c = 0; c < cols; c++) {
                const ox = offsetX + c * spacing;
                for (let r = 0; r < rows; r++) {
                    const oy = offsetY + r * spacing;
                    dots.push({
                        ox,
                        oy,
                        x: ox,
                        y: oy,
                        phase: ox * 0.018 + oy * 0.018,
                    });
                }
            }
        };

        const computeEdgeMask = (x: number, y: number) => {
            const nx = (x - width * 0.5) / (width * 0.48);
            const ny = (y - height * 0.47) / (height * 0.46);
            const r = Math.sqrt(nx * nx + ny * ny);
            if (r >= 1.15) return 0;
            if (r <= 0.48) return 1;
            const t = (r - 0.48) / 0.67;
            return 1 - t * t * (3 - 2 * t);
        };

        const drawFrame = (nowMs: number) => {
            ctx.clearRect(0, 0, width, height);

            if (pointer.active) {
                pointer.x += (pointer.targetX - pointer.x) * 0.16;
                pointer.y += (pointer.targetY - pointer.y) * 0.16;
            } else if (pointer.x > -9000) {
                pointer.x += (pointer.targetX - pointer.x) * 0.12;
                pointer.y += (pointer.targetY - pointer.y) * 0.12;
            }

            const time = nowMs * 0.0014;

            for (let i = 0; i < dots.length; i++) {
                const dot = dots[i];
                const mask = computeEdgeMask(dot.ox, dot.oy);
                if (mask <= 0.02) continue;

                // Subtle antigravity wave drift
                const driftX = shouldReduceMotion ? 0 : Math.cos(time + dot.phase) * 1.1;
                const driftY = shouldReduceMotion ? 0 : Math.sin(time * 1.1 + dot.phase) * 1.1;

                let targetX = dot.ox + driftX;
                let targetY = dot.oy + driftY;
                let proximity = 0;

                if (!shouldReduceMotion && pointer.x > -5000) {
                    const dx = dot.ox - pointer.x;
                    const dy = dot.oy - pointer.y;
                    const distSq = dx * dx + dy * dy;
                    const maxDistSq = interactionRadius * interactionRadius;

                    if (distSq < maxDistSq && distSq > 0.001) {
                        const dist = Math.sqrt(distSq);
                        const falloff = 1 - dist / interactionRadius;
                        const smooth = falloff * falloff;
                        const force = smooth * repelStrength;
                        targetX += (dx / dist) * force;
                        targetY += (dy / dist) * force;
                        proximity = smooth;
                    }
                }

                if (shouldReduceMotion) {
                    dot.x = dot.ox;
                    dot.y = dot.oy;
                } else {
                    dot.x += (targetX - dot.x) * 0.14;
                    dot.y += (targetY - dot.y) * 0.14;
                }

                const r = Math.round(baseRgb[0] + (activeRgb[0] - baseRgb[0]) * proximity);
                const g = Math.round(baseRgb[1] + (activeRgb[1] - baseRgb[1]) * proximity);
                const b = Math.round(baseRgb[2] + (activeRgb[2] - baseRgb[2]) * proximity);
                const alpha = (baseAlpha + (activeAlpha - baseAlpha) * proximity) * mask;
                const radius = dotRadius + proximity * 1.05;

                ctx.beginPath();
                ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
                ctx.fill();
            }
        };

        const tick = (now: number) => {
            if (!document.hidden) {
                drawFrame(now);
            }
            if (!shouldReduceMotion) {
                animationFrameId = window.requestAnimationFrame(tick);
            }
        };

        const handlePointerMove = (e: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            pointer.targetX = e.clientX - rect.left;
            pointer.targetY = e.clientY - rect.top;
            if (!pointer.active) {
                pointer.x = pointer.targetX;
                pointer.y = pointer.targetY;
                pointer.active = true;
            }
        };

        const handlePointerLeave = () => {
            pointer.active = false;
            pointer.targetX = -9999;
            pointer.targetY = -9999;
        };

        const handleResize = () => {
            buildGrid();
            if (shouldReduceMotion) {
                drawFrame(performance.now());
            }
        };

        buildGrid();

        if (shouldReduceMotion) {
            drawFrame(performance.now());
        } else {
            window.addEventListener("pointermove", handlePointerMove, { passive: true });
            document.addEventListener("mouseleave", handlePointerLeave);
            window.addEventListener("blur", handlePointerLeave);
            animationFrameId = window.requestAnimationFrame(tick);
        }

        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("resize", handleResize);
            window.removeEventListener("pointermove", handlePointerMove);
            document.removeEventListener("mouseleave", handlePointerLeave);
            window.removeEventListener("blur", handlePointerLeave);
            if (animationFrameId) {
                window.cancelAnimationFrame(animationFrameId);
            }
        };
    }, [theme, spacing, dotRadius, interactionRadius, repelStrength, shouldReduceMotion]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
        />
    );
}
