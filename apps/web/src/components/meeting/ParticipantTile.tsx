'use client';

import React from 'react';
import { Participant, Track } from 'livekit-client';
import {
  VideoTrack,
  useIsSpeaking,
} from '@livekit/components-react';
import { MicOff } from 'lucide-react';
import { getInitials, getParticipantAvatar } from '../../utils/meeting';

interface ParticipantTileProps {
  participant: Participant;
  isLocal?: boolean;
  compact?: boolean;
}

export const ParticipantTile: React.FC<ParticipantTileProps> = ({
  participant,
  isLocal = false,
  compact = false,
}) => {
  const isSpeaking = useIsSpeaking(participant);
  const isMuted = !participant.isMicrophoneEnabled;

  const cameraPublication = participant.getTrackPublication(Track.Source.Camera);
  const isCameraEnabled = cameraPublication && !cameraPublication.isMuted && cameraPublication.track;
  const avatarUrl = getParticipantAvatar(participant.metadata);
  const [imgError, setImgError] = React.useState(false);

  return (
    <div
      className={`relative w-full h-full min-h-0 rounded-2xl overflow-hidden bg-white dark:bg-[#121620] border-2 transition-colors duration-150 flex items-center justify-center shadow-sm ${
        isSpeaking ? 'border-amber-500' : 'border-zinc-200/80 dark:border-white/10'
      }`}
    >
      {/* Video stream */}
      {isCameraEnabled && cameraPublication?.track ? (
        <div className={`w-full h-full ${isLocal ? 'scale-x-[-1]' : ''}`}>
          <VideoTrack
            trackRef={{
              participant,
              source: Track.Source.Camera,
              publication: cameraPublication,
            }}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        /* Fallback avatar when video is off */
        <div className="flex flex-col items-center justify-center gap-2 select-none">
          <div
            className={`rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center font-bold text-amber-400 shadow-xl shrink-0 overflow-hidden ${
              compact
                ? 'w-10 h-10 text-xs'
                : 'w-12 h-12 xs:w-14 xs:h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 text-sm xs:text-base md:text-2xl'
            }`}
          >
            {avatarUrl && !imgError ? (
              <img
                src={avatarUrl}
                alt={participant.name || participant.identity}
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              getInitials(participant.name || participant.identity)
            )}
          </div>
        </div>
      )}

      {/* Indicador de mutado no canto superior direito - rente à borda */}
      {isMuted && (
        <div
          className={`absolute top-1.5 right-1.5 rounded-full bg-red-600/90 backdrop-blur-md border border-red-500/40 text-white shadow-md pointer-events-none z-10 animate-in fade-in zoom-in-95 duration-200 flex items-center justify-center ${
            compact ? 'p-1' : 'p-1 sm:p-1.5'
          }`}
        >
          <MicOff className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        </div>
      )}

      {/* Identificação do participante no canto inferior esquerdo - rente à borda */}
      <div className="absolute bottom-1.5 left-1.5 pointer-events-none z-10 max-w-[85%]">
        <div
          className={`flex items-center gap-1 rounded-lg bg-black/75 backdrop-blur-md border border-white/10 text-white shadow-md ${
            compact
              ? 'px-1.5 py-0.5 text-[10px]'
              : 'px-2 py-0.5 sm:px-2.5 sm:py-0.5 text-[11px]'
          }`}
        >
          <span className="truncate font-medium tracking-wide">
            {participant.name || participant.identity} {isLocal && '(Você)'}
          </span>
        </div>
      </div>
    </div>
  );
};
