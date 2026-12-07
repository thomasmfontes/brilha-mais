import React, { useState, useEffect } from 'react';
import {
    LucideX,
    LucideDownload,
    LucidePhone,
    LucideMapPin,
    LucideCalendar,
    LucideClock,
    LucideShieldCheck,
    LucideFileText,
    LucideLinkedin,
    LucideGraduationCap,
    LucideCheckCircle2,
    LucideCheck,
    LucideAlertCircle,
    LucideExternalLink,
    LucideUpload,
    LucideTrash2,
    LucideEye,
    LucideLoader2,
    LucideShieldAlert,
    LucideBookOpen,
} from 'lucide-react';
import { PortalModal } from './PortalModal';
import Tooltip from './Tooltip';
import BlurImage from './BlurImage';
import api from '../utils/api';
import toast from "../utils/toast";
import { formatPhoneMask } from '../utils/formatters';

export interface TalentItem {
    id: string;
    userId: string;
    phone?: string;
    birthDate?: string;
    city?: string;
    state?: string;
    headline?: string;
    bio?: string;
    areasOfInterest: string[];
    availability?: string;
    linkedinUrl?: string;
    resumeUrl?: string;
    resumeFileName?: string;
    resumeFileSize?: string;
    resumeUpdatedAt?: string;
    isAvailable: boolean;
    lgpdConsent: boolean;
    lgpdConsentAt?: string;
    isMinor: boolean;
    parentName?: string;
    parentContact?: string;
    parentConsent: boolean;
    parentDocumentUrl?: string;
    parentDocumentFileName?: string;
    parentDocumentUploadedAt?: string;
    minorApproved?: boolean;
    minorApprovedAt?: string;
    minorApprovedById?: string;
    approverName?: string;
    user?: {
        id: string;
        name: string;
        email: string;
        avatarUrl?: string;
        turmas?: { id: string; name: string }[];
        enrollments?: { course: { id: string; title: string } }[];
        meetingAttendances?: { id: string }[];
    };
}

interface TalentDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    talent: TalentItem | null;
    onTalentUpdated?: (updatedTalent: TalentItem) => void;
}

