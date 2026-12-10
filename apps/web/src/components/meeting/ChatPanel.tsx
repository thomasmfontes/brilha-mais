'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import { Send, X, MessageSquare } from 'lucide-react';
import { ChatMessage } from '../../utils/meeting';
import { formatTime } from '../../utils/meeting';

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onNewMessage?: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  isOpen,
  onClose,
  onNewMessage,
}) => {
  const room = useRoomContext();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Listen for data packets from other participants
  useEffect(() => {
    if (!room) return;

    const handleDataReceived = (
      payload: Uint8Array,
      participant?: any,
    ) => {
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
          if (!isOpen && onNewMessage) {
            onNewMessage();
          }
        }
      } catch (err) {
        console.error('Erro ao decodificar mensagem de chat:', err);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room, isOpen, onNewMessage]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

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

  if (!isOpen) return null;

  return (
    <aside className="w-full sm:w-80 md:w-96 h-full flex flex-col bg-zinc-900 border-l border-white/10 z-30 transition-all animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2 text-white font-semibold text-sm">
          <MessageSquare className="w-4 h-4 text-amber-400" />
          <span>Mensagens da chamada</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Info notice */}
      <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-blue-300">
        As mensagens enviadas ficam visíveis para todos os participantes durante a chamada.
      </div>

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 text-xs">
            <MessageSquare className="w-8 h-8 mb-2 opacity-30" />
            <p>Nenhuma mensagem ainda.</p>
            <p>Envie uma mensagem para iniciar o chat.</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.isLocal ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 mb-1 text-[11px] text-gray-400">
                <span className="font-semibold text-gray-300">{msg.senderName}</span>
                <span>&bull;</span>
                <span>
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words ${
                  msg.isLocal
                    ? 'bg-amber-500 text-white rounded-tr-xs'
                    : 'bg-zinc-800 border border-white/5 text-gray-200 rounded-tl-xs'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input box */}
      <form
        onSubmit={handleSendMessage}
        className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#0e1118]"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Enviar uma mensagem..."
          className="flex-1 bg-zinc-800 border border-white/10 text-gray-200 placeholder-gray-500 text-xs rounded-xl px-3.5 py-2.5 outline-none focus:border-amber-500 transition-colors"
        />
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="p-2.5 rounded-xl bg-amber-500 hover:bg-amber-500 disabled:opacity-40 disabled:hover:bg-amber-500 text-white transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
};
