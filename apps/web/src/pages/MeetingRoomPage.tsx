import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PreJoin } from '../components/prejoin/PreJoin';
import { useMeeting } from '../contexts/MeetingContext';
import api from '../utils/api';
import { toast } from '../utils/toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export default function MeetingRoomPage() {
  const { cdSala } = useParams<{ cdSala: string }>();
  const navigate = useNavigate();
  const { activeMeeting, isMinimized, joinMeeting, expandMeeting } = useMeeting();

  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomInfo, setRoomInfo] = useState<{
    id: string;
    nome: string;
    codigo: string;
  } | null>(null);

  useEffect(() => {
    if (!cdSala) {
      setError('Código de reunião não informado.');
      setLoading(false);
      return;
    }

    if (activeMeeting && activeMeeting.roomCode === cdSala) {
      if (isMinimized) {
        if (window.history.length > 1) {
          navigate(-1);
        } else {
          navigate('/empresa', { replace: true });
        }
      } else {
        expandMeeting();
      }
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .get(`/meetings/${cdSala}`)
      .then((res) => {
        if (!cancelled) {
          setRoomInfo(res.data?.data || null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Não foi possível encontrar ou acessar esta reunião.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cdSala, activeMeeting, isMinimized, expandMeeting, navigate]);

  const handleJoin = async ({
    participantName,
    audioEnabled,
    videoEnabled,
  }: {
    participantName: string;
    audioEnabled: boolean;
    videoEnabled: boolean;
  }) => {
    if (!cdSala) return;
    setJoining(true);
    try {
      const res = await api.post('/meetings/token', {
        roomCode: cdSala,
        participantName,
      });
      const data = res.data?.data;
      joinMeeting({
        token: data.token,
        serverUrl: data.url,
        roomCode: data.roomName,
        roomName: data.roomTitle || roomInfo?.nome,
        participantIdentity: data.participantIdentity,
        initialAudioEnabled: audioEnabled,
        initialVideoEnabled: videoEnabled,
      });
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Falha ao entrar na sala de reunião.',
      );
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090b0e]">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#090b0e] text-white">
        <div className="max-w-md w-full bg-[#111622] border border-white/10 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold">Sala indisponível</h1>
            <p className="text-sm text-gray-400">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </button>
        </div>
      </div>
    );
  }

  if (activeMeeting && activeMeeting.roomCode === cdSala) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090b0e] text-white/70 text-sm">
        Reunião em andamento...
      </div>
    );
  }

  return (
    <PreJoin
      roomCode={roomInfo?.codigo || cdSala || ''}
      roomName={roomInfo?.nome || 'Entrevista Brilha Mais'}
      onJoin={handleJoin}
      isJoining={joining}
    />
  );
}