export default function TalentDetailsModal({
    isOpen,
    onClose,
    talent,
    onTalentUpdated,
}: TalentDetailsModalProps) {
    const [currentTalent, setCurrentTalent] = useState<TalentItem | null>(talent);
    const [isUploadingDoc, setIsUploadingDoc] = useState(false);
    const [isDeletingDoc, setIsDeletingDoc] = useState(false);
    const [isUpdatingApproval, setIsUpdatingApproval] = useState(false);

    useEffect(() => {
        setCurrentTalent(talent);
    }, [talent]);

    if (!currentTalent) return null;

    const phoneClean = currentTalent.phone?.replace(/\D/g, '') || '';
    const whatsappLink = phoneClean
        ? `https://wa.me/55${phoneClean}?text=${encodeURIComponent(
              `Olá ${currentTalent.user?.name || ''}, tudo bem? Aqui é da coordenação do Projeto Brilha Mais referente a uma oportunidade de vaga.`
          )}`
        : null;

    const availabilityMap: Record<string, string> = {
        MANHA: 'Manhã',
        TARDE: 'Tarde',
        NOITE: 'Noite',
        INTEGRAL: 'Integral',
        FLEXIVEL: 'Horário Flexível',
    };

    const calculateAge = (dateStr?: string) => {
        if (!dateStr) return null;
        const birth = new Date(dateStr);
        if (isNaN(birth.getTime())) return null;
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
            age--;
        }
        return age;
    };

    const age = calculateAge(currentTalent.birthDate);
    const turmasText = currentTalent.user?.turmas?.map(t => t.name).join(', ') || 'Sem turma vinculada';

    const handleParentDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowed = ['.pdf', '.png', '.jpg', '.jpeg'];
        const fileNameLower = file.name.toLowerCase();
        const isAllowed = allowed.some(ext => fileNameLower.endsWith(ext));
        if (!isAllowed) {
            toast.error('Formato inválido. Aceito apenas PDF, PNG ou JPG.');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            toast.error('O arquivo é muito grande (máximo 10MB).');
            return;
        }

        setIsUploadingDoc(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const { data: uploadRes } = await api.post('/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const { data: updated } = await api.post(`/talents/${currentTalent.id}/parent-document`, {
                parentDocumentUrl: uploadRes.url,
                parentDocumentFileName: file.name,
            });

            setCurrentTalent(updated);
            onTalentUpdated?.(updated);
            toast.success('Termo assinado anexado com sucesso!');
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Erro ao enviar termo.');
        } finally {
            setIsUploadingDoc(false);
            e.target.value = '';
        }
    };

    const handleRemoveParentDoc = async () => {
        setIsDeletingDoc(true);
        try {
            const { data: updated } = await api.delete(`/talents/${currentTalent.id}/parent-document`);
            setCurrentTalent(updated);
            onTalentUpdated?.(updated);
            toast.success('Termo removido com sucesso.');
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Erro ao remover termo.');
        } finally {
            setIsDeletingDoc(false);
        }
    };

    const handleToggleApproval = async (approved: boolean) => {
        if (approved && !currentTalent.parentDocumentUrl) {
            toast.error('Anexe o termo assinado pelos pais antes de aprovar a liberação.');
            return;
        }

        setIsUpdatingApproval(true);
        try {
            const { data: updated } = await api.patch(`/talents/${currentTalent.id}/minor-approval`, {
                approved,
            });
            setCurrentTalent(updated);
            onTalentUpdated?.(updated);
            toast.success(
                approved
                    ? 'Aluno menor liberado para empresas parceiras!'
                    : 'Liberação do aluno revogada.'
            );
        } catch (err: any) {
            toast.error(err.response?.data?.message || 'Erro ao alterar liberação.');
        } finally {
            setIsUpdatingApproval(false);
        }
    };

    return (
        <PortalModal isOpen={isOpen} onClose={onClose} className="relative z-[100000] w-full max-w-2xl">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200/80 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header do Perfil */}
                <div className="p-4 sm:p-6 pb-3.5 sm:pb-4 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 relative">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 flex-1 pr-8 sm:pr-0">
                            {currentTalent.user?.avatarUrl ? (
                                <BlurImage
                                    src={currentTalent.user.avatarUrl}
                                    alt={currentTalent.user.name}
                                    containerClassName="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border border-zinc-200/80 dark:border-zinc-700 shrink-0 shadow-2xs mt-0.5 sm:mt-0"
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-amber-50 dark:bg-amber-500/10 text-[#F19B0A] dark:text-amber-400 font-semibold text-lg sm:text-xl flex items-center justify-center border border-amber-200/60 dark:border-amber-500/20 shrink-0 shadow-2xs mt-0.5 sm:mt-0">
                                    {currentTalent.user?.name ? currentTalent.user.name.charAt(0).toUpperCase() : 'A'}
                                </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight leading-snug">
                                        {currentTalent.user?.name || 'Aluno'}
                                    </h3>

                                    <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-semibold shrink-0 ${
                                            currentTalent.isAvailable
                                                ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/20'
                                                : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                                        }`}
                                    >
                                        <span className={`w-1.5 h-1.5 rounded-full ${currentTalent.isAvailable ? 'bg-emerald-500' : 'bg-zinc-400 dark:bg-zinc-500'}`} />
                                        {currentTalent.isAvailable ? 'Disponível' : 'Pausado'}
                                    </span>
                                </div>

                                {currentTalent.headline && (
                                    <p className="text-xs sm:text-sm font-medium text-zinc-700 dark:text-zinc-300 leading-snug line-clamp-2" title={currentTalent.headline}>
                                        {currentTalent.headline}
                                    </p>
                                )}

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 pt-0.5">
                                    {currentTalent.user?.email && (
                                        <span className="break-all">{currentTalent.user.email}</span>
                                    )}
                                    {(currentTalent.phone || currentTalent.city) && (
                                        <div className="flex items-center gap-1.5 shrink-0 text-zinc-500 dark:text-zinc-400">
                                            {currentTalent.user?.email && <span className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">•</span>}
                                            {currentTalent.phone && <span>{formatPhoneMask(currentTalent.phone)}</span>}
                                            {currentTalent.phone && currentTalent.city && <span className="text-zinc-300 dark:text-zinc-700">•</span>}
                                            {currentTalent.city && (
                                                <span>{currentTalent.city}{currentTalent.state ? `/${currentTalent.state}` : ''}</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-xl text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 absolute top-3.5 right-3.5 sm:relative sm:top-auto sm:right-auto"
                            title="Fechar"
                        >
                            <LucideX className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Barra de Ações Rápidas */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mt-4 pt-3.5 border-t border-zinc-100 dark:border-zinc-800">
                        {currentTalent.resumeUrl ? (
                            <Tooltip content={currentTalent.resumeFileName ? `Arquivo: ${currentTalent.resumeFileName}` : 'Baixar Currículo'}>
                                <a
                                    href={currentTalent.resumeUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="h-9 sm:h-8 px-4 rounded-xl text-xs font-semibold bg-[#F19B0A] hover:bg-[#D98B08] text-white shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] w-full sm:w-auto"
                                >
                                    <LucideDownload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Baixar Currículo</span>
                                </a>
                            </Tooltip>
                        ) : (
                            <span className="h-9 sm:h-8 px-4 rounded-xl text-xs font-medium text-zinc-400 dark:text-zinc-500 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center gap-2 w-full sm:w-auto">
                                <LucideFileText className="w-3.5 h-3.5 text-zinc-300 dark:text-zinc-600 shrink-0" />
                                <span>Sem currículo anexado</span>
                            </span>
                        )}

                        {(whatsappLink || currentTalent.linkedinUrl) && (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                {whatsappLink && (
                                    <Tooltip content={`Conversar com ${currentTalent.user?.name || 'aluno'} via WhatsApp`}>
                                        <a
                                            href={whatsappLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="h-9 sm:h-8 px-3.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-950 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-zinc-800 dark:text-zinc-200 hover:text-emerald-700 dark:hover:text-emerald-300 border border-zinc-200/80 dark:border-zinc-700 hover:border-emerald-300 dark:hover:border-emerald-500/40 shadow-2xs flex-1 sm:flex-none flex items-center justify-center gap-2 transition-all cursor-pointer"
                                        >
                                            <LucidePhone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                            <span>WhatsApp</span>
                                        </a>
                                    </Tooltip>
                                )}

                                {currentTalent.linkedinUrl && (
                                    <Tooltip content="Abrir perfil externo no LinkedIn">
                                        <a
                                            href={currentTalent.linkedinUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="h-9 sm:h-8 px-3.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-950 hover:bg-blue-50 dark:hover:bg-blue-500/10 text-zinc-800 dark:text-zinc-200 hover:text-blue-700 dark:hover:text-blue-300 border border-zinc-200/80 dark:border-zinc-700 hover:border-blue-300 dark:hover:border-blue-500/40 shadow-2xs flex-1 sm:flex-none flex items-center justify-center gap-2 transition-all cursor-pointer"
                                        >
                                            <LucideLinkedin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                            <span>LinkedIn</span>
                                            <LucideExternalLink className="w-3 h-3 text-zinc-400 dark:text-zinc-500 shrink-0 hidden sm:inline" />
                                        </a>
                                    </Tooltip>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Conteúdo do Modal */}
                <div className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5">
                    {/* Validação e Liberação do Menor de Idade (Clean, Compacto e Editorial) */}
                    {currentTalent.isMinor && (
                        <div className="p-4 rounded-xl bg-zinc-50/70 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        Validação de Menor de Idade
                                    </span>
                                    <span className="text-zinc-300 dark:text-zinc-700">•</span>
                                    {currentTalent.minorApproved ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-500/20">
                                            <LucideCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                            Liberado p/ empresas
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-200/60 dark:border-amber-500/20">
                                            <LucideAlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                                            Pendente de liberação
                                        </span>
                                    )}
                                </div>

                                {currentTalent.minorApproved ? (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleApproval(false)}
                                        disabled={isUpdatingApproval}
                                        className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 underline cursor-pointer transition-colors self-start sm:self-auto disabled:opacity-50"
                                    >
                                        Revogar liberação
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleApproval(true)}
                                        disabled={isUpdatingApproval}
                                        className="h-8 px-3 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-zinc-200 active:scale-[0.98] text-white dark:text-zinc-900 shadow-2xs transition-all inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto disabled:opacity-50"
                                    >
                                        {isUpdatingApproval ? (
                                            <LucideLoader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                            <LucideCheck className="w-3.5 h-3.5" />
                                        )}
                                        <span>Aprovar e Liberar</span>
                                    </button>
                                )}
                            </div>

                            {/* Detalhe de quem aprovou */}
                            {currentTalent.minorApproved && currentTalent.approverName && (
                                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                    Aprovado por {currentTalent.approverName}
                                    {currentTalent.minorApprovedAt && ` em ${new Date(currentTalent.minorApprovedAt).toLocaleDateString('pt-BR')}`}
                                </p>
                            )}

                            {/* Linha do Documento Assinado */}
                            {currentTalent.parentDocumentUrl ? (
                                <div className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-xs shadow-2xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <LucideFileText className="w-4 h-4 text-zinc-400 dark:text-zinc-500 shrink-0" />
                                        <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                                            {currentTalent.parentDocumentFileName || 'Termo_Assinado.pdf'}
                                        </span>
                                        {currentTalent.parentDocumentUploadedAt && (
                                            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 shrink-0 hidden sm:inline">
                                                • {new Date(currentTalent.parentDocumentUploadedAt).toLocaleDateString('pt-BR')}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <a
                                            href={currentTalent.parentDocumentUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 underline"
                                        >
                                            Ver
                                        </a>
                                        <span className="text-zinc-200 dark:text-zinc-700">|</span>
                                        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer">
                                            {isUploadingDoc ? 'Enviando...' : 'Substituir'}
                                            <input
                                                type="file"
                                                accept=".pdf,image/png,image/jpeg,image/jpg"
                                                onChange={handleParentDocUpload}
                                                disabled={isUploadingDoc}
                                                className="hidden"
                                            />
                                        </label>
                                        <span className="text-zinc-200 dark:text-zinc-700">|</span>
                                        <button
                                            type="button"
                                            onClick={handleRemoveParentDoc}
                                            disabled={isDeletingDoc}
                                            className="text-xs text-zinc-400 dark:text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                                            title="Excluir termo"
                                        >
                                            {isDeletingDoc ? (
                                                <LucideLoader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <LucideTrash2 className="w-3.5 h-3.5" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <label className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:bg-zinc-50/50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer text-xs shadow-2xs">
                                    <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                                        <LucideUpload className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" />
                                        <span>Termo físico assinado pelos pais</span>
                                    </div>
                                    <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 px-2.5 py-1 rounded-md transition-colors">
                                        {isUploadingDoc ? 'Enviando...' : 'Anexar documento'}
                                    </span>
                                    <input
                                        type="file"
                                        accept=".pdf,image/png,image/jpeg,image/jpg"
                                        onChange={handleParentDocUpload}
                                        disabled={isUploadingDoc}
                                        className="hidden"
                                    />
                                </label>
                            )}
                        </div>
                    )}

                    {/* Grid de Informações Chave */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-2xs">
                                <LucideGraduationCap className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">Turma(s)</span>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate" title={turmasText}>
                                    {turmasText}
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-2xs">
                                <LucideMapPin className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">Localidade</span>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                                    {currentTalent.city ? `${currentTalent.city}${currentTalent.state ? ` - ${currentTalent.state}` : ''}` : 'Não informado'}
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-2xs">
                                <LucideClock className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">Disponibilidade</span>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                                    {currentTalent.availability ? availabilityMap[currentTalent.availability] || currentTalent.availability : 'Não informado'}
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-2xs">
                                <LucideCalendar className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">Idade / Nascimento</span>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                                    {currentTalent.birthDate ? (
                                        <>
                                            {age !== null ? `${age} anos` : ''}
                                            <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 ml-1">
                                                ({new Date(currentTalent.birthDate).toLocaleDateString('pt-BR')}) • {currentTalent.isMinor ? 'Menor' : 'Maior'}
                                            </span>
                                        </>
                                    ) : (
                                        'Não informado'
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3 sm:col-span-2">
                            <div className="w-8 h-8 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 shadow-2xs">
                                <LucideBookOpen className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium block">Trajetória no Brilha Mais</span>
                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 truncate">
                                    {currentTalent.user?.enrollments?.length || 0} {currentTalent.user?.enrollments?.length === 1 ? 'curso' : 'cursos'} • {currentTalent.user?.meetingAttendances?.length || 0} presenças
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Áreas de Interesse */}
                    {currentTalent.areasOfInterest && currentTalent.areasOfInterest.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                            <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Áreas de Interesse</h4>
                            <div className="flex flex-wrap gap-2">
                                {currentTalent.areasOfInterest.map((tag, idx) => (
                                    <span
                                        key={idx}
                                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200/60 dark:border-zinc-700"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Sobre o Jovem (Bio) */}
                    {currentTalent.bio && (
                        <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                            <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Sobre o Aluno</h4>
                            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line bg-zinc-50/50 dark:bg-zinc-950/60 rounded-xl p-4 border border-zinc-200/50 dark:border-zinc-800">
                                {currentTalent.bio}
                            </p>
                        </div>
                    )}

                    {/* Conformidade LGPD & Termo */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                        <div className="p-3.5 sm:p-4 rounded-xl bg-zinc-50/60 dark:bg-zinc-950/60 border border-zinc-200/70 dark:border-zinc-800 space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <LucideShieldCheck className={`w-4 h-4 shrink-0 ${currentTalent.lgpdConsent ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400'}`} />
                                    <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Conformidade e Termo LGPD</span>
                                </div>
                                {currentTalent.lgpdConsent ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-200/60 dark:border-emerald-500/20 w-fit">
                                        <LucideCheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        Autorizado {currentTalent.lgpdConsentAt ? `em ${new Date(currentTalent.lgpdConsentAt).toLocaleDateString('pt-BR')}` : ''}
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-200/60 dark:border-amber-500/20 w-fit">
                                        <LucideAlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                                        Pendente
                                    </span>
                                )}
                            </div>

                            {currentTalent.isMinor ? (
                                <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800 space-y-1 text-xs">
                                    <p className="text-zinc-600 dark:text-zinc-400">
                                        <strong className="text-zinc-900 dark:text-zinc-200 font-medium">Responsável Legal:</strong> {currentTalent.parentName || 'Não informado'}
                                        {currentTalent.parentContact && ` • Contato: ${formatPhoneMask(currentTalent.parentContact)}`}
                                    </p>
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-1">
                                        <LucideCheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        {currentTalent.parentConsent ? 'Autorização dos pais confirmada e registrada pelo aluno' : 'Aguardando confirmação dos pais no cadastro'}
                                    </p>
                                </div>
                            ) : (
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                                    Aluno maior de idade (≥ 18 anos). Consentimento concedido para compartilhamento do currículo e contato com empresas conveniadas.
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer do Modal */}
                <div className="flex items-center justify-end p-3.5 sm:p-4 px-4 sm:px-6 border-t border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-900">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto h-10 px-5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 active:scale-[0.98] shadow-2xs transition-all cursor-pointer flex items-center justify-center"
                    >
                        Fechar
                    </button>
                </div>
            </div>
        </PortalModal>
    );
}
