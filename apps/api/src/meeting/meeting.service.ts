import { Injectable, OnModuleInit, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma.service';
import { AccessToken } from 'livekit-server-sdk';
import { randomBytes } from 'crypto';

export interface MeetingRoomDto {
  id: string;
  nome: string;
  codigo: string;
  status: string;
  maxParticipantes: number;
  criadoEm: string;
}

function generateRoomCode(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const pick = (len: number) => {
    const bytes = randomBytes(len);
    let out = '';
    for (let i = 0; i < len; i++) {
      out += chars[bytes[i] % chars.length];
    }
    return out;
  };
  return `${pick(3)}-${pick(4)}-${pick(3)}`;
}

function normalizeRoomCode(code: string): string {
  return code.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
}

@Injectable()
export class MeetingService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    // Ensure additive tables exist if migration hasn't been applied yet
    try {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS public.t_sala (
          id_sala UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          nm_sala VARCHAR(255) NOT NULL DEFAULT 'Nova Reunião',
          cd_sala VARCHAR(50) NOT NULL UNIQUE,
          dt_criacao TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          id_usuario_criador TEXT NULL,
          st_sala VARCHAR(30) DEFAULT 'ativa' NOT NULL,
          nr_max_participantes INTEGER DEFAULT 50 NOT NULL
        );
      `);
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS public.t_sessao_reuniao (
          id_sessao_reuniao UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          id_sala UUID NOT NULL REFERENCES public.t_sala(id_sala) ON DELETE CASCADE,
          id_usuario TEXT NULL,
          nm_participante VARCHAR(255) NOT NULL,
          cd_identidade_livekit VARCHAR(255) NOT NULL,
          dt_entrada TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
          dt_saida TIMESTAMP WITH TIME ZONE NULL,
          st_sessao VARCHAR(30) DEFAULT 'conectado' NOT NULL
        );
      `);
    } catch (err) {
      console.warn('MeetingService table check skipped:', err?.message || err);
    }
  }

  private getLiveKitConfig() {
    const apiKey = this.config.get<string>('LIVEKIT_API_KEY')?.trim();
    const apiSecret = this.config.get<string>('LIVEKIT_API_SECRET')?.trim();
    const url = (
      this.config.get<string>('LIVEKIT_URL') ||
      this.config.get<string>('NEXT_PUBLIC_LIVEKIT_URL')
    )?.trim();

    if (!apiKey || !apiSecret || !url) {
      throw new BadRequestException(
        'Credenciais do LiveKit (LIVEKIT_API_KEY, LIVEKIT_API_SECRET, NEXT_PUBLIC_LIVEKIT_URL) não configuradas na API.',
      );
    }
    return { apiKey, apiSecret, url };
  }

  async createRoom(nome?: string, userId?: string | null): Promise<MeetingRoomDto> {
    let codigo = generateRoomCode();
    for (let i = 0; i < 5; i++) {
      const existing = await this.prisma.$queryRawUnsafe<any[]>(
        `SELECT id_sala FROM public.t_sala WHERE cd_sala = $1 LIMIT 1`,
        codigo,
      );
      if (existing.length === 0) break;
      codigo = generateRoomCode();
    }

    const cleanName = nome?.trim() || 'Entrevista Brilha Mais';
    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `INSERT INTO public.t_sala (nm_sala, cd_sala, id_usuario_criador, st_sala, nr_max_participantes)
       VALUES ($1, $2, $3, 'ativa', 50)
       RETURNING id_sala, nm_sala, cd_sala, st_sala, nr_max_participantes, dt_criacao`,
      cleanName,
      codigo,
      userId || null,
    );

    const row = rows[0];
    return {
      id: row.id_sala,
      nome: row.nm_sala,
      codigo: row.cd_sala,
      status: row.st_sala,
      maxParticipantes: row.nr_max_participantes,
      criadoEm: row.dt_criacao,
    };
  }

  async getRoomByCode(codigo: string): Promise<MeetingRoomDto> {
    const norm = normalizeRoomCode(codigo);
    if (!norm || norm.length < 5) {
      throw new BadRequestException('Código de reunião inválido.');
    }

    const rows = await this.prisma.$queryRawUnsafe<any[]>(
      `SELECT id_sala, nm_sala, cd_sala, st_sala, nr_max_participantes, dt_criacao
       FROM public.t_sala WHERE cd_sala = $1 LIMIT 1`,
      norm,
    );

    if (rows.length === 0) {
      throw new NotFoundException('Reunião não encontrada.');
    }

    const row = rows[0];
    if (row.st_sala === 'encerrada') {
      throw new ForbiddenException('Esta reunião já foi encerrada.');
    }
    if (row.st_sala === 'bloqueada') {
      throw new ForbiddenException('Esta reunião foi temporariamente bloqueada.');
    }

    return {
      id: row.id_sala,
      nome: row.nm_sala,
      codigo: row.cd_sala,
      status: row.st_sala,
      maxParticipantes: row.nr_max_participantes,
      criadoEm: row.dt_criacao,
    };
  }

  async generateToken(params: {
    roomCode: string;
    participantName: string;
    userId?: string | null;
    avatarUrl?: string | null;
  }) {
    const sala = await this.getRoomByCode(params.roomCode);
    const { apiKey, apiSecret, url } = this.getLiveKitConfig();

    const cleanName = params.participantName?.trim() || 'Participante';
    const identity = `usr_${randomBytes(4).toString('hex')}`;

    try {
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO public.t_sessao_reuniao (id_sala, id_usuario, nm_participante, cd_identidade_livekit, st_sessao)
         VALUES ($1::uuid, $2, $3, $4, 'conectado')`,
        sala.id,
        params.userId || null,
        cleanName,
        identity,
      );
    } catch (err) {
      console.warn('Não foi possível registrar entrada da sessão:', err?.message || err);
    }

    const at = new AccessToken(apiKey, apiSecret, {
      identity,
      name: cleanName,
      metadata: JSON.stringify({ avatarUrl: params.avatarUrl || null }),
      ttl: '6h',
    });

    at.addGrant({
      roomJoin: true,
      room: sala.codigo,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    return {
      token,
      url,
      roomName: sala.codigo,
      roomTitle: sala.nome,
      participantName: cleanName,
      participantIdentity: identity,
    };
  }

  async leaveSession(participantIdentity: string) {
    if (!participantIdentity) return { ok: true };
    try {
      await this.prisma.$executeRawUnsafe(
        `UPDATE public.t_sessao_reuniao
         SET dt_saida = CURRENT_TIMESTAMP, st_sessao = 'desconectado'
         WHERE cd_identidade_livekit = $1 AND dt_saida IS NULL`,
        participantIdentity,
      );
    } catch (err) {
      console.warn('Erro ao registrar saída:', err?.message || err);
    }
    return { ok: true };
  }
}
