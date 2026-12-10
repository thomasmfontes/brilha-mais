'use client';

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  useParticipants,
  useLocalParticipant,
  RoomAudioRenderer,
  StartAudio,
} from '@livekit/components-react';
import { VideoGrid } from './VideoGrid';
import { MeetingToolbar } from './MeetingToolbar';
import { MeetingInfo } from './MeetingInfo';
import { SidePanel } from './SidePanel';
import { Button } from './ui/Button';
import { AlertTriangle, ArrowLeft, RefreshCw, ServerOff } from 'lucide-react';

interface MeetingRoomProps {
  token: string;
  serverUrl: string;
  roomCode: string;
  roomName?: string;
  initialAudioEnabled?: boolean;
  initialVideoEnabled?: boolean;
  participantIdentity: string;
  onBackToLobby?: () => void;
}

function RoomContent({
  roomCode,
  roomName,
  participantIdentity,
  onLeave,
}: {
  roomCode: string;
  roomName?: string;
  participantIdentity: string;
  onLeave: () => void;
}) {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const [activeSideTab, setActiveSideTab] = useState<'participants' | 'chat' | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleToggleChat = () => {
    setActiveSideTab((prev) => (prev === 'chat' ? null : 'chat'));
    setUnreadCount(0);
  };

  const handleToggleParticipants = () => {
    setActiveSideTab((prev) => (prev === 'participants' ? null : 'participants'));
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] max-h-[100dvh] flex flex-col justify-between overflow-hidden bg-[#090b0e] select-none">
      {/* Header Centralizado */}
      <header className="w-full flex items-center justify-center z-20 shrink-0">
        <MeetingInfo
          roomCode={roomCode}
          roomName={roomName}
        />
      </header>

      {/* Center Stage & Panels */}
      <div className="flex-1 flex overflow-hidden relative min-h-0 w-full px-0 sm:px-3 gap-0 sm:gap-3">
        <main className="flex-1 flex h-full w-full relative overflow-hidden transition-all duration-300 min-h-0">
          <VideoGrid
            participants={participants}
            localParticipant={localParticipant}
          />
        </main>

        {/* SidePanel Flutuante Unificado (Participantes e Chat) */}
        <SidePanel
          activeTab={activeSideTab}
          onSelectTab={(tab) => {
            setActiveSideTab(tab);
            if (tab === 'chat') setUnreadCount(0);
          }}
          onClose={() => setActiveSideTab(null)}
          participants={participants}
          localParticipant={localParticipant}
          roomCode={roomCode}
          onNewMessage={() => {
            if (activeSideTab !== 'chat') {
              setUnreadCount((c) => c + 1);
            }
          }}
          unreadCount={unreadCount}
        />
      </div>

      {/* Floating Bottom Toolbar */}
      <MeetingToolbar
        onLeave={onLeave}
        onToggleChat={handleToggleChat}
        onToggleParticipants={handleToggleParticipants}
        isChatOpen={activeSideTab === 'chat'}
        isParticipantsOpen={activeSideTab === 'participants'}
        unreadCount={unreadCount}
        participantCount={participants.length}
      />

      {/* Audio Renderer for all remote tracks */}
      <RoomAudioRenderer />
      <StartAudio label="Clique para ativar áudio" />
    </div>
  );
}

export const MeetingRoom: React.FC<MeetingRoomProps> = ({
  token,
  serverUrl,
  roomCode,
  roomName,
  initialAudioEnabled = true,
  initialVideoEnabled = true,
  participantIdentity,
  onBackToLobby,
}) => {
  const navigate = useNavigate();
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [hasConnected, setHasConnected] = useState(false);

  const handleLeave = async () => {
    try {
      await fetch('/api/sessions/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identidadeLiveKit: participantIdentity }),
      });
    } catch (err) {
      console.error('Erro ao registrar saída de sessão:', err);
    } finally {
      navigate(`/reuniao/${roomCode}`);
    }
  };

  if (connectionError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-b from-[#090b0e] via-[#111622] to-[#090b0e]">
        <div className="max-w-lg w-full bg-zinc-900 p-8 sm:p-10 rounded-3xl border border-white/10 text-center shadow-2xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-red-600/10 text-red-400 border border-red-500/20 flex items-center justify-center mx-auto shadow-inner">
            <ServerOff className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white tracking-tight">
              Falha de Conexão com o Servidor LiveKit
            </h2>
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 font-mono text-left break-all">
              {connectionError}
            </div>
            <p className="text-xs text-gray-400 leading-relaxed pt-2">
              Isso geralmente ocorre quando as credenciais <code className="text-amber-400 bg-zinc-800 px-1 py-0.5 rounded">NEXT_PUBLIC_LIVEKIT_URL</code>, <code className="text-amber-400 bg-zinc-800 px-1 py-0.5 rounded">LIVEKIT_API_KEY</code> e <code className="text-amber-400 bg-zinc-800 px-1 py-0.5 rounded">LIVEKIT_API_SECRET</code> no seu arquivo <code className="text-gray-200">.env.local</code> estão incorretas ou são chaves de teste inválidas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              onClick={() => {
                setConnectionError(null);
                window.location.reload();
              }}
              className="flex-1 py-3"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar novamente
            </Button>

            <Button
              onClick={() => {
                if (onBackToLobby) {
                  onBackToLobby();
                } else {
                  navigate(`/reuniao/${roomCode}`);
                }
              }}
              variant="secondary"
              className="flex-1 py-3"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar ao Lobby
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <LiveKitRoom
      token={token}
      serverUrl={serverUrl}
      connect={true}
      audio={initialAudioEnabled}
      video={initialVideoEnabled}
      options={{
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          simulcast: true,
          videoCodec: 'vp8',
        },
        audioCaptureDefaults: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      }}
      onConnected={() => setHasConnected(true)}
      onDisconnected={() => {
        // Só redireciona para a tela de saída se o usuário tiver conectado com sucesso anteriormente
        if (hasConnected) {
          handleLeave();
        }
      }}
      onError={(err) => {
        console.error('Erro de conexão com LiveKit:', err);
        setConnectionError(err.message || 'Falha ao autenticar no servidor de vídeo LiveKit.');
      }}
      data-lk-theme="default"
      className="w-full h-full"
    >
      <RoomContent
        roomCode={roomCode}
        roomName={roomName}
        participantIdentity={participantIdentity}
        onLeave={handleLeave}
      />
    </LiveKitRoom>
  );
};
