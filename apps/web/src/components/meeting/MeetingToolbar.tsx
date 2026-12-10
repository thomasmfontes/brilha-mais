'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  useLocalParticipant,
  useMediaDeviceSelect,
} from '@livekit/components-react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  ScreenShare,
  MessageSquare,
  Users,
  PhoneOff,
  ChevronUp,
  Check,
  Volume2,
  RefreshCw,
  XCircle,
  Monitor,
  Headphones,
  Camera,
  Minimize2,
} from 'lucide-react';

interface MeetingToolbarProps {
  onLeave: () => void;
  onMinimize?: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  isChatOpen: boolean;
  isParticipantsOpen: boolean;
  unreadCount?: number;
  participantCount: number;
}

export const MeetingToolbar: React.FC<MeetingToolbarProps> = ({
  onLeave,
  onMinimize,
  onToggleChat,
  onToggleParticipants,
  isChatOpen,
  isParticipantsOpen,
  unreadCount = 0,
  participantCount,
}) => {
  const {
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
    localParticipant,
  } = useLocalParticipant();

  const [activeMenu, setActiveMenu] = useState<'mic' | 'camera' | 'screen' | null>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  // LiveKit device selectors
  const {
    devices: audioInputs,
    activeDeviceId: activeAudioInputId,
    setActiveMediaDevice: setActiveAudioInput,
  } = useMediaDeviceSelect({ kind: 'audioinput' });

  const {
    devices: videoInputs,
    activeDeviceId: activeVideoInputId,
    setActiveMediaDevice: setActiveVideoInput,
  } = useMediaDeviceSelect({ kind: 'videoinput' });

  const {
    devices: audioOutputs,
    activeDeviceId: activeAudioOutputId,
    setActiveMediaDevice: setActiveAudioOutput,
  } = useMediaDeviceSelect({ kind: 'audiooutput' });

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleMic = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (err) {
      console.error('Erro ao alternar microfone:', err);
    }
  };

  const toggleCamera = async () => {
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
    } catch (err) {
      console.error('Erro ao alternar câmera:', err);
    }
  };

  const toggleScreenShare = async () => {
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch (err) {
      console.error('Erro ao alternar compartilhamento de tela:', err);
    }
  };

  const handleChangeScreenShare = async () => {
    setActiveMenu(null);
    try {
      await localParticipant.setScreenShareEnabled(false);
      await localParticipant.setScreenShareEnabled(true);
    } catch (err) {
      console.error('Erro ao trocar compartilhamento de tela:', err);
    }
  };

  return (
    <footer className="w-full flex items-center justify-center py-3 sm:py-3.5 px-3 select-none pointer-events-none relative z-40 shrink-0">
      <div
        ref={toolbarRef}
        className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 px-3 py-2 sm:px-3.5 sm:py-2 rounded-full sm:rounded-2xl bg-white/90 dark:bg-[#10141d]/90 backdrop-blur-xl border border-zinc-200/80 dark:border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.18)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.65)] relative"
      >
        {/* ================= MICROFONE PILL ================= */}
        <div className="relative">
          <div
            className={`h-12 w-12 sm:h-11 sm:w-auto flex items-center justify-center rounded-full sm:rounded-2xl transition-all duration-200 shadow-md ${
              isMicrophoneEnabled
                ? 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:border-white/10'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/25 border border-red-500/40'
            }`}
          >
            <button
              type="button"
              onClick={toggleMic}
              className="w-12 h-12 sm:w-11 sm:h-11 flex items-center justify-center rounded-full sm:rounded-l-2xl sm:rounded-r-none hover:bg-white/10 active:scale-95 transition-all"
              title={isMicrophoneEnabled ? 'Desativar microfone' : 'Ativar microfone'}
            >
              {isMicrophoneEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>

            <div className="hidden sm:block w-[1px] h-4 bg-zinc-300 dark:bg-white/20" />

            <button
              type="button"
              onClick={() => setActiveMenu((prev) => (prev === 'mic' ? null : 'mic'))}
              className="hidden sm:flex w-6 h-11 items-center justify-center rounded-r-2xl hover:bg-white/10 text-white/80 hover:text-white transition-all"
              title="Configurações de áudio"
            >
              <ChevronUp className={`w-3.5 h-3.5 transition-transform duration-200 ${activeMenu === 'mic' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Microfone Popover Refinado e 100% Sólido */}
          {activeMenu === 'mic' && (
            <div className="absolute bottom-[calc(100%+14px)] left-0 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#181d29] border border-zinc-200 dark:border-white/15 p-2.5 shadow-2xl z-50 text-left">
              {/* Seção Entrada */}
              <div className="px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>Microfone</span>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Entrada
                </span>
              </div>

              <div className="mt-1 space-y-1 max-h-52 overflow-y-auto pr-1 no-scrollbar">
                {audioInputs.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-zinc-500 dark:text-gray-400">Nenhum microfone encontrado</p>
                ) : (
                  audioInputs.map((d) => {
                    const isSelected = d.deviceId === activeAudioInputId;
                    return (
                      <button
                        key={d.deviceId}
                        type="button"
                        onClick={() => {
                          setActiveAudioInput(d.deviceId);
                          setActiveMenu(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left group ${
                          isSelected
                            ? 'bg-amber-500/15 text-amber-900 dark:text-white font-medium border border-amber-500/30 shadow-xs'
                            : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/[0.07] border border-transparent'
                        }`}
                      >
                        <span className="truncate pr-3 leading-relaxed">
                          {d.label || 'Microfone padrão'}
                        </span>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <span className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Seção Saída (Alto-falantes) */}
              {audioOutputs.length > 0 && (
                <>
                  <div className="my-2 border-t border-zinc-200 dark:border-white/[0.08]" />
                  <div className="px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-gray-300">
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                      <span>Alto-falante</span>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Saída
                    </span>
                  </div>

                  <div className="mt-1 space-y-1 max-h-44 overflow-y-auto pr-1 no-scrollbar">
                    {audioOutputs.map((d) => {
                      const isSelected = d.deviceId === activeAudioOutputId;
                      return (
                        <button
                          key={d.deviceId}
                          type="button"
                          onClick={() => {
                            setActiveAudioOutput(d.deviceId);
                            setActiveMenu(null);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left group ${
                            isSelected
                              ? 'bg-emerald-500/15 text-emerald-900 dark:text-white font-medium border border-emerald-500/30 shadow-xs'
                              : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/[0.07] border border-transparent'
                          }`}
                        >
                          <span className="truncate pr-3 leading-relaxed">
                            {d.label || 'Alto-falante padrão'}
                          </span>
                          {isSelected ? (
                            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <span className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ================= CÂMERA PILL ================= */}
        <div className="relative">
          <div
            className={`h-12 w-12 sm:h-11 sm:w-auto flex items-center justify-center rounded-full sm:rounded-2xl transition-all duration-200 shadow-md ${
              isCameraEnabled
                ? 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:border-white/10'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/25 border border-red-500/40'
            }`}
          >
            <button
              type="button"
              onClick={toggleCamera}
              className="w-12 h-12 sm:w-11 sm:h-11 flex items-center justify-center rounded-full sm:rounded-l-2xl sm:rounded-r-none hover:bg-white/10 active:scale-95 transition-all"
              title={isCameraEnabled ? 'Desativar câmera' : 'Ativar câmera'}
            >
              {isCameraEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </button>

            <div className="hidden sm:block w-[1px] h-4 bg-zinc-300 dark:bg-white/20" />

            <button
              type="button"
              onClick={() => setActiveMenu((prev) => (prev === 'camera' ? null : 'camera'))}
              className="hidden sm:flex w-6 h-11 items-center justify-center rounded-r-2xl hover:bg-white/10 text-white/80 hover:text-white transition-all"
              title="Configurações de câmera"
            >
              <ChevronUp className={`w-3.5 h-3.5 transition-transform duration-200 ${activeMenu === 'camera' ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Câmera Popover Refinado e 100% Sólido */}
          {activeMenu === 'camera' && (
            <div className="absolute bottom-[calc(100%+14px)] left-0 w-80 sm:w-96 rounded-2xl bg-white dark:bg-[#181d29] border border-zinc-200 dark:border-white/15 p-2.5 shadow-2xl z-50 text-left">
              <div className="px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-700 dark:text-gray-300">
                <div className="flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5 text-amber-400" />
                  <span>Câmera</span>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Vídeo
                </span>
              </div>

              <div className="mt-1 space-y-1 max-h-52 overflow-y-auto pr-1 no-scrollbar">
                {videoInputs.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-zinc-500 dark:text-gray-400">Nenhuma câmera encontrada</p>
                ) : (
                  videoInputs.map((d) => {
                    const isSelected = d.deviceId === activeVideoInputId;
                    return (
                      <button
                        key={d.deviceId}
                        type="button"
                        onClick={() => {
                          setActiveVideoInput(d.deviceId);
                          setActiveMenu(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left group ${
                          isSelected
                            ? 'bg-amber-500/15 text-amber-900 dark:text-white font-medium border border-amber-500/30 shadow-xs'
                            : 'text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-white/[0.07] border border-transparent'
                        }`}
                      >
                        <span className="truncate pr-3 leading-relaxed">
                          {d.label || 'Câmera padrão'}
                        </span>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <span className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= COMPARTILHAR TELA PILL (DESKTOP ONLY) ================= */}
        <div className="hidden sm:block relative">
          <div
            className={`h-11 flex items-center rounded-2xl transition-all duration-200 shadow-md ${
              isScreenShareEnabled
                ? 'bg-amber-500 hover:bg-amber-500 text-white shadow-blue-600/30 border border-amber-400/40'
                : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:border-white/10'
            }`}
          >
            <button
              type="button"
              onClick={toggleScreenShare}
              className={`h-11 flex items-center justify-center hover:bg-white/10 active:scale-95 transition-all ${
                isScreenShareEnabled ? 'w-11 rounded-l-2xl' : 'w-11 rounded-2xl'
              }`}
              title={isScreenShareEnabled ? 'Parar compartilhamento' : 'Compartilhar tela'}
            >
              <ScreenShare className="w-5 h-5" />
            </button>

            {isScreenShareEnabled && (
              <>
                <div className="w-[1px] h-4 bg-zinc-300 dark:bg-white/20" />
                <button
                  type="button"
                  onClick={() => setActiveMenu((prev) => (prev === 'screen' ? null : 'screen'))}
                  className="w-6 h-11 flex items-center justify-center rounded-r-2xl hover:bg-white/10 text-white/80 hover:text-white transition-all"
                  title="Opções de compartilhamento"
                >
                  <ChevronUp className={`w-3.5 h-3.5 transition-transform duration-200 ${activeMenu === 'screen' ? 'rotate-180' : ''}`} />
                </button>
              </>
            )}
          </div>

          {/* Screen Share Popover Refinado e 100% Sólido */}
          {activeMenu === 'screen' && isScreenShareEnabled && (
            <div className="absolute bottom-[calc(100%+14px)] left-0 w-72 sm:w-80 rounded-2xl bg-white dark:bg-[#181d29] border border-zinc-200 dark:border-white/15 p-2 shadow-2xl z-50 text-left space-y-1">
              <button
                type="button"
                onClick={handleChangeScreenShare}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-zinc-800 hover:text-zinc-950 dark:text-gray-200 dark:hover:text-white hover:bg-amber-500/15 border border-transparent hover:border-amber-500/25 transition-all text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold">Mudar janela ou tela</p>
                  <p className="text-[10px] text-zinc-500 dark:text-gray-400">Escolha outro aplicativo, aba ou monitor</p>
                </div>
              </button>

              <div className="my-1 border-t border-zinc-200 dark:border-white/[0.08]" />

              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  toggleScreenShare();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-red-600 dark:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-red-500/15 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <XCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-red-600 dark:text-red-300">Parar apresentação</p>
                  <p className="text-[10px] text-zinc-500 dark:text-gray-400">Interromper compartilhamento da tela</p>
                </div>
              </button>
            </div>
          )}
        </div>

        <div className="hidden sm:block w-[1px] h-6 bg-zinc-200 dark:bg-white/10 mx-0.5" />

        {/* ================= PARTICIPANTES ================= */}
        <button
          type="button"
          onClick={onToggleParticipants}
          className={`relative h-12 w-12 sm:h-11 sm:w-11 flex items-center justify-center rounded-full sm:rounded-2xl transition-all duration-200 shadow-md ${
            isParticipantsOpen
              ? 'bg-amber-500 text-white border border-amber-400/40'
              : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 hover:text-zinc-900 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:hover:text-white dark:border-white/10'
          }`}
          title="Ver participantes"
        >
          <Users className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 bg-[#263042] border border-white/20 text-gray-200 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
            {participantCount}
          </span>
        </button>

        {/* ================= CHAT ================= */}
        <button
          type="button"
          onClick={onToggleChat}
          className={`relative h-12 w-12 sm:h-11 sm:w-11 flex items-center justify-center rounded-full sm:rounded-2xl transition-all duration-200 shadow-md ${
            isChatOpen
              ? 'bg-amber-500 text-white border border-amber-400/40'
              : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 hover:text-zinc-900 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:hover:text-white dark:border-white/10'
          }`}
          title="Abrir chat da reunião"
        >
          <MessageSquare className="w-5 h-5" />
          {unreadCount > 0 && !isChatOpen && (
            <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-bounce">
              {unreadCount}
            </span>
          )}
        </button>

        <div className="hidden sm:block w-[1px] h-6 bg-zinc-200 dark:bg-white/10 mx-0.5" />

        {/* ================= MINIMIZAR PARA HUDDLE ================= */}
        {onMinimize && (
          <button
            type="button"
            onClick={onMinimize}
            className="h-12 w-12 sm:h-11 sm:w-11 flex items-center justify-center rounded-full sm:rounded-2xl bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700 hover:text-zinc-900 border border-zinc-200/80 dark:bg-[#1a202c] dark:hover:bg-[#222a3a] dark:text-gray-200 dark:hover:text-white dark:border-white/10 transition-all duration-200 shadow-md"
            title="Minimizar para Huddle e navegar no portal"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
        )}

        {/* ================= ENCERRAR / SAIR ================= */}
        <button
          type="button"
          onClick={onLeave}
          className="h-12 w-12 sm:h-11 sm:w-auto px-0 sm:px-4 rounded-full sm:rounded-2xl bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30 border border-red-500/40 transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 shrink-0"
          title="Sair da reunião"
        >
          <PhoneOff className="w-5 h-5 sm:w-4 sm:h-4" />
          <span className="hidden sm:inline text-xs font-semibold">Sair</span>
        </button>
      </div>
    </footer>
  );
};
