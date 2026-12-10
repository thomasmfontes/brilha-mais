'use client';

import React, { useState, useEffect } from 'react';
import { formatTime } from '../../utils/meeting';
import { CopyButton } from '../motion';
import logo from '../../assets/logo.png';

interface MeetingInfoProps {
  roomCode: string;
  roomName?: string;
  onCopySuccess?: () => void;
}

export const MeetingInfo: React.FC<MeetingInfoProps> = ({
  roomCode,
  roomName,
  onCopySuccess,
}) => {
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const shareUrl = `${window.location.origin}/reuniao/${roomCode}`;

  return (
    <div className="px-3 sm:px-4 py-3 sm:py-3.5 flex items-center justify-center w-full select-none">
      {/* Docked Floating Glass Pill */}
      <div className="h-10 sm:h-11 px-2.5 sm:px-3 py-1 rounded-xl sm:rounded-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl border border-zinc-200/80 dark:border-white/10 shadow-lg flex items-center gap-2 sm:gap-3 max-w-full">
        {/* Brand Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <img src={logo} alt="Brilha Mais" className="h-5 sm:h-6 w-auto object-contain" />
        </div>

        <div className="w-px h-4 bg-zinc-200 dark:bg-white/15 shrink-0" />

        {/* Meeting Title & Split Copy Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 truncate max-w-[110px] sm:max-w-[180px] hidden sm:inline">
            {roomName || 'Reunião'}
          </span>

          <div className="inline-flex items-center h-7 sm:h-8 rounded-lg border border-zinc-200/80 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950/70 overflow-hidden shrink-0">
            <span className="px-2 sm:px-2.5 text-[11px] font-mono font-medium text-zinc-700 dark:text-zinc-200 select-all whitespace-nowrap">
              {roomCode}
            </span>
            <span className="w-px self-stretch bg-zinc-200/80 dark:bg-white/10" aria-hidden="true" />
            <CopyButton
              content={shareUrl}
              delay={2500}
              tapScale={1}
              onCopy={onCopySuccess}
              title="Copiar link para enviar ao candidato"
              aria-label="Copiar link da reunião"
              className="h-7 w-7 sm:h-8 sm:w-8 text-zinc-600 dark:text-zinc-300"
              iconClassName="w-3.5 h-3.5 text-amber-500"
              copiedIconClassName="text-emerald-500 dark:text-emerald-400"
            />
          </div>
        </div>

        <div className="w-px h-4 bg-zinc-200 dark:bg-white/15 shrink-0" />

        {/* Live Status & Elapsed Timer */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-zinc-100 dark:bg-zinc-950/70 border border-zinc-200/60 dark:border-white/5 text-[11px] font-mono text-zinc-700 dark:text-zinc-300 shrink-0 whitespace-nowrap">
          <span className="w-1.5 sm:w-2 h-1.5 sm:h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="font-medium">{formatTime(secondsElapsed)}</span>
        </div>
      </div>
    </div>
  );
};
