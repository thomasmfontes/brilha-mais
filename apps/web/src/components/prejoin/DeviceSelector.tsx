'use client';

import React from 'react';
import { Mic, Video, Volume2 } from 'lucide-react';

interface DeviceSelectorProps {
  audioDevices: MediaDeviceInfo[];
  videoDevices: MediaDeviceInfo[];
  selectedAudioId: string;
  selectedVideoId: string;
  onSelectAudio: (deviceId: string) => void;
  onSelectVideo: (deviceId: string) => void;
}

export const DeviceSelector: React.FC<DeviceSelectorProps> = ({
  audioDevices,
  videoDevices,
  selectedAudioId,
  selectedVideoId,
  onSelectAudio,
  onSelectVideo,
}) => {
  return (
    <div className="space-y-3 sm:space-y-4 pt-3 sm:pt-4 border-t border-slate-200 dark:border-zinc-800">
      {/* Microphone Select */}
      <div className="space-y-1">
        <label className="text-xs font-medium text-slate-600 dark:text-zinc-400 flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-amber-500" />
          Microfone
        </label>
        <select
          value={selectedAudioId}
          onChange={(e) => onSelectAudio(e.target.value)}
          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs rounded-xl px-3 py-2 sm:py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors truncate"
        >
          {audioDevices.length === 0 && (
            <option value="">Nenhum microfone detectado</option>
          )}
          {audioDevices.map((d, index) => (
            <option key={d.deviceId || index} value={d.deviceId}>
              {d.label || `Microfone ${index + 1}`}
            </option>
          ))}
        </select>
      </div>

      {/* Camera Select */}
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-slate-600 dark:text-zinc-400 flex items-center gap-1.5">
          <Video className="w-3.5 h-3.5 text-amber-500" />
          Câmera
        </label>
        <select
          value={selectedVideoId}
          onChange={(e) => onSelectVideo(e.target.value)}
          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 text-xs rounded-xl px-3 py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
        >
          {videoDevices.length === 0 && (
            <option value="">Nenhuma câmera detectada</option>
          )}
          {videoDevices.map((d, index) => (
            <option key={d.deviceId || index} value={d.deviceId}>
              {d.label || `Câmera ${index + 1}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
