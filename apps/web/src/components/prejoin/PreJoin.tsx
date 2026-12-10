'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { CameraPreview } from './CameraPreview';
import { DeviceSelector } from './DeviceSelector';
import { Button } from '../meeting/ui/Button';
import { ThemeTogglerButton, InteractiveDotGrid, VoiceNote, CopyButton, LabelInput } from '../motion';
import { useTheme } from '../../contexts/ThemeContext';
import logo from '../../assets/logo.png';
import { User, LogIn, AlertTriangle, ShieldCheck, ArrowLeft, MicOff } from 'lucide-react';

interface PreJoinProps {
  roomCode: string;
  roomName?: string;
  defaultName?: string;
  avatarUrl?: string | null;
  onJoin: (params: {
    participantName: string;
    audioEnabled: boolean;
    videoEnabled: boolean;
  }) => void;
  isJoining?: boolean;
}

export const PreJoin: React.FC<PreJoinProps> = ({
  roomCode,
  roomName,
  defaultName,
  avatarUrl,
  onJoin,
  isJoining = false,
}) => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const [participantName, setParticipantName] = useState(defaultName || '');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioId, setSelectedAudioId] = useState('');
  const [selectedVideoId, setSelectedVideoId] = useState('');
  const [permissionError, setPermissionError] = useState<string | null>(null);

  // Load saved name from localStorage or authenticated user
  useEffect(() => {
    try {
      const saved = localStorage.getItem('meet_participant_name');
      if (defaultName && defaultName.trim()) {
        setParticipantName(defaultName.trim());
      } else if (saved) {
        setParticipantName(saved);
      }
    } catch {
      // Ignorar erro se localStorage não estiver disponível
    }
  }, [defaultName]);

  // Request media devices
  const startStream = useCallback(async (audioId?: string, videoId?: string) => {
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const constraints: MediaStreamConstraints = {
        audio: audioId ? { deviceId: { exact: audioId } } : true,
        video: videoId
          ? { deviceId: { exact: videoId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } },
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      setPermissionError(null);

      // Enumerate devices once permission is granted
      const devices = await navigator.mediaDevices.enumerateDevices();
      const aDevices = devices.filter((d) => d.kind === 'audioinput');
      const vDevices = devices.filter((d) => d.kind === 'videoinput');

      setAudioDevices(aDevices);
      setVideoDevices(vDevices);

      if (!selectedAudioId && aDevices.length > 0) setSelectedAudioId(aDevices[0].deviceId);
      if (!selectedVideoId && vDevices.length > 0) setSelectedVideoId(vDevices[0].deviceId);
    } catch (err: any) {
      console.warn('Permissão de mídia negada ou dispositivo indisponível:', err);
      setPermissionError('Permissão para acessar microfone ou câmera foi negada.');
      setAudioEnabled(false);
      setVideoEnabled(false);
    }
  }, [selectedAudioId, selectedVideoId]);

  useEffect(() => {
    startStream();
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleToggleVideo = () => {
    const nextState = !videoEnabled;
    setVideoEnabled(nextState);
    if (stream) {
      stream.getVideoTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }
  };

  const handleToggleAudio = () => {
    const nextState = !audioEnabled;
    setAudioEnabled(nextState);
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = nextState;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim()) return;

    try {
      localStorage.setItem('meet_participant_name', participantName.trim());
    } catch {
      // Ignorar se localStorage falhar
    }

    // Parar stream local de teste antes de entrar na sala LiveKit (o SDK LiveKit gerenciará suas próprias tracks)
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }

    onJoin({
      participantName: participantName.trim(),
      audioEnabled,
      videoEnabled,
    });
  };

  const shareUrl = `${window.location.origin}/reuniao/${roomCode}`;

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#FAFAF9] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden transition-colors selection:bg-amber-100 selection:text-amber-900 dark:selection:bg-amber-500/30 dark:selection:text-amber-200">
      {/* Interactive Antigravity-style Dot Matrix Background (same as LandingPage splash) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <InteractiveDotGrid theme={resolvedTheme} />
      </div>

      {/* Top Navigation (matching LoginPage / LandingPage pattern) */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 py-3.5 sm:px-6 sm:py-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-zinc-200/80 bg-white text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50 dark:hover:bg-zinc-800 transition-colors shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar</span>
          </button>
          <img
            src={logo}
            alt="Brilha Mais"
            className="h-9 sm:h-10 w-auto object-contain hidden sm:block drop-shadow-[0_1px_1px_rgba(120,53,15,0.22)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center h-9 rounded-lg border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-xs overflow-hidden">
            <span className="px-3 text-xs font-mono font-medium text-zinc-700 dark:text-zinc-200 select-all">
              {roomCode}
            </span>
            <span className="w-px self-stretch bg-zinc-200/80 dark:bg-zinc-800" aria-hidden="true" />
            <CopyButton
              content={shareUrl}
              delay={2500}
              tapScale={1}
              title="Copiar link para enviar ao candidato"
              aria-label="Copiar link da sala"
              className="h-9 w-9 text-zinc-600 dark:text-zinc-300"
              iconClassName="w-3.5 h-3.5 text-amber-500"
              copiedIconClassName="text-emerald-500"
            />
          </div>
          <ThemeTogglerButton variant="outline" size="default" />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-start lg:items-center justify-center px-4 pt-2 pb-6 sm:p-6 lg:py-8">
        <div className="w-full max-w-md lg:max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-center">
          {/* Left column: Camera preview & controls */}
          <div className="lg:col-span-7 space-y-2 sm:space-y-3">
            <CameraPreview
              stream={stream}
              videoEnabled={videoEnabled}
              audioEnabled={audioEnabled}
              participantName={participantName}
              avatarUrl={avatarUrl}
              onToggleVideo={handleToggleVideo}
              onToggleAudio={handleToggleAudio}
              permissionError={permissionError}
            />

            {permissionError ? (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Você ainda pode entrar na reunião com microfone e câmera desativados. Para habilitá-los, libere as permissões no ícone de cadeado do seu navegador.
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                {audioEnabled ? (
                  <VoiceNote
                    compact
                    stream={stream}
                    idleLabel="Segure para testar"
                    cancelHint="‹ Arraste para cancelar"
                    releaseCancelLabel="Solte para cancelar"
                  />
                ) : (
                  <div className="vn-frame vn-compact" data-stroke="on">
                    <div
                      className="vn opacity-65 cursor-not-allowed"
                      data-phase="idle"
                      style={{ '--w': '240px', '--r': '28px' } as React.CSSProperties}
                      aria-disabled="true"
                    >
                      <span className="vn-in vn-idle">
                        <MicOff className="w-[18px] h-[18px] text-red-500 shrink-0" />
                        <span>Microfone silenciado</span>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Form to join & Device Settings */}
          <div className="lg:col-span-5 bg-white dark:bg-zinc-900 p-4 sm:p-7 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xl shadow-slate-200/50 dark:shadow-black/40 space-y-4 sm:space-y-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Pronto para entrar?
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight leading-snug">
                {roomName || 'Sala de Reunião'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <LabelInput
                type="text"
                label="Seu nome ou apelido"
                icon={<User className="w-4 h-4" />}
                value={participantName}
                onChange={setParticipantName}
                fullWidth
                corner={12}
                required
                autoFocus
              />

              <Button
                type="submit"
                size="lg"
                isLoading={isJoining}
                disabled={!participantName.trim() || isJoining}
                className="w-full py-3 shadow-md shadow-amber-500/20"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Entrar na reunião
              </Button>
            </form>

            {/* Device Settings Selector */}
            <DeviceSelector
              audioDevices={audioDevices}
              videoDevices={videoDevices}
              selectedAudioId={selectedAudioId}
              selectedVideoId={selectedVideoId}
              onSelectAudio={(id) => {
                setSelectedAudioId(id);
                startStream(id, selectedVideoId);
              }}
              onSelectVideo={(id) => {
                setSelectedVideoId(id);
                startStream(selectedAudioId, id);
              }}
            />

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-zinc-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Conexão WebRTC criptografada ponta a ponta</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
