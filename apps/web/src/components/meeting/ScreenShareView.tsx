'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Participant, Track } from 'livekit-client';
import { VideoTrack } from '@livekit/components-react';
import { Maximize, Minimize, Monitor, ZoomIn, ZoomOut, RotateCcw, RotateCw } from 'lucide-react';

interface ScreenShareViewProps {
  participant: Participant;
}

export const ScreenShareView: React.FC<ScreenShareViewProps> = ({ participant }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const screenPublication = participant.getTrackPublication(Track.Source.ScreenShare);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRotated, setIsRotated] = useState(false);
  const [boxSize, setBoxSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setBoxSize({ w: el.clientWidth, h: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Zoom & Pan state
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  const isInteractingRef = useRef(false);
  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const initialPinchDistRef = useRef(0);
  const initialScaleRef = useRef(1);
  const lastTapRef = useRef(0);

  const clampPan = useCallback((newX: number, newY: number, currentScale: number) => {
    if (!containerRef.current || currentScale <= 1) {
      return { x: 0, y: 0 };
    }
    const rect = containerRef.current.getBoundingClientRect();
    const maxPanX = ((currentScale - 1) * rect.width) / 2;
    const maxPanY = ((currentScale - 1) * rect.height) / 2;

    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, newX)),
      y: Math.max(-maxPanY, Math.min(maxPanY, newY)),
    };
  }, []);

  const resetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const zoomStep = (delta: number) => {
    const newScale = Math.min(5, Math.max(1, Number((scale + delta).toFixed(2))));
    setScale(newScale);
    if (newScale <= 1) {
      setPan({ x: 0, y: 0 });
    } else {
      setPan((prev) => clampPan(prev.x, prev.y, newScale));
    }
  };

  // Touch handlers (Mobile pinch to zoom & double tap & drag)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      isInteractingRef.current = true;
      setIsInteracting(true);
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialPinchDistRef.current = dist;
      initialScaleRef.current = scale;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      const timeDiff = now - lastTapRef.current;
      if (timeDiff < 300 && timeDiff > 0) {
        // Double tap toggle
        if (scale > 1.05) {
          resetZoom();
        } else {
          const newScale = 2.5;
          setScale(newScale);
          setPan({ x: 0, y: 0 });
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        isInteractingRef.current = true;
        setIsInteracting(true);
        dragStartPosRef.current = {
          x: e.touches[0].clientX - pan.x,
          y: e.touches[0].clientY - pan.y,
        };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialPinchDistRef.current > 0) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const ratio = dist / initialPinchDistRef.current;
      const newScale = Math.min(5, Math.max(1, initialScaleRef.current * ratio));
      setScale(newScale);
      setPan((prev) => clampPan(prev.x, prev.y, newScale));
    } else if (e.touches.length === 1 && scale > 1 && isInteractingRef.current) {
      const newX = e.touches[0].clientX - dragStartPosRef.current.x;
      const newY = e.touches[0].clientY - dragStartPosRef.current.y;
      setPan(clampPan(newX, newY, scale));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      initialPinchDistRef.current = 0;
    }
    if (e.touches.length === 0) {
      isInteractingRef.current = false;
      setIsInteracting(false);
      if (scale < 1.05) {
        resetZoom();
      }
    }
  };

  // Mouse handlers (Desktop drag & wheel)
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale > 1) {
      isInteractingRef.current = true;
      setIsInteracting(true);
      dragStartPosRef.current = {
        x: e.clientX - pan.x,
        y: e.clientY - pan.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isInteractingRef.current && scale > 1) {
      const newX = e.clientX - dragStartPosRef.current.x;
      const newY = e.clientY - dragStartPosRef.current.y;
      setPan(clampPan(newX, newY, scale));
    }
  };

  const handleMouseUp = () => {
    isInteractingRef.current = false;
    setIsInteracting(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    const newScale = Math.min(5, Math.max(1, Number((scale + delta).toFixed(2))));
    setScale(newScale);
    if (newScale <= 1) {
      setPan({ x: 0, y: 0 });
    } else {
      setPan((prev) => clampPan(prev.x, prev.y, newScale));
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current
        .requestFullscreen()
        .then(() => {
          setIsFullscreen(true);
          (screen.orientation as { lock?: (o: string) => Promise<void> } | undefined)
            ?.lock?.('landscape')
            .catch(() => {});
        })
        .catch(console.error);
    } else {
      document
        .exitFullscreen()
        .then(() => {
          setIsFullscreen(false);
          (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
        })
        .catch(console.error);
    }
  };

  if (!screenPublication || !screenPublication.track) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden flex items-center justify-center group select-none ${
        isFullscreen
          ? 'bg-zinc-950 rounded-none border-0'
          : 'rounded-2xl bg-zinc-100/90 dark:bg-zinc-950/90 border border-zinc-200/80 dark:border-white/10 shadow-sm'
      }`}
    >
      {/* Interactive Zoom & Pan Viewport */}
      <div
        className="w-full h-full flex items-center justify-center overflow-hidden"
        style={{
          touchAction: 'none',
          cursor: scale > 1 ? (isInteracting ? 'grabbing' : 'grab') : 'default',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0px) scale(${scale}) ${isRotated ? 'rotate(90deg)' : ''}`,
            transformOrigin: 'center center',
            transition: isInteracting ? 'none' : 'transform 0.25s cubic-bezier(0.25, 1, 0.5, 1)',
            willChange: 'transform',
            ...(isRotated && boxSize.w > 0 && boxSize.h > 0
              ? { width: boxSize.h, height: boxSize.w }
              : {}),
          }}
          className={isRotated ? 'flex items-center justify-center shrink-0' : 'w-full h-full flex items-center justify-center'}
        >
          <VideoTrack
            trackRef={{
              participant,
              source: Track.Source.ScreenShare,
              publication: screenPublication,
            }}
            className="w-full h-full object-contain pointer-events-none select-none"
          />
        </div>
      </div>

      {/* Screen presenter header badge - rente à borda */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/15 text-[11px] sm:text-xs text-zinc-800 dark:text-white z-10 shadow-md pointer-events-none">
        <Monitor className="w-3.5 h-3.5 text-amber-500 animate-pulse shrink-0" />
        <span className="truncate max-w-[140px] sm:max-w-none">
          Apresentando: <strong className="font-semibold">{participant.name || participant.identity}</strong>
        </span>
      </div>

      {/* Rotate (Mobile) + Fullscreen Buttons - canto superior direito */}
      <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setIsRotated((r) => !r);
            resetZoom();
          }}
          className={`h-7 flex items-center gap-1 px-2 rounded-xl backdrop-blur-md border text-xs font-medium shadow-md transition-all active:scale-95 ${
            isRotated
              ? 'bg-amber-500 border-amber-400 text-white'
              : 'bg-white/90 hover:bg-white dark:bg-zinc-900/90 dark:hover:bg-zinc-900 border-zinc-200/80 dark:border-white/15 text-zinc-700 hover:text-zinc-900 dark:text-white/90 dark:hover:text-white'
          }`}
          title={isRotated ? 'Voltar orientação normal' : 'Girar tela 90°'}
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline text-[11px]">Girar</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="h-7 flex items-center gap-1.5 px-2.5 rounded-xl bg-white/90 hover:bg-white dark:bg-zinc-900/90 dark:hover:bg-zinc-900 backdrop-blur-md border border-zinc-200/80 dark:border-white/15 text-zinc-700 hover:text-zinc-900 dark:text-white/90 dark:hover:text-white text-xs font-medium shadow-md transition-all active:scale-95"
          title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
        >
          {isFullscreen ? (
            <>
              <Minimize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">Sair</span>
            </>
          ) : (
            <>
              <Maximize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">Tela cheia</span>
            </>
          )}
        </button>
      </div>

      {/* Zoom Controls Pill - canto inferior direito */}
      <div className="absolute bottom-2 right-2 z-20">
        <div className="h-7 flex items-center rounded-xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200/80 dark:border-white/15 text-zinc-700 dark:text-white/90 text-xs shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => zoomStep(-0.5)}
            disabled={scale <= 1}
            className="h-full px-2 flex items-center justify-center hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors active:scale-95"
            title="Diminuir zoom"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            className="h-full px-2 flex items-center justify-center hover:bg-white/10 text-[11px] font-mono font-medium transition-colors"
            title="Clique para redefinir zoom (100%)"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            type="button"
            onClick={() => zoomStep(0.5)}
            disabled={scale >= 5}
            className="h-full px-2 flex items-center justify-center hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors active:scale-95"
            title="Aumentar zoom"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>


    </div>
  );
};
