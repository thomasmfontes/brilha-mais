import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  LiveKitRoom,
  useParticipants,
  useLocalParticipant,
  RoomAudioRenderer,
  StartAudio,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { ServerOff, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { VideoGrid } from '../components/meeting/VideoGrid';
import { MeetingToolbar } from '../components/meeting/MeetingToolbar';
import { MeetingInfo } from '../components/meeting/MeetingInfo';
import { SidePanel } from '../components/meeting/SidePanel';
import { Button } from '../components/meeting/ui/Button';
import { Huddle, type HuddleParticipant } from '../components/motion/Huddle';
import { InteractiveDotGrid } from '../components/motion';
import { useTheme } from '../contexts/ThemeContext';
import { getParticipantAvatar } from '../utils/meeting';
import api from '../utils/api';

export interface ActiveMeeting {
  token: string;
  serverUrl: string;
  roomCode: string;
  roomName?: string;
  participantIdentity: string;
  initialAudioEnabled: boolean;
  initialVideoEnabled: boolean;
}

interface MeetingContextValue {
  activeMeeting: ActiveMeeting | null;
  isMinimized: boolean;
  joinMeeting: (meeting: ActiveMeeting) => void;
  minimizeMeeting: () => void;
  expandMeeting: () => void;
  leaveMeeting: () => Promise<void>;
}

const MeetingContext = createContext<MeetingContextValue | undefined>(undefined);

export function useMeeting() {
  const ctx = useContext(MeetingContext);
  if (!ctx) {
    throw new Error('useMeeting deve ser usado dentro de MeetingProvider');
  }
  return ctx;
}

type HuddleCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

function getCornerCoords(corner: HuddleCorner, vw: number, vh: number) {
  const w = Math.min(300, vw - 24);
  const h = 202;
  const pad = 20;
  const left = corner.endsWith('right') ? Math.max(pad, vw - w - pad) : pad;
  const top = corner.startsWith('bottom') ? Math.max(pad, vh - h - pad) : pad;
  return { left, top, width: w, height: h };
}

function ActiveRoomStage({
  roomCode,
  roomName,
  isMinimized,
  onMinimize,
  onExpand,
  onLeave,
}: {
  roomCode: string;
  roomName?: string;
  isMinimized: boolean;
  onMinimize: () => void;
  onExpand: () => void;
  onLeave: () => void;
}) {
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const { resolvedTheme } = useTheme();
  const shouldReduceMotion = useReducedMotion();
  const [activeSideTab, setActiveSideTab] = useState<'participants' | 'chat' | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [huddleCorner, setHuddleCorner] = useState<HuddleCorner>('bottom-right');
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  const dragStartRef = useRef<{ ptrX: number; ptrY: number; baseLeft: number; baseTop: number } | null>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleToggleChat = () => {
    setActiveSideTab((prev) => (prev === 'chat' ? null : 'chat'));
    setUnreadCount(0);
  };

  const handleToggleParticipants = () => {
    setActiveSideTab((prev) => (prev === 'participants' ? null : 'participants'));
  };

  const handleToggleMute = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (err) {
      console.error('Erro ao alternar microfone no Huddle:', err);
    }
  };

  const allParticipants = [
    localParticipant,
    ...participants.filter((p) => p.sid !== localParticipant.sid),
  ];

  const huddleParticipants: HuddleParticipant[] = allParticipants.map((p) => ({
    id: p.sid || p.identity,
    name: p.name || p.identity || 'Participante',
    face: getParticipantAvatar(p.metadata),
    isSpeaking: p.isSpeaking,
    isMuted: !p.isMicrophoneEnabled,
    isLocal: p.sid === localParticipant.sid,
  }));

  const morphTransition = dragOffset
    ? { duration: 0 }
    : shouldReduceMotion
      ? { duration: 0.18 }
      : { type: 'spring' as const, stiffness: 310, damping: 32, mass: 0.9 };

  const cornerBox = getCornerCoords(huddleCorner, viewport.w, viewport.h);

  const handleHuddlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMinimized) return;
    // Don't hijack clicks on buttons inside Huddle
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartRef.current = {
      ptrX: e.clientX,
      ptrY: e.clientY,
      baseLeft: cornerBox.left,
      baseTop: cornerBox.top,
    };
    setDragOffset({ x: 0, y: 0 });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleHuddlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    setDragOffset({
      x: e.clientX - dragStartRef.current.ptrX,
      y: e.clientY - dragStartRef.current.ptrY,
    });
  };

  const handleHuddlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const finalCenterX = dragStartRef.current.baseLeft + (dragOffset?.x || 0) + cornerBox.width / 2;
    const finalCenterY = dragStartRef.current.baseTop + (dragOffset?.y || 0) + cornerBox.height / 2;
    const isRight = finalCenterX >= viewport.w / 2;
    const isBottom = finalCenterY >= viewport.h / 2;
    const nextCorner: HuddleCorner = `${isBottom ? 'bottom' : 'top'}-${isRight ? 'right' : 'left'}`;
    setHuddleCorner(nextCorner);
    dragStartRef.current = null;
    setDragOffset(null);
  };

  const targetBox = isMinimized
    ? {
        left: cornerBox.left + (dragOffset?.x || 0),
        top: cornerBox.top + (dragOffset?.y || 0),
        width: cornerBox.width,
        height: cornerBox.height,
        borderRadius: 20,
      }
    : {
        left: 0,
        top: 0,
        width: viewport.w,
        height: viewport.h,
        borderRadius: 0,
      };

  return (
    <>
      {/* Audio always stays mounted even when minimized to Huddle */}
      <RoomAudioRenderer />
      <StartAudio label="Clique para ativar áudio" />

      {/* Single seamless morphing container: Fullscreen Meeting <-> Draggable Corner Huddle */}
      <motion.div
        initial={false}
        animate={targetBox}
        transition={morphTransition}
        onPointerDown={handleHuddlePointerDown}
        onPointerMove={handleHuddlePointerMove}
        onPointerUp={handleHuddlePointerEnd}
        onPointerCancel={handleHuddlePointerEnd}
        className={`fixed z-[100] overflow-hidden select-none shadow-2xl transition-colors duration-200 ${
          isMinimized
            ? 'bg-[hsl(var(--card))] border border-[hsl(var(--border))] cursor-grab active:cursor-grabbing touch-none'
            : 'bg-[#FAFAF9] dark:bg-zinc-950 border-0'
        }`}
      >
        <AnimatePresence initial={false}>
          {isMinimized ? (
            <motion.div
              key="huddle-content"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(10px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(10px)' }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center"
            >
              <Huddle
                title={roomName || roomCode}
                liveParticipants={huddleParticipants}
                liveMuted={!isMicrophoneEnabled}
                onToggleMute={handleToggleMute}
                onExpand={onExpand}
                onLeave={onLeave}
              />
            </motion.div>
          ) : (
            <motion.div
              key="meeting-content"
              initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(12px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(12px)' }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex flex-col justify-between overflow-hidden"
            >
              {/* Fixed-size dot grid so canvas never stretches/distorts during morph */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 overflow-hidden"
                style={{ width: viewport.w, height: viewport.h }}
              >
                <InteractiveDotGrid theme={resolvedTheme} />
              </div>

              <header className="relative z-20 w-full flex items-center justify-center shrink-0">
                <MeetingInfo roomCode={roomCode} roomName={roomName} />
              </header>

              <div className="relative flex-1 flex overflow-hidden min-h-0 w-full px-2 sm:px-4 gap-2 sm:gap-3">
                <main className="flex-1 flex h-full w-full relative overflow-hidden transition-all duration-300 min-h-0">
                  <VideoGrid
                    participants={participants}
                    localParticipant={localParticipant}
                  />
                </main>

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

              <MeetingToolbar
                onLeave={onLeave}
                onMinimize={onMinimize}
                onToggleChat={handleToggleChat}
                onToggleParticipants={handleToggleParticipants}
                isChatOpen={activeSideTab === 'chat'}
                isParticipantsOpen={activeSideTab === 'participants'}
                unreadCount={unreadCount}
                participantCount={participants.length}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}

export const MeetingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeMeeting, setActiveMeeting] = useState<ActiveMeeting | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [hasConnected, setHasConnected] = useState(false);

  // Prevent background page scrollbar from showing behind full-screen meeting
  useEffect(() => {
    if (activeMeeting && !isMinimized) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [activeMeeting, isMinimized]);

  const joinMeeting = useCallback((meeting: ActiveMeeting) => {
    setConnectionError(null);
    setHasConnected(false);
    setIsMinimized(false);
    setActiveMeeting(meeting);
  }, []);

  const minimizeMeeting = useCallback(() => {
    setIsMinimized(true);
  }, []);

  const expandMeeting = useCallback(() => {
    setIsMinimized(false);
  }, []);

  const leaveMeeting = useCallback(async () => {
    const identity = activeMeeting?.participantIdentity;
    setActiveMeeting(null);
    setIsMinimized(false);
    setConnectionError(null);
    setHasConnected(false);

    if (identity) {
      try {
        await api.post('/meetings/leave', { participantIdentity: identity });
      } catch (err) {
        console.error('Erro ao registrar saída de sessão:', err);
      }
    }
  }, [activeMeeting]);

  return (
    <MeetingContext.Provider
      value={{
        activeMeeting,
        isMinimized,
        joinMeeting,
        minimizeMeeting,
        expandMeeting,
        leaveMeeting,
      }}
    >
      {children}

      {activeMeeting && connectionError && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 bg-black/85 backdrop-blur-sm">
          <div className="max-w-lg w-full bg-[#111622] p-8 rounded-3xl border border-white/10 text-center shadow-2xl space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-red-600/10 text-red-400 border border-red-500/20 flex items-center justify-center mx-auto">
              <ServerOff className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white">Falha de Conexão com o Servidor LiveKit</h2>
              <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs text-red-300 font-mono text-left break-all">
                {connectionError}
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                onClick={() => setConnectionError(null)}
                className="flex-1 py-3"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Tentar novamente
              </Button>
              <Button
                onClick={leaveMeeting}
                variant="secondary"
                className="flex-1 py-3"
              >
                <X className="w-4 h-4 mr-2" />
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeMeeting && !connectionError && (
        <LiveKitRoom
          token={activeMeeting.token}
          serverUrl={activeMeeting.serverUrl}
          connect={true}
          audio={activeMeeting.initialAudioEnabled}
          video={activeMeeting.initialVideoEnabled}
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
            if (hasConnected) {
              leaveMeeting();
            }
          }}
          onError={(err) => {
            console.error('Erro de conexão com LiveKit:', err);
            setConnectionError(err.message || 'Falha ao autenticar no servidor de vídeo LiveKit.');
          }}
          data-lk-theme="default"
          className="contents"
        >
          <ActiveRoomStage
            roomCode={activeMeeting.roomCode}
            roomName={activeMeeting.roomName}
            isMinimized={isMinimized}
            onMinimize={minimizeMeeting}
            onExpand={expandMeeting}
            onLeave={leaveMeeting}
          />
        </LiveKitRoom>
      )}
    </MeetingContext.Provider>
  );
};
