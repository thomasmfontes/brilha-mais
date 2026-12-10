'use client';

import React, { useState } from 'react';
import { Participant, Track } from 'livekit-client';
import { ParticipantTile } from './ParticipantTile';
import { ScreenShareView } from './ScreenShareView';
import { ChevronRight, ChevronLeft, Users } from 'lucide-react';

interface VideoGridProps {
  participants: Participant[];
  localParticipant: Participant;
}

export const VideoGrid: React.FC<VideoGridProps> = ({
  participants,
  localParticipant,
}) => {
  const [showDesktopSidebar, setShowDesktopSidebar] = useState(true);

  // Combine all participants (local + remotes)
  const allParticipants = [localParticipant, ...participants.filter((p) => p.sid !== localParticipant.sid)];

  // Check if someone is sharing screen
  const screenShareParticipant = allParticipants.find((p) =>
    p.isScreenShareEnabled && p.getTrackPublication(Track.Source.ScreenShare)?.track
  );

  // If there's active screen sharing: Replicate Google Meet / Zoom modern layout
  if (screenShareParticipant) {
    return (
      <div className="relative w-full h-full flex flex-col lg:flex-row gap-0 lg:gap-3 p-0 overflow-hidden bg-[#090b0e]">
        {/* Main stage with screen share - 100% clean, zero PiP obstruction */}
        <div className="flex-1 w-full h-full min-h-0 relative rounded-none lg:rounded-2xl overflow-hidden bg-black flex items-center justify-center">
          <ScreenShareView participant={screenShareParticipant} />

          {/* Botão de reabrir participantes no desktop quando a barra estiver oculta - centralizado na borda direita com altura h-7 */}
          {!showDesktopSidebar && (
            <div className="hidden lg:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-20 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowDesktopSidebar(true)}
                className="h-7 flex items-center gap-1.5 px-2.5 rounded-xl bg-black/75 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white/90 hover:text-white text-xs font-medium shadow-lg transition-all active:scale-95"
                title="Mostrar participantes"
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[11px] font-medium">{allParticipants.length}</span>
              </button>
            </div>
          )}
        </div>

        {/* MOBILE ONLY: Google Meet style horizontal filmstrip below the presentation */}
        <div className="lg:hidden w-full h-20 sm:h-24 shrink-0 bg-[#0c0f17] border-t border-white/10 px-2 py-1.5 flex items-center overflow-x-auto gap-2 no-scrollbar select-none">
          {allParticipants.map((p) => (
            <div
              key={p.sid || p.identity}
              className="h-full aspect-video shrink-0 rounded-xl overflow-hidden shadow-md"
            >
              <ParticipantTile
                participant={p}
                isLocal={p.sid === localParticipant.sid}
                compact
              />
            </div>
          ))}
        </div>

        {/* DESKTOP ONLY: Sidebar with all participants (collapsible & adaptive) */}
        {showDesktopSidebar && (
          <aside className="hidden lg:flex lg:w-72 xl:w-80 flex-col gap-2 h-full min-h-0 shrink-0 select-none animate-in fade-in slide-in-from-right-2 duration-200">
            {/* Header com botão de recolher */}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-300">
              <span className="flex items-center gap-1.5 font-medium">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                Pessoas ({allParticipants.length})
              </span>
              <button
                type="button"
                onClick={() => setShowDesktopSidebar(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                title="Ocultar participantes"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Lista com auto-ajuste de altura */}
            <div
              className={`flex-1 min-h-0 ${
                allParticipants.length <= 3
                  ? 'flex flex-col gap-2.5 h-full'
                  : 'overflow-y-auto no-scrollbar space-y-2.5 pr-0.5'
              }`}
            >
              {allParticipants.map((p) => (
                <div
                  key={p.sid || p.identity}
                  className={`w-full ${
                    allParticipants.length <= 3
                      ? 'flex-1 min-h-0'
                      : 'aspect-video shrink-0'
                  }`}
                >
                  <ParticipantTile
                    participant={p}
                    isLocal={p.sid === localParticipant.sid}
                  />
                </div>
              ))}
            </div>
          </aside>
        )}
      </div>
    );
  }

  // Count participants for dynamic grid classes
  const count = allParticipants.length;

  // 1 Participante (Você sozinho ou apenas 1 remoto): 16:9 aspect-video fiel à prévia
  if (count === 1) {
    return (
      <div className="w-full h-full p-0 flex items-center justify-center overflow-hidden [container-type:size]">
        <div
          className="flex items-center justify-center min-h-0 overflow-hidden"
          style={{
            width: 'min(100cqw, calc(100cqh * 16 / 9))',
            aspectRatio: '16 / 9',
          }}
        >
          <ParticipantTile
            participant={allParticipants[0]}
            isLocal={allParticipants[0].sid === localParticipant.sid}
          />
        </div>
      </div>
    );
  }

  // 2 Participantes: No celular divide 50/50 na vertical sem cortes (Google Meet / FaceTime style)
  if (count === 2) {
    return (
      <div className="w-full h-full p-0 flex items-center justify-center overflow-hidden">
        <div className="w-full h-full max-w-6xl grid grid-cols-1 sm:grid-cols-2 grid-rows-2 sm:grid-rows-1 gap-2 sm:gap-4 overflow-hidden">
          {allParticipants.map((p) => (
            <div
              key={p.sid || p.identity}
              className="w-full h-full min-h-0 min-w-0 flex items-center justify-center overflow-hidden"
            >
              <ParticipantTile
                participant={p}
                isLocal={p.sid === localParticipant.sid}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3 ou 4 Participantes: Grade 2x2 preenchendo a tela
  if (count <= 4) {
    return (
      <div className="w-full h-full p-0 flex items-center justify-center overflow-hidden">
        <div className="w-full h-full max-w-6xl grid grid-cols-2 grid-rows-2 gap-2 sm:gap-4 overflow-hidden">
          {allParticipants.map((p) => (
            <div
              key={p.sid || p.identity}
              className="w-full h-full min-h-0 min-w-0 flex items-center justify-center overflow-hidden"
            >
              <ParticipantTile
                participant={p}
                isLocal={p.sid === localParticipant.sid}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 5 ou mais: Grade dinâmica com rolagem oculta (sem barra cinza)
  return (
    <div className="w-full h-full overflow-y-auto p-0 no-scrollbar">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 w-full max-w-7xl mx-auto min-h-full content-center">
        {allParticipants.map((p) => (
          <div
            key={p.sid || p.identity}
            className="w-full h-44 sm:h-52 min-h-[140px] flex items-center justify-center"
          >
            <ParticipantTile
              participant={p}
              isLocal={p.sid === localParticipant.sid}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
