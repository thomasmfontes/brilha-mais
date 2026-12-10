'use client';

import React from 'react';
import { Participant } from 'livekit-client';
import { X, Users, Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { getInitials } from '../../utils/meeting';

interface ParticipantsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  localParticipant: Participant;
}

export const ParticipantsPanel: React.FC<ParticipantsPanelProps> = ({
  isOpen,
  onClose,
  participants,
  localParticipant,
}) => {
  if (!isOpen) return null;

  const allParticipants = [localParticipant, ...participants.filter((p) => p.sid !== localParticipant.sid)];

  return (
    <aside className="w-full sm:w-80 md:w-96 h-full flex flex-col bg-zinc-900 border-l border-white/10 z-30 transition-all animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white font-semibold text-sm">
          <Users className="w-4 h-4 text-amber-400" />
          <span>Participantes ({allParticipants.length})</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {allParticipants.map((p) => {
          const isLocal = p.sid === localParticipant.sid;
          const isMicMuted = !p.isMicrophoneEnabled;
          const isCamMuted = !p.isCameraEnabled;

          return (
            <div
              key={p.sid || p.identity}
              className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-800 border border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold text-xs shrink-0">
                  {getInitials(p.name || p.identity)}
                </div>
                <div className="truncate">
                  <p className="text-xs font-medium text-gray-200 truncate">
                    {p.name || p.identity} {isLocal && <span className="text-amber-400 font-normal">(Você)</span>}
                  </p>
                  <p className="text-[10px] text-gray-500 truncate">
                    {isLocal ? 'Organizador / Local' : 'Conectado'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-gray-400">
                {isMicMuted ? (
                  <MicOff className="w-4 h-4 text-red-400" />
                ) : (
                  <Mic className="w-4 h-4 text-emerald-400" />
                )}
                {isCamMuted ? (
                  <VideoOff className="w-4 h-4 text-gray-500" />
                ) : (
                  <Video className="w-4 h-4 text-amber-400" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
