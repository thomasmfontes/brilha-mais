'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Participant } from 'livekit-client';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import {
  Users,
  MessageSquare,
  X,
  Mic,
  MicOff,
  Video,
  VideoOff,
  UserPlus,
  Copy,
  Check,
  Send,
  Search,
  Volume2,
} from 'lucide-react';
import { ChatMessage, getInitials, getParticipantAvatar } from '../../utils/meeting';

interface SidePanelProps {
  activeTab: 'participants' | 'chat' | null;
  onSelectTab: (tab: 'participants' | 'chat') => void;
  onClose: () => void;
  participants: Participant[];
  localParticipant: Participant;
  roomCode: string;
  onNewMessage?: () => void;
  unreadCount?: number;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  activeTab,
  onSelectTab,
  onClose,
  participants,
  localParticipant,
  roomCode,
  onNewMessage,
  unreadCount = 0,
}) => {
  const room = useRoomContext();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeTab) {
      setDragY(0);
      setIsDragging(false);
      dragStartY.current = null;
    }
  }, [activeTab]);

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 640) return;
    dragStartY.current = e.clientY;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartY.current === null) return;
    const delta = Math.max(0, e.clientY - dragStartY.current);
    setDragY(delta);
  };

  const handleSheetPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsDragging(false);
    dragStartY.current = null;
    if (dragY > 90) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  };

  const allParticipants = [
    localParticipant,
    ...participants.filter((p) => p.sid !== localParticipant.sid),
  ];

  // Filter participants based on search
  const filteredParticipants = allParticipants.filter((p) => {
    const name = (p.name || p.identity || '').toLowerCase();
    return name.includes(searchQuery.toLowerCase().trim());
  });

  // Listen for real-time chat data messages
  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (payload: Uint8Array, participant?: any) => {
      try {
        const decoder = new TextDecoder();
        const text = decoder.decode(payload);
        const data = JSON.parse(text);

        if (data.type === 'chat') {
          const newMsg: ChatMessage = {
            id: `${Date.now()}_${Math.random()}`,
            senderName: data.senderName || participant?.name || 'Participante',
            senderIdentity: participant?.identity || '',
            text: data.text,
            timestamp: data.timestamp || Date.now(),
            isLocal: false,
          };

          setMessages((prev) => [...prev, newMsg]);
          if (activeTab !== 'chat' && onNewMessage) {
            onNewMessage();
          }
        }
      } catch (err) {
        console.error('Erro ao processar mensagem do chat:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room, activeTab, onNewMessage]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, activeTab]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !room) return;

    const textToSend = inputValue.trim();
    const payload = {
      type: 'chat',
      senderName: room.localParticipant.name || 'Você',
      text: textToSend,
      timestamp: Date.now(),
    };

    const encoder = new TextEncoder();
    const encoded = encoder.encode(JSON.stringify(payload));

    try {
      await room.localParticipant.publishData(encoded, { reliable: true });

      const localMsg: ChatMessage = {
        id: `${Date.now()}_${Math.random()}`,
        senderName: 'Você',
        senderIdentity: room.localParticipant.identity,
        text: textToSend,
        timestamp: Date.now(),
        isLocal: true,
      };

      setMessages((prev) => [...prev, localMsg]);
      setInputValue('');
    } catch (err) {
      console.error('Erro ao enviar mensagem:', err);
    }
  };

  const handleCopyInviteLink = async () => {
    try {
      const url = `${window.location.origin}/reuniao/${roomCode}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      console.error('Erro ao copiar link:', err);
    }
  };

  if (!activeTab) return null;

  return (
    <>
      {/* Mobile backdrop overlay */}
      <div
        className="sm:hidden fixed inset-0 bg-black/80 z-40 animate-in fade-in duration-200"
        onClick={onClose}
      />

      <aside
        style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
        className={`fixed inset-x-0 bottom-0 h-[88dvh] max-h-[88dvh] sm:top-auto sm:bottom-auto sm:static sm:my-0 sm:mr-0 w-full sm:w-96 sm:h-full rounded-t-[32px] sm:rounded-2xl bg-white dark:bg-[#0f121a] border-t sm:border border-zinc-200/80 dark:border-white/10 flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 sm:slide-in-from-right-4 z-50 shrink-0 select-none shadow-2xl ${
          isDragging ? 'transition-none' : 'transition-transform duration-200'
        }`}
      >
        {/* Mobile Drag Indicator (slide down to close) */}
        <div
          onPointerDown={handleSheetPointerDown}
          onPointerMove={handleSheetPointerMove}
          onPointerUp={handleSheetPointerEnd}
          onPointerCancel={handleSheetPointerEnd}
          className="sm:hidden w-full pt-3 pb-2 flex justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="w-10 h-1 rounded-full bg-zinc-300 dark:bg-white/25" />
        </div>

        {/* ================= HEADER COM SEGMENTED TABS ================= */}
        <div className="px-3.5 py-2 sm:p-3 border-b border-zinc-200/80 dark:border-white/10 flex items-center justify-between gap-2.5 bg-zinc-50 dark:bg-[#0c0f17]">
          <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/60 dark:border-white/5 flex-1">
            {/* Aba Participantes */}
            <button
              type="button"
              onClick={() => onSelectTab('participants')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'participants'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-zinc-500 dark:text-gray-400 hover:text-zinc-800 dark:text-gray-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Pessoas</span>
              <span className="ml-0.5 text-[11px] opacity-80 font-normal">
                ({allParticipants.length})
              </span>
            </button>

            {/* Aba Mensagens */}
            <button
              type="button"
              onClick={() => onSelectTab('chat')}
              className={`flex-1 relative flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'chat'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-zinc-500 dark:text-gray-400 hover:text-zinc-800 dark:text-gray-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Mensagens</span>
              {unreadCount > 0 && activeTab !== 'chat' && (
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse ml-0.5" />
              )}
            </button>
          </div>

          {/* Botão Fechar (apenas desktop; no mobile fecha deslizando para baixo) */}
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex p-1.5 sm:p-2 rounded-xl text-zinc-500 dark:text-gray-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            title="Fechar painel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ================= CONTEÚDO: ABA PARTICIPANTES ================= */}
        {activeTab === 'participants' && (
          <div className="flex-1 flex flex-col overflow-hidden p-3.5 sm:p-4 space-y-3">
            {/* Busca rápida de participantes se houver mais de 3 */}
            {allParticipants.length > 3 && (
              <div className="relative shrink-0">
                <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar pessoas..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-800 dark:text-gray-200 placeholder-gray-500 outline-none focus:border-amber-500 transition-colors"
                />
              </div>
            )}

            {/* Lista de Participantes limpa estilo Meet / iOS */}
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-white/5 pr-0.5 no-scrollbar">
              {filteredParticipants.map((p) => {
                const isLocal = p.sid === localParticipant.sid;
                const isMicMuted = !p.isMicrophoneEnabled;
                const isCamMuted = !p.isCameraEnabled;
                const isSpeaking = p.isSpeaking;

                return (
                  <div
                    key={p.sid || p.identity}
                    className="flex items-center justify-between py-2.5 px-1 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`relative w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-inner overflow-hidden ${
                          isSpeaking
                            ? 'bg-amber-500 text-white ring-2 ring-blue-400'
                            : 'bg-amber-50 dark:bg-[#1c2230] border border-zinc-200/80 dark:border-white/10 text-amber-400'
                        }`}
                      >
                        {getParticipantAvatar(p.metadata) ? (
                          <img
                            src={getParticipantAvatar(p.metadata)}
                            alt={p.name || p.identity}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getInitials(p.name || p.identity)
                        )}
                        {isSpeaking && (
                          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0f121a]" />
                        )}
                      </div>

                      <div className="truncate">
                        <p className="text-xs font-semibold text-zinc-800 dark:text-gray-200 truncate flex items-center gap-1.5">
                          <span className="truncate">{p.name || p.identity}</span>
                          {isLocal && (
                            <span className="text-[10px] font-normal text-amber-400 px-1.5 py-0.2 rounded-full bg-amber-500/10 border border-amber-500/20">
                              Você
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-zinc-500 dark:text-gray-400 truncate">
                          {isLocal ? 'Organizador da reunião' : 'Participante'}
                        </p>
                      </div>
                    </div>

                    {/* Periféricos */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isSpeaking ? (
                        <div className="p-1.5 rounded-full bg-amber-500/20 text-amber-400" title="Falando">
                          <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                        </div>
                      ) : isMicMuted ? (
                        <div className="p-1.5 rounded-full bg-red-600/20 text-red-400" title="Microfone desativado">
                          <MicOff className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="p-1.5 rounded-full bg-zinc-100 dark:bg-white/5 text-zinc-500 dark:text-gray-400" title="Microfone ativo">
                          <Mic className="w-3.5 h-3.5 text-zinc-700 dark:text-gray-300" />
                        </div>
                      )}

                      {isCamMuted ? (
                        <div className="p-1.5 rounded-full bg-zinc-100 dark:bg-white/5 text-gray-500" title="Câmera desativada">
                          <VideoOff className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="p-1.5 rounded-full bg-amber-500/10 text-amber-400" title="Câmera ativa">
                          <Video className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= CONTEÚDO: ABA MENSAGENS / CHAT ================= */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Aviso Discreto em formato Pill */}
            <div className="px-4 py-2 flex justify-center shrink-0">
              <span className="text-[11px] text-zinc-500 dark:text-gray-400 bg-zinc-100 dark:bg-white/5 border border-zinc-200/60 dark:border-white/5 px-3 py-1 rounded-full text-center leading-relaxed">
                Mensagens visíveis para todos na reunião
              </span>
            </div>

            {/* Lista de Mensagens ou Estado Vazio Estático */}
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 text-xs p-6 overflow-hidden select-none">
                <div className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-white/5 border border-zinc-200/80 dark:border-white/10 flex items-center justify-center mb-3 text-zinc-500 dark:text-gray-400 shadow-inner">
                  <MessageSquare className="w-6 h-6 opacity-60" />
                </div>
                <p className="font-semibold text-zinc-700 dark:text-gray-300 text-sm">Nenhuma mensagem ainda</p>
                <p className="text-[11px] text-zinc-500 dark:text-gray-400 mt-1 max-w-[200px]">
                  Envie uma mensagem para iniciar o bate-papo com os participantes.
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-3 pr-3 select-text no-scrollbar">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.isLocal ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 text-[11px] text-zinc-500 dark:text-gray-400 px-1">
                      <span className="font-semibold text-zinc-700 dark:text-gray-300">
                        {msg.isLocal ? 'Você' : msg.senderName}
                      </span>
                      <span>&bull;</span>
                      <span className="text-[10px] text-gray-500">
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words shadow-md ${
                        msg.isLocal
                          ? 'bg-amber-500 text-white rounded-tr-xs border border-amber-400/30'
                          : 'bg-zinc-100 dark:bg-[#181d28] border border-zinc-200/80 dark:border-white/10 text-zinc-800 dark:text-gray-200 rounded-tl-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}

            {/* Input de Envio de Mensagem com Safe-Area para mobile */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 pb-6 sm:pb-3 border-t border-zinc-200/80 dark:border-white/10 flex items-center gap-2 bg-zinc-50 dark:bg-[#0c0f17]"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Enviar uma mensagem..."
                className="flex-1 bg-zinc-100 dark:bg-[#161a24] border border-zinc-200/80 dark:border-white/10 text-zinc-900 dark:text-gray-100 placeholder-gray-500 text-xs rounded-full px-4 py-2.5 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                className="w-9 h-9 rounded-full bg-amber-500 hover:bg-amber-500 disabled:opacity-40 disabled:hover:bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/30 transition-all active:scale-95 shrink-0"
                title="Enviar mensagem"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            </form>
          </div>
        )}
    </aside>
  </>
);
};
