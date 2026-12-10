'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Video as VideoIcon, VideoOff } from 'lucide-react';
import { getInitials } from '../../utils/meeting';

interface CameraPreviewProps {
  stream: MediaStream | null;
  videoEnabled: boolean;
  audioEnabled: boolean;
  participantName: string;
  avatarUrl?: string | null;
  onToggleVideo: () => void;
  onToggleAudio: () => void;
  permissionError?: string | null;
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({
  stream,
  videoEnabled,
  audioEnabled,
  participantName,
  avatarUrl,
  onToggleVideo,
  onToggleAudio,
  permissionError,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (videoRef.current && stream && videoEnabled) {
      videoRef.current.srcObject = stream;
    } else if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [stream, videoEnabled]);

  return (
    <div className="relative aspect-video w-full rounded-2xl bg-[#11141c] overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center">
      {/* Video Element */}
      {videoEnabled && stream && !permissionError ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover scale-x-[-1]"
        />
      ) : (
        /* Avatar fallback when camera is off */
        <div className="flex flex-col items-center justify-center gap-2 pb-8 sm:pb-4">
          <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-lg sm:text-2xl font-bold text-amber-400 shadow-inner overflow-hidden">
            {avatarUrl && !imgError ? (
              <img
                src={avatarUrl}
                alt={participantName || 'Você'}
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              getInitials(participantName || 'Você')
            )}
          </div>
          {permissionError && (
            <span className="text-sm font-medium text-gray-400">
              Acesso negado à câmera
            </span>
          )}
        </div>
      )}

      {/* Floating media toggle controls */}
      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 sm:gap-3 bg-black/65 backdrop-blur-md p-1.5 sm:p-2 rounded-full border border-white/15 z-10 shadow-lg">
        <button
          type="button"
          onClick={onToggleAudio}
          className={`p-2.5 sm:p-3 rounded-full transition-all duration-200 active:scale-95 ${
            audioEnabled
              ? 'bg-zinc-800 hover:bg-zinc-900-border text-white'
              : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30'
          }`}
          title={audioEnabled ? 'Desativar microfone' : 'Ativar microfone'}
        >
          {audioEnabled ? <Mic className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <MicOff className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
        </button>

        <button
          type="button"
          onClick={onToggleVideo}
          className={`p-2.5 sm:p-3 rounded-full transition-all duration-200 active:scale-95 ${
            videoEnabled
              ? 'bg-zinc-800 hover:bg-zinc-900-border text-white'
              : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30'
          }`}
          title={videoEnabled ? 'Desativar câmera' : 'Ativar câmera'}
        >
          {videoEnabled ? <VideoIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5" /> : <VideoOff className="w-4.5 h-4.5 sm:w-5 sm:h-5" />}
        </button>
      </div>
    </div>
  );
};
